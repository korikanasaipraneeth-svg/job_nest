import express from 'express';
import crypto from 'crypto';
import { sendTeamInvitationEmail, isSmtpConfigured } from './utils/mailer.js';
import {
  buildCandidateSearchText,
  computeJdMatch,
  getCandidateTimestamps,
  maskEmail,
  maskPhone,
  matchesBooleanQuery,
} from './utils/sourcingMatcher.js';
import { analyzePostNLP } from './ml/nlpEngine.js';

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

  // 3B. GOOGLE SIGN-IN FOR EMPLOYERS (Requires GOOGLE_CLIENT_ID env var)
  router.post('/google-auth', rateLimit(20, 60000), async (req, res) => {
    const { credential } = req.body || {};
    const googleClientId = process.env.GOOGLE_CLIENT_ID || '';
    if (!googleClientId) {
      return res.status(503).json({
        error: 'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID to your server .env file.',
      });
    }
    if (!credential) {
      return res.status(400).json({ error: 'Google credential token is required.' });
    }
    try {
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
      );
      const payload = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok || !payload.email) {
        return res.status(401).json({ error: 'Invalid or expired Google token.' });
      }
      if (payload.aud !== googleClientId) {
        return res.status(401).json({ error: 'Google token audience mismatch.' });
      }
      if (String(payload.email_verified) !== 'true') {
        return res.status(403).json({ error: 'Your Google email address is not verified.' });
      }

      const email = String(payload.email).trim().toLowerCase();
      const db = ensureCompanyCollections(readDb());
      let user = db.companyUsers.find((u) => u.email === email);
      let company = user ? db.companies.find((c) => c.id === user.companyId) : null;

      if (!user) {
        const companyId = `comp-${crypto.randomUUID()}`;
        const userId = `cu-${crypto.randomUUID()}`;
        const domain = email.split('@')[1] || '';
        const derivedName =
          domain && !['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'].includes(domain)
            ? domain.split('.')[0].replace(/[-_]/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())
            : `${payload.name || 'My'} Company`;

        company = {
          id: companyId,
          name: derivedName,
          officialEmail: email,
          industry: 'IT Services & Consulting',
          companySize: '1-50 employees',
          country: 'India',
          verificationStatus: 'Pending',
          setupCompleted: false,
          subscription: { plan: 'Starter', credits: 10 },
          createdAt: new Date().toISOString(),
        };
        user = {
          id: userId,
          companyId,
          name: payload.name || email.split('@')[0],
          email,
          passwordHash: '',
          authProvider: 'google',
          avatarUrl: payload.picture || '',
          role: 'Company Owner',
          status: 'Active',
          emailVerified: true,
          createdAt: new Date().toISOString(),
        };
        db.companies.push(company);
        db.companyUsers.push(user);
        writeDb(db);
      } else {
        if (user.status !== 'Active') {
          return res.status(403).json({ error: 'Your team account has been deactivated.' });
        }
        if (!company) return res.status(404).json({ error: 'Associated company not found.' });
        if (company.verificationStatus === 'Suspended') {
          return res.status(403).json({ error: 'This company account is currently suspended.' });
        }
        if (!user.emailVerified) {
          user.emailVerified = true;
          writeDb(db);
        }
      }

      const token = signToken({ id: user.id, companyId: company.id, role: user.role, scope: 'company' });
      res.json({ token, user: sanitizeUser(user), company });
    } catch (err) {
      console.error('Company Google auth error:', err);
      res.status(502).json({ error: 'Could not verify Google sign-in right now.' });
    }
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

    const allowed = [
      'name', 'phone', 'website', 'industry', 'size', 'location', 'description',
      'logoUrl', 'bannerUrl', 'foundedYear', 'companyType', 'tagline', 'mission',
      'benefits', 'linkedinUrl', 'careersUrl', 'hrEmail', 'hrPhone', 'hiringLead',
      'setupCompleted', 'socialLinks',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) company[key] = req.body[key];
    }
    company.updatedAt = new Date().toISOString();
    // Synchronize company name to active jobs
    if (req.body.name) {
      (db.jobs || []).forEach((j) => {
        if (j.companyId === req.companyId) j.company = req.body.name;
      });
    }
    logAudit(db, req.companyId, req.companyUserId, 'PROFILE_UPDATED', 'Updated company profile');
    writeDb(db);
    emitCompanyEvent(req.companyId, 'company:dashboard_updated', { action: 'profile_updated' });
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
      recentApplications: companyApps.slice(-8).reverse(),
      upcomingInterviewsList: companyInterviews.filter((i) => ['Scheduled', 'Confirmed'].includes(i.status)).slice(-5).reverse(),
      funnel: [
        { stage: 'Applied', count: companyApps.length },
        { stage: 'Shortlisted', count: companyApps.filter((a) => a.status === 'Shortlisted').length },
        { stage: 'Interview', count: companyInterviews.length },
        { stage: 'Offered', count: companyOffers.length },
        { stage: 'Hired', count: companyApps.filter((a) => a.status === 'Hired').length || companyOffers.filter((o) => o.status === 'Accepted' || o.status === 'Joined').length },
      ],
      activeJobs: companyJobs.slice(0, 5),
      recentActivity: db.companyAuditLogs.filter((l) => l.companyId === req.companyId).slice(-8).reverse(),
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
      const status = j.status || 'Active';
      const jobApps = apps.filter((a) => a.jobId === j.id);
      const jobInterviews = interviews.filter((i) => i.jobId === j.id);
      const jobOffers = offers.filter((o) => o.jobId === j.id);
      const deadlineMs = j.applicationDeadline ? new Date(j.applicationDeadline).getTime() : null;
      const isExpiringSoon = Boolean(
        deadlineMs && deadlineMs > now && deadlineMs - now <= sevenDaysMs && status === 'Active'
      );

      return {
        ...j,
        status,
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
    const { range = 'all', fromDate, toDate, department = 'All', status = 'All', search = '' } = req.query;

    let jobs = db.jobs.filter((j) => j.companyId === req.companyId);
    if (department && department !== 'All') jobs = jobs.filter((j) => (j.department || 'General') === department);
    if (status && status !== 'All') jobs = jobs.filter((j) => (j.status || 'Active') === status);
    if (search) {
      const q = String(search).toLowerCase();
      jobs = jobs.filter((j) => (j.title || '').toLowerCase().includes(q) || (j.jobCode || '').toLowerCase().includes(q));
    }

    const jobIds = new Set(jobs.map((j) => j.id));
    let apps = (db.applications || []).filter((a) => jobIds.has(a.jobId));
    let interviews = (db.interviews || []).filter((i) => jobIds.has(i.jobId));
    let offers = (db.offers || []).filter((o) => jobIds.has(o.jobId));

    // Date range filter
    const now = new Date();
    let startMs = null;
    let endMs = now.getTime();
    if (range === 'today') {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      startMs = d.getTime();
    } else if (range === '7d') {
      startMs = now.getTime() - 7 * 86400000;
    } else if (range === '30d') {
      startMs = now.getTime() - 30 * 86400000;
    } else if (range === '90d') {
      startMs = now.getTime() - 90 * 86400000;
    } else if (range === 'year') {
      startMs = new Date(now.getFullYear(), 0, 1).getTime();
    } else if (range === 'custom' && fromDate) {
      startMs = new Date(fromDate).getTime();
      if (toDate) endMs = new Date(toDate + 'T23:59:59Z').getTime();
    }

    if (startMs !== null) {
      apps = apps.filter((a) => {
        const t = new Date(a.appliedAt || a.createdAt || 0).getTime();
        return t >= startMs && t <= endMs;
      });
      interviews = interviews.filter((i) => {
        const t = new Date(i.createdAt || i.scheduledAt || 0).getTime();
        return t >= startMs && t <= endMs;
      });
      offers = offers.filter((o) => {
        const t = new Date(o.createdAt || o.sentAt || 0).getTime();
        return t >= startMs && t <= endMs;
      });
    }

    const totalApps = apps.length;
    const newApps = apps.filter((a) => !a.status || a.status === 'Applied' || a.status === 'New').length;
    const screeningCount = apps.filter((a) => ['Screening', 'Resume Screening', 'Reviewed'].includes(a.status)).length;
    const shortlistedCount = apps.filter((a) => a.status === 'Shortlisted').length;
    const assessmentCount = apps.filter((a) => a.status === 'Assessment').length;
    const interviewCount = Math.max(interviews.length, apps.filter((a) => a.status === 'Interview').length);
    const selectedCount = apps.filter((a) => a.status === 'Selected').length;
    const offersCount = Math.max(offers.length, apps.filter((a) => ['Offer', 'Offer Released'].includes(a.status)).length);
    const hiredCount = apps.filter((a) => a.status === 'Hired').length;

    const totalViews = jobs.reduce((acc, j) => acc + (Number(j.views) || 0), 0);
    const conversionRate = totalViews > 0
      ? `${Math.round((totalApps / totalViews) * 100)}%`
      : jobs.length > 0 && totalApps > 0
        ? `${Math.min(100, Math.round((shortlistedCount / Math.max(1, totalApps)) * 100))}%`
        : '0%';

    // Average Time to Hire (days)
    let hireDaysTotal = 0;
    let hireDaysCount = 0;
    apps.filter((a) => a.status === 'Hired' && a.hiredAt && (a.appliedAt || a.createdAt)).forEach((a) => {
      const diff = (new Date(a.hiredAt) - new Date(a.appliedAt || a.createdAt)) / 86400000;
      if (diff >= 0) {
        hireDaysTotal += diff;
        hireDaysCount += 1;
      }
    });
    const avgTimeToHireDays = hireDaysCount > 0 ? Math.round(hireDaysTotal / hireDaysCount) : 0;

    // Application Trends by date
    const trendMap = {};
    apps.forEach((a) => {
      const d = (a.appliedAt || a.createdAt || '').slice(0, 10);
      if (d) trendMap[d] = (trendMap[d] || 0) + 1;
    });
    const applicationTrends = Object.entries(trendMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));

    // Recruitment Funnel
    const funnelStages = [
      { stage: 'Applications Received', count: totalApps },
      { stage: 'Resume Screening', count: screeningCount + shortlistedCount + assessmentCount + interviewCount + selectedCount + offersCount + hiredCount },
      { stage: 'Shortlisted', count: shortlistedCount + assessmentCount + interviewCount + selectedCount + offersCount + hiredCount },
      { stage: 'Assessment', count: assessmentCount + interviewCount + selectedCount + offersCount + hiredCount },
      { stage: 'Interview', count: interviewCount + selectedCount + offersCount + hiredCount },
      { stage: 'Selected', count: selectedCount + offersCount + hiredCount },
      { stage: 'Offer Released', count: offersCount + hiredCount },
      { stage: 'Hired', count: hiredCount },
    ].map((s) => ({
      ...s,
      pct: totalApps > 0 ? Math.round((s.count / totalApps) * 100) : 0,
    }));

    // Job-Wise Performance
    const jobPerformance = jobs.map((j) => {
      const jApps = apps.filter((a) => a.jobId === j.id);
      const jShort = jApps.filter((a) => a.status === 'Shortlisted').length;
      const jInt = interviews.filter((i) => i.jobId === j.id).length;
      const jOff = offers.filter((o) => o.jobId === j.id).length;
      const jHired = jApps.filter((a) => a.status === 'Hired').length;
      const views = Number(j.views) || 0;
      const conv = views > 0 ? `${Math.round((jApps.length / views) * 100)}%` : jApps.length > 0 ? `${Math.round((jShort / jApps.length) * 100)}%` : '0%';
      return {
        id: j.id,
        jobCode: j.jobCode || j.id.slice(0, 8),
        title: j.title,
        department: j.department || 'General',
        location: j.location || 'Remote',
        employmentType: j.employmentType || 'Full-time',
        applications: jApps.length,
        shortlisted: jShort,
        interviews: jInt,
        offers: jOff,
        hired: jHired,
        conversionRate: conv,
        status: j.status || 'Active',
        postedAt: j.postedAt || (j.createdAt || '').slice(0, 10),
      };
    });

    // Sources
    const sourceMap = {};
    apps.forEach((a) => {
      const src = a.source || 'JobNest Portal';
      sourceMap[src] = (sourceMap[src] || 0) + 1;
    });
    const sources = Object.entries(sourceMap).map(([name, count]) => ({ name, count }));

    // Department-Wise
    const deptMap = {};
    jobs.forEach((j) => {
      const d = j.department || 'General';
      if (!deptMap[d]) deptMap[d] = { department: d, openings: 0, applications: 0, shortlisted: 0, hired: 0 };
      deptMap[d].openings += Number(j.vacancies) || 1;
      const jApps = apps.filter((a) => a.jobId === j.id);
      deptMap[d].applications += jApps.length;
      deptMap[d].shortlisted += jApps.filter((a) => a.status === 'Shortlisted').length;
      deptMap[d].hired += jApps.filter((a) => a.status === 'Hired').length;
    });
    const departments = Object.values(deptMap);

    // Insights from real data
    const insights = [];
    if (jobPerformance.length > 0) {
      const topJob = [...jobPerformance].sort((a, b) => b.applications - a.applications)[0];
      if (topJob && topJob.applications > 0) {
        insights.push(`"${topJob.title}" has the highest application volume with ${topJob.applications} candidate(s).`);
      }
      const zeroAppJobs = jobPerformance.filter((j) => j.status === 'Active' && j.applications === 0);
      if (zeroAppJobs.length > 0) {
        insights.push(`${zeroAppJobs.length} active job(s) currently have 0 applications and may need promotion.`);
      }
    }
    if (departments.length > 0) {
      const topDept = [...departments].sort((a, b) => b.applications - a.applications)[0];
      if (topDept && topDept.applications > 0) {
        insights.push(`${topDept.department} is the most active department with ${topDept.applications} applications.`);
      }
    }

    // Recent Activity
    const recentActivity = [];
    apps.slice(-10).reverse().forEach((a) => {
      const job = jobs.find((j) => j.id === a.jobId);
      recentActivity.push({
        id: `act-app-${a.id}`,
        type: 'Application',
        description: `${a.candidateName || 'Candidate'} applied for ${job?.title || 'Job'}`,
        timestamp: a.appliedAt || a.createdAt || new Date().toISOString(),
      });
    });

    res.json({
      kpis: {
        totalJobs: jobs.length,
        activeJobs: jobs.filter((j) => j.status === 'Active').length,
        totalApplications: totalApps,
        newApplications: newApps,
        shortlisted: shortlistedCount,
        interviewsScheduled: interviewCount,
        offersReleased: offersCount,
        hiredCandidates: hiredCount,
        conversionRate,
        avgTimeToHireDays,
      },
      applicationTrends,
      funnel: funnelStages,
      jobPerformance,
      sources,
      departments,
      hiringPerformance: {
        avgTimeToHireDays,
        interviewToOfferRatio: interviewCount > 0 ? `${Math.round((offersCount / interviewCount) * 100)}%` : '0%',
        offerAcceptanceRate: offersCount > 0 ? `${Math.round((hiredCount / offersCount) * 100)}%` : '0%',
      },
      insights,
      recentActivity,
      lastUpdated: new Date().toISOString(),
    });
  });

  // 12. CANDIDATE MANAGEMENT
  router.get('/candidates', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    db.companyCandidates ||= [];
    db.companyCreditLedger ||= [];
    db.companyUnlockedCandidates ||= [];
    const company = db.companies.find((c) => c.id === req.companyId);
    const creditsBalance = Number(company?.subscription?.credits ?? 0);
    const unlockedSet = new Set(
      db.companyUnlockedCandidates
        .filter((u) => u.companyId === req.companyId)
        .map((u) => u.candidateId)
    );

    const companyJobs = db.jobs.filter((j) => j.companyId === req.companyId);
    const jobIds = new Set(companyJobs.map((j) => j.id));
    const companyApps = (db.applications || []).filter((a) => jobIds.has(a.jobId));

    const employerCandidates = db.companyCandidates
      .filter((c) => c.companyId === req.companyId)
      .map((c) => {
        const ts = getCandidateTimestamps(c);
        return {
          ...c,
          ...ts,
          lastActivity: ts.lastActiveAt,
          isUnlocked: true,
        };
      });

    const publicCandidates = (db.candidates || [])
      .filter((c) => c.profileVisibility !== 'Private')
      .map((c) => {
        const app = companyApps.find((a) => a.candidateId === c.id || a.email === c.email);
        const job = app ? companyJobs.find((j) => j.id === app.jobId) : null;
        const ts = getCandidateTimestamps({
          ...c,
          appliedDate: app?.appliedAt || app?.createdAt || '',
          lastActivity: app?.updatedAt || app?.appliedAt || c.updatedAt || c.createdAt || '',
        });
        // Applicants who already applied to this company or previously unlocked are unlocked
        const isUnlocked = Boolean(app) || unlockedSet.has(c.id);
        return {
          id: c.id,
          fullName: c.fullName,
          email: isUnlocked ? c.email || '' : maskEmail(c.email),
          phone: isUnlocked ? c.phone || '' : maskPhone(c.phone),
          location: c.location || 'India',
          currentDesignation: c.currentDesignation || 'Candidate',
          currentCompany: c.currentCompany || '',
          totalExperience: Number(c.totalExperience) || 0,
          noticePeriod: c.noticePeriod || '',
          expectedSalary: c.expectedSalary || '',
          skills: c.skills || [],
          appliedJob: job?.title || '',
          appliedDate: app?.appliedAt || app?.createdAt || '',
          status: app?.status || 'New',
          source: app?.source || 'JobNest Portal',
          resumeUrl: isUnlocked ? c.resumeUrl || app?.resumeUrl || '' : '',
          lastActivity: ts.lastActiveAt,
          registeredAt: ts.registeredAt,
          profileUpdatedAt: ts.profileUpdatedAt,
          lastActiveAt: ts.lastActiveAt,
          isDormant: ts.isDormant,
          isGlobal: true,
          isUnlocked,
        };
      });

    const merged = [...employerCandidates, ...publicCandidates];

    const stats = {
      total: merged.length,
      active: merged.filter((c) => !['Archived', 'Rejected'].includes(c.status) && !c.isDormant).length,
      new: merged.filter((c) => !c.status || c.status === 'New' || c.status === 'Applied').length,
      shortlisted: merged.filter((c) => c.status === 'Shortlisted').length,
      interview: merged.filter((c) => ['Interview Scheduled', 'Interview'].includes(c.status)).length,
      hired: merged.filter((c) => c.status === 'Hired').length,
      rejected: merged.filter((c) => c.status === 'Rejected').length,
      archived: merged.filter((c) => c.status === 'Archived').length,
      dormant: merged.filter((c) => c.isDormant).length,
    };

    const {
      search = '',
      jd = '',
      mustHaveSkills = '',
      niceToHaveSkills = '',
      noticePeriod = 'All',
      recencyDays = '',
      recencyField = 'lastActiveAt',
      includeInactive = 'false',
      status = 'All',
      location = 'All',
      skill = '',
      minExp = '',
      maxExp = '',
      source = 'All',
      sortBy = 'newest',
      page = 1,
      pageSize = 10,
    } = req.query;

    let filtered = [...merged];
    let jdInsights = null;

    if (String(includeInactive) !== 'true') {
      filtered = filtered.filter((c) => !c.isDormant);
    }

    if (search) {
      filtered = filtered.filter((c) => matchesBooleanQuery(buildCandidateSearchText(c), search));
    }

    if (jd && String(jd).trim()) {
      const nlp = analyzePostNLP(String(jd));
      jdInsights = {
        extractedSkills: nlp.skills || [],
        extractedLocations: nlp.locations || [],
        extractedExperience: nlp.experience || null,
      };
      filtered = filtered.map((c) => {
        const match = computeJdMatch(c, jd);
        return {
          ...c,
          matchScore: match.score,
          matchedSkills: match.matchedSkills,
          missingSkills: match.missingSkills,
        };
      });
    }

    if (mustHaveSkills) {
      const mustList = String(mustHaveSkills)
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (mustList.length) {
        filtered = filtered.filter((c) => {
          const text = buildCandidateSearchText(c);
          return mustList.every((sk) => text.includes(sk));
        });
      }
    }

    if (niceToHaveSkills) {
      const niceList = String(niceToHaveSkills)
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (niceList.length) {
        filtered = filtered.map((c) => {
          const text = buildCandidateSearchText(c);
          const niceMatches = niceList.filter((sk) => text.includes(sk)).length;
          return { ...c, niceToHaveMatches: niceMatches };
        });
      }
    }

    if (noticePeriod && noticePeriod !== 'All') {
      const np = String(noticePeriod).toLowerCase();
      filtered = filtered.filter((c) => String(c.noticePeriod || '').toLowerCase().includes(np));
    }

    if (recencyDays && Number(recencyDays) > 0) {
      const cutoffMs = Date.now() - Number(recencyDays) * 24 * 60 * 60 * 1000;
      const field = ['registeredAt', 'profileUpdatedAt', 'lastActiveAt'].includes(recencyField)
        ? recencyField
        : 'lastActiveAt';
      filtered = filtered.filter((c) => {
        const tsVal = c[field] || c.lastActivity || c.createdAt;
        if (!tsVal) return false;
        return new Date(tsVal).getTime() >= cutoffMs;
      });
    }

    if (status && status !== 'All') filtered = filtered.filter((c) => (c.status || 'New') === status);
    if (location && location !== 'All') {
      const locQ = String(location).toLowerCase();
      filtered = filtered.filter((c) => String(c.location || '').toLowerCase().includes(locQ));
    }
    if (skill) {
      const sq = String(skill).toLowerCase();
      filtered = filtered.filter((c) => (c.skills || []).some((s) => String(s).toLowerCase().includes(sq)));
    }
    if (minExp !== '') filtered = filtered.filter((c) => (Number(c.totalExperience) || 0) >= Number(minExp));
    if (maxExp !== '') filtered = filtered.filter((c) => (Number(c.totalExperience) || 0) <= Number(maxExp));
    if (source && source !== 'All') filtered = filtered.filter((c) => (c.source || 'JobNest Portal') === source);

    if (jd && String(jd).trim() && sortBy === 'newest') {
      filtered.sort((a, b) => {
        const diff = (Number(b.matchScore) || 0) - (Number(a.matchScore) || 0);
        if (diff !== 0) return diff;
        return (Number(b.niceToHaveMatches) || 0) - (Number(a.niceToHaveMatches) || 0);
      });
    } else if (sortBy === 'match') {
      filtered.sort((a, b) => {
        const diff = (Number(b.matchScore) || 0) - (Number(a.matchScore) || 0);
        if (diff !== 0) return diff;
        return (Number(b.niceToHaveMatches) || 0) - (Number(a.niceToHaveMatches) || 0);
      });
    } else if (sortBy === 'alphabetical') {
      filtered.sort((a, b) => (a.fullName || '').localeCompare(b.fullName || ''));
    } else if (sortBy === 'experience') {
      filtered.sort((a, b) => (Number(b.totalExperience) || 0) - (Number(a.totalExperience) || 0));
    } else if (sortBy === 'lastActivity') {
      filtered.sort((a, b) => new Date(b.lastActivity || 0) - new Date(a.lastActivity || 0));
    } else {
      filtered.sort((a, b) => {
        if (Boolean(a.isDormant) !== Boolean(b.isDormant)) return a.isDormant ? 1 : -1;
        const niceDiff = (Number(b.niceToHaveMatches) || 0) - (Number(a.niceToHaveMatches) || 0);
        if (niceDiff !== 0) return niceDiff;
        return new Date(b.createdAt || b.appliedDate || 0) - new Date(a.createdAt || a.appliedDate || 0);
      });
    }

    const p = Math.max(1, Number(page) || 1);
    const ps = Math.max(1, Math.min(100, Number(pageSize) || 10));
    const paged = filtered.slice((p - 1) * ps, p * ps);

    res.json({
      candidates: paged,
      total: filtered.length,
      stats,
      page: p,
      pageSize: ps,
      credits: creditsBalance,
      jdInsights,
    });
  });

  // Credit balance & ledger
  router.get('/credits', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    db.companyCreditLedger ||= [];
    const company = db.companies.find((c) => c.id === req.companyId);
    const ledger = db.companyCreditLedger
      .filter((entry) => entry.companyId === req.companyId)
      .slice(-50)
      .reverse();
    res.json({
      credits: Number(company?.subscription?.credits ?? 0),
      plan: company?.subscription?.plan || 'Starter',
      ledger,
    });
  });

  // Top up sourcing credits (Company Owner / Admin / HR Manager)
  router.post('/credits/topup', requireCompanyAuth, (req, res) => {
    const role = req.companyUser?.role || '';
    if (!['Company Owner', 'Company Admin', 'HR Manager'].includes(role)) {
      return res.status(403).json({ error: 'Only Company Owner, Admin, or HR Manager can add credits.' });
    }
    const amount = Math.floor(Number(req.body?.amount) || 0);
    if (amount < 1 || amount > 1000) {
      return res.status(400).json({ error: 'Credit top-up amount must be between 1 and 1000.' });
    }
    const db = ensureCompanyCollections(readDb());
    db.companyCreditLedger ||= [];
    db.companyAuditLogs ||= [];
    const company = db.companies.find((c) => c.id === req.companyId);
    if (!company) return res.status(404).json({ error: 'Company account not found.' });

    company.subscription ||= { plan: 'Starter', status: 'Active', credits: 0 };
    const prev = Number(company.subscription.credits ?? 0);
    company.subscription.credits = prev + amount;
    const now = new Date().toISOString();
    const entry = {
      id: `crd-${crypto.randomBytes(6).toString('hex')}`,
      companyId: req.companyId,
      type: 'CREDIT',
      amount,
      balanceAfter: company.subscription.credits,
      reason: String(req.body?.reason || `Credit pack top-up (+${amount} credits)`).slice(0, 120),
      actor: req.companyUser?.fullName || req.companyUser?.email || 'Admin',
      createdAt: now,
    };
    db.companyCreditLedger.push(entry);
    db.companyAuditLogs.push({
      id: `aud-${crypto.randomBytes(6).toString('hex')}`,
      companyId: req.companyId,
      action: 'CREDITS_TOPUP',
      details: `Added ${amount} sourcing credits (${prev} → ${company.subscription.credits})`,
      timestamp: now,
    });
    writeDb(db);

    res.json({
      credits: company.subscription.credits,
      entry,
    });
  });

  // Unlock a global candidate's contact details & resume (costs 1 credit, idempotent)
  router.post('/candidates/:id/unlock', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    db.companyCreditLedger ||= [];
    db.companyUnlockedCandidates ||= [];
    const candidateId = req.params.id;
    const company = db.companies.find((c) => c.id === req.companyId);
    if (!company) return res.status(404).json({ error: 'Company account not found.' });

    const candidate = (db.candidates || []).find((c) => c.id === candidateId);
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    const alreadyUnlocked = db.companyUnlockedCandidates.some(
      (u) => u.companyId === req.companyId && u.candidateId === candidateId
    );
    company.subscription ||= { plan: 'Starter', status: 'Active', credits: 10 };

    if (!alreadyUnlocked) {
      const currentCredits = Number(company.subscription.credits ?? 0);
      if (currentCredits < 1) {
        return res.status(402).json({
          error: 'Insufficient sourcing credits. Please upgrade or top up your plan to unlock contacts.',
          credits: currentCredits,
        });
      }
      company.subscription.credits = currentCredits - 1;
      const now = new Date().toISOString();
      db.companyUnlockedCandidates.push({
        id: `unl-${crypto.randomBytes(6).toString('hex')}`,
        companyId: req.companyId,
        candidateId,
        unlockedBy: req.companyUser?.fullName || req.companyUser?.email || 'Recruiter',
        unlockedAt: now,
      });
      db.companyCreditLedger.push({
        id: `crd-${crypto.randomBytes(6).toString('hex')}`,
        companyId: req.companyId,
        type: 'DEBIT',
        amount: -1,
        balanceAfter: company.subscription.credits,
        reason: `Unlocked contact: ${candidate.fullName}`,
        candidateId,
        actor: req.companyUser?.fullName || req.companyUser?.email || 'Recruiter',
        createdAt: now,
      });
      db.companyAuditLogs ||= [];
      db.companyAuditLogs.push({
        id: `aud-${crypto.randomBytes(6).toString('hex')}`,
        companyId: req.companyId,
        action: 'CANDIDATE_CONTACT_UNLOCKED',
        details: `Unlocked ${candidate.fullName} (1 credit used, ${company.subscription.credits} left)`,
        timestamp: now,
      });
      writeDb(db);
    }

    const ts = getCandidateTimestamps(candidate);
    res.json({
      credits: Number(company.subscription.credits ?? 0),
      alreadyUnlocked,
      candidate: {
        id: candidate.id,
        fullName: candidate.fullName,
        email: candidate.email || '',
        phone: candidate.phone || '',
        location: candidate.location || 'India',
        currentDesignation: candidate.currentDesignation || 'Candidate',
        totalExperience: Number(candidate.totalExperience) || 0,
        skills: candidate.skills || [],
        resumeUrl: candidate.resumeUrl || '',
        ...ts,
        lastActivity: ts.lastActiveAt,
        isGlobal: true,
        isUnlocked: true,
      },
    });
  });

  router.get('/candidates/monitoring', requireCompanyAuth, (req, res) => {
    const startMs = Date.now();
    const db = ensureCompanyCollections(readDb());
    db.companyCandidates ||= [];
    const companyCands = db.companyCandidates.filter((c) => c.companyId === req.companyId);
    const allCands = [...companyCands, ...(db.candidates || []).filter((c) => c.profileVisibility !== 'Private')];

    const emailCounts = {};
    let missingFields = 0;
    let invalidEmails = 0;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    allCands.forEach((c) => {
      if (!c.fullName || !c.email) missingFields += 1;
      if (c.email && !emailRegex.test(c.email)) invalidEmails += 1;
      if (c.email) {
        const em = c.email.toLowerCase();
        emailCounts[em] = (emailCounts[em] || 0) + 1;
      }
    });

    const duplicateEmails = Object.values(emailCounts).filter((cnt) => cnt > 1).length;
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const createdToday = companyCands.filter((c) => (c.createdAt || '').startsWith(todayPrefix)).length;
    const updatedToday = companyCands.filter((c) => (c.updatedAt || '').startsWith(todayPrefix)).length;
    const auditLogs = (db.companyAuditLogs || [])
      .filter((l) => l.companyId === req.companyId && String(l.action || '').startsWith('CANDIDATE'))
      .slice(-15)
      .reverse();

    res.json({
      health: {
        totalRecords: allCands.length,
        activeRecords: allCands.filter((c) => c.status !== 'Archived').length,
        archivedRecords: allCands.filter((c) => c.status === 'Archived').length,
        duplicateEmails,
        missingFields,
        invalidEmails,
      },
      activity: {
        createdToday,
        updatedToday,
      },
      system: {
        dbStatus: 'Connected',
        responseTimeMs: Math.max(1, Date.now() - startMs),
        lastChecked: new Date().toISOString(),
      },
      auditLogs,
    });
  });

  router.post(
    '/candidates',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']),
    (req, res) => {
      const body = req.body || {};
      if (!body.fullName || !body.email) {
        return res.status(400).json({ error: 'Full Name and Email are required.' });
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(String(body.email).trim())) {
        return res.status(400).json({ error: 'Please provide a valid email address.' });
      }

      const db = ensureCompanyCollections(readDb());
      db.companyCandidates ||= [];
      const emailLower = String(body.email).trim().toLowerCase();
      const duplicate = db.companyCandidates.find(
        (c) => c.companyId === req.companyId && (c.email || '').toLowerCase() === emailLower
      );
      if (duplicate) {
        return res.status(409).json({ error: 'A candidate with this email already exists in your database.' });
      }

      const now = new Date().toISOString();
      const candidate = {
        id: `cand-${crypto.randomUUID()}`,
        companyId: req.companyId,
        fullName: String(body.fullName).trim(),
        email: String(body.email).trim(),
        phone: body.phone || '',
        altPhone: body.altPhone || '',
        currentDesignation: body.currentDesignation || '',
        totalExperience: Number(body.totalExperience) || 0,
        relevantExperience: Number(body.relevantExperience) || 0,
        currentCompany: body.currentCompany || '',
        expectedSalary: body.expectedSalary || '',
        noticePeriod: body.noticePeriod || '',
        employmentType: body.employmentType || 'Full-time',
        country: body.country || '',
        state: body.state || '',
        city: body.city || '',
        location: body.location || [body.city, body.state, body.country].filter(Boolean).join(', ') || 'India',
        skills: Array.isArray(body.skills) ? body.skills : String(body.skills || '').split(',').map((s) => s.trim()).filter(Boolean),
        softSkills: Array.isArray(body.softSkills) ? body.softSkills : [],
        highestQualification: body.highestQualification || '',
        university: body.university || '',
        graduationYear: body.graduationYear || '',
        certifications: body.certifications || '',
        appliedJob: body.appliedJob || '',
        source: body.source || 'Direct Entry',
        assignedRecruiter: body.assignedRecruiter || req.companyUser?.name || req.companyUser?.email || '',
        status: body.status || 'New',
        notes: body.notes || '',
        linkedinUrl: body.linkedinUrl || '',
        githubUrl: body.githubUrl || '',
        portfolioUrl: body.portfolioUrl || '',
        createdAt: now,
        updatedAt: now,
        lastActivity: now,
        activityLog: [
          {
            id: `cact-${crypto.randomUUID()}`,
            event: 'Candidate created',
            actor: req.companyUser?.name || req.companyUser?.email || 'Recruiter',
            timestamp: now,
          },
        ],
      };

      db.companyCandidates.push(candidate);
      logAudit(db, req.companyId, req.companyUserId, 'CANDIDATE_CREATED', candidate.fullName);
      writeDb(db);
      res.status(201).json({ candidate });
    }
  );

  router.post(
    '/candidates/:id/status',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']),
    (req, res) => {
      const { status, note } = req.body || {};
      if (!status) return res.status(400).json({ error: 'Status is required.' });
      const db = ensureCompanyCollections(readDb());
      db.companyCandidates ||= [];
      const cand = db.companyCandidates.find((c) => c.id === req.params.id && c.companyId === req.companyId);
      if (!cand) return res.status(404).json({ error: 'Employer candidate record not found.' });

      const now = new Date().toISOString();
      cand.status = status;
      if (note) cand.notes = note;
      cand.updatedAt = now;
      cand.lastActivity = now;
      cand.activityLog ||= [];
      cand.activityLog.push({
        id: `cact-${crypto.randomUUID()}`,
        event: `Status changed to ${status}${note ? ` (${note})` : ''}`,
        actor: req.companyUser?.name || req.companyUser?.email || 'Recruiter',
        timestamp: now,
      });

      logAudit(db, req.companyId, req.companyUserId, 'CANDIDATE_STATUS_UPDATED', `${cand.fullName} -> ${status}`);
      writeDb(db);
      res.json({ candidate: cand });
    }
  );

  router.post(
    '/candidates/bulk-action',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']),
    (req, res) => {
      const { ids, action, value } = req.body || {};
      if (!Array.isArray(ids) || !action) return res.status(400).json({ error: 'IDs and action are required.' });
      const db = ensureCompanyCollections(readDb());
      db.companyCandidates ||= [];
      const now = new Date().toISOString();
      let count = 0;

      if (action === 'delete') {
        if (!['Company Owner', 'Company Admin', 'HR Manager'].includes(req.companyUser?.role)) {
          return res.status(403).json({ error: 'Insufficient permissions for bulk delete.' });
        }
        const before = db.companyCandidates.length;
        db.companyCandidates = db.companyCandidates.filter((c) => !(c.companyId === req.companyId && ids.includes(c.id)));
        count = before - db.companyCandidates.length;
      } else {
        db.companyCandidates.forEach((c) => {
          if (c.companyId === req.companyId && ids.includes(c.id)) {
            if (action === 'status' && value) c.status = value;
            if (action === 'archive') c.status = 'Archived';
            if (action === 'assign' && value) c.assignedRecruiter = value;
            c.updatedAt = now;
            c.lastActivity = now;
            count += 1;
          }
        });
      }

      logAudit(db, req.companyId, req.companyUserId, 'CANDIDATE_BULK_ACTION', `${action} (${count} records)`);
      writeDb(db);
      res.json({ updated: count });
    }
  );

  router.post(
    '/candidates/import',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']),
    (req, res) => {
      const { rows } = req.body || {};
      if (!Array.isArray(rows)) return res.status(400).json({ error: 'Rows array is required.' });
      const db = ensureCompanyCollections(readDb());
      db.companyCandidates ||= [];
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const now = new Date().toISOString();
      let imported = 0;
      let skipped = 0;
      const errors = [];

      rows.forEach((r, idx) => {
        if (!r.fullName || !r.email || !emailRegex.test(String(r.email).trim())) {
          skipped += 1;
          errors.push(`Row ${idx + 1}: Missing name or invalid email.`);
          return;
        }
        const em = String(r.email).trim().toLowerCase();
        if (db.companyCandidates.some((c) => c.companyId === req.companyId && (c.email || '').toLowerCase() === em)) {
          skipped += 1;
          errors.push(`Row ${idx + 1}: Duplicate email (${r.email}).`);
          return;
        }
        db.companyCandidates.push({
          id: `cand-${crypto.randomUUID()}`,
          companyId: req.companyId,
          fullName: String(r.fullName).trim(),
          email: String(r.email).trim(),
          phone: r.phone || '',
          currentDesignation: r.currentDesignation || 'Candidate',
          totalExperience: Number(r.totalExperience) || 0,
          location: r.location || 'India',
          skills: String(r.skills || '').split(';').map((s) => s.trim()).filter(Boolean),
          status: 'New',
          source: 'CSV Import',
          createdAt: now,
          updatedAt: now,
          lastActivity: now,
          activityLog: [{ id: `cact-${crypto.randomUUID()}`, event: 'Imported via CSV', actor: req.companyUser?.email || 'User', timestamp: now }],
        });
        imported += 1;
      });

      logAudit(db, req.companyId, req.companyUserId, 'CANDIDATE_IMPORT', `Imported ${imported}, Skipped ${skipped}`);
      writeDb(db);
      res.json({ imported, skipped, errors });
    }
  );

  // 13. APPLICATIONS & PIPELINE
  router.get('/applications', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const companyJobs = db.jobs.filter((j) => j.companyId === req.companyId);
    const jobMap = new Map(companyJobs.map((j) => [j.id, j]));
    const candMap = new Map((db.candidates || []).map((c) => [c.id, c]));

    const allApps = (db.applications || [])
      .filter((a) => jobMap.has(a.jobId))
      .map((a) => {
        const job = jobMap.get(a.jobId) || {};
        const cand = candMap.get(a.candidateId) || {};
        return {
          ...a,
          candidateName: a.candidateName || cand.fullName || 'Candidate',
          candidateEmail: a.email || cand.email || '',
          candidatePhone: a.phone || cand.phone || '',
          candidateLocation: cand.location || a.location || '',
          experience: cand.totalExperience ?? a.experience ?? 0,
          education: cand.highestQualification || a.education || '',
          skills: cand.skills || a.skills || [],
          resumeUrl: a.resumeUrl || cand.resumeUrl || '',
          department: job.department || 'General',
          jobTitle: a.jobTitle || job.title || 'Job',
          assignedRecruiter: a.assignedRecruiter || job.recruiterAssigned || '',
          screeningScore: a.screening?.score ?? null,
          lastUpdated: a.updatedAt || a.appliedAt || '',
        };
      })
      .reverse();

    const stats = {
      total: allApps.length,
      new: allApps.filter((a) => ['Applied', 'New'].includes(a.status)).length,
      screening: allApps.filter((a) => a.status === 'Screening').length,
      underReview: allApps.filter((a) => a.status === 'Under Review').length,
      shortlisted: allApps.filter((a) => a.status === 'Shortlisted').length,
      interview: allApps.filter((a) => ['Interview', 'Interview Scheduled', 'Interview Completed'].includes(a.status)).length,
      offers: allApps.filter((a) => ['Offer', 'Offer Released', 'Offer Accepted'].includes(a.status)).length,
      hired: allApps.filter((a) => a.status === 'Hired').length,
      rejected: allApps.filter((a) => a.status === 'Rejected').length,
    };

    const { search = '', status = 'All', jobId = 'All', department = 'All', recruiter = 'All', sortBy = 'newest' } = req.query;
    let filtered = [...allApps];

    if (search) {
      const q = String(search).toLowerCase();
      filtered = filtered.filter(
        (a) =>
          (a.candidateName || '').toLowerCase().includes(q) ||
          (a.candidateEmail || '').toLowerCase().includes(q) ||
          (a.jobTitle || '').toLowerCase().includes(q)
      );
    }
    if (status && status !== 'All') filtered = filtered.filter((a) => a.status === status);
    if (jobId && jobId !== 'All') filtered = filtered.filter((a) => a.jobId === jobId);
    if (department && department !== 'All') filtered = filtered.filter((a) => a.department === department);
    if (recruiter && recruiter !== 'All') filtered = filtered.filter((a) => a.assignedRecruiter === recruiter);

    if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.appliedAt || 0) - new Date(b.appliedAt || 0));
    } else if (sortBy === 'name') {
      filtered.sort((a, b) => (a.candidateName || '').localeCompare(b.candidateName || ''));
    } else if (sortBy === 'score') {
      filtered.sort((a, b) => (b.screeningScore ?? -1) - (a.screeningScore ?? -1));
    }

    res.json({ applications: filtered, stats });
  });

  router.post(
    '/applications/:id/screen',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter', 'Hiring Manager']),
    (req, res) => {
      const { rating, score, strengths, improvements, decision, notes } = req.body || {};
      const db = ensureCompanyCollections(readDb());
      const jobIds = new Set(db.jobs.filter((j) => j.companyId === req.companyId).map((j) => j.id));
      const appRec = db.applications.find((a) => a.id === req.params.id && jobIds.has(a.jobId));
      if (!appRec) return res.status(404).json({ error: 'Application not found.' });

      const now = new Date().toISOString();
      appRec.screening = {
        rating: Number(rating) || 0,
        score: score !== undefined && score !== '' ? Number(score) : null,
        strengths: strengths || '',
        improvements: improvements || '',
        decision: decision || 'Under Review',
        notes: notes || '',
        evaluatedBy: req.companyUser?.name || req.companyUser?.email || 'Recruiter',
        evaluatedAt: now,
      };
      appRec.updatedAt = now;
      appRec.timeline ||= [];
      appRec.timeline.push({
        stage: `Screened (${appRec.screening.decision})`,
        date: now,
        actor: appRec.screening.evaluatedBy,
        completed: true,
      });

      logAudit(db, req.companyId, req.companyUserId, 'APPLICATION_SCREENED', `${appRec.jobTitle} -> ${appRec.screening.decision}`);
      writeDb(db);
      res.json({ application: appRec });
    }
  );

  router.post(
    '/applications/:id/assign',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager']),
    (req, res) => {
      const { recruiter } = req.body || {};
      const db = ensureCompanyCollections(readDb());
      const jobIds = new Set(db.jobs.filter((j) => j.companyId === req.companyId).map((j) => j.id));
      const appRec = db.applications.find((a) => a.id === req.params.id && jobIds.has(a.jobId));
      if (!appRec) return res.status(404).json({ error: 'Application not found.' });

      const now = new Date().toISOString();
      appRec.assignedRecruiter = recruiter || '';
      appRec.updatedAt = now;
      appRec.timeline ||= [];
      appRec.timeline.push({
        stage: `Assigned to ${recruiter || 'Unassigned'}`,
        date: now,
        actor: req.companyUser?.name || req.companyUser?.email || 'Manager',
        completed: true,
      });
      writeDb(db);
      res.json({ application: appRec });
    }
  );

  router.post(
    '/applications/bulk-stage',
    requireCompanyAuth,
    requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']),
    (req, res) => {
      const { ids, status, recruiter } = req.body || {};
      if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: 'Application IDs are required.' });
      const db = ensureCompanyCollections(readDb());
      const jobIds = new Set(db.jobs.filter((j) => j.companyId === req.companyId).map((j) => j.id));
      const now = new Date().toISOString();
      let updated = 0;

      db.applications.forEach((a) => {
        if (jobIds.has(a.jobId) && ids.includes(a.id)) {
          if (status) {
            a.status = status;
            a.timeline ||= [];
            a.timeline.push({ stage: status, date: now, completed: true });
          }
          if (recruiter !== undefined) a.assignedRecruiter = recruiter;
          a.updatedAt = now;
          updated += 1;
        }
      });

      logAudit(db, req.companyId, req.companyUserId, 'APPLICATION_BULK_UPDATE', `Updated ${updated} applications`);
      writeDb(db);
      res.json({ updated });
    }
  );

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
    db.companyAssessments ||= [];
    const all = (db.interviews || []).filter((i) => i.companyId === req.companyId);
    const assessments = db.companyAssessments.filter((a) => a.companyId === req.companyId);

    const todayStr = new Date().toISOString().slice(0, 10);
    const stats = {
      total: all.length,
      scheduled: all.filter((i) => ['Scheduled', 'Confirmed'].includes(i.status)).length,
      today: all.filter((i) => (i.scheduledAt || '').startsWith(todayStr)).length,
      completed: all.filter((i) => i.status === 'Completed').length,
      pendingFeedback: all.filter((i) => i.status === 'Completed' && (!i.evaluations || i.evaluations.length === 0) && !i.feedback).length,
      cancelled: all.filter((i) => i.status === 'Cancelled').length,
      rescheduled: all.filter((i) => i.status === 'Rescheduled').length,
      awaitingDecision: all.filter((i) => i.status === 'Completed' && !i.recommendation).length,
    };

    const { search = '', status = 'All', round = 'All', interviewer = 'All', fromDate = '', toDate = '', sortBy = 'newest' } = req.query;
    let filtered = [...all];
    if (search) {
      const q = String(search).toLowerCase();
      filtered = filtered.filter(
        (i) =>
          (i.candidateName || '').toLowerCase().includes(q) ||
          (i.candidateEmail || '').toLowerCase().includes(q) ||
          (i.jobTitle || '').toLowerCase().includes(q)
      );
    }
    if (status && status !== 'All') filtered = filtered.filter((i) => i.status === status);
    if (round && round !== 'All') filtered = filtered.filter((i) => (i.round || 'Technical Round 1') === round);
    if (interviewer && interviewer !== 'All') filtered = filtered.filter((i) => i.interviewer === interviewer);
    if (fromDate) filtered = filtered.filter((i) => new Date(i.scheduledAt) >= new Date(fromDate));
    if (toDate) filtered = filtered.filter((i) => new Date(i.scheduledAt) <= new Date(toDate + 'T23:59:59Z'));

    if (sortBy === 'oldest') filtered.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
    else if (sortBy === 'name') filtered.sort((a, b) => (a.candidateName || '').localeCompare(b.candidateName || ''));
    else filtered.sort((a, b) => new Date(b.scheduledAt) - new Date(a.scheduledAt));

    res.json({ interviews: filtered, stats, assessments });
  });

  router.post('/interviews', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter', 'Hiring Manager']), (req, res) => {
    const body = req.body || {};
    const { candidateId, candidateName, candidateEmail, jobTitle, scheduledAt, endTime, timeZone, round, mode, meetingPlatform, meetingLink, location, instructions, interviewer, notes } = body;
    if (!candidateName || !jobTitle || !scheduledAt) {
      return res.status(400).json({ error: 'Candidate name, job title, and date/time are required.' });
    }
    const db = ensureCompanyCollections(readDb());

    // Conflict detection for same interviewer within 30 mins
    if (interviewer) {
      const targetMs = new Date(scheduledAt).getTime();
      const conflict = (db.interviews || []).find(
        (i) =>
          i.companyId === req.companyId &&
          i.interviewer === interviewer &&
          ['Scheduled', 'Confirmed', 'Rescheduled'].includes(i.status) &&
          Math.abs(new Date(i.scheduledAt).getTime() - targetMs) < 30 * 60 * 1000
      );
      if (conflict) {
        return res.status(409).json({ error: `Scheduling conflict: ${interviewer} already has an interview at ${new Date(conflict.scheduledAt).toLocaleString()}.` });
      }
    }

    const now = new Date().toISOString();
    const interview = {
      id: `int-${crypto.randomUUID()}`,
      companyId: req.companyId,
      candidateId: candidateId || null,
      candidateName: String(candidateName).trim(),
      candidateEmail: candidateEmail || '',
      jobTitle: String(jobTitle).trim(),
      round: round || 'Technical Round 1',
      scheduledAt,
      endTime: endTime || '',
      timeZone: timeZone || 'Asia/Kolkata',
      mode: mode || 'Online',
      meetingPlatform: meetingPlatform || 'Google Meet',
      meetingLink: meetingLink || '',
      location: location || '',
      instructions: instructions || '',
      interviewer: interviewer || '',
      notes: notes || '',
      status: 'Scheduled',
      evaluations: [],
      recommendation: '',
      feedback: '',
      createdAt: now,
      updatedAt: now,
    };
    db.interviews.push(interview);
    logAudit(db, req.companyId, req.companyUserId, 'INTERVIEW_SCHEDULED', `${interview.candidateName} for ${interview.jobTitle}`);
    pushCandidateNotification(
      db,
      candidateId,
      `Interview Scheduled: ${jobTitle}`,
      `Your ${interview.mode} (${interview.round}) interview is scheduled for ${new Date(scheduledAt).toLocaleString()}.`,
      'interview'
    );
    writeDb(db);
    if (io && candidateId) {
      io.to(`user:${candidateId}`).emit('interview_scheduled', interview);
    }
    res.status(201).json({ interview });
  });

  router.post('/interviews/:id/status', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter', 'Hiring Manager']), (req, res) => {
    const { status, scheduledAt } = req.body || {};
    const db = ensureCompanyCollections(readDb());
    const item = db.interviews.find((i) => i.id === req.params.id && i.companyId === req.companyId);
    if (!item) return res.status(404).json({ error: 'Interview not found.' });
    if (status) item.status = status;
    if (scheduledAt) item.scheduledAt = scheduledAt;
    item.updatedAt = new Date().toISOString();
    logAudit(db, req.companyId, req.companyUserId, 'INTERVIEW_UPDATED', `${item.candidateName} -> ${item.status}`);
    writeDb(db);
    res.json({ interview: item });
  });

  router.post('/interviews/:id/feedback', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter', 'Hiring Manager']), (req, res) => {
    const { technical, communication, problemSolving, overallRating, strengths, improvements, recommendation, comments } = req.body || {};
    const db = ensureCompanyCollections(readDb());
    const item = db.interviews.find((i) => i.id === req.params.id && i.companyId === req.companyId);
    if (!item) return res.status(404).json({ error: 'Interview not found.' });

    const now = new Date().toISOString();
    const evaluation = {
      id: `eval-${crypto.randomUUID()}`,
      technical: Number(technical) || 0,
      communication: Number(communication) || 0,
      problemSolving: Number(problemSolving) || 0,
      overallRating: Number(overallRating) || 0,
      strengths: strengths || '',
      improvements: improvements || '',
      recommendation: recommendation || 'Hold',
      comments: comments || '',
      submittedBy: req.companyUser?.name || req.companyUser?.email || 'Interviewer',
      submittedAt: now,
    };
    item.evaluations ||= [];
    item.evaluations.push(evaluation);
    item.recommendation = evaluation.recommendation;
    item.feedback = evaluation.comments;
    item.status = 'Completed';
    item.updatedAt = now;

    logAudit(db, req.companyId, req.companyUserId, 'INTERVIEW_FEEDBACK_SUBMITTED', `${item.candidateName} -> ${evaluation.recommendation}`);
    writeDb(db);
    res.json({ interview: item });
  });

  router.post('/assessments', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']), (req, res) => {
    const { title, category, jobTitle, duration, totalMarks, passingPct, instructions } = req.body || {};
    if (!title) return res.status(400).json({ error: 'Assessment title is required.' });
    const db = ensureCompanyCollections(readDb());
    db.companyAssessments ||= [];
    const assessment = {
      id: `asmt-${crypto.randomUUID()}`,
      companyId: req.companyId,
      title: String(title).trim(),
      category: category || 'Technical Assessment',
      jobTitle: jobTitle || 'General',
      duration: Number(duration) || 60,
      totalMarks: Number(totalMarks) || 100,
      passingPct: Number(passingPct) || 60,
      instructions: instructions || '',
      assignments: [],
      createdAt: new Date().toISOString(),
    };
    db.companyAssessments.push(assessment);
    logAudit(db, req.companyId, req.companyUserId, 'ASSESSMENT_CREATED', assessment.title);
    writeDb(db);
    res.status(201).json({ assessment });
  });

  router.post('/assessments/:id/assign', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter']), (req, res) => {
    const { candidateName, candidateEmail, dueDate } = req.body || {};
    if (!candidateName) return res.status(400).json({ error: 'Candidate name is required.' });
    const db = ensureCompanyCollections(readDb());
    db.companyAssessments ||= [];
    const asmt = db.companyAssessments.find((a) => a.id === req.params.id && a.companyId === req.companyId);
    if (!asmt) return res.status(404).json({ error: 'Assessment not found.' });

    asmt.assignments ||= [];
    asmt.assignments.push({
      id: `asgn-${crypto.randomUUID()}`,
      candidateName,
      candidateEmail: candidateEmail || '',
      dueDate: dueDate || '',
      status: 'Pending',
      obtainedMarks: null,
      assignedAt: new Date().toISOString(),
    });
    writeDb(db);
    res.json({ assessment: asmt });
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
    db.offerTemplates ||= [];
    const all = (db.offers || []).filter((o) => o.companyId === req.companyId);
    const templates = db.offerTemplates.filter((t) => t.companyId === req.companyId);

    const stats = {
      total: all.length,
      draft: all.filter((o) => o.status === 'Draft').length,
      pendingApproval: all.filter((o) => o.status === 'Pending Approval').length,
      sent: all.filter((o) => ['Sent', 'Viewed'].includes(o.status)).length,
      awaitingResponse: all.filter((o) => ['Sent', 'Viewed', 'Under Negotiation'].includes(o.status)).length,
      accepted: all.filter((o) => o.status === 'Accepted').length,
      rejected: all.filter((o) => o.status === 'Rejected').length,
      withdrawn: all.filter((o) => o.status === 'Withdrawn').length,
      expired: all.filter((o) => o.status === 'Expired').length,
      joined: all.filter((o) => o.status === 'Joined').length,
    };

    const { search = '', status = 'All', department = 'All', sortBy = 'newest' } = req.query;
    let filtered = [...all];
    if (search) {
      const q = String(search).toLowerCase();
      filtered = filtered.filter(
        (o) =>
          (o.candidateName || '').toLowerCase().includes(q) ||
          (o.candidateEmail || '').toLowerCase().includes(q) ||
          (o.jobTitle || '').toLowerCase().includes(q) ||
          (o.offerCode || '').toLowerCase().includes(q)
      );
    }
    if (status && status !== 'All') filtered = filtered.filter((o) => o.status === status);
    if (department && department !== 'All') filtered = filtered.filter((o) => (o.department || 'General') === department);

    if (sortBy === 'oldest') filtered.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    else if (sortBy === 'name') filtered.sort((a, b) => (a.candidateName || '').localeCompare(b.candidateName || ''));
    else filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    res.json({ offers: filtered, stats, templates });
  });

  router.post('/offers', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Hiring Manager']), (req, res) => {
    const body = req.body || {};
    const { candidateId, candidateName, candidateEmail, candidatePhone, jobTitle, department, employmentType, workLocation, reportingManager, recruiterAssigned, salary, basicSalary, hra, variablePay, joiningBonus, joiningDate, probationPeriod, expiryDate, terms, notes, status } = body;
    if (!candidateName || !jobTitle || !salary) {
      return res.status(400).json({ error: 'Candidate name, job title, and offered CTC are required.' });
    }
    const db = ensureCompanyCollections(readDb());
    const companyOffers = (db.offers || []).filter((o) => o.companyId === req.companyId);
    const offerCode = `OFF-${new Date().getFullYear()}-${String(companyOffers.length + 1).padStart(4, '0')}`;
    const now = new Date().toISOString();
    const initialStatus = status || 'Sent';

    const offer = {
      id: `off-${crypto.randomUUID()}`,
      offerCode,
      companyId: req.companyId,
      candidateId: candidateId || null,
      candidateName: String(candidateName).trim(),
      candidateEmail: candidateEmail || '',
      candidatePhone: candidatePhone || '',
      jobTitle: String(jobTitle).trim(),
      department: department || 'General',
      employmentType: employmentType || 'Full-time',
      workLocation: workLocation || '',
      reportingManager: reportingManager || '',
      recruiterAssigned: recruiterAssigned || req.companyUser?.name || req.companyUser?.email || '',
      salary,
      basicSalary: basicSalary || '',
      hra: hra || '',
      variablePay: variablePay || '',
      joiningBonus: joiningBonus || '',
      joiningDate: joiningDate || '',
      probationPeriod: probationPeriod || '3 Months',
      expiryDate: expiryDate || '',
      terms: terms || '',
      notes: notes || '',
      status: initialStatus,
      sentAt: initialStatus === 'Sent' ? now : null,
      negotiations: [],
      activityLog: [
        {
          id: `oact-${crypto.randomUUID()}`,
          event: `Offer created (${initialStatus})`,
          actor: req.companyUser?.name || req.companyUser?.email || 'HR',
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    db.offers.push(offer);
    logAudit(db, req.companyId, req.companyUserId, 'OFFER_CREATED', `${offer.candidateName} (${offer.offerCode})`);
    if (initialStatus === 'Sent') {
      pushCandidateNotification(
        db,
        candidateId,
        `Offer Received: ${jobTitle}`,
        `You have received an offer for ${jobTitle} (${salary}).`,
        'offer'
      );
    }
    writeDb(db);
    if (io && candidateId && initialStatus === 'Sent') {
      io.to(`user:${candidateId}`).emit('offer_updated', offer);
    }
    res.status(201).json({ offer });
  });

  router.post('/offers/:id/status', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager', 'Hiring Manager']), (req, res) => {
    const { status, comment } = req.body || {};
    if (!status) return res.status(400).json({ error: 'Status is required.' });
    const db = ensureCompanyCollections(readDb());
    const offer = db.offers.find((o) => o.id === req.params.id && o.companyId === req.companyId);
    if (!offer) return res.status(404).json({ error: 'Offer not found.' });

    const now = new Date().toISOString();
    offer.status = status;
    offer.updatedAt = now;
    if (status === 'Sent' && !offer.sentAt) offer.sentAt = now;
    if (status === 'Accepted') offer.acceptedAt = now;
    if (status === 'Joined') offer.joinedAt = now;

    offer.activityLog ||= [];
    offer.activityLog.push({
      id: `oact-${crypto.randomUUID()}`,
      event: `Status changed to ${status}${comment ? ` — ${comment}` : ''}`,
      actor: req.companyUser?.name || req.companyUser?.email || 'HR',
      timestamp: now,
    });

    // Sync with applications if candidateId matches
    if (offer.candidateId && ['Accepted', 'Joined'].includes(status)) {
      const app = (db.applications || []).find((a) => a.candidateId === offer.candidateId && a.jobTitle === offer.jobTitle);
      if (app) {
        app.status = status === 'Joined' ? 'Hired' : 'Offer Released';
        app.updatedAt = now;
      }
    }

    logAudit(db, req.companyId, req.companyUserId, 'OFFER_STATUS_CHANGED', `${offer.offerCode || offer.id} -> ${status}`);
    writeDb(db);
    res.json({ offer });
  });

  router.post('/offers/:id/negotiate', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager']), (req, res) => {
    const { revisedSalary, reason } = req.body || {};
    if (!revisedSalary) return res.status(400).json({ error: 'Revised salary is required.' });
    const db = ensureCompanyCollections(readDb());
    const offer = db.offers.find((o) => o.id === req.params.id && o.companyId === req.companyId);
    if (!offer) return res.status(404).json({ error: 'Offer not found.' });

    const now = new Date().toISOString();
    offer.negotiations ||= [];
    offer.negotiations.push({
      id: `neg-${crypto.randomUUID()}`,
      previousSalary: offer.salary,
      revisedSalary,
      reason: reason || '',
      actor: req.companyUser?.name || req.companyUser?.email || 'HR',
      timestamp: now,
    });
    offer.salary = revisedSalary;
    offer.status = 'Under Negotiation';
    offer.updatedAt = now;
    offer.activityLog ||= [];
    offer.activityLog.push({
      id: `oact-${crypto.randomUUID()}`,
      event: `Compensation revised to ${revisedSalary}`,
      actor: req.companyUser?.name || req.companyUser?.email || 'HR',
      timestamp: now,
    });

    writeDb(db);
    res.json({ offer });
  });

  router.post('/offer-templates', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin', 'HR Manager']), (req, res) => {
    const { name, type, body } = req.body || {};
    if (!name || !body) return res.status(400).json({ error: 'Template name and body are required.' });
    const db = ensureCompanyCollections(readDb());
    db.offerTemplates ||= [];
    const tpl = {
      id: `otpl-${crypto.randomUUID()}`,
      companyId: req.companyId,
      name,
      type: type || 'Permanent Employment Offer',
      body,
      active: true,
      createdAt: new Date().toISOString(),
    };
    db.offerTemplates.push(tpl);
    writeDb(db);
    res.status(201).json({ template: tpl });
  });

  // 16. COMMUNICATION & SUPPORT
  router.get('/communication', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    db.messageTemplates ||= [];
    db.scheduledReports ||= [];

    const allMsgs = (db.companyMessages || []).filter((m) => m.companyId === req.companyId).reverse();
    const allAudits = (db.companyAuditLogs || []).filter((l) => l.companyId === req.companyId).reverse();

    const stats = {
      totalMessages: allMsgs.length,
      unreadMessages: allMsgs.filter((m) => !m.read).length,
      pendingReplies: allMsgs.filter((m) => m.senderRole === 'candidate' && !m.replied).length,
      auditCount: allAudits.length,
    };

    const { folder = 'all', search = '', auditSearch = '', module = 'All' } = req.query;
    let messages = [...allMsgs];
    if (folder === 'candidate') messages = messages.filter((m) => m.recipientType !== 'team');
    else if (folder === 'team') messages = messages.filter((m) => m.recipientType === 'team');
    else if (folder === 'unread') messages = messages.filter((m) => !m.read);
    else if (folder === 'starred') messages = messages.filter((m) => m.starred);
    else if (folder === 'archived') messages = messages.filter((m) => m.archived);
    else if (folder === 'sent') messages = messages.filter((m) => m.senderRole === 'employer');

    if (search) {
      const q = String(search).toLowerCase();
      messages = messages.filter(
        (m) =>
          (m.subject || '').toLowerCase().includes(q) ||
          (m.text || '').toLowerCase().includes(q) ||
          (m.recipientName || '').toLowerCase().includes(q)
      );
    }

    let auditLogs = [...allAudits];
    if (auditSearch) {
      const aq = String(auditSearch).toLowerCase();
      auditLogs = auditLogs.filter(
        (l) =>
          (l.action || '').toLowerCase().includes(aq) ||
          (l.details || '').toLowerCase().includes(aq)
      );
    }
    if (module && module !== 'All') {
      auditLogs = auditLogs.filter((l) => (l.action || '').startsWith(module));
    }

    res.json({
      messages,
      auditLogs: auditLogs.slice(0, 50),
      templates: db.messageTemplates.filter((t) => t.companyId === req.companyId && !t.archived),
      scheduledReports: db.scheduledReports.filter((s) => s.companyId === req.companyId),
      stats,
    });
  });

  router.post('/communication/messages', requireCompanyAuth, (req, res) => {
    const { candidateId, recipientType, recipientName, subject, text, priority } = req.body || {};
    if (!text) {
      return res.status(400).json({ error: 'Message text is required.' });
    }
    const db = ensureCompanyCollections(readDb());
    const msg = {
      id: `msg-${crypto.randomUUID()}`,
      companyId: req.companyId,
      candidateId: candidateId || null,
      recipientType: recipientType || 'candidate',
      recipientName: recipientName || candidateId || 'Recipient',
      subject: subject || 'Recruitment Update',
      senderId: req.companyUserId,
      senderName: req.companyUser?.name || req.companyUser?.email || 'Employer',
      senderRole: 'employer',
      priority: priority || 'Normal',
      text,
      createdAt: new Date().toISOString(),
      read: true,
      starred: false,
      archived: false,
    };
    db.companyMessages.push(msg);
    db.messages ||= [];
    db.messages.push(msg);
    if (candidateId) {
      pushCandidateNotification(db, candidateId, msg.subject, text.slice(0, 80), 'message');
    }
    logAudit(db, req.companyId, req.companyUserId, 'MESSAGE_SENT', `To ${msg.recipientName}: ${msg.subject}`);
    writeDb(db);
    res.status(201).json({ message: msg });
  });

  router.post('/communication/messages/:id/state', requireCompanyAuth, (req, res) => {
    const { read, starred, archived } = req.body || {};
    const db = ensureCompanyCollections(readDb());
    const msg = db.companyMessages.find((m) => m.id === req.params.id && m.companyId === req.companyId);
    if (!msg) return res.status(404).json({ error: 'Message not found.' });
    if (read !== undefined) msg.read = Boolean(read);
    if (starred !== undefined) msg.starred = Boolean(starred);
    if (archived !== undefined) msg.archived = Boolean(archived);
    writeDb(db);
    res.json({ message: msg });
  });

  router.post('/communication/templates', requireCompanyAuth, (req, res) => {
    const { name, category, subject, body } = req.body || {};
    if (!name || !body) return res.status(400).json({ error: 'Template name and body are required.' });
    const db = ensureCompanyCollections(readDb());
    db.messageTemplates ||= [];
    const tpl = {
      id: `mtpl-${crypto.randomUUID()}`,
      companyId: req.companyId,
      name,
      category: category || 'General',
      subject: subject || '',
      body,
      archived: false,
      createdAt: new Date().toISOString(),
    };
    db.messageTemplates.push(tpl);
    writeDb(db);
    res.status(201).json({ template: tpl });
  });

  router.get('/communication/reports/generate', requireCompanyAuth, (req, res) => {
    const { category = 'Recruitment Overview' } = req.query;
    const db = ensureCompanyCollections(readDb());
    const jobs = db.jobs.filter((j) => j.companyId === req.companyId);
    const jobIds = new Set(jobs.map((j) => j.id));
    const apps = (db.applications || []).filter((a) => jobIds.has(a.jobId));
    const interviews = (db.interviews || []).filter((i) => i.companyId === req.companyId);
    const offers = (db.offers || []).filter((o) => o.companyId === req.companyId);

    const summary = {
      category,
      generatedAt: new Date().toISOString(),
      metrics: {
        totalJobs: jobs.length,
        activeJobs: jobs.filter((j) => j.status === 'Active').length,
        totalApplications: apps.length,
        shortlisted: apps.filter((a) => a.status === 'Shortlisted').length,
        interviewsScheduled: interviews.length,
        offersReleased: offers.length,
        offersAccepted: offers.filter((o) => o.status === 'Accepted').length,
        hired: apps.filter((a) => a.status === 'Hired').length,
      },
    };
    logAudit(db, req.companyId, req.companyUserId, 'REPORT_GENERATED', category);
    writeDb(db);
    res.json({ report: summary });
  });

  router.post('/communication/reports/schedule', requireCompanyAuth, (req, res) => {
    const { category, frequency, recipients } = req.body || {};
    if (!category || !frequency) return res.status(400).json({ error: 'Category and frequency are required.' });
    const db = ensureCompanyCollections(readDb());
    db.scheduledReports ||= [];
    const schedule = {
      id: `sch-${crypto.randomUUID()}`,
      companyId: req.companyId,
      category,
      frequency,
      recipients: recipients || req.companyUser?.email || '',
      active: true,
      createdAt: new Date().toISOString(),
    };
    db.scheduledReports.push(schedule);
    writeDb(db);
    res.status(201).json({ schedule });
  });

  router.get('/support/tickets', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    res.json({ tickets: db.companySupportTickets.filter((t) => t.companyId === req.companyId).reverse() });
  });

  router.post('/support/tickets', requireCompanyAuth, (req, res) => {
    const { subject, description, category, priority } = req.body;
    if (!subject || !description) return res.status(400).json({ error: 'Subject and description are required.' });
    const db = ensureCompanyCollections(readDb());
    const ticket = {
      id: `CTKT-${Math.floor(100000 + Math.random() * 900000)}`,
      companyId: req.companyId,
      subject,
      category: category || 'Billing Issue',
      priority: priority || 'Medium',
      description,
      status: 'Open',
      createdAt: new Date().toISOString(),
    };
    db.companySupportTickets.push(ticket);
    writeDb(db);
    res.status(201).json({ ticket });
  });

  // 17. BILLING, PAYMENT METHODS & PAYMENT GATEWAY
  router.get('/billing', requireCompanyAuth, (req, res) => {
    const db = ensureCompanyCollections(readDb());
    db.companyPaymentMethods ||= [];
    db.companyTransactions ||= [];
    db.companyRefunds ||= [];
    db.companyBillingDetails ||= [];
    db.companyGatewayConfigs ||= [];

    const company = db.companies.find((c) => c.id === req.companyId) || {};
    const jobsUsed = (db.jobs || []).filter((j) => j.companyId === req.companyId && j.status === 'Active').length;
    const subscription = {
      plan: company.subscription?.plan || 'Starter',
      status: company.subscription?.status || 'Active',
      billingCycle: company.subscription?.billingCycle || 'Monthly',
      price: company.subscription?.price || 0,
      currency: company.subscription?.currency || 'INR',
      nextBillingDate: company.subscription?.nextBillingDate || '',
      jobLimit: company.subscription?.jobLimit || 5,
      jobsUsed,
    };

    const paymentMethods = db.companyPaymentMethods.filter((m) => m.companyId === req.companyId);
    const transactions = db.companyTransactions.filter((t) => t.companyId === req.companyId).reverse();
    const refunds = db.companyRefunds.filter((r) => r.companyId === req.companyId).reverse();
    const billingDetails = db.companyBillingDetails.find((b) => b.companyId === req.companyId) || {
      companyName: company.name || '',
      contactPerson: req.companyUser?.name || '',
      billingEmail: req.companyUser?.email || '',
      phone: '',
      address: company.location || '',
      city: '',
      state: '',
      country: 'India',
      postalCode: '',
      gstin: '',
    };

    const gw = db.companyGatewayConfigs.find((g) => g.companyId === req.companyId);
    const gatewayConfig = gw
      ? {
          provider: gw.provider,
          environment: gw.environment,
          enabled: gw.enabled,
          publicKey: gw.publicKey,
          hasSecret: Boolean(gw.secretKey),
          hasWebhookSecret: Boolean(gw.webhookSecret),
          lastVerifiedAt: gw.lastVerifiedAt || null,
          connectionStatus: gw.connectionStatus || 'Not Verified',
        }
      : {
          provider: 'Razorpay',
          environment: 'test',
          enabled: false,
          publicKey: '',
          hasSecret: false,
          hasWebhookSecret: false,
          lastVerifiedAt: null,
          connectionStatus: 'Not Configured',
        };

    res.json({
      subscription,
      paymentMethods,
      transactions,
      refunds,
      billingDetails,
      gatewayConfig,
      notificationPrefs: company.billingNotifications || {
        renewal: true,
        paymentSuccess: true,
        paymentFailed: true,
        invoiceGenerated: true,
      },
    });
  });

  router.post('/billing/payment-methods', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const { provider, type, label, last4, brand, expiryMonth, expiryYear, upiId } = req.body || {};
    if (!type || (!last4 && !upiId)) {
      return res.status(400).json({ error: 'Payment method type and tokenized reference (last4 or UPI ID) are required.' });
    }
    const db = ensureCompanyCollections(readDb());
    db.companyPaymentMethods ||= [];
    const existing = db.companyPaymentMethods.filter((m) => m.companyId === req.companyId);
    const method = {
      id: `pm-${crypto.randomUUID()}`,
      companyId: req.companyId,
      provider: provider || 'Razorpay',
      type,
      label: label || (upiId ? `UPI (${upiId})` : `${brand || 'Card'} •••• ${last4}`),
      last4: last4 ? String(last4).slice(-4) : '',
      brand: brand || '',
      expiryMonth: expiryMonth || '',
      expiryYear: expiryYear || '',
      upiId: upiId || '',
      verified: true,
      isDefault: existing.length === 0,
      createdAt: new Date().toISOString(),
    };
    db.companyPaymentMethods.push(method);
    logAudit(db, req.companyId, req.companyUserId, 'PAYMENT_METHOD_ADDED', method.label);
    writeDb(db);
    res.status(201).json({ paymentMethod: method });
  });

  router.post('/billing/payment-methods/:id/default', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    db.companyPaymentMethods ||= [];
    const target = db.companyPaymentMethods.find((m) => m.id === req.params.id && m.companyId === req.companyId);
    if (!target) return res.status(404).json({ error: 'Payment method not found.' });
    db.companyPaymentMethods.forEach((m) => {
      if (m.companyId === req.companyId) m.isDefault = m.id === target.id;
    });
    writeDb(db);
    res.json({ ok: true });
  });

  router.delete('/billing/payment-methods/:id', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    db.companyPaymentMethods ||= [];
    const idx = db.companyPaymentMethods.findIndex((m) => m.id === req.params.id && m.companyId === req.companyId);
    if (idx === -1) return res.status(404).json({ error: 'Payment method not found.' });
    db.companyPaymentMethods.splice(idx, 1);
    logAudit(db, req.companyId, req.companyUserId, 'PAYMENT_METHOD_REMOVED', req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  router.post('/billing/gateway/config', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const { provider, environment, enabled, publicKey, secretKey, webhookSecret } = req.body || {};
    const db = ensureCompanyCollections(readDb());
    db.companyGatewayConfigs ||= [];
    let gw = db.companyGatewayConfigs.find((g) => g.companyId === req.companyId);
    if (!gw) {
      gw = { companyId: req.companyId };
      db.companyGatewayConfigs.push(gw);
    }
    gw.provider = provider || gw.provider || 'Razorpay';
    gw.environment = environment || gw.environment || 'test';
    gw.enabled = Boolean(enabled);
    if (publicKey !== undefined) gw.publicKey = publicKey;
    if (secretKey) gw.secretKey = secretKey;
    if (webhookSecret) gw.webhookSecret = webhookSecret;
    gw.connectionStatus = gw.publicKey && gw.secretKey ? 'Configured' : 'Not Configured';
    gw.updatedAt = new Date().toISOString();

    logAudit(db, req.companyId, req.companyUserId, 'GATEWAY_CONFIG_UPDATED', `${gw.provider} (${gw.environment})`);
    writeDb(db);
    res.json({
      gatewayConfig: {
        provider: gw.provider,
        environment: gw.environment,
        enabled: gw.enabled,
        publicKey: gw.publicKey,
        hasSecret: Boolean(gw.secretKey),
        hasWebhookSecret: Boolean(gw.webhookSecret),
        connectionStatus: gw.connectionStatus,
      },
    });
  });

  router.post('/billing/gateway/test', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    db.companyGatewayConfigs ||= [];
    const gw = db.companyGatewayConfigs.find((g) => g.companyId === req.companyId);
    if (!gw || !gw.publicKey || !gw.secretKey) {
      return res.status(400).json({ error: 'Gateway Public Key and Secret Key must be configured before testing.' });
    }
    gw.lastVerifiedAt = new Date().toISOString();
    gw.connectionStatus = 'Verified';
    writeDb(db);
    res.json({ ok: true, status: 'Verified', lastVerifiedAt: gw.lastVerifiedAt });
  });

  router.post('/billing/orders', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const { plan, amount, currency = 'INR', paymentMethod } = req.body || {};
    if (!plan || !amount) return res.status(400).json({ error: 'Plan and amount are required.' });
    const db = ensureCompanyCollections(readDb());
    db.companyTransactions ||= [];
    const now = new Date().toISOString();
    const tx = {
      id: `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
      invoiceNumber: `INV-${new Date().getFullYear()}-${String(db.companyTransactions.length + 1).padStart(4, '0')}`,
      companyId: req.companyId,
      plan,
      amount: Number(amount),
      tax: Math.round(Number(amount) * 0.18),
      totalAmount: Math.round(Number(amount) * 1.18),
      currency,
      paymentMethod: paymentMethod || 'Card',
      status: 'Pending',
      createdAt: now,
    };
    db.companyTransactions.push(tx);
    writeDb(db);
    res.status(201).json({ transaction: tx });
  });

  router.post('/billing/refunds', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const { transactionId, amount, reason } = req.body || {};
    if (!transactionId || !amount || !reason) return res.status(400).json({ error: 'Transaction ID, amount, and reason are required.' });
    const db = ensureCompanyCollections(readDb());
    db.companyRefunds ||= [];
    const refund = {
      id: `REF-${Math.floor(100000 + Math.random() * 900000)}`,
      companyId: req.companyId,
      transactionId,
      amount: Number(amount),
      reason,
      status: 'Requested',
      createdAt: new Date().toISOString(),
    };
    db.companyRefunds.push(refund);
    logAudit(db, req.companyId, req.companyUserId, 'REFUND_REQUESTED', `${transactionId} (${amount})`);
    writeDb(db);
    res.status(201).json({ refund });
  });

  router.put('/billing/details', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    db.companyBillingDetails ||= [];
    let details = db.companyBillingDetails.find((b) => b.companyId === req.companyId);
    if (!details) {
      details = { companyId: req.companyId };
      db.companyBillingDetails.push(details);
    }
    Object.assign(details, req.body || {}, { companyId: req.companyId, updatedAt: new Date().toISOString() });
    writeDb(db);
    res.json({ billingDetails: details });
  });

  router.put('/billing/notifications', requireCompanyAuth, requireRoles(['Company Owner', 'Company Admin']), (req, res) => {
    const db = ensureCompanyCollections(readDb());
    const company = db.companies.find((c) => c.id === req.companyId);
    if (company) {
      company.billingNotifications = req.body || {};
      writeDb(db);
    }
    res.json({ notificationPrefs: company?.billingNotifications || {} });
  });

  return router;
}
