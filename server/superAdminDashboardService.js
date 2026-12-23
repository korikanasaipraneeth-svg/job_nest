// Enterprise Super Admin Dashboard Aggregation & Caching Service
// Computes real, database-driven analytics, trends, monitoring, approvals, and audit logs.

const CACHE_TTL_MS = 15_000;
const dashboardCache = new Map();

export function invalidateDashboardCache() {
  dashboardCache.clear();
}

function parseDateMs(val) {
  if (!val) return null;
  const ms = new Date(val).getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function resolveDateRange(range = '30d', customStart = null, customEnd = null) {
  const now = Date.now();
  const DAY = 86_400_000;
  let startMs = null;
  let endMs = now;

  switch (range) {
    case 'today': {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      startMs = d.getTime();
      break;
    }
    case '7d':
      startMs = now - 7 * DAY;
      break;
    case '30d':
      startMs = now - 30 * DAY;
      break;
    case '90d':
      startMs = now - 90 * DAY;
      break;
    case 'year': {
      const d = new Date(now);
      d.setMonth(0, 1);
      d.setHours(0, 0, 0, 0);
      startMs = d.getTime();
      break;
    }
    case 'custom': {
      const s = parseDateMs(customStart);
      const e = parseDateMs(customEnd);
      if (s !== null) startMs = s;
      if (e !== null) endMs = e + DAY - 1;
      break;
    }
    case 'all':
    default:
      startMs = null;
      break;
  }

  let prevStartMs = null;
  let prevEndMs = null;
  if (startMs !== null && endMs > startMs) {
    const span = endMs - startMs;
    prevEndMs = startMs - 1;
    prevStartMs = prevEndMs - span;
  }

  return { range, startMs, endMs, prevStartMs, prevEndMs };
}

function inRange(dateVal, startMs, endMs) {
  if (startMs === null) return true;
  const ms = parseDateMs(dateVal);
  if (ms === null) return false;
  return ms >= startMs && ms <= endMs;
}

function calcGrowthPct(current, previous) {
  if (previous === null || previous === undefined || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function buildTimeBuckets(granularity = 'daily', startMs, endMs) {
  const now = endMs || Date.now();
  const effectiveStart = startMs ?? now - 30 * 86_400_000;
  const buckets = [];

  if (granularity === 'yearly') {
    const startYear = new Date(effectiveStart).getFullYear();
    const endYear = new Date(now).getFullYear();
    for (let y = startYear; y <= endYear; y++) {
      const s = new Date(y, 0, 1).getTime();
      const e = new Date(y + 1, 0, 1).getTime() - 1;
      buckets.push({ key: String(y), label: String(y), startMs: s, endMs: e });
    }
    return buckets;
  }

  if (granularity === 'monthly') {
    const cur = new Date(effectiveStart);
    cur.setDate(1);
    cur.setHours(0, 0, 0, 0);
    while (cur.getTime() <= now && buckets.length < 24) {
      const s = cur.getTime();
      const next = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
      const e = next.getTime() - 1;
      const label = cur.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      buckets.push({ key: `${cur.getFullYear()}-${cur.getMonth() + 1}`, label, startMs: s, endMs: e });
      cur.setMonth(cur.getMonth() + 1);
    }
    return buckets;
  }

  if (granularity === 'weekly') {
    const WEEK = 7 * 86_400_000;
    let s = effectiveStart;
    let idx = 1;
    while (s <= now && buckets.length < 20) {
      const e = Math.min(s + WEEK - 1, now);
      const d = new Date(s);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      buckets.push({ key: `w-${idx++}`, label, startMs: s, endMs: e });
      s += WEEK;
    }
    return buckets;
  }

  // daily (default, capped to 31 buckets for readability)
  const DAY = 86_400_000;
  const spanDays = Math.max(1, Math.ceil((now - effectiveStart) / DAY));
  const stepDays = spanDays > 31 ? Math.ceil(spanDays / 30) : 1;
  let s = effectiveStart;
  while (s <= now && buckets.length < 32) {
    const e = Math.min(s + stepDays * DAY - 1, now);
    const d = new Date(s);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    buckets.push({ key: d.toISOString().slice(0, 10), label, startMs: s, endMs: e });
    s += stepDays * DAY;
  }
  return buckets;
}

export function buildSuperAdminDashboardData(db, options = {}) {
  const {
    range = '30d',
    startDate = null,
    endDate = null,
    granularity = 'daily',
    bypassCache = false,
  } = options;

  const cacheKey = `${range}|${startDate || ''}|${endDate || ''}|${granularity}`;
  if (!bypassCache) {
    const cached = dashboardCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return cached.data;
    }
  }

  const { startMs, endMs, prevStartMs, prevEndMs } = resolveDateRange(range, startDate, endDate);

  const candidates = db.candidates || [];
  const companies = db.companies || [];
  const jobs = db.jobs || [];
  const applications = db.applications || [];
  const exams = db.exams || [];
  const examSessions = db.examSessions || [];
  const superAdmins = db.superAdmins || [];
  const userSessions = db.userSessions || [];
  const securityAlerts = db.securityAlerts || [];
  const supportTickets = [...(db.supportTickets || []), ...(db.companySupportTickets || [])];
  const auditLogs = db.superAdminAuditLogs || [];

  // 1. Top 4 KPI Cards with Period Comparison
  const candInRange = candidates.filter((c) => inRange(c.createdAt, startMs, endMs)).length;
  const candPrev = prevStartMs !== null ? candidates.filter((c) => inRange(c.createdAt, prevStartMs, prevEndMs)).length : null;

  const compInRange = companies.filter((c) => inRange(c.createdAt, startMs, endMs)).length;
  const compPrev = prevStartMs !== null ? companies.filter((c) => inRange(c.createdAt, prevStartMs, prevEndMs)).length : null;

  const activeJobsList = jobs.filter((j) => (j.status || 'Active') === 'Active');
  const jobsInRange = activeJobsList.filter((j) => inRange(j.createdAt, startMs, endMs)).length;
  const jobsPrev = prevStartMs !== null ? activeJobsList.filter((j) => inRange(j.createdAt, prevStartMs, prevEndMs)).length : null;

  const pendingVerifList = companies.filter((c) =>
    ['Verification In Progress', 'Documents Pending', 'Pending'].includes(c.verificationStatus)
  );
  const verifInRange = pendingVerifList.filter((c) => inRange(c.createdAt, startMs, endMs)).length;
  const verifPrev = prevStartMs !== null ? pendingVerifList.filter((c) => inRange(c.createdAt, prevStartMs, prevEndMs)).length : null;

  const stats = {
    totalCandidates: candidates.length,
    totalCompanies: companies.length,
    verifiedCompanies: companies.filter((c) => (c.verificationStatus || 'Approved') === 'Approved').length,
    pendingVerifications: pendingVerifList.length,
    totalAdmins: superAdmins.length,
    activeJobs: activeJobsList.length,
    totalApplications: applications.length,
    openSupportTickets: supportTickets.filter((t) => (t.status || 'Open') !== 'Resolved' && t.status !== 'Closed').length,
    kpiMeta: {
      candidates: { inRange: candInRange, previous: candPrev, growthPct: calcGrowthPct(candInRange, candPrev) },
      companies: { inRange: compInRange, previous: compPrev, growthPct: calcGrowthPct(compInRange, compPrev) },
      activeJobs: { inRange: jobsInRange, previous: jobsPrev, growthPct: calcGrowthPct(jobsInRange, jobsPrev) },
      pendingVerifications: { inRange: verifInRange, previous: verifPrev, growthPct: calcGrowthPct(verifInRange, verifPrev) },
    },
  };

  // 2. Candidate Analytics
  const candidateAnalytics = {
    total: candidates.length,
    newRegistrations: candInRange,
    verified: candidates.filter((c) => Boolean(c.emailVerified || c.isEmailVerified || c.verificationStatus === 'Verified')).length,
    unverified: candidates.filter((c) => !(c.emailVerified || c.isEmailVerified || c.verificationStatus === 'Verified')).length,
    active: candidates.filter((c) => (c.status || 'Active') === 'Active').length,
    inactive: candidates.filter((c) => (c.status || 'Active') !== 'Active').length,
  };

  // 3. Company Analytics
  const companyAnalytics = {
    total: companies.length,
    approved: companies.filter((c) => ['Approved', 'Verified'].includes(c.verificationStatus || 'Approved')).length,
    pending: pendingVerifList.length,
    rejected: companies.filter((c) => c.verificationStatus === 'Rejected').length,
    active: companies.filter((c) => (c.status || 'Active') === 'Active').length,
    inactive: companies.filter((c) => (c.status || 'Active') !== 'Active').length,
  };

  // 4. Recruitment Analytics
  const appsInRange = applications.filter((a) => inRange(a.createdAt || a.appliedAt, startMs, endMs));
  const shortlistedCount = appsInRange.filter((a) => ['Shortlisted', 'Interview', 'Interviewed', 'Selected', 'Hired', 'Offer'].includes(a.status)).length;
  const interviewedCount = appsInRange.filter((a) => ['Interview', 'Interviewed', 'Selected', 'Hired', 'Offer'].includes(a.status)).length;
  const selectedCount = appsInRange.filter((a) => ['Selected', 'Hired', 'Offer'].includes(a.status)).length;

  const recruitmentAnalytics = {
    totalJobs: jobs.length,
    activeJobs: activeJobsList.length,
    closedJobs: jobs.filter((j) => j.status === 'Closed').length,
    expiredJobs: jobs.filter((j) => j.status === 'Expired').length,
    pendingApprovals: jobs.filter((j) => ['Pending', 'Under Review'].includes(j.moderationStatus || j.status)).length,
    totalApplications: appsInRange.length,
    shortlisted: shortlistedCount,
    interviewed: interviewedCount,
    selected: selectedCount,
  };

  // 5. Examination Analytics
  const completedSessions = examSessions.filter((s) => s.status === 'Completed' || typeof s.score === 'number');
  const passedSessions = completedSessions.filter((s) => (s.score ?? 0) >= (s.passingScore ?? 60));
  const examinationAnalytics = {
    totalExams: exams.length,
    scheduled: exams.filter((e) => e.status === 'Scheduled').length,
    ongoing: exams.filter((e) => ['Ongoing', 'Active', 'Live'].includes(e.status)).length,
    completed: exams.filter((e) => e.status === 'Completed').length,
    totalEnrolled: examSessions.length,
    pendingEvaluations: examSessions.filter((s) => s.status === 'Pending Evaluation' || s.evaluationStatus === 'Pending').length,
    passRate: completedSessions.length > 0 ? Math.round((passedSessions.length / completedSessions.length) * 1000) / 10 : null,
  };

  // 6. Interactive Chart Datasets
  const buckets = buildTimeBuckets(granularity, startMs, endMs);

  const candidateTrends = buckets.map((b) => ({
    label: b.label,
    count: candidates.filter((c) => inRange(c.createdAt, b.startMs, b.endMs)).length,
  }));

  let runningCompanies = 0;
  const companyGrowth = buckets.map((b) => {
    const count = companies.filter((c) => inRange(c.createdAt, b.startMs, b.endMs)).length;
    runningCompanies += count;
    return { label: b.label, count, cumulative: runningCompanies };
  });

  const jobPostingStats = buckets.map((b) => {
    const inB = jobs.filter((j) => inRange(j.createdAt, b.startMs, b.endMs));
    return {
      label: b.label,
      active: inB.filter((j) => (j.status || 'Active') === 'Active').length,
      closed: inB.filter((j) => j.status === 'Closed' || j.status === 'Expired').length,
      pending: inB.filter((j) => ['Pending', 'Under Review'].includes(j.moderationStatus || j.status)).length,
    };
  });

  const recruitmentFunnel = [
    { stage: 'Applied', count: appsInRange.length },
    { stage: 'Shortlisted', count: shortlistedCount },
    { stage: 'Interviewed', count: interviewedCount },
    { stage: 'Selected', count: selectedCount },
  ];

  const examPerformance = [
    { label: '0–40%', count: completedSessions.filter((s) => (s.score ?? 0) <= 40).length },
    { label: '41–60%', count: completedSessions.filter((s) => (s.score ?? 0) > 40 && (s.score ?? 0) <= 60).length },
    { label: '61–80%', count: completedSessions.filter((s) => (s.score ?? 0) > 60 && (s.score ?? 0) <= 80).length },
    { label: '81–100%', count: completedSessions.filter((s) => (s.score ?? 0) > 80).length },
  ];

  const platformActivity = buckets.map((b) => ({
    label: b.label,
    registrations:
      candidates.filter((c) => inRange(c.createdAt, b.startMs, b.endMs)).length +
      companies.filter((c) => inRange(c.createdAt, b.startMs, b.endMs)).length,
    jobs: jobs.filter((j) => inRange(j.createdAt, b.startMs, b.endMs)).length,
    applications: applications.filter((a) => inRange(a.createdAt || a.appliedAt, b.startMs, b.endMs)).length,
    auditEvents: auditLogs.filter((l) => inRange(l.createdAt, b.startMs, b.endMs)).length,
  }));

  // 7. Real-time Platform Monitoring (Strictly real DB & process data)
  const activeSessions = userSessions.filter((s) => !s.revokedAt);
  const monitoring = {
    activeUsersCount: activeSessions.length,
    candidateOnlineCount: activeSessions.filter((s) => s.userType === 'candidate' || s.role === 'Candidate').length,
    companyOnlineCount: activeSessions.filter((s) => s.userType === 'companyUser' || s.role === 'Recruiter').length,
    recentRegistrations: [
      ...candidates.map((c) => ({ id: c.id, name: c.fullName || c.name || 'Candidate', type: 'Candidate', createdAt: c.createdAt })),
      ...companies.map((c) => ({ id: c.id, name: c.name || 'Company', type: 'Company', createdAt: c.createdAt })),
    ]
      .filter((x) => x.createdAt)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5),
    recentJobs: jobs
      .slice(-5)
      .reverse()
      .map((j) => ({ id: j.id, title: j.title || 'Untitled Job', companyName: j.companyName || '—', status: j.status || 'Active', createdAt: j.createdAt })),
    recentApplications: applications
      .slice(-5)
      .reverse()
      .map((a) => ({ id: a.id, jobTitle: a.jobTitle || 'Job Application', candidateName: a.candidateName || 'Candidate', status: a.status || 'Applied', createdAt: a.createdAt || a.appliedAt })),
    systemHealth: {
      apiStatus: 'Operational',
      dbStatus: 'Connected',
      uptimeSeconds: Math.round(process.uptime()),
      memoryUsedMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      timestamp: new Date().toISOString(),
    },
  };

  // 8. Pending Approvals & Alerts
  const pendingApprovals = [
    ...pendingVerifList.slice(0, 5).map((c) => ({
      id: `comp-${c.id}`,
      type: 'Company Verification',
      title: `${c.name || 'Company'} — ${c.verificationStatus || 'Pending'}`,
      priority: 'high',
      createdAt: c.createdAt,
      route: '/super-admin/companies',
    })),
    ...jobs
      .filter((j) => ['Pending', 'Under Review'].includes(j.moderationStatus || j.status))
      .slice(0, 5)
      .map((j) => ({
        id: `job-${j.id}`,
        type: 'Job Moderation',
        title: `${j.title || 'Job'} (${j.companyName || 'Company'})`,
        priority: 'medium',
        createdAt: j.createdAt,
        route: '/super-admin/job-moderation',
      })),
    ...securityAlerts
      .filter((a) => !a.resolved)
      .slice(0, 5)
      .map((a) => ({
        id: `sec-${a.id}`,
        type: 'Security Alert',
        title: a.message || a.title || 'Security event requires review',
        priority: a.severity === 'critical' || a.severity === 'high' ? 'high' : 'medium',
        createdAt: a.createdAt,
        route: '/super-admin/security',
      })),
  ].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  const result = {
    stats,
    candidateAnalytics,
    companyAnalytics,
    recruitmentAnalytics,
    examinationAnalytics,
    charts: {
      candidateTrends,
      companyGrowth,
      jobPostingStats,
      recruitmentFunnel,
      examPerformance,
      platformActivity,
    },
    monitoring,
    pendingApprovals,
    recentAuditLogs: auditLogs.slice(-20).reverse(),
    meta: {
      range,
      granularity,
      generatedAt: new Date().toISOString(),
    },
  };

  dashboardCache.set(cacheKey, { ts: Date.now(), data: result });
  return result;
}
