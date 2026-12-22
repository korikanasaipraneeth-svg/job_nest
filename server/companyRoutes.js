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
    db.companyNotifications ||= [];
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

  // 9. JOB REQUISITIONS & NOTIFICATIONS
  const sanitizeRichText = (val) => {
    if (typeof val !== 'string') return '';
    return val
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/on\w+\s*=\s*(['"]).*?\1/gi, '')
      .trim();
  };

  const addCompanyNotification = (db, companyId, { title, message, type = 'info', link = '/company/requisitions' }) => {
    db.companyNotifications ||= [];
    db.companyNotifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      companyId,
      title,
      message,
      type,
      link,
      read: false,
      createdAt: new Date().toISOString(),
    });
    if (db.companyNotifications.length > 200) {
      db.companyNotifications = db.companyNotifications.slice(0, 200);
    }
  };

  router.get('/notifications', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const notifications = db.companyNotifications.filter((n) => n.companyId === req.companyId);
    res.json({ notifications });
  });

  router.post('/notifications/:id/read', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const item = db.companyNotifications.find((n) => n.id === req.params.id && n.companyId === req.companyId);
    if (item) {
      item.read = true;
      writeDb(db);
    }
    res.json({ ok: true });
  });

  router.post('/notifications/read-all', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    db.companyNotifications.forEach((n) => {
      if (n.companyId === req.companyId) n.read = true;
    });
    writeDb(db);
    res.json({ ok: true });
  });

  router.get('/requisitions', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const all = db.jobRequisitions.filter((r) => r.companyId === req.companyId);
    const { search, department, priority, status, fromDate, toDate, sortBy = 'createdAt', sortDir = 'desc' } = req.query;

    let filtered = [...all];
    if (fromDate) filtered = filtered.filter((r) => new Date(r.createdAt) >= new Date(fromDate));
    if (toDate) filtered = filtered.filter((r) => new Date(r.createdAt) <= new Date(toDate + 'T23:59:59Z'));

    // Summary stats based on date-filtered set
    const stats = {
      total: filtered.length,
      draft: filtered.filter((r) => r.status === 'Draft').length,
      pending: filtered.filter((r) => ['Submitted', 'Pending Approval', 'Under Review'].includes(r.status)).length,
      approved: filtered.filter((r) => ['Approved', 'Job Created', 'Published'].includes(r.status)).length,
      rejected: filtered.filter((r) => r.status === 'Rejected').length,
      activeHiring: filtered.filter((r) => ['Approved', 'Job Created', 'Published'].includes(r.status)).length,
      totalHeadcount: filtered.reduce((acc, r) => acc + (Number(r.headcount) || 0), 0),
      remainingPositions: filtered.reduce((acc, r) => {
        if (['Closed', 'Cancelled', 'Rejected'].includes(r.status)) return acc;
        const filled = Number(r.filledCount) || 0;
        return acc + Math.max(0, (Number(r.headcount) || 1) - filled);
      }, 0),
    };

    if (search) {
      const q = String(search).toLowerCase();
      filtered = filtered.filter(
        (r) =>
          (r.title || '').toLowerCase().includes(q) ||
          (r.reqCode || r.id || '').toLowerCase().includes(q) ||
          (r.department || '').toLowerCase().includes(q)
      );
    }
    if (department && department !== 'All') filtered = filtered.filter((r) => r.department === department);
    if (priority && priority !== 'All') filtered = filtered.filter((r) => r.priority === priority);
    if (status && status !== 'All') {
      if (status === 'Pending Group') {
        filtered = filtered.filter((r) => ['Submitted', 'Pending Approval', 'Under Review'].includes(r.status));
      } else if (status === 'Approved Group') {
        filtered = filtered.filter((r) => ['Approved', 'Job Created', 'Published'].includes(r.status));
      } else {
        filtered = filtered.filter((r) => r.status === status);
      }
    }

    filtered.sort((a, b) => {
      const va = a[sortBy] || '';
      const vb = b[sortBy] || '';
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    res.json({ requisitions: filtered, stats });
  });

  router.get('/requisitions/analytics', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const all = db.jobRequisitions.filter((r) => r.companyId === req.companyId);

    const byDepartment = {};
    const byPriority = {};
    const byMonth = {};
    let approvedCount = 0;
    let decidedCount = 0;
    let totalApprovalMs = 0;
    let approvalTimeCount = 0;
    let totalHeadcount = 0;
    let approvedHeadcount = 0;
    let filledPositions = 0;
    let totalBudget = 0;

    all.forEach((r) => {
      const dept = r.department || 'Unassigned';
      byDepartment[dept] = (byDepartment[dept] || 0) + 1;

      const prio = r.priority || 'Medium';
      byPriority[prio] = (byPriority[prio] || 0) + 1;

      const month = (r.createdAt || '').slice(0, 7) || 'Unknown';
      byMonth[month] = (byMonth[month] || 0) + 1;

      const hc = Number(r.headcount) || 1;
      totalHeadcount += hc;
      filledPositions += Number(r.filledCount) || 0;
      totalBudget += Number(r.recruitmentBudget) || Number(r.hiringBudget) || 0;

      if (['Approved', 'Job Created', 'Published', 'Closed'].includes(r.status)) {
        approvedCount += 1;
        decidedCount += 1;
        approvedHeadcount += hc;
        if (r.approvedAt && r.createdAt) {
          totalApprovalMs += Math.max(0, new Date(r.approvedAt) - new Date(r.createdAt));
          approvalTimeCount += 1;
        }
      } else if (r.status === 'Rejected') {
        decidedCount += 1;
      }
    });

    res.json({
      analytics: {
        byDepartment: Object.entries(byDepartment).map(([name, count]) => ({ name, count })),
        byPriority: Object.entries(byPriority).map(([name, count]) => ({ name, count })),
        monthlyTrends: Object.entries(byMonth)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, count]) => ({ month, count })),
        approvalRate: decidedCount > 0 ? Math.round((approvedCount / decidedCount) * 100) : 0,
        avgApprovalHours: approvalTimeCount > 0 ? Math.round(totalApprovalMs / approvalTimeCount / 3600000) : 0,
        totalHeadcount,
        approvedHeadcount,
        filledPositions,
        remainingVacancies: Math.max(0, approvedHeadcount - filledPositions),
        totalBudget,
      },
    });
  });

  router.get('/requisitions/:id', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const item = db.jobRequisitions.find((r) => r.id === req.params.id && r.companyId === req.companyId);
    if (!item) return res.status(404).json({ error: 'Requisition not found.' });
    const linkedJob = item.jobId ? db.jobs.find((j) => j.id === item.jobId && j.companyId === req.companyId) : null;
    res.json({ requisition: item, linkedJob });
  });

  router.post(
    '/requisitions',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Hiring Manager']),
    (req, res) => {
      const body = req.body || {};
      if (!body.title || !body.department) {
        return res.status(400).json({ error: 'Job Title and Department are required.' });
      }
      const minSal = Number(body.minSalary) || 0;
      const maxSal = Number(body.maxSalary) || 0;
      if (minSal > 0 && maxSal > 0 && minSal > maxSal) {
        return res.status(400).json({ error: 'Minimum salary cannot exceed maximum salary.' });
      }

      const db = ensureCompanyCollections(readDb());
      const companyReqs = db.jobRequisitions.filter((r) => r.companyId === req.companyId);
      const reqCode = `REQ-${new Date().getFullYear()}-${String(companyReqs.length + 1).padStart(4, '0')}`;
      const isDraft = body.action === 'draft' || body.status === 'Draft';
      const initialStatus = isDraft ? 'Draft' : 'Pending Approval';
      const now = new Date().toISOString();

      const desc = body.description && typeof body.description === 'object'
        ? {
            overview: sanitizeRichText(body.description.overview),
            responsibilities: sanitizeRichText(body.description.responsibilities),
            requiredSkillsText: sanitizeRichText(body.description.requiredSkillsText),
            preferredSkillsText: sanitizeRichText(body.description.preferredSkillsText),
            educationRequirements: sanitizeRichText(body.description.educationRequirements),
            experienceRequirements: sanitizeRichText(body.description.experienceRequirements),
            benefits: sanitizeRichText(body.description.benefits),
            additionalInfo: sanitizeRichText(body.description.additionalInfo),
          }
        : { overview: sanitizeRichText(body.description || '') };

      const reqItem = {
        id: `req-${crypto.randomUUID()}`,
        reqCode,
        companyId: req.companyId,
        createdBy: req.companyUser?.email || 'System',
        createdByName: req.companyUser?.name || req.companyUser?.email || 'User',
        // Section A
        title: String(body.title).trim(),
        department: String(body.department).trim(),
        category: body.category || 'General',
        headcount: Math.max(1, Number(body.headcount) || 1),
        filledCount: 0,
        employmentType: body.employmentType || 'Full-time',
        priority: body.priority || 'Medium',
        positionType: body.positionType || 'New Position',
        replacementEmployee: body.replacementEmployee || '',
        hiringReason: body.hiringReason || '',
        // Section B
        country: body.country || '',
        state: body.state || '',
        city: body.city || '',
        officeBranch: body.officeBranch || '',
        workMode: body.workMode || 'Hybrid',
        workingDays: body.workingDays || 'Mon - Fri',
        shiftTiming: body.shiftTiming || 'Day Shift',
        workingHours: body.workingHours || '9:00 AM - 6:00 PM',
        travelRequirements: body.travelRequirements || 'None',
        // Section C
        minExperience: Number(body.minExperience) || 0,
        maxExperience: Number(body.maxExperience) || 0,
        minEducation: body.minEducation || '',
        preferredEducation: body.preferredEducation || '',
        requiredSkills: Array.isArray(body.requiredSkills) ? body.requiredSkills : [],
        preferredSkills: Array.isArray(body.preferredSkills) ? body.preferredSkills : [],
        certifications: body.certifications || '',
        languageRequirements: body.languageRequirements || '',
        additionalQualifications: body.additionalQualifications || '',
        // Section D
        minSalary: minSal,
        maxSalary: maxSal,
        currency: body.currency || 'USD',
        salaryPeriod: body.salaryPeriod || 'Annual',
        variablePay: body.variablePay || '',
        performanceBonus: body.performanceBonus || '',
        additionalBenefits: body.additionalBenefits || '',
        recruitmentBudget: Number(body.recruitmentBudget) || 0,
        negotiableSalary: Boolean(body.negotiableSalary),
        salaryBudget: minSal && maxSal ? `${body.currency || 'USD'} ${minSal.toLocaleString()} - ${maxSal.toLocaleString()}` : body.salaryBudget || 'Competitive',
        // Section E
        description: desc,
        // Section F
        hiringManager: body.hiringManager || '',
        assignedRecruiter: body.assignedRecruiter || '',
        interviewPanel: Array.isArray(body.interviewPanel) ? body.interviewPanel : [],
        expectedJoiningDate: body.expectedJoiningDate || '',
        targetCompletionDate: body.targetCompletionDate || '',
        interviewRounds: Number(body.interviewRounds) || 2,
        interviewType: body.interviewType || 'Technical + HR',
        recruitmentTimeline: body.recruitmentTimeline || '',
        hiringBudget: Number(body.hiringBudget) || 0,
        // Section G
        approver: body.approver || '',
        supportingDocuments: Array.isArray(body.supportingDocuments) ? body.supportingDocuments : [],
        // Status & History
        status: initialStatus,
        approvalHistory: [
          {
            id: `apr-${crypto.randomUUID()}`,
            action: isDraft ? 'Saved as Draft' : 'Submitted for Approval',
            actor: req.companyUser?.name || req.companyUser?.email || 'User',
            role: req.companyUser?.role || 'Member',
            comment: isDraft ? 'Draft created' : 'Requisition submitted for approval',
            timestamp: now,
          },
        ],
        activityLog: [
          {
            id: `act-${crypto.randomUUID()}`,
            event: isDraft ? 'Requisition created (Draft)' : 'Requisition created & submitted',
            actor: req.companyUser?.name || req.companyUser?.email || 'User',
            timestamp: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      db.jobRequisitions.push(reqItem);
      if (!isDraft) {
        addCompanyNotification(db, req.companyId, {
          title: `New Requisition Submitted: ${reqItem.reqCode}`,
          message: `${reqItem.title} (${reqItem.headcount} openings) in ${reqItem.department} is pending approval.`,
          type: 'info',
          link: '/company/requisitions',
        });
      }
      writeDb(db);
      emitCompanyEvent(req.companyId, 'company:requisitions_updated', { action: 'create', id: reqItem.id });
      res.status(201).json({ requisition: reqItem });
    }
  );

  router.put(
    '/requisitions/:id',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Hiring Manager']),
    (req, res) => {
      const db = ensureCompanyCollections(readDb());
      const item = db.jobRequisitions.find((r) => r.id === req.params.id && r.companyId === req.companyId);
      if (!item) return res.status(404).json({ error: 'Requisition not found.' });
      if (['Approved', 'Job Created', 'Published', 'Closed', 'Rejected'].includes(item.status)) {
        return res.status(403).json({ error: `Cannot edit requisition in ${item.status} status.` });
      }

      const body = req.body || {};
      const now = new Date().toISOString();
      Object.assign(item, {
        title: body.title ? String(body.title).trim() : item.title,
        department: body.department ? String(body.department).trim() : item.department,
        category: body.category ?? item.category,
        headcount: body.headcount ? Math.max(1, Number(body.headcount)) : item.headcount,
        employmentType: body.employmentType ?? item.employmentType,
        priority: body.priority ?? item.priority,
        positionType: body.positionType ?? item.positionType,
        replacementEmployee: body.replacementEmployee ?? item.replacementEmployee,
        hiringReason: body.hiringReason ?? item.hiringReason,
        country: body.country ?? item.country,
        state: body.state ?? item.state,
        city: body.city ?? item.city,
        officeBranch: body.officeBranch ?? item.officeBranch,
        workMode: body.workMode ?? item.workMode,
        workingDays: body.workingDays ?? item.workingDays,
        shiftTiming: body.shiftTiming ?? item.shiftTiming,
        workingHours: body.workingHours ?? item.workingHours,
        travelRequirements: body.travelRequirements ?? item.travelRequirements,
        minExperience: body.minExperience !== undefined ? Number(body.minExperience) : item.minExperience,
        maxExperience: body.maxExperience !== undefined ? Number(body.maxExperience) : item.maxExperience,
        minEducation: body.minEducation ?? item.minEducation,
        preferredEducation: body.preferredEducation ?? item.preferredEducation,
        requiredSkills: Array.isArray(body.requiredSkills) ? body.requiredSkills : item.requiredSkills,
        preferredSkills: Array.isArray(body.preferredSkills) ? body.preferredSkills : item.preferredSkills,
        certifications: body.certifications ?? item.certifications,
        languageRequirements: body.languageRequirements ?? item.languageRequirements,
        additionalQualifications: body.additionalQualifications ?? item.additionalQualifications,
        minSalary: body.minSalary !== undefined ? Number(body.minSalary) : item.minSalary,
        maxSalary: body.maxSalary !== undefined ? Number(body.maxSalary) : item.maxSalary,
        currency: body.currency ?? item.currency,
        salaryPeriod: body.salaryPeriod ?? item.salaryPeriod,
        variablePay: body.variablePay ?? item.variablePay,
        performanceBonus: body.performanceBonus ?? item.performanceBonus,
        additionalBenefits: body.additionalBenefits ?? item.additionalBenefits,
        recruitmentBudget: body.recruitmentBudget !== undefined ? Number(body.recruitmentBudget) : item.recruitmentBudget,
        negotiableSalary: body.negotiableSalary !== undefined ? Boolean(body.negotiableSalary) : item.negotiableSalary,
        hiringManager: body.hiringManager ?? item.hiringManager,
        assignedRecruiter: body.assignedRecruiter ?? item.assignedRecruiter,
        interviewPanel: Array.isArray(body.interviewPanel) ? body.interviewPanel : item.interviewPanel,
        expectedJoiningDate: body.expectedJoiningDate ?? item.expectedJoiningDate,
        targetCompletionDate: body.targetCompletionDate ?? item.targetCompletionDate,
        interviewRounds: body.interviewRounds !== undefined ? Number(body.interviewRounds) : item.interviewRounds,
        interviewType: body.interviewType ?? item.interviewType,
        recruitmentTimeline: body.recruitmentTimeline ?? item.recruitmentTimeline,
        hiringBudget: body.hiringBudget !== undefined ? Number(body.hiringBudget) : item.hiringBudget,
        approver: body.approver ?? item.approver,
        updatedAt: now,
      });

      if (body.action === 'submit' && ['Draft', 'Changes Requested'].includes(item.status)) {
        item.status = 'Pending Approval';
        item.approvalHistory ||= [];
        item.approvalHistory.push({
          id: `apr-${crypto.randomUUID()}`,
          action: 'Resubmitted for Approval',
          actor: req.companyUser?.name || req.companyUser?.email || 'User',
          role: req.companyUser?.role || 'Member',
          comment: 'Updated and submitted for approval',
          timestamp: now,
        });
      }

      item.activityLog ||= [];
      item.activityLog.push({
        id: `act-${crypto.randomUUID()}`,
        event: 'Requisition updated',
        actor: req.companyUser?.name || req.companyUser?.email || 'User',
        timestamp: now,
      });

      writeDb(db);
      res.json({ requisition: item });
    }
  );

  router.post(
    '/requisitions/:id/duplicate',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Hiring Manager']),
    (req, res) => {
      const db = ensureCompanyCollections(readDb());
      const source = db.jobRequisitions.find((r) => r.id === req.params.id && r.companyId === req.companyId);
      if (!source) return res.status(404).json({ error: 'Requisition not found.' });

      const companyReqs = db.jobRequisitions.filter((r) => r.companyId === req.companyId);
      const reqCode = `REQ-${new Date().getFullYear()}-${String(companyReqs.length + 1).padStart(4, '0')}`;
      const now = new Date().toISOString();

      const copy = {
        ...JSON.parse(JSON.stringify(source)),
        id: `req-${crypto.randomUUID()}`,
        reqCode,
        title: `${source.title} (Copy)`,
        status: 'Draft',
        jobId: null,
        filledCount: 0,
        approvedAt: null,
        approvalHistory: [
          {
            id: `apr-${crypto.randomUUID()}`,
            action: 'Duplicated as Draft',
            actor: req.companyUser?.name || req.companyUser?.email || 'User',
            role: req.companyUser?.role || 'Member',
            comment: `Duplicated from ${source.reqCode || source.id}`,
            timestamp: now,
          },
        ],
        activityLog: [
          {
            id: `act-${crypto.randomUUID()}`,
            event: `Duplicated from ${source.reqCode || source.id}`,
            actor: req.companyUser?.name || req.companyUser?.email || 'User',
            timestamp: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      db.jobRequisitions.push(copy);
      writeDb(db);
      res.status(201).json({ requisition: copy });
    }
  );

  router.post('/requisitions/:id/status', requireCompanyAuth, (req, res) => {
    const { status, comment } = req.body || {};
    const db = ensureCompanyCollections(readDb());
    const item = db.jobRequisitions.find((r) => r.id === req.params.id && r.companyId === req.companyId);
    if (!item) return res.status(404).json({ error: 'Requisition not found.' });

    const role = req.companyUser?.role || '';
    const isApprover = ['Company Owner', 'Company Admin', 'HR Manager'].includes(role);
    const isCreatorOrMgr = ['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Hiring Manager'].includes(role);

    if (['Approved', 'Rejected', 'Changes Requested', 'Under Review'].includes(status) && !isApprover) {
      return res.status(403).json({ error: 'You are not authorized to make approval decisions.' });
    }
    if (!isCreatorOrMgr) {
      return res.status(403).json({ error: 'Insufficient permissions.' });
    }
    if (['Rejected', 'Changes Requested'].includes(status) && (!comment || !String(comment).trim())) {
      return res.status(400).json({ error: `A comment/reason is required when setting status to ${status}.` });
    }

    const now = new Date().toISOString();
    item.status = status;
    item.updatedAt = now;
    if (status === 'Approved') {
      item.approvedAt = now;
      item.approvedBy = req.companyUser?.name || req.companyUser?.email || 'Approver';
    }

    item.approvalHistory ||= [];
    item.approvalHistory.push({
      id: `apr-${crypto.randomUUID()}`,
      action: status,
      actor: req.companyUser?.name || req.companyUser?.email || 'User',
      role,
      comment: comment || `Status changed to ${status}`,
      timestamp: now,
    });

    item.activityLog ||= [];
    item.activityLog.push({
      id: `act-${crypto.randomUUID()}`,
      event: `Status changed to ${status}`,
      actor: req.companyUser?.name || req.companyUser?.email || 'User',
      timestamp: now,
    });

    addCompanyNotification(db, req.companyId, {
      title: `Requisition ${status}: ${item.reqCode || item.id}`,
      message: `${item.title} was marked as ${status}${comment ? ` — "${comment}"` : ''}.`,
      type: status === 'Approved' ? 'success' : status === 'Rejected' ? 'error' : 'warning',
      link: '/company/requisitions',
    });

    writeDb(db);
    emitCompanyEvent(req.companyId, 'company:requisitions_updated', { action: 'status', id: item.id, status });
    res.json({ requisition: item });
  });

  router.delete(
    '/requisitions/:id',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Hiring Manager']),
    (req, res) => {
      const db = ensureCompanyCollections(readDb());
      const idx = db.jobRequisitions.findIndex((r) => r.id === req.params.id && r.companyId === req.companyId);
      if (idx === -1) return res.status(404).json({ error: 'Requisition not found.' });
      if (db.jobRequisitions[idx].status !== 'Draft') {
        return res.status(403).json({ error: 'Only Draft requisitions can be deleted.' });
      }
      db.jobRequisitions.splice(idx, 1);
      writeDb(db);
      res.json({ ok: true });
    }
  );

  router.post(
    '/requisitions/:id/convert-to-job',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']),
    (req, res) => {
      const db = ensureCompanyCollections(readDb());
      const item = db.jobRequisitions.find((r) => r.id === req.params.id && r.companyId === req.companyId);
      if (!item) return res.status(404).json({ error: 'Requisition not found.' });
      if (item.status !== 'Approved') {
        return res.status(400).json({ error: 'Only Approved requisitions can be converted to a job posting.' });
      }
      if (item.jobId) {
        return res.status(400).json({ error: 'A job posting has already been created from this requisition.' });
      }

      const company = db.companies.find((c) => c.id === req.companyId);
      const now = new Date().toISOString();
      const jobId = `job-${crypto.randomUUID()}`;
      const locationStr = [item.city, item.state, item.country].filter(Boolean).join(', ') || item.officeBranch || 'Remote';
      const descText =
        typeof item.description === 'object'
          ? [item.description.overview, item.description.responsibilities].filter(Boolean).join('\n\n')
          : item.description || `${item.title} in ${item.department}`;

      const job = {
        id: jobId,
        companyId: req.companyId,
        requisitionId: item.id,
        reqCode: item.reqCode,
        companyName: company?.name || 'Company',
        title: item.title,
        location: locationStr,
        workMode: item.workMode || 'Hybrid',
        employmentType: item.employmentType || 'Full-time',
        experience: `${item.minExperience || 0}-${item.maxExperience || 5} yrs`,
        salary: item.salaryBudget || 'Competitive',
        skills: item.requiredSkills || [],
        description: descText,
        status: 'Draft',
        createdAt: now,
      };

      db.jobs.push(job);
      item.jobId = jobId;
      item.status = 'Job Created';
      item.updatedAt = now;
      item.activityLog ||= [];
      item.activityLog.push({
        id: `act-${crypto.randomUUID()}`,
        event: `Converted to Job Posting (${jobId})`,
        actor: req.companyUser?.name || req.companyUser?.email || 'Recruiter',
        timestamp: now,
      });

      addCompanyNotification(db, req.companyId, {
        title: `Job Created from ${item.reqCode || item.id}`,
        message: `${item.title} is now ready in Job Management.`,
        type: 'success',
        link: '/company/jobs',
      });

      writeDb(db);
      res.status(201).json({ job, requisition: item });
    }
  );

  // 10. JOB MANAGEMENT
  router.get('/jobs', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const companyJobs = db.jobs.filter((j) => j.companyId === req.companyId);
    const apps = db.applications || [];
    const interviews = db.interviews || [];
    const offers = db.offers || [];

    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    const enriched = companyJobs.map((j) => {
      const jobApps = apps.filter((a) => a.jobId === j.id);
      const jobInterviews = interviews.filter((i) => i.jobId === j.id);
      const jobOffers = offers.filter((o) => o.jobId === j.id);
      const deadlineMs = j.applicationDeadline ? new Date(j.applicationDeadline).getTime() : null;
      const isExpiringSoon = Boolean(
        deadlineMs && deadlineMs > now && deadlineMs - now <= sevenDaysMs && j.status === 'Active'
      );

      return {
        ...j,
        totalApplications: jobApps.length,
        newApplications: jobApps.filter((a) => !a.status || a.status === 'Applied' || a.status === 'New').length,
        shortlistedCount: jobApps.filter((a) => a.status === 'Shortlisted').length,
        interviewCount: jobInterviews.length,
        offerCount: jobOffers.length,
        hiredCount: jobApps.filter((a) => a.status === 'Hired').length,
        isExpiringSoon,
      };
    });

    const stats = {
      totalJobs: enriched.length,
      activeJobs: enriched.filter((j) => j.status === 'Active').length,
      draftJobs: enriched.filter((j) => j.status === 'Draft').length,
      closedJobs: enriched.filter((j) => ['Closed', 'Archived', 'Expired'].includes(j.status)).length,
      totalApplications: enriched.reduce((acc, j) => acc + j.totalApplications, 0),
      expiringSoon: enriched.filter((j) => j.isExpiringSoon).length,
    };

    const { search, status, department, category, employmentType, workMode, experienceLevel, sortBy = 'newest' } = req.query;
    let filtered = [...enriched];

    if (search) {
      const q = String(search).toLowerCase();
      filtered = filtered.filter(
        (j) =>
          (j.title || '').toLowerCase().includes(q) ||
          (j.jobCode || j.id || '').toLowerCase().includes(q) ||
          (j.department || '').toLowerCase().includes(q) ||
          (j.location || '').toLowerCase().includes(q)
      );
    }
    if (status && status !== 'All') filtered = filtered.filter((j) => j.status === status);
    if (department && department !== 'All') filtered = filtered.filter((j) => j.department === department);
    if (category && category !== 'All') filtered = filtered.filter((j) => j.category === category);
    if (employmentType && employmentType !== 'All') filtered = filtered.filter((j) => j.employmentType === employmentType);
    if (workMode && workMode !== 'All') filtered = filtered.filter((j) => j.workMode === workMode);
    if (experienceLevel && experienceLevel !== 'All') filtered = filtered.filter((j) => j.experienceLevel === experienceLevel);

    if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.createdAt || a.postedAt || 0) - new Date(b.createdAt || b.postedAt || 0));
    } else if (sortBy === 'mostApplications') {
      filtered.sort((a, b) => b.totalApplications - a.totalApplications);
    } else if (sortBy === 'leastApplications') {
      filtered.sort((a, b) => a.totalApplications - b.totalApplications);
    } else if (sortBy === 'expiringSoon') {
      filtered.sort((a, b) => new Date(a.applicationDeadline || '2099-12-31') - new Date(b.applicationDeadline || '2099-12-31'));
    } else if (sortBy === 'alphabetical') {
      filtered.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else {
      filtered.reverse();
    }

    res.json({ jobs: filtered, stats });
  });

  router.post('/jobs', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']), (req, res) => {
    const body = req.body || {};
    const { title, description } = body;
    if (!title || !description) return res.status(400).json({ error: 'Job title and description are required.' });

    const minSal = Number(body.minSalary) || 0;
    const maxSal = Number(body.maxSalary) || 0;
    if (minSal > 0 && maxSal > 0 && minSal > maxSal) {
      return res.status(400).json({ error: 'Minimum salary cannot exceed maximum salary.' });
    }

    const db = ensureCompanyCollections(readDb());
    const company = db.companies.find((c) => c.id === req.companyId);
    const companyJobs = db.jobs.filter((j) => j.companyId === req.companyId);
    const jobCode = `JOB-${new Date().getFullYear()}-${String(companyJobs.length + 1).padStart(4, '0')}`;
    const now = new Date().toISOString();

    const locationStr = body.location || [body.city, body.state, body.country].filter(Boolean).join(', ') || company?.location || 'India';
    const salaryStr = body.salary || (minSal && maxSal ? `${body.currency || 'USD'} ${minSal.toLocaleString()} - ${maxSal.toLocaleString()}` : 'Competitive');
    const expStr = body.experience || `${body.minExperience ?? 1}-${body.maxExperience ?? 3} years`;

    const job = {
      id: `job-${crypto.randomUUID()}`,
      jobCode,
      companyId: req.companyId,
      company: company?.name || 'Company',
      title: String(title).trim(),
      department: body.department || 'General',
      category: body.category || 'Software & IT',
      employmentType: body.employmentType || 'Full-time',
      vacancies: Math.max(1, Number(body.vacancies) || 1),
      recruiterAssigned: body.recruiterAssigned || req.companyUser?.name || req.companyUser?.email || '',
      country: body.country || '',
      state: body.state || '',
      city: body.city || '',
      location: locationStr,
      workMode: body.workMode || 'Hybrid',
      officeLocation: body.officeLocation || '',
      travelRequirements: body.travelRequirements || 'None',
      experienceLevel: body.experienceLevel || 'Mid-Level',
      minExperience: Number(body.minExperience) || 0,
      maxExperience: Number(body.maxExperience) || 0,
      experience: expStr,
      educationQualification: body.educationQualification || '',
      requiredDegree: body.requiredDegree || '',
      requiredCertifications: body.requiredCertifications || '',
      industryExperience: body.industryExperience || '',
      salaryType: body.salaryType || 'Annual',
      minSalary: minSal,
      maxSalary: maxSal,
      currency: body.currency || 'USD',
      salaryNegotiable: Boolean(body.salaryNegotiable),
      additionalCompensation: body.additionalCompensation || '',
      bonusIncentives: body.bonusIncentives || '',
      salary: salaryStr,
      skills: Array.isArray(body.skills) ? body.skills : String(body.skills || '').split(',').map((s) => s.trim()).filter(Boolean),
      preferredSkills: Array.isArray(body.preferredSkills) ? body.preferredSkills : [],
      softSkills: Array.isArray(body.softSkills) ? body.softSkills : [],
      toolsTech: Array.isArray(body.toolsTech) ? body.toolsTech : [],
      mandatoryQualifications: body.mandatoryQualifications || '',
      additionalRequirements: body.additionalRequirements || '',
      overview: body.overview || '',
      description: sanitizeRichText(description),
      responsibilities: sanitizeRichText(body.responsibilities || ''),
      requiredQualifications: sanitizeRichText(body.requiredQualifications || ''),
      preferredQualifications: sanitizeRichText(body.preferredQualifications || ''),
      benefits: sanitizeRichText(body.benefits || ''),
      additionalInfo: sanitizeRichText(body.additionalInfo || ''),
      applicationDeadline: body.applicationDeadline || '',
      publicationDate: body.publicationDate || now.slice(0, 10),
      visibility: body.visibility || 'Public',
      submissionMethod: body.submissionMethod || 'JobNest Portal',
      screeningQuestions: Array.isArray(body.screeningQuestions) ? body.screeningQuestions : [],
      requireResume: body.requireResume !== false,
      autoExpire: Boolean(body.autoExpire),
      status: body.status || 'Active',
      postedAt: now.slice(0, 10),
      createdAt: now,
      updatedAt: now,
      views: 0,
      activityLog: [
        {
          id: `jact-${crypto.randomUUID()}`,
          event: `Job ${body.status === 'Draft' ? 'saved as Draft' : 'published'}`,
          actor: req.companyUser?.name || req.companyUser?.email || 'User',
          timestamp: now,
        },
      ],
    };
    db.jobs.push(job);
    logAudit(db, req.companyId, req.companyUserId, 'JOB_CREATED', job.title);
    writeDb(db);
    res.status(201).json({ job });
  });

  router.put('/jobs/:id', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const job = db.jobs.find((j) => j.id === req.params.id && j.companyId === req.companyId);
    if (!job) return res.status(404).json({ error: 'Job not found.' });

    const body = req.body || {};
    const now = new Date().toISOString();
    Object.assign(job, {
      ...body,
      id: job.id,
      companyId: job.companyId,
      title: body.title ? String(body.title).trim() : job.title,
      description: body.description ? sanitizeRichText(body.description) : job.description,
      updatedAt: now,
    });
    job.activityLog ||= [];
    job.activityLog.push({
      id: `jact-${crypto.randomUUID()}`,
      event: 'Job updated',
      actor: req.companyUser?.name || req.companyUser?.email || 'User',
      timestamp: now,
    });
    logAudit(db, req.companyId, req.companyUserId, 'JOB_UPDATED', job.title);
    writeDb(db);
    res.json({ job });
  });

  router.post('/jobs/:id/duplicate', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const source = db.jobs.find((j) => j.id === req.params.id && j.companyId === req.companyId);
    if (!source) return res.status(404).json({ error: 'Job not found.' });

    const companyJobs = db.jobs.filter((j) => j.companyId === req.companyId);
    const jobCode = `JOB-${new Date().getFullYear()}-${String(companyJobs.length + 1).padStart(4, '0')}`;
    const now = new Date().toISOString();

    const copy = {
      ...JSON.parse(JSON.stringify(source)),
      id: `job-${crypto.randomUUID()}`,
      jobCode,
      title: `${source.title} (Copy)`,
      status: 'Draft',
      views: 0,
      createdAt: now,
      updatedAt: now,
      activityLog: [
        {
          id: `jact-${crypto.randomUUID()}`,
          event: `Duplicated from ${source.jobCode || source.id}`,
          actor: req.companyUser?.name || req.companyUser?.email || 'User',
          timestamp: now,
        },
      ],
    };
    db.jobs.push(copy);
    writeDb(db);
    res.status(201).json({ job: copy });
  });

  router.post('/jobs/:id/status', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const job = db.jobs.find((j) => j.id === req.params.id && j.companyId === req.companyId);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    const nextStatus = req.body.status || 'Closed';
    const now = new Date().toISOString();
    job.status = nextStatus;
    job.updatedAt = now;
    job.activityLog ||= [];
    job.activityLog.push({
      id: `jact-${crypto.randomUUID()}`,
      event: `Status changed to ${nextStatus}`,
      actor: req.companyUser?.name || req.companyUser?.email || 'User',
      timestamp: now,
    });
    logAudit(db, req.companyId, req.companyUserId, 'JOB_STATUS_CHANGED', `${job.title} -> ${nextStatus}`);
    writeDb(db);
    res.json({ job });
  });

  router.post('/jobs/bulk-status', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager']), (req, res) => {
    const { ids, status } = req.body || {};
    if (!Array.isArray(ids) || !status) return res.status(400).json({ error: 'Job IDs and status are required.' });
    const db = ensureCompanyCollections(readDb());
    const now = new Date().toISOString();
    let updated = 0;
    db.jobs.forEach((j) => {
      if (j.companyId === req.companyId && ids.includes(j.id)) {
        j.status = status;
        j.updatedAt = now;
        updated += 1;
      }
    });
    writeDb(db);
    res.json({ updated });
  });

  router.delete('/jobs/:id', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const idx = db.jobs.findIndex((j) => j.id === req.params.id && j.companyId === req.companyId);
    if (idx === -1) return res.status(404).json({ error: 'Job not found.' });
    db.jobs.splice(idx, 1);
    writeDb(db);
    res.json({ ok: true });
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
