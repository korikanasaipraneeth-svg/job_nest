import express from 'express';
import crypto from 'crypto';
import {
  buildDemoAdvertisements,
  ensureAdvertisementCollections,
  isValidDestinationUrl,
  saveUploadedAdImage,
  syncAdvertisementStatuses,
} from './advertisementRoutes.js';
import os from 'os';
import { buildSuperAdminDashboardData, resolveDateRange } from './superAdminDashboardService.js';
import { buildSuperAdminAnalyticsData } from './superAdminAnalyticsService.js';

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
    try {
      const db = ensureSuperAdminCollections(readDb());
      const { range = '30d', startDate = null, endDate = null, granularity = 'daily', refresh = 'false' } = req.query;
      const payload = buildSuperAdminDashboardData(db, {
        range: String(range),
        startDate: startDate ? String(startDate) : null,
        endDate: endDate ? String(endDate) : null,
        granularity: String(granularity),
        bypassCache: refresh === 'true',
      });
      res.json(payload);
    } catch (err) {
      res.status(500).json({ error: 'Failed to load dashboard analytics.' });
    }
  });

  router.get('/dashboard/audit-logs', requireSuperAdminAuth, (req, res) => {
    try {
      const db = ensureSuperAdminCollections(readDb());
      const {
        search = '',
        category = 'all',
        range = 'all',
        startDate = null,
        endDate = null,
        page = '1',
        limit = '10',
      } = req.query;

      const { startMs, endMs } = resolveDateRange(
        String(range),
        startDate ? String(startDate) : null,
        endDate ? String(endDate) : null
      );

      const q = String(search).trim().toLowerCase();
      const cat = String(category).trim().toLowerCase();
      const allLogs = [...(db.superAdminAuditLogs || [])].reverse();

      const filtered = allLogs.filter((log) => {
        if (startMs !== null) {
          const ms = new Date(log.createdAt).getTime();
          if (!Number.isFinite(ms) || ms < startMs || ms > endMs) return false;
        }
        if (cat !== 'all') {
          const act = String(log.action || '').toLowerCase();
          if (cat === 'auth' && !act.includes('login') && !act.includes('logout') && !act.includes('password')) return false;
          if (cat === 'company' && !act.includes('company') && !act.includes('verif')) return false;
          if (cat === 'job' && !act.includes('job')) return false;
          if (cat === 'user' && !act.includes('user') && !act.includes('candidate')) return false;
          if (cat === 'security' && !act.includes('security') && !act.includes('admin') && !act.includes('permission') && !act.includes('session')) return false;
          if (cat === 'exam' && !act.includes('exam')) return false;
        }
        if (q) {
          const hay = `${log.action || ''} ${log.details || ''} ${log.actorEmail || ''} ${log.actorName || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
      const limitNum = Math.min(50, Math.max(1, parseInt(String(limit), 10) || 10));
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limitNum));
      const safePage = Math.min(pageNum, totalPages);
      const items = filtered.slice((safePage - 1) * limitNum, safePage * limitNum);

      res.json({ items, total, page: safePage, limit: limitNum, totalPages });
    } catch {
      res.status(500).json({ error: 'Failed to load audit logs.' });
    }
  });

  router.get('/analytics', requireSuperAdminAuth, (req, res) => {
    try {
      const db = ensureSuperAdminCollections(readDb());
      const payload = buildSuperAdminAnalyticsData(db, req.query || {});
      res.json(payload);
    } catch {
      res.status(500).json({ error: 'Failed to load platform analytics.' });
    }
  });

  // 5. USER MANAGEMENT & ACCOUNT GOVERNANCE
  const USER_MGMT_ALLOWED_ROLES = ['Super Admin', 'User Management Admin', 'Security Admin'];

  function requireUserMgmtRole(req, res, next) {
    if (!USER_MGMT_ALLOWED_ROLES.includes(req.adminRole)) {
      return res.status(403).json({ error: 'Forbidden. Insufficient privileges for User Management.' });
    }
    next();
  }

  function computeProfileCompletion(raw, sourceType) {
    if (typeof raw.profileCompletion === 'number') return raw.profileCompletion;
    const fields =
      sourceType === 'candidate'
        ? [raw.fullName, raw.email, raw.mobile || raw.phone, raw.skills?.length, raw.location, raw.experience]
        : [raw.fullName, raw.email, raw.phone || raw.mobile, raw.role, raw.companyId];
    const filled = fields.filter((f) => Boolean(f)).length;
    return Math.round((filled / fields.length) * 100);
  }

  function normalizeUser(raw, sourceType, db) {
    const company =
      (db.companies || []).find((c) => c.id === raw.companyId) ||
      (raw.companyName ? (db.companies || []).find((c) => c.name === raw.companyName) : null);
    const emailVerified = Boolean(raw.emailVerified ?? raw.isEmailVerified ?? (sourceType === 'superAdmin'));
    const phoneVerified = Boolean(raw.phoneVerified ?? raw.isPhoneVerified);
    const verificationStatus =
      raw.verificationStatus ||
      (emailVerified && phoneVerified ? 'Verified' : emailVerified ? 'Pending' : 'Pending');
    const role =
      sourceType === 'candidate'
        ? 'Candidate'
        : sourceType === 'superAdmin'
        ? raw.role || 'Admin'
        : raw.role || 'Recruiter';
    const activeSessionsCount = (db.userSessions || []).filter(
      (s) => s.userId === raw.id && !s.revokedAt
    ).length;

    return {
      id: raw.id,
      name: raw.fullName || raw.name || 'Unnamed User',
      email: raw.email || '',
      phone: raw.mobile || raw.phone || '',
      role,
      sourceType,
      companyId: company?.id || raw.companyId || null,
      companyName: company?.name || raw.companyName || (sourceType === 'candidate' ? '—' : 'Unassigned'),
      companyVerified: company ? company.verificationStatus === 'Verified' : false,
      emailVerified,
      phoneVerified,
      verificationStatus,
      status: raw.status || 'Active',
      createdAt: raw.createdAt || null,
      lastLoginAt: raw.lastLoginAt || null,
      profileCompletion: computeProfileCompletion(raw, sourceType),
      avatar: raw.avatar || raw.profilePhoto || null,
      isProtected: sourceType === 'superAdmin' && raw.role === 'Super Admin',
      activeSessionsCount,
      failedLoginAttempts: raw.failedLoginAttempts || 0,
    };
  }

  function getAllNormalizedUsers(db) {
    const candidates = (db.candidates || []).map((c) => normalizeUser(c, 'candidate', db));
    const companyUsers = (db.companyUsers || []).map((u) => normalizeUser(u, 'companyUser', db));
    const admins = (db.superAdmins || []).map((a) => normalizeUser(a, 'superAdmin', db));
    return [...candidates, ...companyUsers, ...admins];
  }

  function findRawUserById(db, id) {
    const c = (db.candidates || []).find((x) => x.id === id);
    if (c) return { raw: c, sourceType: 'candidate', collection: db.candidates };
    const u = (db.companyUsers || []).find((x) => x.id === id);
    if (u) return { raw: u, sourceType: 'companyUser', collection: db.companyUsers };
    const a = (db.superAdmins || []).find((x) => x.id === id);
    if (a) return { raw: a, sourceType: 'superAdmin', collection: db.superAdmins };
    return null;
  }

  router.get('/users', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const allUsers = getAllNormalizedUsers(db);

    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const kpis = {
      totalUsers: allUsers.length,
      activeUsers: allUsers.filter((u) => u.status === 'Active').length,
      suspendedUsers: allUsers.filter((u) => u.status === 'Suspended').length,
      pendingVerification: allUsers.filter((u) => u.verificationStatus === 'Pending').length,
      candidates: allUsers.filter((u) => u.role === 'Candidate').length,
      recruiters: allUsers.filter((u) => u.role === 'Recruiter').length,
      companyOwners: allUsers.filter((u) => u.role === 'Company Owner').length,
      recentlyRegistered: allUsers.filter(
        (u) => u.createdAt && now - new Date(u.createdAt).getTime() <= sevenDaysMs
      ).length,
    };

    const {
      search = '',
      role = 'All',
      status = 'All',
      verification = 'All',
      companyId = 'All',
      dateFrom = '',
      dateTo = '',
      sortBy = 'createdAt',
      sortDir = 'desc',
      page = '1',
      limit = '10',
    } = req.query;

    let filtered = allUsers;
    const q = String(search).trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q) ||
          u.phone.toLowerCase().includes(q) ||
          u.companyName.toLowerCase().includes(q)
      );
    }
    if (role !== 'All') {
      filtered = filtered.filter((u) =>
        role === 'Admin' ? u.sourceType === 'superAdmin' : u.role === role
      );
    }
    if (status !== 'All') {
      filtered = filtered.filter((u) => u.status === status);
    }
    if (verification !== 'All') {
      filtered = filtered.filter((u) => u.verificationStatus === verification);
    }
    if (companyId !== 'All') {
      filtered = filtered.filter((u) => u.companyId === companyId);
    }
    if (dateFrom) {
      const fromTs = new Date(dateFrom).getTime();
      if (!Number.isNaN(fromTs)) {
        filtered = filtered.filter((u) => u.createdAt && new Date(u.createdAt).getTime() >= fromTs);
      }
    }
    if (dateTo) {
      const toTs = new Date(dateTo).getTime() + 86400000;
      if (!Number.isNaN(toTs)) {
        filtered = filtered.filter((u) => u.createdAt && new Date(u.createdAt).getTime() <= toTs);
      }
    }

    const dir = sortDir === 'asc' ? 1 : -1;
    filtered.sort((a, b) => {
      const av = a[sortBy] ?? '';
      const bv = b[sortBy] ?? '';
      if (sortBy === 'profileCompletion') return (Number(av) - Number(bv)) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const safePage = Math.min(pageNum, totalPages);
    const start = (safePage - 1) * limitNum;
    const paginated = filtered.slice(start, start + limitNum);

    const companies = (db.companies || []).map((c) => ({ id: c.id, name: c.name }));

    res.json({
      users: paginated,
      total,
      page: safePage,
      limit: limitNum,
      totalPages,
      kpis,
      companies,
    });
  });

  router.get('/users/export', requireSuperAdminAuth, requireUserMgmtRole, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    let list = getAllNormalizedUsers(db);
    const { ids, role = 'All', status = 'All', search = '' } = req.query;

    if (ids) {
      const idSet = new Set(String(ids).split(',').map((s) => s.trim()).filter(Boolean));
      list = list.filter((u) => idSet.has(u.id));
    } else {
      const q = String(search).trim().toLowerCase();
      if (q) {
        list = list.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.id.toLowerCase().includes(q)
        );
      }
      if (role !== 'All') list = list.filter((u) => u.role === role);
      if (status !== 'All') list = list.filter((u) => u.status === status);
    }

    const header = ['User ID', 'Full Name', 'Email', 'Phone', 'Role', 'Company', 'Status', 'Verification', 'Registered At'];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = list.map((u) =>
      [u.id, u.name, u.email, u.phone, u.role, u.companyName, u.status, u.verificationStatus, u.createdAt || '']
        .map(escapeCsv)
        .join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');

    logAdminAudit(db, req.adminId, 'USER_EXPORT', `Exported ${list.length} user records`);
    writeDb(db);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="jobnest-users-${Date.now()}.csv"`);
    res.send(csv);
  });

  router.get('/users/audit-logs', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const logs = (db.superAdminAuditLogs || [])
      .filter((l) => l.action && l.action.startsWith('USER_'))
      .slice(-50)
      .reverse();
    res.json({ logs });
  });

  router.get('/users/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const found = findRawUserById(db, req.params.id);
    if (!found) return res.status(404).json({ error: 'User not found.' });

    const user = normalizeUser(found.raw, found.sourceType, db);
    const sessions = (db.userSessions || []).filter((s) => s.userId === user.id && !s.revokedAt);
    const loginHistory = (db.loginHistory || [])
      .filter((h) => h.userId === user.id)
      .slice(-15)
      .reverse();
    const auditLogs = (db.superAdminAuditLogs || [])
      .filter((l) => l.details && l.details.includes(user.email))
      .slice(-20)
      .reverse();

    const extraProfile =
      found.sourceType === 'candidate'
        ? {
            skills: found.raw.skills || [],
            experience: found.raw.experience || '',
            location: found.raw.location || '',
            applicationsCount: (db.applications || []).filter((a) => a.candidateId === user.id).length,
          }
        : found.sourceType === 'companyUser'
        ? {
            department: found.raw.department || 'Recruitment',
            jobsPosted: (db.jobs || []).filter((j) => j.companyId === user.companyId).length,
          }
        : {
            mfaEnabled: Boolean(found.raw.mfaEnabled),
            adminRole: found.raw.role,
          };

    res.json({ user, sessions, loginHistory, auditLogs, extraProfile });
  });

  router.patch('/users/:id', requireSuperAdminAuth, requireUserMgmtRole, (req, res) => {
    const { fullName, phone, role, reason } = req.body;
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ error: 'A reason is required for profile updates.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    const found = findRawUserById(db, req.params.id);
    if (!found) return res.status(404).json({ error: 'User not found.' });
    if (found.sourceType === 'superAdmin') {
      return res.status(403).json({ error: 'Protected Super Admin accounts cannot be modified here.' });
    }

    if (fullName && String(fullName).trim()) found.raw.fullName = String(fullName).trim();
    if (phone !== undefined) {
      if (found.sourceType === 'candidate') found.raw.mobile = String(phone).trim();
      else found.raw.phone = String(phone).trim();
    }
    if (role && found.sourceType === 'companyUser' && ['Recruiter', 'Company Owner'].includes(role)) {
      found.raw.role = role;
    }

    logAdminAudit(db, req.adminId, 'USER_PROFILE_UPDATED', `${found.raw.email} | Reason: ${reason}`);
    writeDb(db);
    res.json({ user: normalizeUser(found.raw, found.sourceType, db) });
  });

  router.post('/users/:id/status', requireSuperAdminAuth, requireUserMgmtRole, (req, res) => {
    const { status, reason } = req.body;
    if (!['Active', 'Suspended', 'Deactivated'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }
    if (status !== 'Active' && (!reason || !String(reason).trim())) {
      return res.status(400).json({ error: 'A reason is required when suspending or deactivating an account.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    const found = findRawUserById(db, req.params.id);
    if (!found) return res.status(404).json({ error: 'User not found.' });
    if (found.sourceType === 'superAdmin' && found.raw.role === 'Super Admin') {
      return res.status(403).json({ error: 'Protected Super Admin accounts cannot be suspended or deactivated.' });
    }
    if (found.raw.id === req.adminId) {
      return res.status(403).json({ error: 'You cannot modify your own account status.' });
    }

    found.raw.status = status;
    logAdminAudit(
      db,
      req.adminId,
      'USER_STATUS_UPDATED',
      `${found.raw.email} -> ${status}${reason ? ` | Reason: ${reason}` : ''}`
    );
    writeDb(db);
    if (io) io.to(`user:${found.raw.id}`).emit('user_status_updated', { userId: found.raw.id, status });
    res.json({ status: found.raw.status });
  });

  router.post('/users/:id/verify', requireSuperAdminAuth, requireUserMgmtRole, (req, res) => {
    const { emailVerified, phoneVerified, verificationStatus, reason } = req.body;
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ error: 'A reason is required for verification updates.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    const found = findRawUserById(db, req.params.id);
    if (!found) return res.status(404).json({ error: 'User not found.' });

    if (typeof emailVerified === 'boolean') found.raw.emailVerified = emailVerified;
    if (typeof phoneVerified === 'boolean') found.raw.phoneVerified = phoneVerified;
    if (['Verified', 'Pending', 'Rejected', 'Expired'].includes(verificationStatus)) {
      found.raw.verificationStatus = verificationStatus;
    }

    logAdminAudit(
      db,
      req.adminId,
      'USER_VERIFICATION_UPDATED',
      `${found.raw.email} -> ${found.raw.verificationStatus || 'Updated'} | Reason: ${reason}`
    );
    writeDb(db);
    res.json({ user: normalizeUser(found.raw, found.sourceType, db) });
  });

  router.post('/users/:id/reset-password', requireSuperAdminAuth, requireUserMgmtRole, rateLimit(20, 60000), (req, res) => {
    const { reason } = req.body;
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ error: 'A reason is required to initiate a password reset.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    const found = findRawUserById(db, req.params.id);
    if (!found) return res.status(404).json({ error: 'User not found.' });
    if (found.sourceType === 'superAdmin') {
      return res.status(403).json({ error: 'Use Super Admin security settings for administrator resets.' });
    }

    db.passwordResetTokens ||= [];
    db.passwordResetTokens.push({
      id: `prt-${crypto.randomUUID()}`,
      userId: found.raw.id,
      email: found.raw.email,
      tokenHash: crypto.createHash('sha256').update(crypto.randomUUID()).digest('hex'),
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      createdAt: new Date().toISOString(),
    });
    logAdminAudit(db, req.adminId, 'USER_PASSWORD_RESET_INITIATED', `${found.raw.email} | Reason: ${reason}`);
    writeDb(db);
    res.json({ message: `Secure password reset link queued for ${found.raw.email}.` });
  });

  router.post('/users/:id/revoke-sessions', requireSuperAdminAuth, requireUserMgmtRole, (req, res) => {
    const { reason } = req.body;
    const db = ensureSuperAdminCollections(readDb());
    const found = findRawUserById(db, req.params.id);
    if (!found) return res.status(404).json({ error: 'User not found.' });

    db.userSessions ||= [];
    const nowIso = new Date().toISOString();
    let revokedCount = 0;
    db.userSessions.forEach((s) => {
      if (s.userId === found.raw.id && !s.revokedAt) {
        s.revokedAt = nowIso;
        revokedCount += 1;
      }
    });
    logAdminAudit(
      db,
      req.adminId,
      'USER_SESSIONS_REVOKED',
      `${found.raw.email} (${revokedCount} sessions)${reason ? ` | Reason: ${reason}` : ''}`
    );
    writeDb(db);
    res.json({ revokedCount });
  });

  router.delete('/users/:id', requireSuperAdminAuth, requireUserMgmtRole, (req, res) => {
    const { reason, confirmEmail } = req.body || {};
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ error: 'A deletion reason is required.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    const found = findRawUserById(db, req.params.id);
    if (!found) return res.status(404).json({ error: 'User not found.' });
    if (found.sourceType === 'superAdmin') {
      return res.status(403).json({ error: 'Protected Super Admin accounts cannot be deleted.' });
    }
    if (String(confirmEmail || '').trim().toLowerCase() !== String(found.raw.email).toLowerCase()) {
      return res.status(400).json({ error: 'Confirmation email does not match user email.' });
    }

    const idx = found.collection.findIndex((x) => x.id === found.raw.id);
    if (idx !== -1) found.collection.splice(idx, 1);

    logAdminAudit(db, req.adminId, 'USER_DELETED', `${found.raw.email} | Reason: ${reason}`);
    writeDb(db);
    res.json({ deleted: true });
  });

  router.post('/users/bulk', requireSuperAdminAuth, requireUserMgmtRole, (req, res) => {
    const { userIds, action, reason } = req.body;
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'No users selected.' });
    }
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ error: 'A reason is required for bulk actions.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    let updatedCount = 0;
    let skippedCount = 0;

    userIds.forEach((id) => {
      const found = findRawUserById(db, id);
      if (!found || found.sourceType === 'superAdmin' || id === req.adminId) {
        skippedCount += 1;
        return;
      }
      if (action === 'suspend') {
        found.raw.status = 'Suspended';
        updatedCount += 1;
      } else if (action === 'activate') {
        found.raw.status = 'Active';
        updatedCount += 1;
      } else if (action === 'verify_email') {
        found.raw.emailVerified = true;
        found.raw.verificationStatus = 'Verified';
        updatedCount += 1;
      } else {
        skippedCount += 1;
      }
    });

    logAdminAudit(
      db,
      req.adminId,
      'USER_BULK_ACTION',
      `Action: ${action} | Updated: ${updatedCount}, Skipped: ${skippedCount} | Reason: ${reason}`
    );
    writeDb(db);
    res.json({ updatedCount, skippedCount });
  });

  // 6. ADMIN & ACCESS MANAGEMENT
  router.get('/admins', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const {
      search = '',
      role = 'All',
      status = 'All',
      sortBy = 'createdAt',
      sortDir = 'desc',
      page = '1',
      limit = '10',
    } = req.query;

    let list = db.superAdmins.map(sanitizeAdmin);
    const q = String(search).trim().toLowerCase();
    if (q) {
      list = list.filter(
        (a) =>
          (a.fullName || '').toLowerCase().includes(q) ||
          (a.email || '').toLowerCase().includes(q)
      );
    }
    if (role !== 'All') {
      list = list.filter((a) => a.role === role);
    }
    if (status !== 'All') {
      list = list.filter((a) => (a.status || 'Active') === status);
    }

    const dir = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => String(a[sortBy] ?? '').localeCompare(String(b[sortBy] ?? '')) * dir);

    const total = list.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const safePage = Math.min(pageNum, totalPages);
    const start = (safePage - 1) * limitNum;

    res.json({
      admins: list.slice(start, start + limitNum),
      total,
      page: safePage,
      limit: limitNum,
      totalPages,
      roles: ADMIN_ROLES,
    });
  });

  router.post('/admins', requireSuperAdminAuth, (req, res) => {
    if (req.adminRole !== 'Super Admin') {
      return res.status(403).json({ error: 'Only Super Admin can create administrator accounts.' });
    }
    const { fullName, email, role, password } = req.body;
    if (!fullName || !email || !role || !password) return res.status(400).json({ error: 'All fields are required.' });
    if (!ADMIN_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Invalid administrator role.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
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

  router.patch('/admins/:id', requireSuperAdminAuth, (req, res) => {
    if (req.adminRole !== 'Super Admin') {
      return res.status(403).json({ error: 'Only Super Admin can edit administrator accounts.' });
    }
    const { fullName, email, role } = req.body;
    const db = ensureSuperAdminCollections(readDb());
    const admin = db.superAdmins.find((a) => a.id === req.params.id);
    if (!admin) return res.status(404).json({ error: 'Administrator not found.' });

    if (role && !ADMIN_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Invalid administrator role.' });
    }
    if (admin.id === 'sa-root-1' && role && role !== 'Super Admin') {
      return res.status(403).json({ error: 'Root Super Admin role cannot be changed.' });
    }
    if (email) {
      const normalizedEmail = email.trim().toLowerCase();
      if (db.superAdmins.some((a) => a.id !== admin.id && a.email === normalizedEmail)) {
        return res.status(409).json({ error: 'Admin email already exists.' });
      }
      admin.email = normalizedEmail;
    }
    if (fullName && fullName.trim()) admin.fullName = fullName.trim();
    if (role) admin.role = role;

    logAdminAudit(db, req.adminId, 'ADMIN_UPDATED', `Updated ${admin.email} (${admin.role})`);
    writeDb(db);
    res.json({ admin: sanitizeAdmin(admin) });
  });

  router.post('/admins/:id/status', requireSuperAdminAuth, (req, res) => {
    if (req.adminRole !== 'Super Admin') {
      return res.status(403).json({ error: 'Only Super Admin can change administrator status.' });
    }
    const { status } = req.body;
    if (!['Active', 'Suspended'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    const admin = db.superAdmins.find((a) => a.id === req.params.id);
    if (!admin) return res.status(404).json({ error: 'Administrator not found.' });
    if (admin.id === 'sa-root-1' || admin.id === req.adminId) {
      return res.status(403).json({ error: 'You cannot suspend this administrator account.' });
    }
    admin.status = status;
    logAdminAudit(db, req.adminId, 'ADMIN_STATUS_UPDATED', `${admin.email} -> ${status}`);
    writeDb(db);
    res.json({ admin: sanitizeAdmin(admin) });
  });

  router.delete('/admins/:id', requireSuperAdminAuth, (req, res) => {
    if (req.adminRole !== 'Super Admin') {
      return res.status(403).json({ error: 'Only Super Admin can delete administrator accounts.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    const idx = db.superAdmins.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Administrator not found.' });
    const target = db.superAdmins[idx];
    if (target.id === 'sa-root-1' || target.id === req.adminId) {
      return res.status(403).json({ error: 'This administrator account cannot be deleted.' });
    }
    db.superAdmins.splice(idx, 1);
    logAdminAudit(db, req.adminId, 'ADMIN_DELETED', `Deleted ${target.email}`);
    writeDb(db);
    res.json({ deleted: true });
  });

  // 7. COMPANY MANAGEMENT & VERIFICATION CENTER
  const COMPANY_MGMT_ALLOWED_ROLES = ['Super Admin', 'Company Verification Admin'];

  function requireCompanyMgmtRole(req, res, next) {
    if (!COMPANY_MGMT_ALLOWED_ROLES.includes(req.adminRole)) {
      return res.status(403).json({ error: 'Forbidden. Insufficient privileges for Company Management.' });
    }
    next();
  }

  function enrichCompany(c, db) {
    const jobs = (db.jobs || []).filter((j) => j.companyId === c.id);
    const activeJobsCount = jobs.filter((j) => (j.status || 'Active') === 'Active').length;
    const owner = (db.companyUsers || []).find((u) => u.companyId === c.id && u.role === 'Company Owner')
      || (db.companyUsers || []).find((u) => u.companyId === c.id);
    const vStatus = c.verificationStatus || 'Approved';
    return {
      ...c,
      verificationStatus: vStatus,
      accountStatus: vStatus === 'Suspended' ? 'Suspended' : 'Active',
      officialEmail: c.email || owner?.email || '—',
      contactPhone: c.phone || owner?.phone || '—',
      hrContact: owner?.fullName || c.hrContact || '—',
      activeJobsCount,
      totalJobsCount: jobs.length,
      documentsCount: (c.documents || []).length,
      lastActivityAt: c.updatedAt || (c.verificationHistory?.[c.verificationHistory.length - 1]?.date) || c.createdAt || null,
    };
  }

  router.get('/companies', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const all = (db.companies || []).map((c) => enrichCompany(c, db));

    const kpis = {
      totalCompanies: all.length,
      verifiedCompanies: all.filter((c) => ['Verified', 'Approved'].includes(c.verificationStatus)).length,
      pendingVerification: all.filter((c) => ['Pending Review', 'Under Review', 'Pending', 'Re-verification Required'].includes(c.verificationStatus)).length,
      documentsPending: all.filter((c) => c.verificationStatus === 'Documents Pending').length,
      suspendedCompanies: all.filter((c) => c.verificationStatus === 'Suspended').length,
      rejectedApplications: all.filter((c) => c.verificationStatus === 'Rejected').length,
    };

    const industries = [...new Set(all.map((c) => c.industry).filter(Boolean))];
    const locations = [...new Set(all.map((c) => c.location).filter(Boolean))];

    const {
      search = '',
      verificationStatus = 'All',
      industry = 'All',
      location = 'All',
      dateFrom = '',
      dateTo = '',
      sortBy = 'newest',
      page = '1',
      limit = '10',
    } = req.query;

    let filtered = all;
    const q = String(search).trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (c) =>
          (c.name || '').toLowerCase().includes(q) ||
          (c.officialEmail || '').toLowerCase().includes(q) ||
          (c.id || '').toLowerCase().includes(q)
      );
    }
    if (verificationStatus !== 'All') {
      if (verificationStatus === 'Verified') {
        filtered = filtered.filter((c) => ['Verified', 'Approved'].includes(c.verificationStatus));
      } else if (verificationStatus === 'Pending') {
        filtered = filtered.filter((c) => ['Pending Review', 'Under Review', 'Pending', 'Re-verification Required'].includes(c.verificationStatus));
      } else {
        filtered = filtered.filter((c) => c.verificationStatus === verificationStatus);
      }
    }
    if (industry !== 'All') filtered = filtered.filter((c) => c.industry === industry);
    if (location !== 'All') filtered = filtered.filter((c) => c.location === location);
    if (dateFrom) {
      const fromTs = new Date(dateFrom).getTime();
      if (!Number.isNaN(fromTs)) filtered = filtered.filter((c) => c.createdAt && new Date(c.createdAt).getTime() >= fromTs);
    }
    if (dateTo) {
      const toTs = new Date(dateTo).getTime() + 86400000;
      if (!Number.isNaN(toTs)) filtered = filtered.filter((c) => c.createdAt && new Date(c.createdAt).getTime() <= toTs);
    }

    if (sortBy === 'name') {
      filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    } else {
      filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }

    const total = filtered.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const safePage = Math.min(pageNum, totalPages);
    const start = (safePage - 1) * limitNum;

    res.json({
      companies: filtered.slice(start, start + limitNum),
      total,
      page: safePage,
      limit: limitNum,
      totalPages,
      kpis,
      industries,
      locations,
    });
  });

  router.get('/companies/export', requireSuperAdminAuth, requireCompanyMgmtRole, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const all = (db.companies || []).map((c) => enrichCompany(c, db));
    const escapeCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Company ID', 'Name', 'Industry', 'Location', 'Official Email', 'Verification Status', 'Active Jobs', 'Registered At'];
    const rows = all.map((c) =>
      [c.id, c.name, c.industry, c.location, c.officialEmail, c.verificationStatus, c.activeJobsCount, c.createdAt || '']
        .map(escapeCsv)
        .join(',')
    );
    logAdminAudit(db, req.adminId, 'COMPANY_EXPORT', `Exported ${all.length} companies`);
    writeDb(db);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="jobnest-companies-${Date.now()}.csv"`);
    res.send([header.join(','), ...rows].join('\n'));
  });

  router.get('/companies/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const raw = (db.companies || []).find((c) => c.id === req.params.id);
    if (!raw) return res.status(404).json({ error: 'Company not found.' });

    const company = enrichCompany(raw, db);
    const jobs = (db.jobs || []).filter((j) => j.companyId === company.id);
    const jobIds = new Set(jobs.map((j) => j.id));
    const totalApplications = (db.applications || []).filter((a) => jobIds.has(a.jobId)).length;

    const recruitment = {
      totalJobs: jobs.length,
      activeJobs: jobs.filter((j) => (j.status || 'Active') === 'Active').length,
      pendingJobs: jobs.filter((j) => j.status === 'Pending').length,
      expiredJobs: jobs.filter((j) => j.status === 'Expired').length,
      closedJobs: jobs.filter((j) => j.status === 'Closed').length,
      totalApplications,
    };

    const duplicateNames = (db.companies || []).filter(
      (x) => x.id !== company.id && (x.name || '').toLowerCase() === (company.name || '').toLowerCase()
    ).length;
    const riskSignals = [];
    if (duplicateNames > 0) riskSignals.push({ level: 'medium', message: `${duplicateNames} other company record(s) share this name.` });
    if (!raw.website && !raw.description) riskSignals.push({ level: 'low', message: 'Missing company website and description.' });
    const rejections = (raw.verificationHistory || []).filter((h) => h.status === 'Rejected').length;
    if (rejections > 0) riskSignals.push({ level: 'medium', message: `${rejections} previous rejection(s) recorded.` });

    const auditLogs = (db.superAdminAuditLogs || [])
      .filter((l) => l.details && l.details.includes(company.name))
      .slice(-25)
      .reverse();

    res.json({
      company,
      documents: raw.documents || [],
      recruitment,
      riskSignals,
      auditLogs,
    });
  });

  router.post('/companies/:id/verify', requireSuperAdminAuth, requireCompanyMgmtRole, (req, res) => {
    const { status, note } = req.body;
    const allowedStatuses = [
      'Pending Review',
      'Documents Pending',
      'Under Review',
      'Verified',
      'Approved',
      'Rejected',
      'Suspended',
      'Re-verification Required',
    ];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid verification status.' });
    }
    if (['Rejected', 'Suspended'].includes(status) && (!note || !String(note).trim())) {
      return res.status(400).json({ error: `A reason is required when marking a company as ${status}.` });
    }

    const db = ensureSuperAdminCollections(readDb());
    const company = db.companies.find((c) => c.id === req.params.id);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    const prevStatus = company.verificationStatus || 'Approved';
    if (['Verified', 'Approved'].includes(prevStatus) && ['Verified', 'Approved'].includes(status)) {
      return res.status(409).json({ error: 'Company is already verified/approved.' });
    }

    company.verificationStatus = status;
    company.updatedAt = new Date().toISOString();
    company.verificationHistory ||= [];
    company.verificationHistory.push({
      status,
      previousStatus: prevStatus,
      adminId: req.adminId,
      date: company.updatedAt,
      note: note || `Updated by ${req.adminRole}`,
    });
    logAdminAudit(db, req.adminId, 'COMPANY_VERIFICATION_UPDATED', `${company.name}: ${prevStatus} -> ${status}${note ? ` | ${note}` : ''}`);
    writeDb(db);
    if (io) io.to(`company:${company.id}`).emit('company_verified', { companyId: company.id, status });
    res.json({ company: enrichCompany(company, db) });
  });

  router.post('/companies/:id/documents/:docId/review', requireSuperAdminAuth, requireCompanyMgmtRole, (req, res) => {
    const { decision, note } = req.body;
    if (!['Verified', 'Rejected', 'Replacement Requested'].includes(decision)) {
      return res.status(400).json({ error: 'Invalid document decision.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    const company = db.companies.find((c) => c.id === req.params.id);
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    const doc = (company.documents || []).find((d) => d.id === req.params.docId);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });

    doc.status = decision;
    doc.reviewNote = note || '';
    doc.reviewedAt = new Date().toISOString();
    doc.reviewedBy = req.adminId;

    logAdminAudit(db, req.adminId, 'COMPANY_DOCUMENT_REVIEWED', `${company.name} | ${doc.type || doc.name} -> ${decision}`);
    writeDb(db);
    res.json({ document: doc });
  });

  // 8. JOB MODERATION
  const JOB_MOD_ALLOWED_ROLES = ['Super Admin', 'Job Moderation Admin'];

  function requireJobModRole(req, res, next) {
    if (!JOB_MOD_ALLOWED_ROLES.includes(req.adminRole)) {
      return res.status(403).json({ error: 'Forbidden. Insufficient privileges for Job Moderation.' });
    }
    next();
  }

  function enrichJob(j, db) {
    const comp = (db.companies || []).find((c) => c.id === j.companyId || c.name === j.company);
    const applicantsCount = (db.applications || []).filter((a) => a.jobId === j.id).length;
    return {
      ...j,
      status: j.status || 'Active',
      company: j.company || comp?.name || '—',
      companyVerificationStatus: comp?.verificationStatus || 'Approved',
      applicantsCount,
    };
  }

  router.get('/jobs', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const all = (db.jobs || []).map((j) => enrichJob(j, db));

    const kpis = {
      totalJobs: all.length,
      pendingApproval: all.filter((j) => ['Pending Review', 'Pending'].includes(j.status)).length,
      activeJobs: all.filter((j) => ['Active', 'Approved'].includes(j.status)).length,
      rejectedJobs: all.filter((j) => j.status === 'Rejected').length,
      suspendedJobs: all.filter((j) => j.status === 'Suspended').length,
    };

    const companies = [...new Set(all.map((j) => j.company).filter(Boolean))];
    const jobTypes = [...new Set(all.map((j) => j.type || j.employmentType).filter(Boolean))];
    const workModes = [...new Set(all.map((j) => j.workMode).filter(Boolean))];

    const {
      search = '',
      status = 'All',
      company = 'All',
      jobType = 'All',
      workMode = 'All',
      dateFrom = '',
      dateTo = '',
      sortBy = 'newest',
      page = '1',
      limit = '10',
    } = req.query;

    let filtered = all;
    const q = String(search).trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (j) =>
          (j.title || '').toLowerCase().includes(q) ||
          (j.company || '').toLowerCase().includes(q) ||
          (j.location || '').toLowerCase().includes(q) ||
          (j.id || '').toLowerCase().includes(q)
      );
    }
    if (status !== 'All') {
      if (status === 'Pending Review') {
        filtered = filtered.filter((j) => ['Pending Review', 'Pending'].includes(j.status));
      } else if (status === 'Active') {
        filtered = filtered.filter((j) => ['Active', 'Approved'].includes(j.status));
      } else {
        filtered = filtered.filter((j) => j.status === status);
      }
    }
    if (company !== 'All') filtered = filtered.filter((j) => j.company === company);
    if (jobType !== 'All') filtered = filtered.filter((j) => (j.type || j.employmentType) === jobType);
    if (workMode !== 'All') filtered = filtered.filter((j) => j.workMode === workMode);
    if (dateFrom) {
      const fromTs = new Date(dateFrom).getTime();
      if (!Number.isNaN(fromTs)) filtered = filtered.filter((j) => j.createdAt && new Date(j.createdAt).getTime() >= fromTs);
    }
    if (dateTo) {
      const toTs = new Date(dateTo).getTime() + 86400000;
      if (!Number.isNaN(toTs)) filtered = filtered.filter((j) => j.createdAt && new Date(j.createdAt).getTime() <= toTs);
    }

    if (sortBy === 'title') filtered.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    else if (sortBy === 'oldest') filtered.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    else filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    const total = filtered.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const safePage = Math.min(pageNum, totalPages);
    const start = (safePage - 1) * limitNum;

    res.json({
      jobs: filtered.slice(start, start + limitNum),
      total,
      page: safePage,
      limit: limitNum,
      totalPages,
      kpis,
      companies,
      jobTypes,
      workModes,
    });
  });

  router.get('/jobs/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const raw = (db.jobs || []).find((j) => j.id === req.params.id);
    if (!raw) return res.status(404).json({ error: 'Job not found.' });
    const job = enrichJob(raw, db);
    const auditLogs = (db.superAdminAuditLogs || [])
      .filter((l) => l.action === 'JOB_MODERATED' && l.details && l.details.includes(job.title))
      .slice(-20)
      .reverse();
    res.json({ job, moderationHistory: raw.moderationHistory || [], auditLogs });
  });

  router.post('/jobs/:id/moderate', requireSuperAdminAuth, requireJobModRole, (req, res) => {
    const { status, reason } = req.body;
    const allowed = ['Pending Review', 'Active', 'Rejected', 'Suspended', 'Draft'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid job moderation status.' });
    }
    if (['Rejected', 'Suspended'].includes(status) && (!reason || !String(reason).trim())) {
      return res.status(400).json({ error: `A reason is required when marking a job as ${status}.` });
    }

    const db = ensureSuperAdminCollections(readDb());
    const job = db.jobs.find((j) => j.id === req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    const prev = job.status || 'Active';
    if (prev === 'Active' && status === 'Active') {
      return res.status(409).json({ error: 'Job is already Active.' });
    }

    job.status = status;
    job.moderationHistory ||= [];
    job.moderationHistory.push({
      previousStatus: prev,
      newStatus: status,
      action: status === 'Active' ? 'Approved' : status,
      adminId: req.adminId,
      reason: reason || 'Policy',
      timestamp: new Date().toISOString(),
    });
    logAdminAudit(db, req.adminId, 'JOB_MODERATED', `${job.title} (${job.id}): ${prev} -> ${status} (${reason || 'Policy'})`);
    writeDb(db);
    if (io) {
      io.emit('job_moderated', { jobId: job.id, status });
      if (job.companyId) io.to(`company:${job.companyId}`).emit('job_moderated', { jobId: job.id, status });
    }
    res.json({ job: enrichJob(job, db) });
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
  // 10. MASTER DATA MANAGEMENT
  const MASTER_DATA_CATEGORIES = [
    'Industry',
    'Skill',
    'Job Role',
    'Experience Level',
    'Education Qualification',
    'Employment Type',
    'Work Mode',
    'Department',
    'Company Size',
    'Job Level',
    'Certification',
    'Location',
    'Language',
    'Salary Frequency',
  ];

  router.get('/master-data', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const all = db.masterData || [];

    const kpis = {
      totalRecords: all.length,
      totalCategories: MASTER_DATA_CATEGORIES.length,
      activeValues: all.filter((i) => i.active !== false).length,
      inactiveValues: all.filter((i) => i.active === false).length,
    };

    const categoryDistribution = MASTER_DATA_CATEGORIES.map((cat) => ({
      category: cat,
      count: all.filter((i) => i.category === cat).length,
    }));

    const {
      search = '',
      category = 'All',
      status = 'All',
      sortBy = 'name',
      page = '1',
      limit = '20',
    } = req.query;

    let filtered = [...all];
    const q = String(search).trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (i) =>
          (i.name || '').toLowerCase().includes(q) ||
          (i.category || '').toLowerCase().includes(q)
      );
    }
    if (category !== 'All') filtered = filtered.filter((i) => i.category === category);
    if (status === 'Active') filtered = filtered.filter((i) => i.active !== false);
    if (status === 'Inactive') filtered = filtered.filter((i) => i.active === false);

    if (sortBy === 'newest') filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    else if (sortBy === 'oldest') filtered.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    else filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));

    const total = filtered.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const safePage = Math.min(pageNum, totalPages);
    const start = (safePage - 1) * limitNum;

    res.json({
      items: filtered.slice(start, start + limitNum),
      total,
      page: safePage,
      limit: limitNum,
      totalPages,
      kpis,
      categories: MASTER_DATA_CATEGORIES,
      categoryDistribution,
    });
  });

  router.post('/master-data', requireSuperAdminAuth, (req, res) => {
    const { category, name } = req.body;
    const trimmed = String(name || '').trim();
    if (!category || !trimmed) return res.status(400).json({ error: 'Category and value name are required.' });
    if (!MASTER_DATA_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Invalid master data category.' });
    }
    if (trimmed.length > 100) return res.status(400).json({ error: 'Value name must be 100 characters or less.' });

    const db = ensureSuperAdminCollections(readDb());
    const dup = db.masterData.some(
      (i) => i.category === category && (i.name || '').trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (dup) return res.status(409).json({ error: `"${trimmed}" already exists in ${category}.` });

    const now = new Date().toISOString();
    const item = { id: `md-${crypto.randomUUID()}`, category, name: trimmed, active: true, createdAt: now, updatedAt: now };
    db.masterData.push(item);
    logAdminAudit(db, req.adminId, 'MASTER_DATA_CREATED', `${category}: ${trimmed}`);
    writeDb(db);
    res.status(201).json({ item });
  });

  router.patch('/master-data/:id', requireSuperAdminAuth, (req, res) => {
    const { category, name } = req.body;
    const trimmed = String(name || '').trim();
    if (!trimmed) return res.status(400).json({ error: 'Value name is required.' });
    const db = ensureSuperAdminCollections(readDb());
    const item = db.masterData.find((i) => i.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Master data record not found.' });

    const nextCat = category && MASTER_DATA_CATEGORIES.includes(category) ? category : item.category;
    const dup = db.masterData.some(
      (i) => i.id !== item.id && i.category === nextCat && (i.name || '').trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (dup) return res.status(409).json({ error: `"${trimmed}" already exists in ${nextCat}.` });

    const prev = `${item.category}: ${item.name}`;
    item.category = nextCat;
    item.name = trimmed;
    item.updatedAt = new Date().toISOString();
    logAdminAudit(db, req.adminId, 'MASTER_DATA_UPDATED', `${prev} -> ${nextCat}: ${trimmed}`);
    writeDb(db);
    res.json({ item });
  });

  router.post('/master-data/:id/status', requireSuperAdminAuth, (req, res) => {
    const { active } = req.body;
    const db = ensureSuperAdminCollections(readDb());
    const item = db.masterData.find((i) => i.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Master data record not found.' });
    item.active = Boolean(active);
    item.updatedAt = new Date().toISOString();
    logAdminAudit(
      db,
      req.adminId,
      item.active ? 'MASTER_DATA_ACTIVATED' : 'MASTER_DATA_DEACTIVATED',
      `${item.category}: ${item.name}`
    );
    writeDb(db);
    res.json({ item });
  });

  router.delete('/master-data/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const idx = db.masterData.findIndex((i) => i.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Master data record not found.' });
    const item = db.masterData[idx];

    const valLower = (item.name || '').toLowerCase();
    const inUse =
      (db.jobs || []).some((j) => (j.skills || []).some((s) => String(s).toLowerCase() === valLower) || String(j.workMode || '').toLowerCase() === valLower) ||
      (db.companies || []).some((c) => String(c.industry || '').toLowerCase() === valLower);

    if (inUse) {
      return res.status(409).json({ error: `"${item.name}" is currently referenced by existing jobs or companies. Deactivate it instead.` });
    }

    db.masterData.splice(idx, 1);
    logAdminAudit(db, req.adminId, 'MASTER_DATA_DELETED', `${item.category}: ${item.name}`);
    writeDb(db);
    res.json({ deleted: true });
  });

  router.post('/master-data/import', requireSuperAdminAuth, (req, res) => {
    const { rows } = req.body;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: 'No rows provided for import.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    let importedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    const errors = [];
    const now = new Date().toISOString();

    rows.forEach((r, idx) => {
      const cat = String(r.category || '').trim();
      const name = String(r.name || '').trim();
      if (!MASTER_DATA_CATEGORIES.includes(cat) || !name) {
        failedCount += 1;
        errors.push(`Row ${idx + 1}: Invalid category or empty name.`);
        return;
      }
      const dup = db.masterData.some(
        (i) => i.category === cat && (i.name || '').trim().toLowerCase() === name.toLowerCase()
      );
      if (dup) {
        skippedCount += 1;
        return;
      }
      db.masterData.push({ id: `md-${crypto.randomUUID()}`, category: cat, name, active: r.active !== false, createdAt: now, updatedAt: now });
      importedCount += 1;
    });

    logAdminAudit(db, req.adminId, 'MASTER_DATA_IMPORTED', `Imported: ${importedCount}, Skipped: ${skippedCount}, Failed: ${failedCount}`);
    writeDb(db);
    res.json({ importedCount, skippedCount, failedCount, errors });
  });

  router.get('/master-data/export', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const all = db.masterData || [];
    const escapeCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['ID', 'Category', 'Value', 'Status', 'Created At', 'Updated At'];
    const rows = all.map((i) =>
      [i.id, i.category, i.name, i.active !== false ? 'Active' : 'Inactive', i.createdAt || '', i.updatedAt || ''].map(escapeCsv).join(',')
    );
    logAdminAudit(db, req.adminId, 'MASTER_DATA_EXPORTED', `Exported ${all.length} master data records`);
    writeDb(db);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="jobnest-master-data-${Date.now()}.csv"`);
    res.send([header.join(','), ...rows].join('\n'));
  });

  router.get('/master-data/audit-logs', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const logs = (db.superAdminAuditLogs || [])
      .filter((l) => l.action && l.action.startsWith('MASTER_DATA_'))
      .slice(-50)
      .reverse();
    res.json({ logs });
  });

  // 11. WEBSITE & CONTENT MANAGEMENT (ENTERPRISE CMS)
  function syncContentLifecycle(db) {
    const now = Date.now();
    let changed = false;
    (db.websiteContent || []).forEach((item) => {
      if (item.status === 'Scheduled' && item.startDate && new Date(item.startDate).getTime() <= now) {
        item.status = 'Published';
        item.updatedAt = new Date().toISOString();
        changed = true;
      }
      if (item.status === 'Published' && item.expiryDate && new Date(item.expiryDate).getTime() <= now) {
        item.status = 'Expired';
        item.updatedAt = new Date().toISOString();
        changed = true;
      }
    });
    if (changed) writeDb(db);
  }

  router.get('/content/public', (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    syncContentLifecycle(db);
    const published = (db.websiteContent || []).filter((c) => c.status === 'Published');
    res.json({
      banners: published.filter((c) => c.type === 'Banner'),
      announcements: published.filter((c) => c.type === 'Announcement'),
      faqs: published.filter((c) => c.type === 'FAQ'),
      pages: published.filter((c) => c.type === 'Page'),
      blogs: published.filter((c) => c.type === 'Blog'),
    });
  });

  router.get('/content', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    db.cmsMedia ||= [];
    syncContentLifecycle(db);

    const all = db.websiteContent || [];
    const kpis = {
      totalContent: all.length,
      publishedContent: all.filter((c) => c.status === 'Published').length,
      draftContent: all.filter((c) => c.status === 'Draft').length,
      scheduledContent: all.filter((c) => c.status === 'Scheduled').length,
      expiredContent: all.filter((c) => c.status === 'Expired').length,
      pendingApproval: all.filter((c) => c.status === 'Pending Approval').length,
    };

    const { type = 'All', status = 'All', search = '', page = '1', limit = '20' } = req.query;
    let filtered = [...all];
    if (type !== 'All') filtered = filtered.filter((c) => c.type === type);
    if (status !== 'All') filtered = filtered.filter((c) => c.status === status);
    const q = String(search).trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (c) =>
          (c.title || '').toLowerCase().includes(q) ||
          (c.category || '').toLowerCase().includes(q) ||
          (c.slug || '').toLowerCase().includes(q)
      );
    }
    filtered.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));

    const total = filtered.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const safePage = Math.min(pageNum, totalPages);
    const start = (safePage - 1) * limitNum;

    const auditLogs = (db.superAdminAuditLogs || [])
      .filter((l) => l.action && l.action.startsWith('CONTENT_'))
      .slice(-40)
      .reverse();

    res.json({
      content: filtered.slice(start, start + limitNum),
      total,
      page: safePage,
      limit: limitNum,
      totalPages,
      kpis,
      media: db.cmsMedia,
      auditLogs,
    });
  });

  router.post('/content', requireSuperAdminAuth, (req, res) => {
    const { type = 'Banner', title, status = 'Draft', slug, ...rest } = req.body;
    if (!title || !String(title).trim()) return res.status(400).json({ error: 'Title is required.' });
    const db = ensureSuperAdminCollections(readDb());
    if (slug) {
      const dupSlug = db.websiteContent.some((c) => c.slug && c.slug.toLowerCase() === String(slug).trim().toLowerCase());
      if (dupSlug) return res.status(409).json({ error: 'URL slug already exists.' });
    }
    const now = new Date().toISOString();
    const item = {
      id: `cnt-${crypto.randomUUID()}`,
      type,
      title: String(title).trim(),
      slug: slug ? String(slug).trim().toLowerCase() : undefined,
      status,
      ...rest,
      createdBy: req.adminId,
      updatedBy: req.adminId,
      createdAt: now,
      updatedAt: now,
      revisions: [],
    };
    db.websiteContent.push(item);
    logAdminAudit(db, req.adminId, 'CONTENT_CREATED', `${type}: ${item.title} (${status})`);
    writeDb(db);
    res.status(201).json({ item });
  });

  router.patch('/content/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const item = db.websiteContent.find((c) => c.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Content item not found.' });

    const { slug, title, ...rest } = req.body;
    if (slug) {
      const dupSlug = db.websiteContent.some((c) => c.id !== item.id && c.slug && c.slug.toLowerCase() === String(slug).trim().toLowerCase());
      if (dupSlug) return res.status(409).json({ error: 'URL slug already exists.' });
    }

    item.revisions ||= [];
    item.revisions.push({
      title: item.title,
      status: item.status,
      body: item.body || item.description || '',
      savedAt: new Date().toISOString(),
      savedBy: req.adminId,
    });

    if (title !== undefined) item.title = String(title).trim();
    if (slug !== undefined) item.slug = String(slug).trim().toLowerCase();
    Object.assign(item, rest);
    item.updatedBy = req.adminId;
    item.updatedAt = new Date().toISOString();

    logAdminAudit(db, req.adminId, 'CONTENT_UPDATED', `${item.type}: ${item.title}`);
    writeDb(db);
    res.json({ item });
  });

  router.post('/content/:id/status', requireSuperAdminAuth, (req, res) => {
    const { status, reason } = req.body;
    const allowed = ['Draft', 'Pending Approval', 'Approved', 'Published', 'Scheduled', 'Unpublished', 'Expired', 'Archived'];
    if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid content status.' });
    const db = ensureSuperAdminCollections(readDb());
    const item = db.websiteContent.find((c) => c.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Content item not found.' });

    const prev = item.status;
    item.status = status;
    item.updatedBy = req.adminId;
    item.updatedAt = new Date().toISOString();
    logAdminAudit(db, req.adminId, 'CONTENT_STATUS_UPDATED', `${item.title}: ${prev} -> ${status}${reason ? ` | ${reason}` : ''}`);
    writeDb(db);
    res.json({ item });
  });

  router.delete('/content/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const idx = db.websiteContent.findIndex((c) => c.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Content item not found.' });
    const [removed] = db.websiteContent.splice(idx, 1);
    logAdminAudit(db, req.adminId, 'CONTENT_DELETED', `${removed.type}: ${removed.title}`);
    writeDb(db);
    res.json({ deleted: true });
  });

  router.post('/content/media', requireSuperAdminAuth, (req, res) => {
    const { name, category = 'General', mimeType = 'image/png', size = 0, url } = req.body;
    if (!name || !url) return res.status(400).json({ error: 'Media name and URL are required.' });
    const db = ensureSuperAdminCollections(readDb());
    db.cmsMedia ||= [];
    const media = {
      id: `med-${crypto.randomUUID()}`,
      name: String(name).trim(),
      category,
      mimeType,
      size,
      url,
      uploadedBy: req.adminId,
      createdAt: new Date().toISOString(),
    };
    db.cmsMedia.push(media);
    logAdminAudit(db, req.adminId, 'CONTENT_MEDIA_UPLOADED', `${media.name} (${media.mimeType})`);
    writeDb(db);
    res.status(201).json({ media });
  });

  router.delete('/content/media/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    db.cmsMedia ||= [];
    const idx = db.cmsMedia.findIndex((m) => m.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Media not found.' });
    const [removed] = db.cmsMedia.splice(idx, 1);
    logAdminAudit(db, req.adminId, 'CONTENT_MEDIA_DELETED', removed.name);
    writeDb(db);
    res.json({ deleted: true });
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

  // 12. ADVERTISEMENTS (Complete Flash Advertisement Management System)
  router.get('/advertisements', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const changed = syncAdvertisementStatuses(db);
    if (changed) writeDb(db);

    let list = [...db.advertisements];
    const { status, type, placement, search } = req.query;
    if (status && status !== 'All') {
      list = list.filter((a) => a.status === status);
    }
    if (type && type !== 'All') {
      list = list.filter((a) => a.advertisementType === type);
    }
    if (placement && placement !== 'All') {
      list = list.filter((a) => Array.isArray(a.placements) && a.placements.includes(placement));
    }
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (a) =>
          (a.advertisementName || '').toLowerCase().includes(q) ||
          (a.title || '').toLowerCase().includes(q) ||
          (a.companyName || '').toLowerCase().includes(q)
      );
    }
    res.json({ advertisements: list, settings: db.advertisementSettings });
  });

  router.get('/advertisements/analytics', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    syncAdvertisementStatuses(db);
    const ads = db.advertisements;
    const totalAds = ads.length;
    const activeAds = ads.filter((a) => a.status === 'Active').length;
    const scheduledAds = ads.filter((a) => a.status === 'Scheduled').length;
    const expiredAds = ads.filter((a) => a.status === 'Expired').length;
    const draftAds = ads.filter((a) => a.status === 'Draft').length;
    const totalImpressions = ads.reduce((sum, a) => sum + (a.impressions || 0), 0);
    const totalClicks = ads.reduce((sum, a) => sum + (a.clicks || 0), 0);
    const totalUniqueClicks = ads.reduce((sum, a) => sum + (a.uniqueClicks || 0), 0);
    const ctr = totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0;

    const performance = ads.map((a) => ({
      id: a.id,
      advertisementName: a.advertisementName || a.title,
      companyName: a.companyName || a.advertiser || '—',
      advertisementType: a.advertisementType || 'Flash Offer',
      status: a.status,
      impressions: a.impressions || 0,
      clicks: a.clicks || 0,
      uniqueClicks: a.uniqueClicks || 0,
      ctr: a.impressions > 0 ? Number((((a.clicks || 0) / a.impressions) * 100).toFixed(2)) : 0,
      isDemo: Boolean(a.isDemo),
    }));

    res.json({
      summary: {
        totalAds,
        activeAds,
        scheduledAds,
        expiredAds,
        draftAds,
        totalImpressions,
        totalClicks,
        totalUniqueClicks,
        ctr,
      },
      performance,
    });
  });

  router.get('/advertisements/settings', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    ensureAdvertisementCollections(db);
    res.json({ settings: db.advertisementSettings });
  });

  router.patch('/advertisements/settings', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    ensureAdvertisementCollections(db);
    const allowed = ['enabled', 'timezone', 'popupDelayMs', 'defaultFrequency', 'allowDemoData'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        db.advertisementSettings[key] = req.body[key];
      }
    }
    writeDb(db);
    res.json({ settings: db.advertisementSettings });
  });

  router.post('/advertisements/upload', requireSuperAdminAuth, (req, res) => {
    try {
      const { dataUrl, prefix } = req.body;
      const url = saveUploadedAdImage(dataUrl, prefix || 'ad');
      res.json({ url });
    } catch (err) {
      res.status(400).json({ error: err.message || 'Image upload failed.' });
    }
  });

  router.delete('/advertisements/demo', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    ensureAdvertisementCollections(db);
    const before = db.advertisements.length;
    db.advertisements = db.advertisements.filter((a) => !a.isDemo);
    writeDb(db);
    res.json({ removed: before - db.advertisements.length });
  });

  router.post('/advertisements/seed-demo', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    ensureAdvertisementCollections(db);
    const existingIds = new Set(db.advertisements.map((a) => a.id));
    const demos = buildDemoAdvertisements().filter((d) => !existingIds.has(d.id));
    db.advertisements = [...demos, ...db.advertisements];
    logAdminAudit(db, req.adminId, 'ADVERTISEMENT_DEMO_SEEDED', `Seeded ${demos.length} demo ads`);
    writeDb(db);
    res.json({ added: demos.length });
  });

  router.post('/advertisements/:id/duplicate', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    ensureAdvertisementCollections(db);
    const src = db.advertisements.find((a) => a.id === req.params.id);
    if (!src) return res.status(404).json({ error: 'Advertisement not found.' });
    const copy = {
      ...src,
      id: `ad-${crypto.randomUUID()}`,
      title: `${src.title} (Copy)`,
      status: 'Draft',
      impressions: 0,
      clicks: 0,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    db.advertisements.unshift(copy);
    logAdminAudit(db, req.adminId, 'ADVERTISEMENT_DUPLICATED', `Duplicated ${src.title}`);
    writeDb(db);
    res.status(201).json({ advertisement: copy });
  });

  router.post('/advertisements/:id/approve', requireSuperAdminAuth, (req, res) => {
    const { decision, reason } = req.body;
    if (!['Approved', 'Rejected'].includes(decision)) {
      return res.status(400).json({ error: 'Decision must be Approved or Rejected.' });
    }
    if (decision === 'Rejected' && (!reason || !String(reason).trim())) {
      return res.status(400).json({ error: 'A rejection reason is required.' });
    }
    const db = ensureSuperAdminCollections(readDb());
    ensureAdvertisementCollections(db);
    const ad = db.advertisements.find((a) => a.id === req.params.id);
    if (!ad) return res.status(404).json({ error: 'Advertisement not found.' });

    ad.approvalStatus = decision;
    ad.approvalReason = reason || '';
    ad.status = decision === 'Approved' ? 'Active' : 'Inactive';
    logAdminAudit(db, req.adminId, `ADVERTISEMENT_${decision.toUpperCase()}`, `${ad.title}${reason ? ` | ${reason}` : ''}`);
    writeDb(db);
    res.json({ advertisement: ad });
  });

  router.get('/advertisements/audit-logs', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const logs = (db.superAdminAuditLogs || [])
      .filter((l) => l.action && (l.action.startsWith('ADVERTISEMENT_') || l.action.startsWith('AD_')))
      .slice(-50)
      .reverse();
    res.json({ logs });
  });

  router.post('/advertisements', requireSuperAdminAuth, (req, res) => {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const companyName = String(body.companyName || body.advertiser || '').trim();
    const destinationUrl = String(body.destinationUrl || body.ctaUrl || '').trim();

    if (!title || !companyName) {
      return res.status(400).json({ error: 'Advertisement Title and Company Name are required.' });
    }
    if (!isValidDestinationUrl(destinationUrl)) {
      return res.status(400).json({ error: 'A valid internal (/...) or http(s):// Destination URL is required.' });
    }
    if (body.externalUrl && !isValidDestinationUrl(body.externalUrl)) {
      return res.status(400).json({ error: 'External Website URL must be a valid http(s):// URL.' });
    }

    const startDt = body.startDatetime ? new Date(body.startDatetime) : new Date();
    const durationDays = Math.max(1, Number(body.durationDays) || 7);
    const expiryDt = body.expiryDatetime
      ? new Date(body.expiryDatetime)
      : new Date(startDt.getTime() + durationDays * 86400000);

    if (expiryDt <= startDt) {
      return res.status(400).json({ error: 'Expiry date/time must be after start date/time.' });
    }

    let status = body.status || 'Active';
    if (status === 'Active' && startDt.getTime() > Date.now()) {
      status = 'Scheduled';
    }

    const db = ensureSuperAdminCollections(readDb());
    ensureAdvertisementCollections(db);
    const nowIso = new Date().toISOString();

    const ad = {
      id: `ad-${crypto.randomUUID()}`,
      advertisementName: String(body.advertisementName || title).trim(),
      title,
      companyName,
      companyLogo: body.companyLogo || '',
      bannerImage: body.bannerImage || '',
      description: String(body.description || '').trim(),
      highlights: Array.isArray(body.highlights) ? body.highlights : [],
      ctaText: String(body.ctaText || 'Explore Opportunities').trim(),
      destinationUrl,
      externalUrl: String(body.externalUrl || '').trim(),
      advertisementType: body.advertisementType || 'Flash Offer',
      placements: Array.isArray(body.placements) && body.placements.length > 0
        ? body.placements
        : ['Landing Page Flash Popup'],
      startDatetime: startDt.toISOString(),
      expiryDatetime: expiryDt.toISOString(),
      durationDays,
      displayFrequency: body.displayFrequency || 'once_per_session',
      maxDisplayCount: Math.max(1, Number(body.maxDisplayCount) || 1),
      priority: Number(body.priority) || 50,
      status,
      isDemo: Boolean(body.isDemo),
      impressions: 0,
      clicks: 0,
      uniqueClicks: 0,
      clickVisitors: [],
      createdBy: req.superAdmin?.email || 'Super Admin',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.advertisements.unshift(ad);
    writeDb(db);
    res.status(201).json({ ad });
  });

  router.patch('/advertisements/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    ensureAdvertisementCollections(db);
    const idx = db.advertisements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Advertisement not found.' });

    if (req.body.destinationUrl !== undefined && !isValidDestinationUrl(req.body.destinationUrl)) {
      return res.status(400).json({ error: 'Invalid Destination URL.' });
    }
    if (req.body.externalUrl && !isValidDestinationUrl(req.body.externalUrl)) {
      return res.status(400).json({ error: 'Invalid External Website URL.' });
    }

    const allowedAdFields = [
      'advertisementName', 'title', 'companyName', 'companyLogo', 'bannerImage',
      'description', 'highlights', 'ctaText', 'destinationUrl', 'externalUrl',
      'advertisementType', 'placements', 'startDatetime', 'expiryDatetime',
      'durationDays', 'displayFrequency', 'maxDisplayCount', 'priority', 'status',
    ];
    for (const key of allowedAdFields) {
      if (req.body[key] !== undefined) {
        db.advertisements[idx][key] = req.body[key];
      }
    }
    db.advertisements[idx].updatedAt = new Date().toISOString();
    syncAdvertisementStatuses(db);
    writeDb(db);
    res.json({ ad: db.advertisements[idx] });
  });

  router.post('/advertisements/:id/extend', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    ensureAdvertisementCollections(db);
    const ad = db.advertisements.find((a) => a.id === req.params.id);
    if (!ad) return res.status(404).json({ error: 'Advertisement not found.' });

    const days = Math.max(1, Number(req.body?.days) || 7);
    const baseMs = Math.max(Date.now(), new Date(ad.expiryDatetime || Date.now()).getTime());
    ad.expiryDatetime = new Date(baseMs + days * 86400000).toISOString();
    ad.durationDays = (ad.durationDays || 0) + days;
    if (ad.status === 'Expired') ad.status = 'Active';
    ad.updatedAt = new Date().toISOString();
    writeDb(db);
    res.json({ ad });
  });

  router.delete('/advertisements/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    ensureAdvertisementCollections(db);
    db.advertisements = db.advertisements.filter((a) => a.id !== req.params.id);
    writeDb(db);
    res.json({ deleted: true });
  });

  // 13. FINANCE & SUBSCRIPTIONS
  function ensureFinanceCollections(db) {
    db.subscriptionPlans ||= [
      { id: 'plan-free', name: 'Free / Starter', price: '₹0', monthlyPrice: 0, yearlyPrice: 0, jobLimit: 3, teamLimit: 2, storageGb: 1, analytics: false, apiAccess: false, prioritySupport: false, active: true },
      { id: 'plan-growth', name: 'Growth', price: '₹4,999/mo', monthlyPrice: 4999, yearlyPrice: 49990, jobLimit: 25, teamLimit: 10, storageGb: 25, analytics: true, apiAccess: false, prioritySupport: true, active: true },
      { id: 'plan-enterprise', name: 'Enterprise', price: '₹19,999/mo', monthlyPrice: 19999, yearlyPrice: 199990, jobLimit: 999, teamLimit: 100, storageGb: 250, analytics: true, apiAccess: true, prioritySupport: true, active: true },
    ];
    db.companySubscriptions ||= [];
    db.financeTransactions ||= [];
    db.financeInvoices ||= [];
    db.financeCoupons ||= [];
    db.financeSettings ||= {
      currency: 'INR',
      gstEnabled: true,
      gstRate: 18,
      cgstRate: 9,
      sgstRate: 9,
      igstRate: 18,
      gracePeriodDays: 7,
      autoRenewalDefault: false,
    };
    return db;
  }

  router.get('/finance', requireSuperAdminAuth, (req, res) => {
    const db = ensureFinanceCollections(ensureSuperAdminCollections(readDb()));
    const subscriptions = (db.companies || []).map((c) => {
      const existing = db.companySubscriptions.find((s) => s.companyId === c.id);
      const planName = existing?.planName || c.plan || 'Free / Starter';
      const planObj = db.subscriptionPlans.find((p) => p.name === planName) || db.subscriptionPlans[0];
      return {
        id: existing?.id || `sub-${c.id}`,
        companyId: c.id,
        companyName: c.name,
        planName,
        billingCycle: existing?.billingCycle || 'Monthly',
        amount: planObj?.monthlyPrice || 0,
        status: existing?.status || (c.verificationStatus === 'Suspended' ? 'Suspended' : 'Active'),
        paymentStatus: existing?.paymentStatus || (planObj?.monthlyPrice > 0 ? 'Paid' : 'Free'),
        startDate: existing?.startDate || c.createdAt || null,
        renewalDate: existing?.renewalDate || null,
      };
    });

    const plans = db.subscriptionPlans.map((p) => ({
      ...p,
      activeCompanies: subscriptions.filter((s) => s.planName === p.name && s.status === 'Active').length,
    }));

    const mrr = subscriptions.filter((s) => s.status === 'Active').reduce((sum, s) => sum + (s.amount || 0), 0);
    const collectedRevenue = db.financeTransactions.filter((t) => t.status === 'Success').reduce((sum, t) => sum + (t.amount || 0), 0);
    const kpis = {
      totalCompanies: (db.companies || []).length,
      activeSubscriptions: subscriptions.filter((s) => s.status === 'Active').length,
      freeCompanies: subscriptions.filter((s) => s.planName === 'Free / Starter').length,
      paidSubscriptions: subscriptions.filter((s) => s.planName !== 'Free / Starter' && s.status === 'Active').length,
      growthCompanies: subscriptions.filter((s) => s.planName === 'Growth').length,
      enterpriseCompanies: subscriptions.filter((s) => s.planName === 'Enterprise').length,
      mrr,
      arr: mrr * 12,
      collectedRevenue,
      pendingPayments: db.financeTransactions.filter((t) => t.status === 'Pending').length,
      failedPayments: db.financeTransactions.filter((t) => t.status === 'Failed').length,
      expiringSoon: subscriptions.filter((s) => s.status === 'Expiring Soon').length,
    };

    const auditLogs = (db.superAdminAuditLogs || [])
      .filter((l) => l.action && l.action.startsWith('FINANCE_'))
      .slice(-50)
      .reverse();

    res.json({
      plans,
      subscriptions,
      transactions: db.financeTransactions,
      invoices: db.financeInvoices,
      coupons: db.financeCoupons,
      settings: db.financeSettings,
      kpis,
      auditLogs,
    });
  });

  router.patch('/finance/plans/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureFinanceCollections(ensureSuperAdminCollections(readDb()));
    const plan = db.subscriptionPlans.find((p) => p.id === req.params.id);
    if (!plan) return res.status(404).json({ error: 'Plan not found.' });
    const { monthlyPrice, yearlyPrice, jobLimit, teamLimit, storageGb, active } = req.body;
    if (monthlyPrice !== undefined) {
      plan.monthlyPrice = Number(monthlyPrice);
      plan.price = plan.monthlyPrice === 0 ? '₹0' : `₹${plan.monthlyPrice.toLocaleString('en-IN')}/mo`;
    }
    if (yearlyPrice !== undefined) plan.yearlyPrice = Number(yearlyPrice);
    if (jobLimit !== undefined) plan.jobLimit = Number(jobLimit);
    if (teamLimit !== undefined) plan.teamLimit = Number(teamLimit);
    if (storageGb !== undefined) plan.storageGb = Number(storageGb);
    if (typeof active === 'boolean') plan.active = active;
    logAdminAudit(db, req.adminId, 'FINANCE_PLAN_UPDATED', `${plan.name} (${plan.price})`);
    writeDb(db);
    res.json({ plan });
  });

  router.post('/finance/subscriptions/:companyId', requireSuperAdminAuth, (req, res) => {
    const { planName, status, billingCycle = 'Monthly', reason } = req.body;
    const db = ensureFinanceCollections(ensureSuperAdminCollections(readDb()));
    const company = (db.companies || []).find((c) => c.id === req.params.companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    let sub = db.companySubscriptions.find((s) => s.companyId === company.id);
    if (!sub) {
      sub = { id: `sub-${company.id}`, companyId: company.id, startDate: new Date().toISOString() };
      db.companySubscriptions.push(sub);
    }
    if (planName) {
      sub.planName = planName;
      company.plan = planName;
    }
    if (status) sub.status = status;
    sub.billingCycle = billingCycle;
    sub.updatedAt = new Date().toISOString();

    logAdminAudit(db, req.adminId, 'FINANCE_SUBSCRIPTION_UPDATED', `${company.name}: ${sub.planName} (${sub.status})${reason ? ` | ${reason}` : ''}`);
    writeDb(db);
    res.json({ subscription: sub });
  });

  router.post('/finance/coupons', requireSuperAdminAuth, (req, res) => {
    const { code, name, discountType = 'percentage', discountValue, expiryDate, usageLimit = 100 } = req.body;
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode || !name || !discountValue) return res.status(400).json({ error: 'Code, name, and discount value are required.' });
    const db = ensureFinanceCollections(ensureSuperAdminCollections(readDb()));
    if (db.financeCoupons.some((c) => c.code === cleanCode)) {
      return res.status(409).json({ error: 'Coupon code already exists.' });
    }
    const coupon = {
      id: `cpn-${crypto.randomUUID()}`,
      code: cleanCode,
      name: String(name).trim(),
      discountType,
      discountValue: Number(discountValue),
      expiryDate: expiryDate || null,
      usageLimit: Number(usageLimit),
      usedCount: 0,
      active: true,
      createdAt: new Date().toISOString(),
    };
    db.financeCoupons.push(coupon);
    logAdminAudit(db, req.adminId, 'FINANCE_COUPON_CREATED', `${coupon.code} (${coupon.discountValue})`);
    writeDb(db);
    res.status(201).json({ coupon });
  });

  router.post('/finance/coupons/:id/status', requireSuperAdminAuth, (req, res) => {
    const db = ensureFinanceCollections(ensureSuperAdminCollections(readDb()));
    const coupon = db.financeCoupons.find((c) => c.id === req.params.id);
    if (!coupon) return res.status(404).json({ error: 'Coupon not found.' });
    coupon.active = !coupon.active;
    logAdminAudit(db, req.adminId, 'FINANCE_COUPON_STATUS', `${coupon.code} -> ${coupon.active ? 'Active' : 'Inactive'}`);
    writeDb(db);
    res.json({ coupon });
  });

  router.put('/finance/settings', requireSuperAdminAuth, (req, res) => {
    const db = ensureFinanceCollections(ensureSuperAdminCollections(readDb()));
    const allowed = ['currency', 'gstEnabled', 'gstRate', 'cgstRate', 'sgstRate', 'igstRate', 'gracePeriodDays', 'autoRenewalDefault'];
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) db.financeSettings[k] = req.body[k];
    });
    logAdminAudit(db, req.adminId, 'FINANCE_SETTINGS_UPDATED', `GST: ${db.financeSettings.gstRate}%, Currency: ${db.financeSettings.currency}`);
    writeDb(db);
    res.json({ settings: db.financeSettings });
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
  function ensureSupportCollections(db) {
    db.supportTickets ||= [];
    db.companySupportTickets ||= [];
    db.supportKbArticles ||= [];
    db.supportSlaConfig ||= {
      Critical: { firstResponseMins: 15, resolutionHours: 4 },
      High: { firstResponseMins: 60, resolutionHours: 12 },
      Medium: { firstResponseMins: 240, resolutionHours: 24 },
      Low: { firstResponseMins: 480, resolutionHours: 72 },
    };
    return db;
  }

  function findSupportTicket(db, id) {
    const c = (db.supportTickets || []).find((t) => t.id === id);
    if (c) return { ticket: c, source: 'Candidate' };
    const co = (db.companySupportTickets || []).find((t) => t.id === id);
    if (co) return { ticket: co, source: 'Company' };
    return null;
  }

  router.get('/support', requireSuperAdminAuth, (req, res) => {
    const db = ensureSupportCollections(ensureSuperAdminCollections(readDb()));
    const allTickets = [
      ...(db.supportTickets || []).map((t) => ({ ...t, source: t.source || 'Candidate' })),
      ...(db.companySupportTickets || []).map((t) => ({ ...t, source: t.source || 'Company' })),
    ];

    const kpis = {
      totalTickets: allTickets.length,
      openTickets: allTickets.filter((t) => ['New', 'Open', 'Assigned', 'In Progress', 'Reopened'].includes(t.status || 'Open')).length,
      newTickets: allTickets.filter((t) => (t.status || 'New') === 'New').length,
      inProgress: allTickets.filter((t) => t.status === 'In Progress').length,
      waitingForResponse: allTickets.filter((t) => ['Waiting for Customer', 'Waiting for Internal Team'].includes(t.status)).length,
      resolvedTickets: allTickets.filter((t) => t.status === 'Resolved').length,
      closedTickets: allTickets.filter((t) => t.status === 'Closed').length,
      criticalTickets: allTickets.filter((t) => t.priority === 'Critical').length,
    };

    const { status = 'All', priority = 'All', search = '' } = req.query;
    let filtered = [...allTickets];
    if (status !== 'All') filtered = filtered.filter((t) => (t.status || 'Open') === status);
    if (priority !== 'All') filtered = filtered.filter((t) => (t.priority || 'Medium') === priority);
    const q = String(search).trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (t) =>
          (t.subject || '').toLowerCase().includes(q) ||
          (t.id || '').toLowerCase().includes(q) ||
          (t.userEmail || '').toLowerCase().includes(q)
      );
    }
    filtered.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));

    res.json({
      tickets: filtered,
      kpis,
      departments: ['Technical Support', 'Account Support', 'Billing Support', 'Subscription Support', 'Recruitment Support', 'General Support'],
      agents: db.superAdmins.map(sanitizeAdmin),
      kbArticles: db.supportKbArticles,
      slaConfig: db.supportSlaConfig,
    });
  });

  router.post('/support/tickets', requireSuperAdminAuth, (req, res) => {
    const { subject, description, userName, userEmail, category = 'General', priority = 'Medium', department = 'General Support' } = req.body;
    if (!subject || !description) return res.status(400).json({ error: 'Subject and description are required.' });
    const db = ensureSupportCollections(ensureSuperAdminCollections(readDb()));
    const now = new Date().toISOString();
    const ticket = {
      id: `TKT-${Date.now().toString().slice(-6)}`,
      subject: String(subject).trim(),
      description: String(description).trim(),
      userName: userName || 'Admin Created',
      userEmail: userEmail || '',
      category,
      priority,
      department,
      status: 'Open',
      source: 'Admin',
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    db.supportTickets.unshift(ticket);
    logAdminAudit(db, req.adminId, 'SUPPORT_TICKET_CREATED', `${ticket.id}: ${ticket.subject}`);
    writeDb(db);
    res.status(201).json({ ticket });
  });

  router.patch('/support/tickets/:id', requireSuperAdminAuth, (req, res) => {
    const db = ensureSupportCollections(ensureSuperAdminCollections(readDb()));
    const found = findSupportTicket(db, req.params.id);
    if (!found) return res.status(404).json({ error: 'Ticket not found.' });
    const { status, priority, assignedTo, department } = req.body;
    if (status) found.ticket.status = status;
    if (priority) found.ticket.priority = priority;
    if (assignedTo !== undefined) found.ticket.assignedTo = assignedTo;
    if (department) found.ticket.department = department;
    found.ticket.updatedAt = new Date().toISOString();
    logAdminAudit(db, req.adminId, 'SUPPORT_TICKET_UPDATED', `${found.ticket.id} -> ${found.ticket.status}`);
    writeDb(db);
    res.json({ ticket: found.ticket });
  });

  router.post('/support/tickets/:id/reply', requireSuperAdminAuth, (req, res) => {
    const { message, isInternal = false } = req.body;
    if (!message || !String(message).trim()) return res.status(400).json({ error: 'Message is required.' });
    const db = ensureSupportCollections(ensureSuperAdminCollections(readDb()));
    const found = findSupportTicket(db, req.params.id);
    if (!found) return res.status(404).json({ error: 'Ticket not found.' });
    found.ticket.messages ||= [];
    found.ticket.messages.push({
      id: `msg-${crypto.randomUUID()}`,
      senderId: req.adminId,
      senderRole: req.adminRole,
      message: String(message).trim(),
      isInternal: Boolean(isInternal),
      createdAt: new Date().toISOString(),
    });
    found.ticket.updatedAt = new Date().toISOString();
    logAdminAudit(db, req.adminId, 'SUPPORT_TICKET_REPLIED', `${found.ticket.id} (${isInternal ? 'Internal Note' : 'Public Reply'})`);
    writeDb(db);
    res.json({ ticket: found.ticket });
  });

  router.post('/support/kb', requireSuperAdminAuth, (req, res) => {
    const { title, category = 'General', content } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content are required.' });
    const db = ensureSupportCollections(ensureSuperAdminCollections(readDb()));
    const article = {
      id: `kb-${crypto.randomUUID()}`,
      title: String(title).trim(),
      category,
      content: String(content).trim(),
      status: 'Published',
      views: 0,
      createdAt: new Date().toISOString(),
    };
    db.supportKbArticles.unshift(article);
    logAdminAudit(db, req.adminId, 'SUPPORT_KB_CREATED', article.title);
    writeDb(db);
    res.status(201).json({ article });
  });

  router.put('/support/sla', requireSuperAdminAuth, (req, res) => {
    const db = ensureSupportCollections(ensureSuperAdminCollections(readDb()));
    db.supportSlaConfig = { ...db.supportSlaConfig, ...req.body };
    logAdminAudit(db, req.adminId, 'SUPPORT_SLA_UPDATED', 'Updated SLA targets');
    writeDb(db);
    res.json({ slaConfig: db.supportSlaConfig });
  });

  // 17. SECURITY & AUDIT
  router.get('/security', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    db.loginHistory ||= [];
    db.userSessions ||= [];
    db.securityAlerts ||= [];
    db.securitySettings ||= {
      mfaRequiredForAdmins: false,
      maxFailedLogins: 5,
      sessionTimeoutMinutes: 60,
      lockoutMinutes: 15,
    };

    const activeSessions = db.userSessions.filter((s) => !s.revokedAt);
    const kpis = {
      totalLoginAttempts: db.loginHistory.length,
      successfulLogins: db.loginHistory.filter((l) => l.status === 'Success').length,
      failedLogins: db.loginHistory.filter((l) => l.status === 'Failed').length,
      activeSessions: activeSessions.length,
      suspiciousActivities: db.securityAlerts.length,
      adminAccounts: db.superAdmins.length,
      privilegeChanges: db.superAdminAuditLogs.filter((l) => l.action && l.action.includes('ADMIN_')).length,
      unresolvedAlerts: db.securityAlerts.filter((a) => a.status !== 'Resolved').length,
    };

    res.json({
      auditLogs: db.superAdminAuditLogs.slice(-100).reverse(),
      companyAuditLogs: (db.companyAuditLogs || []).slice(-30).reverse(),
      loginHistory: db.loginHistory.slice(-50).reverse(),
      activeSessions,
      securityAlerts: db.securityAlerts,
      admins: db.superAdmins.map(sanitizeAdmin),
      securitySettings: db.securitySettings,
      kpis,
    });
  });

  router.post('/security/sessions/:id/revoke', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    db.userSessions ||= [];
    const session = db.userSessions.find((s) => s.id === req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found.' });
    session.revokedAt = new Date().toISOString();
    logAdminAudit(db, req.adminId, 'SECURITY_SESSION_REVOKED', `Revoked session ${session.id}`);
    writeDb(db);
    res.json({ revoked: true });
  });

  router.post('/security/alerts/:id/resolve', requireSuperAdminAuth, (req, res) => {
    const { status = 'Resolved', note = '' } = req.body;
    const db = ensureSuperAdminCollections(readDb());
    db.securityAlerts ||= [];
    const alert = db.securityAlerts.find((a) => a.id === req.params.id);
    if (!alert) return res.status(404).json({ error: 'Alert not found.' });
    alert.status = status;
    alert.resolutionNote = note;
    alert.resolvedAt = new Date().toISOString();
    logAdminAudit(db, req.adminId, 'SECURITY_ALERT_RESOLVED', `${alert.id} -> ${status}`);
    writeDb(db);
    res.json({ alert });
  });

  router.put('/security/settings', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    db.securitySettings = { ...(db.securitySettings || {}), ...req.body };
    logAdminAudit(db, req.adminId, 'SECURITY_SETTINGS_UPDATED', `MFA: ${db.securitySettings.mfaRequiredForAdmins}, MaxFailed: ${db.securitySettings.maxFailedLogins}`);
    writeDb(db);
    res.json({ securitySettings: db.securitySettings });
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

  // 18b. EXAM MANAGEMENT, QUESTION BANK & RESULTS
  function ensureExamCollections(db) {
    db.examCatalog ||= [];
    db.questionBank ||= [];
    db.examSettings ||= {
      defaultDurationMins: 60,
      defaultPassingPercent: 50,
      enableTabSwitchDetection: true,
      enableFullscreenLock: true,
      requireCandidateConsent: true,
    };
    return db;
  }

  router.get('/exams/overview', requireSuperAdminAuth, (req, res) => {
    const db = ensureExamCollections(ensureSuperAdminCollections(readDb()));
    const exams = db.examCatalog || [];
    const questions = db.questionBank || [];
    const sessions = db.examSessions || [];
    const retakes = db.examRetakeRequests || [];
    const results = db.examResults || [];

    const kpis = {
      totalExams: exams.length,
      totalMockTests: exams.filter((e) => e.isMockTest).length,
      publishedExams: exams.filter((e) => e.status === 'Published').length,
      draftExams: exams.filter((e) => e.status === 'Draft').length,
      scheduledExams: exams.filter((e) => e.status === 'Scheduled').length,
      ongoingSessions: sessions.filter((s) => s.status === 'Active' || s.status === 'In Progress').length,
      submittedSessions: sessions.filter((s) => s.status === 'Submitted' || s.status === 'Completed').length,
      pendingRetakes: retakes.filter((r) => (r.status || 'Pending') === 'Pending').length,
      totalQuestions: questions.length,
      approvedQuestions: questions.filter((q) => q.approvalStatus === 'Approved').length,
      pendingQuestions: questions.filter((q) => q.approvalStatus === 'Submitted for Review').length,
    };

    res.json({
      kpis,
      exams,
      questions,
      results,
      settings: db.examSettings,
      candidates: (db.candidates || []).map((c) => ({ id: c.id, fullName: c.fullName, email: c.email })),
    });
  });

  router.post('/exams', requireSuperAdminAuth, (req, res) => {
    const { title, description, subject, difficulty = 'Medium', durationMins = 60, totalMarks = 100, passingMarks = 40, negativeMarking = 0, isMockTest = true, status = 'Draft' } = req.body;
    if (!title || !String(title).trim()) return res.status(400).json({ error: 'Examination title is required.' });
    const db = ensureExamCollections(ensureSuperAdminCollections(readDb()));
    const exam = {
      id: `exm-${crypto.randomUUID().slice(0, 8)}`,
      title: String(title).trim(),
      description: description || '',
      subject: subject || 'General',
      difficulty,
      durationMins: Number(durationMins),
      totalMarks: Number(totalMarks),
      passingMarks: Number(passingMarks),
      negativeMarking: Number(negativeMarking),
      isMockTest: Boolean(isMockTest),
      status,
      questionIds: [],
      assignedCandidateIds: [],
      createdBy: req.adminId,
      createdAt: new Date().toISOString(),
    };
    db.examCatalog.unshift(exam);
    logAdminAudit(db, req.adminId, 'EXAM_CREATED', `${exam.title} (${exam.status})`);
    writeDb(db);
    res.status(201).json({ exam });
  });

  router.post('/exams/:id/status', requireSuperAdminAuth, (req, res) => {
    const { status } = req.body;
    if (!['Draft', 'Published', 'Scheduled', 'Completed', 'Cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid exam status.' });
    }
    const db = ensureExamCollections(ensureSuperAdminCollections(readDb()));
    const exam = db.examCatalog.find((e) => e.id === req.params.id);
    if (!exam) return res.status(404).json({ error: 'Examination not found.' });
    exam.status = status;
    logAdminAudit(db, req.adminId, 'EXAM_STATUS_UPDATED', `${exam.title} -> ${status}`);
    writeDb(db);
    if (io) io.emit('exam_updated', { examId: exam.id, status });
    res.json({ exam });
  });

  router.post('/exams/questions', requireSuperAdminAuth, (req, res) => {
    const { text, type = 'MCQ', subject = 'General', difficulty = 'Medium', marks = 1, options = [], correctAnswer = '', explanation = '' } = req.body;
    if (!text || !String(text).trim()) return res.status(400).json({ error: 'Question text is required.' });
    const db = ensureExamCollections(ensureSuperAdminCollections(readDb()));
    const q = {
      id: `q-${crypto.randomUUID().slice(0, 8)}`,
      text: String(text).trim(),
      type,
      subject,
      difficulty,
      marks: Number(marks),
      options,
      correctAnswer,
      explanation,
      approvalStatus: 'Submitted for Review',
      createdBy: req.adminId,
      createdAt: new Date().toISOString(),
    };
    db.questionBank.unshift(q);
    logAdminAudit(db, req.adminId, 'QUESTION_CREATED', `${q.id} (${q.subject})`);
    writeDb(db);
    res.status(201).json({ question: q });
  });

  router.post('/exams/questions/:id/review', requireSuperAdminAuth, (req, res) => {
    const { decision, reason = '' } = req.body;
    if (!['Approved', 'Rejected'].includes(decision)) return res.status(400).json({ error: 'Invalid decision.' });
    const db = ensureExamCollections(ensureSuperAdminCollections(readDb()));
    const q = db.questionBank.find((x) => x.id === req.params.id);
    if (!q) return res.status(404).json({ error: 'Question not found.' });
    q.approvalStatus = decision;
    q.reviewedBy = req.adminId;
    q.reviewedAt = new Date().toISOString();
    q.rejectionReason = reason;
    logAdminAudit(db, req.adminId, `QUESTION_${decision.toUpperCase()}`, `${q.id}${reason ? ` | ${reason}` : ''}`);
    writeDb(db);
    res.json({ question: q });
  });

  router.put('/exams/settings', requireSuperAdminAuth, (req, res) => {
    const db = ensureExamCollections(ensureSuperAdminCollections(readDb()));
    db.examSettings = { ...db.examSettings, ...req.body };
    logAdminAudit(db, req.adminId, 'EXAM_SETTINGS_UPDATED', 'Updated proctoring & exam policies');
    writeDb(db);
    res.json({ settings: db.examSettings });
  });

  // 19. PLATFORM SETTINGS & BACKUPS
  router.get('/settings', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const { smtpPass: _omit, ...safeSettings } = db.platformSettings || {};
    const auditLogs = (db.superAdminAuditLogs || [])
      .filter((l) => l.action && (l.action.startsWith('PLATFORM_') || l.action.startsWith('BACKUP_')))
      .slice(-40)
      .reverse();
    res.json({ settings: safeSettings, backups: db.backups || [], auditLogs });
  });

  router.put('/settings', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const allowed = [
      'platformName',
      'tagline',
      'websiteUrl',
      'contactEmail',
      'contactPhone',
      'description',
      'defaultLanguage',
      'timezone',
      'currency',
      'dateFormat',
      'primaryColor',
      'secondaryColor',
      'requireCompanyVerification',
      'emailNotifications',
      'smsNotifications',
      'inAppNotifications',
      'smtpHost',
      'smtpPort',
      'smtpUser',
      'smtpTls',
      'senderName',
      'senderEmail',
      'mfaRequired',
      'sessionTimeoutMins',
      'maintenanceMode',
      'maintenanceMessage',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) db.platformSettings[key] = req.body[key];
    }
    if (req.body.smtpPass) {
      db.platformSettings.smtpPass = crypto.createHash('sha256').update(String(req.body.smtpPass)).digest('hex');
    }
    logAdminAudit(db, req.adminId, 'PLATFORM_SETTINGS_UPDATED', `Updated platform configuration (${Object.keys(req.body).join(', ')})`);
    writeDb(db);
    const { smtpPass: _omit, ...safeSettings } = db.platformSettings;
    res.json({ settings: safeSettings });
  });

  router.post('/backups', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const snapshot = JSON.stringify(db);
    const sizeBytes = Buffer.byteLength(snapshot, 'utf8');
    const checksum = crypto.createHash('sha256').update(snapshot).digest('hex').slice(0, 16);
    const bkp = {
      id: `bkp-${crypto.randomUUID().slice(0, 8)}`,
      status: 'Completed',
      sizeBytes,
      checksum,
      createdAt: new Date().toISOString(),
      initiatedBy: req.adminId,
    };
    db.backups.unshift(bkp);
    logAdminAudit(db, req.adminId, 'BACKUP_CREATED', `${bkp.id} (${sizeBytes} bytes, sha256:${checksum})`);
    writeDb(db);
    res.status(201).json({ backup: bkp });
  });

  router.get('/backups/:id/download', requireSuperAdminAuth, (req, res) => {
    const db = ensureSuperAdminCollections(readDb());
    const bkp = (db.backups || []).find((b) => b.id === req.params.id);
    if (!bkp) return res.status(404).json({ error: 'Backup not found.' });
    logAdminAudit(db, req.adminId, 'BACKUP_DOWNLOADED', bkp.id);
    writeDb(db);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="jobnest-${bkp.id}.json"`);
    res.send(JSON.stringify({ backup: bkp, exportedAt: new Date().toISOString(), collections: Object.keys(db) }, null, 2));
  });

  return router;
}
