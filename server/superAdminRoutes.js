import express from 'express';
import crypto from 'crypto';
import os from 'os';

const ADMIN_ROLES = [
  'Super Admin',
  'User Management Admin',
  'Company Verification Admin',
  'Job Moderation Admin',
  'Recruitment Operations Admin',
  'Finance Admin',
  'Content Admin',
  'Advertisement Admin',
  'AI Admin',
  'Security Admin',
  'Support Admin',
  'Technical Admin',
];

export function createSuperAdminRouter({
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

  function ensureSuperAdminCollections(db) {
    db.superAdmins ||= [];
    if (db.superAdmins.length === 0) {
      db.superAdmins.push({
        id: 'sa-root-1',
        fullName: 'Platform Super Admin',
        email: 'admin@jobnest.in',
        passwordHash: hashPassword('SuperAdmin@2026!'),
        role: 'Super Admin',
        status: 'Active',
        mfaEnabled: false,
        createdAt: new Date().toISOString(),
      });
      writeDb(db);
    }
    db.superAdminResetTokens ||= [];
    db.superAdminAuditLogs ||= [];
    db.masterData ||= [
      { id: 'md-1', category: 'Industry', name: 'IT Services & Consulting', active: true },
      { id: 'md-2', category: 'Industry', name: 'Fintech', active: true },
      { id: 'md-3', category: 'Skill', name: 'React', active: true },
      { id: 'md-4', category: 'Skill', name: 'TypeScript', active: true },
      { id: 'md-5', category: 'Work Mode', name: 'Hybrid', active: true },
    ];
    db.websiteContent ||= [
      { id: 'cnt-1', type: 'Banner', title: 'India’s Career Opportunity Platform', status: 'Published', updatedAt: new Date().toISOString() },
      { id: 'cnt-2', type: 'FAQ', title: 'How do I verify my company?', status: 'Published', updatedAt: new Date().toISOString() },
    ];
    db.advertisements ||= [
      {
        id: 'ad-popup-1',
        title: 'NATIONAL INNOVATION CHALLENGE 2.0',
        subtitle: 'Innovate for a Better Tomorrow',
        advertiser: 'Innomax × JobNest',
        highlightText: '₹ 10,00,000 TOTAL CASH PRIZES',
        detailLeft: '3rd & 4th Year Engineering Students',
        detailRight: 'Team of 3–5 Students + 1 Faculty Mentor',
        ctaText: 'Register Now',
        ctaUrl: '/candidate/jobs',
        deadlineText: 'Submission Deadline: 20th Dec 2026, 11:00 PM',
        placement: 'Popup',
        status: 'Active',
        impressions: 1240,
        clicks: 84,
      },
    ];
    db.aiConfig ||= {
      atsKeywordMatching: true,
      humanReviewRequired: true,
      defaultModel: 'JobNest-Matcher-v1',
    };
    db.integrationConfig ||= {
      emailProvider: 'Configured SMTP',
      webhooksEnabled: true,
      rateLimitEnabled: true,
    };
    db.platformSettings ||= {
      platformName: 'JobNest',
      defaultLanguage: 'English',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      requireCompanyVerification: true,
    };
    db.backups ||= [
      { id: 'bkp-1', status: 'Completed', createdAt: new Date().toISOString(), initiatedBy: 'System' },
    ];
    return db;
  }

  function requireSuperAdminAuth(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const payload = verifyToken(token);
    if (!payload || payload.scope !== 'super_admin') {
      return res.status(401).json({ error: 'Unauthorized. Super Admin access required.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    const admin = db.superAdmins.find((a) => a.id === payload.id);
    if (!admin || admin.status !== 'Active') {
      return res.status(401).json({ error: 'Unauthorized. Administrator account is inactive or removed.' });
    }
    req.adminId = admin.id;
    req.adminRole = admin.role;
    next();
  }

  function logAdminAudit(db, adminId, action, details = '') {
    db.superAdminAuditLogs.push({
      id: `saud-${crypto.randomUUID()}`,
      adminId,
      action,
      details,
      createdAt: new Date().toISOString(),
    });
  }

  function sanitizeAdmin(a) {
    const { passwordHash, ...safe } = a;
    return safe;
  }

  // 1. LOGIN
  router.post('/login', rateLimit(15, 60000), (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
    const db = ensureSuperAdminCollections(readDb());
    const admin = db.superAdmins.find((a) => a.email === String(email).trim().toLowerCase());
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      return res.status(401).json({ error: 'Invalid Super Admin credentials.' });
    }
    if (admin.status !== 'Active') {
      return res.status(403).json({ error: 'This administrator account is suspended.' });
    }
    logAdminAudit(db, admin.id, 'SUPER_ADMIN_LOGIN', `Logged in as ${admin.role}`);
    writeDb(db);

    const token = signToken({ id: admin.id, role: admin.role, scope: 'super_admin' });
    res.json({ token, admin: sanitizeAdmin(admin) });
  });

  // 2. FORGOT & RESET PASSWORD
  router.post('/forgot-password', rateLimit(10, 60000), (req, res) => {
    const { email } = req.body;
    const db = ensureSuperAdminCollections(readDb());
    const admin = db.superAdmins.find((a) => a.email === String(email || '').trim().toLowerCase());
    let resetToken = null;
    if (admin) {
      resetToken = crypto.randomBytes(24).toString('hex');
      db.superAdminResetTokens.push({ token: resetToken, adminId: admin.id, expiresAt: Date.now() + 30 * 60 * 1000 });
      writeDb(db);
    }
    res.json({
      message: 'If an administrator account exists, a reset link has been sent.',
      ...(resetToken && process.env.NODE_ENV !== 'production' ? { devResetToken: resetToken } : {}),
    });
  });

  router.post('/reset-password', rateLimit(10, 60000), (req, res) => {
    const { token, newPassword } = req.body;
    if (!token || !newPassword || String(newPassword).length < 8) {
      return res.status(400).json({ error: 'Reset token and a new password (min 8 chars) are required.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    const idx = db.superAdminResetTokens.findIndex((t) => t.token === token);
    if (idx === -1) return res.status(400).json({ error: 'Invalid or expired reset token.' });
    const rec = db.superAdminResetTokens[idx];
    if (Date.now() > rec.expiresAt) return res.status(400).json({ error: 'Reset token expired.' });
    const admin = db.superAdmins.find((a) => a.id === rec.adminId);
    if (!admin) return res.status(404).json({ error: 'Admin not found.' });

    admin.passwordHash = hashPassword(newPassword);
    db.superAdminResetTokens.splice(idx, 1);
    writeDb(db);
    res.json({ message: 'Password updated successfully.' });
  });

  // 3. ME
  router.get('/me', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const admin = db.superAdmins.find((a) => a.id === req.adminId);
    if (!admin) return res.status(404).json({ error: 'Admin not found.' });
    res.json({ admin: sanitizeAdmin(admin) });
  });

  // 4. DASHBOARD & ANALYTICS
  router.get('/dashboard', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({
      stats: {
        totalCandidates: db.candidates.length,
        totalCompanies: db.companies.length,
        verifiedCompanies: db.companies.filter((c) => (c.verificationStatus || 'Approved') === 'Approved').length,
        pendingVerifications: db.companies.filter((c) => c.verificationStatus === 'Verification In Progress' || c.verificationStatus === 'Documents Pending').length,
        totalAdmins: db.superAdmins.length,
        activeJobs: db.jobs.filter((j) => (j.status || 'Active') === 'Active').length,
        totalApplications: db.applications.length,
        openSupportTickets: (db.supportTickets?.length || 0) + (db.companySupportTickets?.length || 0),
      },
      recentAuditLogs: db.superAdminAuditLogs.slice(-8).reverse(),
    });
  });

  router.get('/analytics', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({
      candidatesCount: db.candidates.length,
      companiesCount: db.companies.length,
      jobsCount: db.jobs.length,
      applicationsCount: db.applications.length,
      offersCount: db.offers?.length || 0,
    });
  });

  // 5. USER MANAGEMENT
  router.get('/users', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const candidates = db.candidates.map((c) => ({
      id: c.id,
      name: c.fullName,
      email: c.email,
      type: 'Candidate',
      status: c.status || 'Active',
      createdAt: c.createdAt,
    }));
    const companyUsers = (db.companyUsers || []).map((u) => ({
      id: u.id,
      name: u.fullName,
      email: u.email,
      type: u.role,
      status: u.status || 'Active',
      createdAt: u.createdAt,
    }));
    res.json({ users: [...candidates, ...companyUsers] });
  });

  router.post('/users/:id/status', requireSuperAdminAuth, (req, res) => {
    const { status } = req.body;
    const db = ensureSuperAdminCollections(readDb());
    const user = db.candidates.find((c) => c.id === req.params.id) || (db.companyUsers || []).find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    user.status = status;
    logAdminAudit(db, req.adminId, 'USER_STATUS_UPDATED', `${user.email} -> ${status}`);
    writeDb(db);
    if (io) io.to(`user:${user.id}`).emit('user_status_updated', { userId: user.id, status: user.status });
    res.json({ status: user.status });
  });

  // 6. ADMIN & ACCESS MANAGEMENT
  router.get('/admins', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({ admins: db.superAdmins.map(sanitizeAdmin), roles: ADMIN_ROLES });
  });

  router.post('/admins', requireSuperAdminAuth, (req, res) => {
    if (req.adminRole !== 'Super Admin') {
      return res.status(403).json({ error: 'Only Super Admin can create administrator accounts.' });
    }
    const { fullName, email, role, password } = req.body;
    if (!fullName || !email || !role || !password) return res.status(400).json({ error: 'All fields are required.' });
    const db = ensureSuperAdminCollections(readDb());
    if (db.superAdmins.some((a) => a.email === email.trim().toLowerCase())) {
      return res.status(409).json({ error: 'Admin email already exists.' });
    }
    const newAdmin = {
      id: `sa-${crypto.randomUUID()}`,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      role,
      passwordHash: hashPassword(password),
      status: 'Active',
      createdAt: new Date().toISOString(),
    };
    db.superAdmins.push(newAdmin);
    logAdminAudit(db, req.adminId, 'ADMIN_CREATED', `Created ${newAdmin.email} (${role})`);
    writeDb(db);
    res.status(201).json({ admin: sanitizeAdmin(newAdmin) });
  });

  // 7. COMPANY MANAGEMENT
  router.get('/companies', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({ companies: db.companies });
  });

  router.post('/companies/:id/verify', requireSuperAdminAuth, (req, res) => {
    const { status, note } = req.body;
    const db = ensureSuperAdminCollections(readDb());
    const company = db.companies.find((c) => c.id === req.params.id);
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    company.verificationStatus = status;
    company.verificationHistory ||= [];
    company.verificationHistory.push({ status, date: new Date().toISOString(), note: note || `Updated by Super Admin` });
    logAdminAudit(db, req.adminId, 'COMPANY_VERIFICATION_UPDATED', `${company.name} -> ${status}`);
    writeDb(db);
    if (io) io.to(`company:${company.id}`).emit('company_verified', { companyId: company.id, status });
    res.json({ company });
  });

  // 8. JOB MODERATION
  router.get('/jobs', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({ jobs: db.jobs });
  });

  router.post('/jobs/:id/moderate', requireSuperAdminAuth, (req, res) => {
    const { status, reason } = req.body;
    const db = ensureSuperAdminCollections(readDb());
    const job = db.jobs.find((j) => j.id === req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    const prev = job.status || 'Active';
    job.status = status;
    logAdminAudit(db, req.adminId, 'JOB_MODERATED', `${job.title}: ${prev} -> ${status} (${reason || 'Policy'})`);
    writeDb(db);
    if (io) {
      io.emit('job_moderated', { jobId: job.id, status });
      if (job.companyId) io.to(`company:${job.companyId}`).emit('job_moderated', { jobId: job.id, status });
    }
    res.json({ job });
  });

  // 9. RECRUITMENT MONITORING
  router.get('/recruitment', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({
      applications: db.applications.slice(-20).reverse(),
      interviewsCount: db.interviews?.length || 0,
      offersCount: db.offers?.length || 0,
    });
  });

  // 10. MASTER DATA
  router.get('/master-data', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({ items: db.masterData });
  });

  router.post('/master-data', requireSuperAdminAuth, (req, res) => {
    const { category, name } = req.body;
    if (!category || !name) return res.status(400).json({ error: 'Category and name are required.' });
    const db = ensureSuperAdminCollections(readDb());
    const item = { id: `md-${crypto.randomUUID()}`, category, name: name.trim(), active: true };
    db.masterData.push(item);
    writeDb(db);
    res.status(201).json({ item });
  });

  // 11. WEBSITE & CONTENT
  router.get('/content', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({ content: db.websiteContent });
  });

  router.post('/content', requireSuperAdminAuth, (req, res) => {
    const { type, title, status } = req.body;
    const db = ensureSuperAdminCollections(readDb());
    const item = { id: `cnt-${crypto.randomUUID()}`, type: type || 'Banner', title, status: status || 'Published', updatedAt: new Date().toISOString() };
    db.websiteContent.push(item);
    writeDb(db);
    res.status(201).json({ item });
  });

  // 11b. DAILY QUIZZES & STUDENT QUESTIONS
  router.get('/quizzes', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    db.dailyQuizzes ||= [
      { id: 'quiz-1', title: 'Data Structures & Algorithms', tags: ['Problem Solving', 'Algorithms', 'Data Structures'], participants: '98.1k' },
      { id: 'quiz-2', title: 'Aptitude', tags: ['Quant', 'LRDI', 'VARC'], participants: '77.2k' },
      { id: 'quiz-3', title: 'SQL', tags: ['Queries', 'Joins'], participants: '54.6k' },
    ];
    db.studentQuestions ||= [];
    res.json({ quizzes: db.dailyQuizzes, questions: db.studentQuestions.slice(-20).reverse() });
  });

  router.post('/quizzes', requireSuperAdminAuth, (req, res) => {
    const { title, tags } = req.body;
    if (!title) return res.status(400).json({ error: 'Quiz title is required.' });
    const db = ensureSuperAdminCollections(readDb());
    db.dailyQuizzes ||= [];
    const quiz = {
      id: `quiz-${crypto.randomUUID()}`,
      title: title.trim(),
      tags: Array.isArray(tags) ? tags : String(tags || '').split(',').map((s) => s.trim()).filter(Boolean),
      participants: '1',
    };
    db.dailyQuizzes.unshift(quiz);
    writeDb(db);
    res.status(201).json({ quiz });
  });

  // 12. ADVERTISEMENTS
  router.get('/advertisements', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({ advertisements: db.advertisements });
  });

  router.post('/advertisements', requireSuperAdminAuth, (req, res) => {
    const {
      title,
      subtitle,
      advertiser,
      highlightText,
      detailLeft,
      detailRight,
      ctaText,
      ctaUrl,
      deadlineText,
      placement,
    } = req.body;
    if (!title || !advertiser) {
      return res.status(400).json({ error: 'Title and advertiser are required.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    const ad = {
      id: `ad-${crypto.randomUUID()}`,
      title,
      subtitle: subtitle || '',
      advertiser,
      highlightText: highlightText || '',
      detailLeft: detailLeft || '',
      detailRight: detailRight || '',
      ctaText: ctaText || 'Learn More',
      ctaUrl: ctaUrl || '/candidate/jobs',
      deadlineText: deadlineText || '',
      placement: placement || 'Popup',
      status: 'Active',
      impressions: 0,
      clicks: 0,
    };
    db.advertisements.unshift(ad);
    writeDb(db);
    res.status(201).json({ ad });
  });

  router.patch('/advertisements/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const idx = db.advertisements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Advertisement not found.' });
    const allowedAdFields = [
      'title', 'subtitle', 'advertiser', 'highlightText', 'detailLeft',
      'detailRight', 'ctaText', 'ctaUrl', 'deadlineText', 'placement', 'status',
    ];
    for (const key of allowedAdFields) {
      if (req.body[key] !== undefined) db.advertisements[idx][key] = req.body[key];
    }
    writeDb(db);
    res.json({ ad: db.advertisements[idx] });
  });

  router.delete('/advertisements/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    db.advertisements = db.advertisements.filter((a) => a.id !== req.params.id);
    writeDb(db);
    res.json({ deleted: true });
  });

  // 13. FINANCE & SUBSCRIPTIONS
  router.get('/finance', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({
      plans: [
        { name: 'Free / Starter', price: '₹0', activeCompanies: db.companies.length },
        { name: 'Growth', price: '₹4,999/mo', activeCompanies: 0 },
        { name: 'Enterprise', price: '₹19,999/mo', activeCompanies: 0 },
      ],
      transactions: [],
    });
  });

  // 14. AI MANAGEMENT
  router.get('/ai', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({ aiConfig: db.aiConfig });
  });

  router.put('/ai', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const allowed = ['atsKeywordMatching', 'humanReviewRequired', 'defaultModel'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) db.aiConfig[key] = req.body[key];
    }
    logAdminAudit(db, req.adminId, 'AI_CONFIG_UPDATED', 'Updated AI service settings');
    writeDb(db);
    res.json({ aiConfig: db.aiConfig });
  });

  // 15. INTEGRATIONS
  router.get('/integrations', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({ integrationConfig: db.integrationConfig });
  });

  // 16. SUPPORT MANAGEMENT
  router.get('/support', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const allTickets = [
      ...(db.supportTickets || []).map((t) => ({ ...t, source: 'Candidate' })),
      ...(db.companySupportTickets || []).map((t) => ({ ...t, source: 'Company' })),
    ];
    res.json({ tickets: allTickets });
  });

  // 17. SECURITY & AUDIT
  router.get('/security', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({
      auditLogs: db.superAdminAuditLogs.slice(-30).reverse(),
      companyAuditLogs: (db.companyAuditLogs || []).slice(-20).reverse(),
    });
  });

  // 18. SYSTEM MONITORING (Real Node.js & OS telemetry)
  router.get('/system', requireSuperAdminAuth, (req, res) => {
    const mem = process.memoryUsage();
    res.json({
      status: 'Healthy',
      uptimeSeconds: Math.round(process.uptime()),
      nodeVersion: process.version,
      platform: os.platform(),
      memoryRssMb: Math.round(mem.rss / 1024 / 1024),
      heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
    });
  });

  // 19. PLATFORM SETTINGS & BACKUPS
  router.get('/settings', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    res.json({ settings: db.platformSettings, backups: db.backups });
  });

  router.put('/settings', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const allowed = ['platformName', 'defaultLanguage', 'timezone', 'currency', 'requireCompanyVerification'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) db.platformSettings[key] = req.body[key];
    }
    logAdminAudit(db, req.adminId, 'PLATFORM_SETTINGS_UPDATED', 'Updated global settings');
    writeDb(db);
    res.json({ settings: db.platformSettings });
  });

  router.post('/backups', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const bkp = { id: `bkp-${crypto.randomUUID().slice(0, 8)}`, status: 'Completed', createdAt: new Date().toISOString(), initiatedBy: req.adminId };
    db.backups.unshift(bkp);
    writeDb(db);
    res.status(201).json({ backup: bkp });
  });

  return router;
}
