import express from 'express';
import crypto from 'crypto';
import { sendTeamInvitationEmail, isSmtpConfigured } from './utils/mailer.js';

const COMPANY_ROLES = [
  'Company Owner',
  'Company Admin',
  'HR Manager',
  'Talent Acquisition Manager',
  'Recruiter',
  'Hiring Manager',
  'Interviewer',
];

export function createCompanyRouter({
  readDb,
  writeDb,
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  rateLimit,
  io,
}) {
  const router = express.Router();

  const emitCompanyEvent = (companyId, event, payload = {}) => {
    if (!io || !companyId) return;
    io.to(`company:${companyId}`).emit(event, {
      companyId,
      ...payload,
      timestamp: new Date().toISOString(),
    });
  };

  const pushCandidateNotification = (db, candidateId, title, message, type = 'application') => {
    if (!candidateId) return;
    db.notifications ||= [];
    const notif = {
      id: `notif-${crypto.randomUUID()}`,
      candidateId,
      title,
      message,
      type,
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.notifications.push(notif);
    if (io) {
      io.to(`user:${candidateId}`).emit('notification_new', notif);
    }
  };

  function ensureCompanyCollections(db) {
    db.companyUsers ||= [];
    db.companyTeam ||= [];
    db.companyDepartments ||= [];
    db.jobRequisitions ||= [];
    db.interviews ||= [];
    db.offers ||= [];
    db.companyMessages ||= [];
    db.companyAuditLogs ||= [];
    db.companySupportTickets ||= [];
    db.companyResetTokens ||= [];
    db.companyVerifyTokens ||= [];
    return db;
  }

  function requireCompanyAuth(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const payload = verifyToken(token);
    if (!payload || payload.scope !== 'company') {
      return res.status(401).json({ error: 'Unauthorized. Please log in to the Company Portal.' });
    }
    req.companyUserId = payload.id;
    req.companyId = payload.companyId;
    req.companyRole = payload.role;
    next();
  }

  function requireRoles(allowedRoles) {
    return (req, res, next) => {
      if (!allowedRoles.includes(req.companyRole)) {
        return res.status(403).json({ error: 'Forbidden: insufficient role permissions.' });
      }
      next();
    };
  }

  function logAudit(db, companyId, userId, action, details = '') {
    db.companyAuditLogs.push({
      id: `aud-${crypto.randomUUID()}`,
      companyId,
      userId,
      action,
      details,
      createdAt: new Date().toISOString(),
    });
  }

  function sanitizeUser(u) {
    const { passwordHash, ...safe } = u;
    return safe;
  }

  // 1. COMPANY REGISTER
  router.post('/register', rateLimit(15, 60000), (req, res) => {
    const {
      companyName,
      officialEmail,
      companyPhone,
      website,
      industry,
      companySize,
      country,
      state,
      city,
      registeredAddress,
      ownerName,
      ownerEmail,
      ownerMobile,
      password,
      registrationNumber,
      description,
    } = req.body;

    if (!companyName || !officialEmail || !ownerName || !ownerEmail || !password) {
      return res.status(400).json({ error: 'Company name, official email, owner details, and password are required.' });
    }

    const db = ensureCompanyCollections(readDb());
    const ownerEmailLower = String(ownerEmail).trim().toLowerCase();
    const officialEmailLower = String(officialEmail).trim().toLowerCase();

    if (db.companyUsers.some((u) => u.email === ownerEmailLower)) {
      return res.status(409).json({ error: 'An account with this owner email already exists.' });
    }
    if (db.companies.some((c) => c.officialEmail === officialEmailLower || c.name.toLowerCase() === companyName.trim().toLowerCase())) {
      return res.status(409).json({ error: 'A company with this name or official email is already registered.' });
    }

    const companyId = `comp-${crypto.randomUUID()}`;
    const userId = `cuser-${crypto.randomUUID()}`;
    const verifyTokenStr = crypto.randomBytes(24).toString('hex');

    const newCompany = {
      id: companyId,
      name: companyName.trim(),
      officialEmail: officialEmailLower,
      phone: companyPhone || '',
      website: website || '',
      industry: industry || 'Technology',
      size: companySize || '11-50 employees',
      country: country || 'India',
      state: state || '',
      city: city || '',
      location: [city, state, country || 'India'].filter(Boolean).join(', '),
      registeredAddress: registeredAddress || '',
      registrationNumber: registrationNumber || '',
      description: description || '',
      logoUrl: '',
      verificationStatus: 'Email Verification Pending',
      verificationDocuments: [],
      verificationHistory: [
        { status: 'Email Verification Pending', date: new Date().toISOString(), note: 'Company registered.' },
      ],
      setupCompleted: false,
      subscription: { plan: 'Starter', status: 'Active', credits: 10 },
      createdAt: new Date().toISOString(),
    };

    const newUser = {
      id: userId,
      companyId,
      fullName: ownerName.trim(),
      email: ownerEmailLower,
      mobile: ownerMobile || '',
      passwordHash: hashPassword(password),
      role: 'Company Owner',
      status: 'Active',
      emailVerified: false,
      createdAt: new Date().toISOString(),
    };

    db.companies.push(newCompany);
    db.companyUsers.push(newUser);
    db.companyTeam.push({
      id: `tm-${crypto.randomUUID()}`,
      companyId,
      userId,
      fullName: newUser.fullName,
      email: newUser.email,
      role: 'Company Owner',
      department: 'Executive',
      status: 'Active',
      joinedAt: new Date().toISOString(),
    });
    db.companyVerifyTokens.push({
      token: verifyTokenStr,
      userId,
      companyId,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    });

    logAudit(db, companyId, userId, 'COMPANY_REGISTERED', `Registered ${newCompany.name}`);
    writeDb(db);

    res.status(201).json({
      message: 'Company registered successfully. Please verify your email.',
      ...(process.env.NODE_ENV !== 'production' ? { verificationToken: verifyTokenStr } : {}),
      company: newCompany,
    });
  });

  // 2b. RESEND VERIFICATION
  router.post('/resend-verification', rateLimit(10, 60000), (req, res) => {
    const { email } = req.body;
    const db = ensureCompanyCollections(readDb());
    const user = db.companyUsers.find((u) => u.email === String(email || '').trim().toLowerCase());
    if (!user) {
      return res.json({ message: 'If an unverified account exists, a new verification link has been generated.' });
    }
    const verifyTokenStr = crypto.randomBytes(24).toString('hex');
    db.companyVerifyTokens.push({
      token: verifyTokenStr,
      userId: user.id,
      companyId: user.companyId,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    });
    writeDb(db);
    res.json({
      message: 'Verification link regenerated.',
      ...(process.env.NODE_ENV !== 'production' ? { verificationToken: verifyTokenStr } : {}),
    });
  });

  // 2. VERIFY EMAIL
  router.post('/verify-email', (req, res) => {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Verification token is required.' });
    const db = ensureCompanyCollections(readDb());
    const idx = db.companyVerifyTokens.findIndex((t) => t.token === token);
    if (idx === -1) return res.status(400).json({ error: 'Invalid or already used verification link.' });

    const rec = db.companyVerifyTokens[idx];
    if (Date.now() > rec.expiresAt) {
      return res.status(400).json({ error: 'Verification link expired. Please request a new one.' });
    }

    const user = db.companyUsers.find((u) => u.id === rec.userId);
    const company = db.companies.find((c) => c.id === rec.companyId);
    if (!user || !company) return res.status(404).json({ error: 'Account not found.' });

    user.emailVerified = true;
    if (company.verificationStatus === 'Email Verification Pending') {
      company.verificationStatus = 'Documents Pending';
      company.verificationHistory.push({
        status: 'Documents Pending',
        date: new Date().toISOString(),
        note: 'Email verified. Awaiting verification documents.',
      });
    }
    db.companyVerifyTokens.splice(idx, 1);
    writeDb(db);

    const authToken = signToken({ id: user.id, companyId: company.id, role: user.role, scope: 'company' });
    res.json({ token: authToken, user: sanitizeUser(user), company });
  });

  // 3. LOGIN
  router.post('/login', rateLimit(20, 60000), (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
    const db = ensureCompanyCollections(readDb());
    const user = db.companyUsers.find((u) => u.email === String(email).trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.status !== 'Active') {
      return res.status(403).json({ error: 'Your team account has been deactivated.' });
    }
    if (!user.emailVerified) {
      return res.status(403).json({ error: 'Please verify your email address first.', needsVerification: true, email: user.email });
    }
    const company = db.companies.find((c) => c.id === user.companyId);
    if (!company) return res.status(404).json({ error: 'Associated company not found.' });
    if (company.verificationStatus === 'Suspended') {
      return res.status(403).json({ error: 'This company account is currently suspended.' });
    }

    const token = signToken({ id: user.id, companyId: company.id, role: user.role, scope: 'company' });
    res.json({ token, user: sanitizeUser(user), company });
  });

  // 4. FORGOT & RESET PASSWORD
  router.post('/forgot-password', rateLimit(10, 60000), (req, res) => {
    const { email } = req.body;
    const db = ensureCompanyCollections(readDb());
    const user = db.companyUsers.find((u) => u.email === String(email || '').trim().toLowerCase());
    let resetToken = null;
    if (user) {
      resetToken = crypto.randomBytes(24).toString('hex');
      db.companyResetTokens.push({ token: resetToken, userId: user.id, expiresAt: Date.now() + 30 * 60 * 1000 });
      writeDb(db);
    }
    res.json({
      message: 'If an account with that email exists, a password reset link has been sent.',
      ...(resetToken && process.env.NODE_ENV !== 'production' ? { devResetToken: resetToken } : {}),
    });
  });

  router.post('/reset-password', rateLimit(10, 60000), (req, res) => {
    const { token, newPassword } = req.body;
    if (!token || !newPassword || String(newPassword).length < 8) {
      return res.status(400).json({ error: 'Reset token and a new password (min 8 chars) are required.' });
    }
    const db = ensureCompanyCollections(readDb());
    const idx = db.companyResetTokens.findIndex((t) => t.token === token);
    if (idx === -1) return res.status(400).json({ error: 'Invalid or expired reset token.' });
    const rec = db.companyResetTokens[idx];
    if (Date.now() > rec.expiresAt) return res.status(400).json({ error: 'Reset token expired.' });
    const user = db.companyUsers.find((u) => u.id === rec.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    user.passwordHash = hashPassword(newPassword);
    db.companyResetTokens.splice(idx, 1);
    writeDb(db);
    res.json({ message: 'Password updated successfully.' });
  });

  // 5. CURRENT USER & COMPANY
  router.get('/me', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const user = db.companyUsers.find((u) => u.id === req.companyUserId);
    const company = db.companies.find((c) => c.id === req.companyId);
    if (!user || !company) return res.status(404).json({ error: 'Account not found.' });
    res.json({ user: sanitizeUser(user), company });
  });

  // 6. COMPANY PROFILE & VERIFICATION
  router.put('/profile', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const company = db.companies.find((c) => c.id === req.companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    const allowed = ['name', 'phone', 'website', 'industry', 'size', 'location', 'description', 'logoUrl', 'setupCompleted', 'socialLinks'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) company[key] = req.body[key];
    }
    logAudit(db, req.companyId, req.companyUserId, 'PROFILE_UPDATED', 'Updated company profile');
    writeDb(db);
    res.json({ company });
  });

  router.post('/verification', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const { documentName, documentType, registrationNumber } = req.body;
    if (!documentName) return res.status(400).json({ error: 'Document name is required.' });
    const db = ensureCompanyCollections(readDb());
    const company = db.companies.find((c) => c.id === req.companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    company.verificationDocuments ||= [];
    company.verificationDocuments.push({
      id: `doc-${crypto.randomUUID()}`,
      documentName,
      documentType: documentType || 'Business Registration',
      uploadedAt: new Date().toISOString(),
    });
    if (registrationNumber) company.registrationNumber = registrationNumber;
    company.verificationStatus = 'Verification In Progress';
    company.verificationHistory ||= [];
    company.verificationHistory.push({
      status: 'Verification In Progress',
      date: new Date().toISOString(),
      note: `Submitted ${documentName}`,
    });
    logAudit(db, req.companyId, req.companyUserId, 'VERIFICATION_SUBMITTED', documentName);
    writeDb(db);
    res.json({ company });
  });

  // 7. DASHBOARD SUMMARY
  router.get('/dashboard', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const companyJobs = db.jobs.filter((j) => j.companyId === req.companyId);
    const jobIds = new Set(companyJobs.map((j) => j.id));
    const companyApps = db.applications.filter((a) => jobIds.has(a.jobId));
    const companyInterviews = db.interviews.filter((i) => i.companyId === req.companyId);
    const companyOffers = db.offers.filter((o) => o.companyId === req.companyId);

    res.json({
      stats: {
        totalJobs: companyJobs.length,
        activeJobs: companyJobs.filter((j) => (j.status || 'Active') === 'Active').length,
        draftJobs: companyJobs.filter((j) => j.status === 'Draft').length,
        totalApplications: companyApps.length,
        shortlisted: companyApps.filter((a) => a.status === 'Shortlisted').length,
        upcomingInterviews: companyInterviews.filter((i) => i.status === 'Scheduled').length,
        offersSent: companyOffers.length,
        hired: companyOffers.filter((o) => o.status === 'Accepted').length,
      },
      recentApplications: companyApps.slice(-5).reverse(),
      activeJobs: companyJobs.slice(0, 5),
      recentActivity: db.companyAuditLogs.filter((l) => l.companyId === req.companyId).slice(-6).reverse(),
    });
  });

  // 8. TEAM & ACCESS MANAGEMENT
  const hashInviteToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');
  const sanitizeTeamMember = (m) => {
    const { tokenHash: _th, ...safe } = m;
    return safe;
  };
  const normalizeExpiredInvites = (db, companyId) => {
    let changed = false;
    const now = Date.now();
    for (const m of db.companyTeam) {
      if (m.companyId === companyId && m.status === 'Pending' && m.expiresAt && new Date(m.expiresAt).getTime() < now) {
        m.status = 'Expired';
        changed = true;
      }
    }
    if (changed) writeDb(db);
  };

  router.get('/team', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    normalizeExpiredInvites(db, req.companyId);
    res.json({
      team: db.companyTeam.filter((t) => t.companyId === req.companyId).map(sanitizeTeamMember),
      roles: COMPANY_ROLES,
      smtpConfigured: isSmtpConfigured(),
    });
  });

  router.post('/team/invite', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager']), async (req, res) => {
    const { fullName, email, role, department } = req.body;
    const cleanName = String(fullName || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanName || !cleanEmail || !role) {
      return res.status(400).json({ error: 'Name, email, and role are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!COMPANY_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Invalid role selected.' });
    }

    const db = ensureCompanyCollections(readDb());
    normalizeExpiredInvites(db, req.companyId);

    const existingUser = db.companyUsers.find((u) => u.email.toLowerCase() === cleanEmail && u.companyId === req.companyId);
    if (existingUser) {
      return res.status(409).json({ error: 'An account with this email already exists in your company.' });
    }

    const existingInvite = db.companyTeam.find(
      (t) => t.companyId === req.companyId && t.email.toLowerCase() === cleanEmail && (t.status === 'Pending' || t.status === 'Active' || t.status === 'Invited')
    );
    if (existingInvite) {
      return res.status(409).json({ error: 'An active member or pending invitation already exists for this email.' });
    }

    const company = db.companies.find((c) => c.id === req.companyId);
    const inviter = db.companyUsers.find((u) => u.id === req.companyUserId);
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashInviteToken(rawToken);
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const appOrigin = process.env.APP_URL || req.headers.origin || `${req.protocol}://${req.get('host')}`;
    const inviteUrl = `${appOrigin}/company/accept-invite?token=${rawToken}`;

    const emailResult = await sendTeamInvitationEmail({
      toEmail: cleanEmail,
      toName: cleanName,
      companyName: company?.name || 'Your Company',
      inviterName: inviter?.fullName || 'Company Admin',
      role,
      inviteUrl,
      expiresAt,
    });

    const member = {
      id: `tm-${crypto.randomUUID()}`,
      companyId: req.companyId,
      fullName: cleanName,
      email: cleanEmail,
      role,
      department: department || 'Talent Acquisition',
      status: emailResult.ok ? 'Pending' : 'Failed',
      tokenHash: emailResult.ok ? tokenHash : null,
      expiresAt: emailResult.ok ? expiresAt : null,
      lastError: emailResult.ok ? null : emailResult.error,
      emailMessageId: emailResult.messageId || null,
      invitedBy: req.companyUserId,
      invitedAt: new Date().toISOString(),
      joinedAt: null,
    };

    db.companyTeam.push(member);
    logAudit(
      db,
      req.companyId,
      req.companyUserId,
      emailResult.ok ? 'TEAM_INVITED' : 'TEAM_INVITE_FAILED',
      emailResult.ok ? `Invited ${member.email} as ${role}` : `Failed to invite ${member.email}: ${emailResult.error}`
    );
    writeDb(db);
    emitCompanyEvent(req.companyId, 'company:team_updated', { action: 'invite', memberId: member.id });
    emitCompanyEvent(req.companyId, 'company:dashboard_updated', { source: 'team' });

    if (!emailResult.ok) {
      return res.status(emailResult.configured ? 502 : 503).json({
        error: emailResult.error,
        smtpConfigured: emailResult.configured,
        member: sanitizeTeamMember(member),
      });
    }

    res.status(201).json({
      member: sanitizeTeamMember(member),
      message: 'Invitation email sent successfully.',
    });
  });

  router.post('/team/:id/resend', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager']), async (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const member = db.companyTeam.find((t) => t.id === req.params.id && t.companyId === req.companyId);
    if (!member) return res.status(404).json({ error: 'Team member not found.' });
    if (member.status === 'Active' || member.status === 'Accepted') {
      return res.status(400).json({ error: 'This team member has already accepted the invitation.' });
    }
    if (member.status === 'Revoked') {
      return res.status(400).json({ error: 'Revoked invitations cannot be resent. Create a new invitation.' });
    }

    const company = db.companies.find((c) => c.id === req.companyId);
    const inviter = db.companyUsers.find((u) => u.id === req.companyUserId);
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashInviteToken(rawToken);
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const appOrigin = process.env.APP_URL || req.headers.origin || `${req.protocol}://${req.get('host')}`;
    const inviteUrl = `${appOrigin}/company/accept-invite?token=${rawToken}`;

    const emailResult = await sendTeamInvitationEmail({
      toEmail: member.email,
      toName: member.fullName,
      companyName: company?.name || 'Your Company',
      inviterName: inviter?.fullName || 'Company Admin',
      role: member.role,
      inviteUrl,
      expiresAt,
    });

    member.status = emailResult.ok ? 'Pending' : 'Failed';
    member.tokenHash = emailResult.ok ? tokenHash : null;
    member.expiresAt = emailResult.ok ? expiresAt : null;
    member.lastError = emailResult.ok ? null : emailResult.error;
    member.emailMessageId = emailResult.messageId || member.emailMessageId;
    member.invitedAt = new Date().toISOString();

    logAudit(db, req.companyId, req.companyUserId, emailResult.ok ? 'TEAM_INVITE_RESENT' : 'TEAM_INVITE_FAILED', `Resent invite to ${member.email}`);
    writeDb(db);
    emitCompanyEvent(req.companyId, 'company:team_updated', { action: 'resend', memberId: member.id });

    if (!emailResult.ok) {
      return res.status(emailResult.configured ? 502 : 503).json({
        error: emailResult.error,
        smtpConfigured: emailResult.configured,
        member: sanitizeTeamMember(member),
      });
    }

    res.json({ member: sanitizeTeamMember(member), message: 'Invitation email resent successfully.' });
  });

  router.post('/team/:id/revoke', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const member = db.companyTeam.find((t) => t.id === req.params.id && t.companyId === req.companyId);
    if (!member) return res.status(404).json({ error: 'Team member not found.' });
    if (member.status === 'Active' || member.status === 'Accepted') {
      return res.status(400).json({ error: 'Cannot revoke an already accepted membership. Deactivate the account instead.' });
    }
    member.status = 'Revoked';
    member.tokenHash = null;
    member.expiresAt = null;
    logAudit(db, req.companyId, req.companyUserId, 'TEAM_INVITE_REVOKED', `Revoked invitation for ${member.email}`);
    writeDb(db);
    emitCompanyEvent(req.companyId, 'company:team_updated', { action: 'revoke', memberId: member.id });
    res.json({ member: sanitizeTeamMember(member) });
  });

  router.get('/team/invite-info', (req, res) => {
    const token = String(req.query.token || '').trim();
    if (!token) return res.status(400).json({ error: 'Invitation token is required.' });
    const tokenHash = hashInviteToken(token);
    const db = ensureCompanyCollections(readDb());
    const member = db.companyTeam.find((t) => t.tokenHash === tokenHash);
    if (!member) return res.status(404).json({ error: 'Invalid or already used invitation link.' });
    if (member.status === 'Revoked') return res.status(410).json({ error: 'This invitation has been revoked.' });
    if (member.status === 'Active' || member.status === 'Accepted') {
      return res.status(409).json({ error: 'This invitation has already been accepted.' });
    }
    if (member.expiresAt && new Date(member.expiresAt).getTime() < Date.now()) {
      member.status = 'Expired';
      writeDb(db);
      return res.status(410).json({ error: 'This invitation link has expired.' });
    }
    const company = db.companies.find((c) => c.id === member.companyId);
    res.json({
      fullName: member.fullName,
      email: member.email,
      role: member.role,
      companyName: company?.name || 'Company',
      expiresAt: member.expiresAt,
    });
  });

  router.post('/team/accept-invite', rateLimit(15, 60000), (req, res) => {
    const { token, password, fullName } = req.body;
    if (!token || !password) return res.status(400).json({ error: 'Token and password are required.' });
    if (String(password).length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });

    const tokenHash = hashInviteToken(token);
    const db = ensureCompanyCollections(readDb());
    const member = db.companyTeam.find((t) => t.tokenHash === tokenHash);
    if (!member) return res.status(404).json({ error: 'Invalid or already used invitation link.' });
    if (member.status === 'Revoked') return res.status(410).json({ error: 'This invitation has been revoked.' });
    if (member.expiresAt && new Date(member.expiresAt).getTime() < Date.now()) {
      member.status = 'Expired';
      writeDb(db);
      return res.status(410).json({ error: 'This invitation link has expired.' });
    }

    const existingUser = db.companyUsers.find((u) => u.email.toLowerCase() === member.email.toLowerCase());
    if (existingUser) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const finalName = String(fullName || member.fullName).trim();
    const newUser = {
      id: `cu-${crypto.randomUUID()}`,
      companyId: member.companyId,
      fullName: finalName,
      email: member.email,
      passwordHash: hashPassword(String(password)),
      role: member.role,
      emailVerified: true,
      createdAt: new Date().toISOString(),
    };
    db.companyUsers.push(newUser);

    member.fullName = finalName;
    member.status = 'Active';
    member.tokenHash = null;
    member.expiresAt = null;
    member.joinedAt = new Date().toISOString();

    logAudit(db, member.companyId, newUser.id, 'TEAM_INVITE_ACCEPTED', `${member.email} accepted invitation as ${member.role}`);
    writeDb(db);
    emitCompanyEvent(member.companyId, 'company:team_updated', { action: 'accept', memberId: member.id });
    emitCompanyEvent(member.companyId, 'company:dashboard_updated', { source: 'team' });

    res.json({ message: 'Invitation accepted. You can now log in to the Employer Portal.' });
  });

  router.post('/team/:id/toggle-status', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const member = db.companyTeam.find((t) => t.id === req.params.id && t.companyId === req.companyId);
    if (!member) return res.status(404).json({ error: 'Team member not found.' });
    if (member.role === 'Company Owner') {
      return res.status(400).json({ error: 'Cannot deactivate the Company Owner account.' });
    }
    member.status = member.status === 'Active' ? 'Deactivated' : 'Active';
    writeDb(db);
    emitCompanyEvent(req.companyId, 'company:team_updated', { action: 'toggle', memberId: member.id });
    res.json({ member: sanitizeTeamMember(member) });
  });

  // 9. JOB REQUISITIONS
  router.get('/requisitions', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    res.json({ requisitions: db.jobRequisitions.filter((r) => r.companyId === req.companyId).reverse() });
  });

  router.post('/requisitions', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Hiring Manager']), (req, res) => {
    const { title, department, headcount, salaryBudget, priority } = req.body;
    if (!title || !department) return res.status(400).json({ error: 'Title and department are required.' });
    const db = ensureCompanyCollections(readDb());
    const reqItem = {
      id: `req-${crypto.randomUUID()}`,
      companyId: req.companyId,
      title,
      department,
      headcount: Number(headcount) || 1,
      salaryBudget: salaryBudget || 'Competitive',
      priority: priority || 'Medium',
      status: 'Pending Approval',
      createdAt: new Date().toISOString(),
    };
    db.jobRequisitions.push(reqItem);
    writeDb(db);
    res.status(201).json({ requisition: reqItem });
  });

  router.post('/requisitions/:id/status', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager']), (req, res) => {
    const { status } = req.body;
    const db = ensureCompanyCollections(readDb());
    const item = db.jobRequisitions.find((r) => r.id === req.params.id && r.companyId === req.companyId);
    if (!item) return res.status(404).json({ error: 'Requisition not found.' });
    item.status = status;
    writeDb(db);
    res.json({ requisition: item });
  });

  // 10. JOB MANAGEMENT
  router.get('/jobs', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    res.json({ jobs: db.jobs.filter((j) => j.companyId === req.companyId).reverse() });
  });

  router.post('/jobs', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']), (req, res) => {
    const { title, location, workMode, employmentType, experience, salary, skills, description, status } = req.body;
    if (!title || !description) return res.status(400).json({ error: 'Job title and description are required.' });
    const db = ensureCompanyCollections(readDb());
    const company = db.companies.find((c) => c.id === req.companyId);

    const job = {
      id: `job-${crypto.randomUUID()}`,
      companyId: req.companyId,
      company: company?.name || 'Company',
      title: title.trim(),
      location: location || company?.location || 'India',
      workMode: workMode || 'Hybrid',
      employmentType: employmentType || 'Full-time',
      experience: experience || '1-3 years',
      salary: salary || 'Competitive',
      skills: Array.isArray(skills) ? skills : String(skills || '').split(',').map((s) => s.trim()).filter(Boolean),
      description,
      status: status || 'Active',
      postedAt: new Date().toISOString().slice(0, 10),
      views: 0,
    };
    db.jobs.push(job);
    logAudit(db, req.companyId, req.companyUserId, 'JOB_CREATED', job.title);
    writeDb(db);
    res.status(201).json({ job });
  });

  router.post('/jobs/:id/status', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const job = db.jobs.find((j) => j.id === req.params.id && j.companyId === req.companyId);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    job.status = req.body.status || 'Closed';
    writeDb(db);
    res.json({ job });
  });

  // 11. ANALYTICS
  router.get('/analytics', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const jobs = db.jobs.filter((j) => j.companyId === req.companyId);
    const jobIds = new Set(jobs.map((j) => j.id));
    const apps = db.applications.filter((a) => jobIds.has(a.jobId));
    res.json({
      totalJobs: jobs.length,
      totalApplications: apps.length,
      conversionRate: jobs.length > 0 ? `${Math.round((apps.length / Math.max(1, jobs.length * 10)) * 100)}%` : '0%',
      jobPerformance: jobs.map((j) => ({
        id: j.id,
        title: j.title,
        applications: apps.filter((a) => a.jobId === j.id).length,
        status: j.status || 'Active',
      })),
    });
  });

  // 12. CANDIDATE MANAGEMENT
  router.get('/candidates', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const publicCandidates = db.candidates
      .filter((c) => c.profileVisibility !== 'Private')
      .map((c) => ({
        id: c.id,
        fullName: c.fullName,
        location: c.location,
        currentDesignation: c.currentDesignation,
        totalExperience: c.totalExperience,
        skills: c.skills || [],
      }));
    res.json({ candidates: publicCandidates });
  });

  // 13. APPLICATIONS & PIPELINE
  router.get('/applications', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const jobIds = new Set(db.jobs.filter((j) => j.companyId === req.companyId).map((j) => j.id));
    const apps = db.applications.filter((a) => jobIds.has(a.jobId)).reverse();
    res.json({ applications: apps });
  });

  router.post('/applications/:id/stage', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter', 'Hiring Manager']), (req, res) => {
    const { status } = req.body;
    const db = ensureCompanyCollections(readDb());
    const jobIds = new Set(db.jobs.filter((j) => j.companyId === req.companyId).map((j) => j.id));
    const appRec = db.applications.find((a) => a.id === req.params.id && jobIds.has(a.jobId));
    if (!appRec) return res.status(404).json({ error: 'Application not found.' });
    appRec.status = status;
    appRec.timeline ||= [];
    appRec.timeline.push({ stage: status, date: new Date().toISOString(), completed: true });
    logAudit(db, req.companyId, req.companyUserId, 'APPLICATION_STAGE_CHANGED', `${appRec.jobTitle} -> ${status}`);
    pushCandidateNotification(
      db,
      appRec.candidateId,
      `Application Update: ${appRec.jobTitle}`,
      `Your application status has been updated to ${status}.`,
      'application'
    );
    writeDb(db);
    if (io && appRec.candidateId) {
      io.to(`user:${appRec.candidateId}`).emit('application_status_updated', {
        applicationId: appRec.id,
        jobId: appRec.jobId,
        status,
      });
    }
    res.json({ application: appRec });
  });

  router.post('/applications/:id/notes', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter', 'Hiring Manager']), (req, res) => {
    const { note } = req.body;
    if (!note) return res.status(400).json({ error: 'Note is required.' });
    const db = ensureCompanyCollections(readDb());
    const jobIds = new Set(db.jobs.filter((j) => j.companyId === req.companyId).map((j) => j.id));
    const appRec = db.applications.find((a) => a.id === req.params.id && jobIds.has(a.jobId));
    if (!appRec) return res.status(404).json({ error: 'Application not found.' });
    appRec.notes ||= [];
    appRec.notes.push({ id: `note-${crypto.randomUUID()}`, authorId: req.companyUserId, text: note, createdAt: new Date().toISOString() });
    writeDb(db);
    res.json({ application: appRec });
  });

  router.post('/applications/:id/tags', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter', 'Hiring Manager']), (req, res) => {
    const { tag } = req.body;
    if (!tag) return res.status(400).json({ error: 'Tag is required.' });
    const db = ensureCompanyCollections(readDb());
    const jobIds = new Set(db.jobs.filter((j) => j.companyId === req.companyId).map((j) => j.id));
    const appRec = db.applications.find((a) => a.id === req.params.id && jobIds.has(a.jobId));
    if (!appRec) return res.status(404).json({ error: 'Application not found.' });
    appRec.tags ||= [];
    if (!appRec.tags.includes(tag)) appRec.tags.push(tag);
    writeDb(db);
    res.json({ application: appRec });
  });

  // 14. INTERVIEWS & ASSESSMENTS
  router.get('/interviews', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    res.json({ interviews: db.interviews.filter((i) => i.companyId === req.companyId).reverse() });
  });

  router.post('/interviews', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter', 'Hiring Manager']), (req, res) => {
    const { candidateId, candidateName, jobTitle, scheduledAt, mode, meetingLink, interviewer, notes } = req.body;
    if (!candidateName || !jobTitle || !scheduledAt) {
      return res.status(400).json({ error: 'Candidate name, job title, and date/time are required.' });
    }
    const db = ensureCompanyCollections(readDb());
    const interview = {
      id: `int-${crypto.randomUUID()}`,
      companyId: req.companyId,
      candidateId: candidateId || null,
      candidateName,
      jobTitle,
      scheduledAt,
      mode: mode || 'Video',
      meetingLink: meetingLink || '',
      interviewer: interviewer || '',
      notes: notes || '',
      status: 'Scheduled',
      feedback: '',
    };
    db.interviews.push(interview);
    pushCandidateNotification(
      db,
      candidateId,
      `Interview Scheduled: ${jobTitle}`,
      `Your ${interview.mode} interview is scheduled for ${scheduledAt}.`,
      'interview'
    );
    writeDb(db);
    if (io && candidateId) {
      io.to(`user:${candidateId}`).emit('interview_updated', interview);
    }
    res.status(201).json({ interview });
  });

  router.patch('/interviews/:id', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter', 'Hiring Manager', 'Interviewer']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const interview = db.interviews.find((i) => i.id === req.params.id && i.companyId === req.companyId);
    if (!interview) return res.status(404).json({ error: 'Interview not found.' });
    const { status, scheduledAt, meetingLink, feedback, notes } = req.body;
    if (status) interview.status = status;
    if (scheduledAt) interview.scheduledAt = scheduledAt;
    if (meetingLink !== undefined) interview.meetingLink = meetingLink;
    if (feedback !== undefined) interview.feedback = feedback;
    if (notes !== undefined) interview.notes = notes;
    if (interview.candidateId) {
      pushCandidateNotification(
        db,
        interview.candidateId,
        `Interview ${interview.status}: ${interview.jobTitle}`,
        `Interview update: ${interview.status}${scheduledAt ? ` (${scheduledAt})` : ''}.`,
        'interview'
      );
    }
    writeDb(db);
    if (io && interview.candidateId) {
      io.to(`user:${interview.candidateId}`).emit('interview_updated', interview);
    }
    res.json({ interview });
  });

  // 15. OFFERS & HIRING
  router.get('/offers', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    res.json({ offers: db.offers.filter((o) => o.companyId === req.companyId).reverse() });
  });

  router.post('/offers', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Hiring Manager']), (req, res) => {
    const { candidateId, candidateName, jobTitle, salary, joiningDate, expiryDate } = req.body;
    if (!candidateName || !jobTitle || !salary) {
      return res.status(400).json({ error: 'Candidate name, job title, and salary are required.' });
    }
    const db = ensureCompanyCollections(readDb());
    const offer = {
      id: `off-${crypto.randomUUID()}`,
      companyId: req.companyId,
      candidateId: candidateId || null,
      candidateName,
      jobTitle,
      salary,
      joiningDate: joiningDate || '',
      expiryDate: expiryDate || '',
      status: 'Sent',
      createdAt: new Date().toISOString(),
    };
    db.offers.push(offer);
    pushCandidateNotification(
      db,
      candidateId,
      `Offer Received: ${jobTitle}`,
      `You have received an offer for ${jobTitle} (${salary}).`,
      'offer'
    );
    writeDb(db);
    if (io && candidateId) {
      io.to(`user:${candidateId}`).emit('offer_updated', offer);
    }
    res.status(201).json({ offer });
  });

  // 16. COMMUNICATION & SUPPORT
  router.get('/communication', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    res.json({
      messages: db.companyMessages.filter((m) => m.companyId === req.companyId).reverse(),
      auditLogs: db.companyAuditLogs.filter((l) => l.companyId === req.companyId).slice(-15).reverse(),
    });
  });

  router.post('/communication/messages', requireCompanyAuth, (req, res) => {
    const { candidateId, text } = req.body;
    if (!candidateId || !text) {
      return res.status(400).json({ error: 'Candidate ID and message text are required.' });
    }
    const db = ensureCompanyCollections(readDb());
    const msg = {
      id: `msg-${crypto.randomUUID()}`,
      companyId: req.companyId,
      candidateId,
      senderId: req.companyUserId,
      senderRole: 'employer',
      text,
      createdAt: new Date().toISOString(),
      read: false,
    };
    db.companyMessages.push(msg);
    db.messages ||= [];
    db.messages.push(msg);
    pushCandidateNotification(db, candidateId, 'New Message from Employer', text.slice(0, 80), 'message');
    writeDb(db);
    if (io) {
      io.to(`user:${candidateId}`).emit('new_message', msg);
    }
    res.status(201).json({ message: msg });
  });

  router.get('/support/tickets', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    res.json({ tickets: db.companySupportTickets.filter((t) => t.companyId === req.companyId).reverse() });
  });

  router.post('/support/tickets', requireCompanyAuth, (req, res) => {
    const { subject, description } = req.body;
    if (!subject || !description) return res.status(400).json({ error: 'Subject and description are required.' });
    const db = ensureCompanyCollections(readDb());
    const ticket = {
      id: `CTKT-${Math.floor(100000 + Math.random() * 900000)}`,
      companyId: req.companyId,
      subject,
      description,
      status: 'Open',
      createdAt: new Date().toISOString(),
    };
    db.companySupportTickets.push(ticket);
    writeDb(db);
    res.status(201).json({ ticket });
  });

  return router;
}
