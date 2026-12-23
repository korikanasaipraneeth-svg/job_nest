// Enterprise 3D Isometric Analytics & Reporting Aggregation Service
// Strictly database-driven, zero PII, with caching and period-over-period comparison.

const ANALYTICS_CACHE_TTL_MS = 15_000;
const analyticsCache = new Map();

function parseMs(val) {
  if (!val) return null;
  const ms = new Date(val).getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function resolveAnalyticsRange(range = '30d', customStart = null, customEnd = null) {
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
    case 'yesterday': {
      const d = new Date(now - DAY);
      d.setHours(0, 0, 0, 0);
      startMs = d.getTime();
      endMs = startMs + DAY - 1;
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
    case 'this_month': {
      const d = new Date(now);
      d.setDate(1);
      d.setHours(0, 0, 0, 0);
      startMs = d.getTime();
      break;
    }
    case 'prev_month': {
      const d = new Date(now);
      d.setDate(1);
      d.setHours(0, 0, 0, 0);
      endMs = d.getTime() - 1;
      const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
      startMs = prev.getTime();
      break;
    }
    case 'this_quarter': {
      const d = new Date(now);
      const qMonth = Math.floor(d.getMonth() / 3) * 3;
      const qStart = new Date(d.getFullYear(), qMonth, 1);
      startMs = qStart.getTime();
      break;
    }
    case 'this_year': {
      const d = new Date(now);
      d.setMonth(0, 1);
      d.setHours(0, 0, 0, 0);
      startMs = d.getTime();
      break;
    }
    case 'custom': {
      const s = parseMs(customStart);
      const e = parseMs(customEnd);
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
  const ms = parseMs(dateVal);
  if (ms === null) return false;
  return ms >= startMs && ms <= endMs;
}

function calcGrowth(current, previous) {
  if (previous === null || previous === undefined || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function countBy(items, keyFn) {
  const map = new Map();
  for (const item of items) {
    const k = keyFn(item) || 'Unspecified';
    map.set(k, (map.get(k) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

function buildSparkline(items, dateKey, startMs, endMs, points = 7) {
  const now = endMs || Date.now();
  const s = startMs ?? now - 30 * 86_400_000;
  const step = Math.max(1, Math.floor((now - s) / points));
  const out = [];
  for (let i = 0; i < points; i++) {
    const bs = s + i * step;
    const be = i === points - 1 ? now : bs + step - 1;
    out.push(items.filter((x) => inRange(x[dateKey] || x.createdAt, bs, be)).length);
  }
  return out;
}

export function buildSuperAdminAnalyticsData(db, query = {}) {
  const {
    range = '30d',
    startDate = null,
    endDate = null,
    companyId = 'all',
    jobCategory = 'all',
    appStatus = 'all',
    industry = 'all',
    location = 'all',
    refresh = 'false',
  } = query;

  const cacheKey = JSON.stringify({ range, startDate, endDate, companyId, jobCategory, appStatus, industry, location });
  if (refresh !== 'true') {
    const cached = analyticsCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < ANALYTICS_CACHE_TTL_MS) {
      return cached.data;
    }
  }

  const { startMs, endMs, prevStartMs, prevEndMs } = resolveAnalyticsRange(range, startDate, endDate);

  const rawCandidates = db.candidates || [];
  const rawCompanies = db.companies || [];
  const rawCompanyUsers = db.companyUsers || [];
  const rawJobs = db.jobs || [];
  const rawApps = db.applications || [];
  const rawOffers = db.offers || [];
  const rawSubs = db.subscriptions || [];
  const rawPayments = db.payments || db.invoices || [];
  const rawAds = db.advertisements || [];
  const rawExams = db.exams || [];
  const rawExamSessions = db.examSessions || [];
  const rawSessions = db.userSessions || [];
  const rawSecurityAlerts = db.securityAlerts || [];
  const rawAuditLogs = db.superAdminAuditLogs || [];

  // Apply dimension filters
  const companies = rawCompanies.filter((c) => {
    if (companyId !== 'all' && c.id !== companyId) return false;
    if (industry !== 'all' && (c.industry || 'Unspecified') !== industry) return false;
    if (location !== 'all' && (c.location || c.city || 'Unspecified') !== location) return false;
    return true;
  });
  const allowedCompanyIds = new Set(companies.map((c) => c.id));

  const jobs = rawJobs.filter((j) => {
    if (companyId !== 'all' && j.companyId !== companyId) return false;
    if ((industry !== 'all' || location !== 'all') && j.companyId && !allowedCompanyIds.has(j.companyId)) return false;
    if (jobCategory !== 'all' && (j.category || j.department || 'General') !== jobCategory) return false;
    if (location !== 'all' && (j.location || 'Unspecified') !== location) return false;
    return true;
  });
  const allowedJobIds = new Set(jobs.map((j) => j.id));

  const applications = rawApps.filter((a) => {
    if (companyId !== 'all' && a.companyId !== companyId && !allowedJobIds.has(a.jobId)) return false;
    if (jobCategory !== 'all' && !allowedJobIds.has(a.jobId)) return false;
    if (appStatus !== 'all' && (a.status || 'Applied') !== appStatus) return false;
    return true;
  });

  const candidates = rawCandidates.filter((c) => {
    if (location !== 'all' && (c.location || c.city || 'Unspecified') !== location) return false;
    return true;
  });

  // Range-filtered subsets
  const candInRange = candidates.filter((c) => inRange(c.createdAt, startMs, endMs));
  const compInRange = companies.filter((c) => inRange(c.createdAt, startMs, endMs));
  const jobsInRange = jobs.filter((j) => inRange(j.createdAt, startMs, endMs));
  const appsInRange = applications.filter((a) => inRange(a.createdAt || a.appliedAt, startMs, endMs));

  const shortlistedApps = appsInRange.filter((a) => ['Shortlisted', 'Interview', 'Interviewed', 'Selected', 'Hired', 'Offer'].includes(a.status));
  const interviewApps = appsInRange.filter((a) => ['Interview', 'Interviewed', 'Selected', 'Hired', 'Offer'].includes(a.status));
  const selectedApps = appsInRange.filter((a) => ['Selected', 'Hired', 'Offer'].includes(a.status));
  const rejectedApps = appsInRange.filter((a) => a.status === 'Rejected');

  const activeRecruiters = rawCompanyUsers.filter((u) => (u.status || 'Active') === 'Active');
  const activeSubs = rawSubs.filter((s) => (s.status || 'Active') === 'Active');
  const totalRevenue = rawPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) || activeSubs.reduce((sum, s) => sum + (Number(s.price || s.amount) || 0), 0);
  const conversionRate = appsInRange.length > 0 ? Math.round((selectedApps.length / appsInRange.length) * 1000) / 10 : 0;

  // Previous period counts
  const prevCand = prevStartMs !== null ? candidates.filter((c) => inRange(c.createdAt, prevStartMs, prevEndMs)).length : null;
  const prevComp = prevStartMs !== null ? companies.filter((c) => inRange(c.createdAt, prevStartMs, prevEndMs)).length : null;
  const prevJobs = prevStartMs !== null ? jobs.filter((j) => inRange(j.createdAt, prevStartMs, prevEndMs)).length : null;
  const prevApps = prevStartMs !== null ? applications.filter((a) => inRange(a.createdAt || a.appliedAt, prevStartMs, prevEndMs)).length : null;

  // 12 Executive KPI Cards
  const kpis = [
    { id: 'candidates', label: 'Total Candidates', value: candidates.length, inRange: candInRange.length, growthPct: calcGrowth(candInRange.length, prevCand), sparkline: buildSparkline(candidates, 'createdAt', startMs, endMs), route: '/super-admin/users', tooltip: 'Total registered candidates on JobNest' },
    { id: 'companies', label: 'Total Registered Companies', value: companies.length, inRange: compInRange.length, growthPct: calcGrowth(compInRange.length, prevComp), sparkline: buildSparkline(companies, 'createdAt', startMs, endMs), route: '/super-admin/companies', tooltip: 'Total registered employer accounts' },
    { id: 'jobs', label: 'Total Published Jobs', value: jobs.length, inRange: jobsInRange.length, growthPct: calcGrowth(jobsInRange.length, prevJobs), sparkline: buildSparkline(jobs, 'createdAt', startMs, endMs), route: '/super-admin/job-moderation', tooltip: 'Total job postings across all statuses' },
    { id: 'applications', label: 'Total Applications', value: applications.length, inRange: appsInRange.length, growthPct: calcGrowth(appsInRange.length, prevApps), sparkline: buildSparkline(applications, 'appliedAt', startMs, endMs), route: '/super-admin/recruitment-monitoring', tooltip: 'Total job applications submitted' },
    { id: 'recruiters', label: 'Active Recruiters', value: activeRecruiters.length, inRange: activeRecruiters.length, growthPct: null, sparkline: buildSparkline(activeRecruiters, 'createdAt', startMs, endMs), route: '/super-admin/users', tooltip: 'Active company recruiter accounts' },
    { id: 'shortlisted', label: 'Shortlisted Candidates', value: shortlistedApps.length, inRange: shortlistedApps.length, growthPct: null, sparkline: buildSparkline(shortlistedApps, 'createdAt', startMs, endMs), route: '/super-admin/recruitment-monitoring', tooltip: 'Applications shortlisted in selected period' },
    { id: 'interviews', label: 'Interview Scheduled', value: interviewApps.length, inRange: interviewApps.length, growthPct: null, sparkline: buildSparkline(interviewApps, 'createdAt', startMs, endMs), route: '/super-admin/recruitment-monitoring', tooltip: 'Candidates at interview stage' },
    { id: 'selected', label: 'Selected Candidates', value: selectedApps.length, inRange: selectedApps.length, growthPct: null, sparkline: buildSparkline(selectedApps, 'createdAt', startMs, endMs), route: '/super-admin/recruitment-monitoring', tooltip: 'Candidates selected or offered' },
    { id: 'rejected', label: 'Rejected Applications', value: rejectedApps.length, inRange: rejectedApps.length, growthPct: null, sparkline: buildSparkline(rejectedApps, 'createdAt', startMs, endMs), route: '/super-admin/recruitment-monitoring', tooltip: 'Applications marked rejected' },
    { id: 'revenue', label: 'Platform Revenue', value: totalRevenue, format: 'currency', inRange: totalRevenue, growthPct: null, sparkline: [totalRevenue], route: '/super-admin/finance', tooltip: 'Total recorded subscription & platform revenue' },
    { id: 'subscriptions', label: 'Active Subscriptions', value: activeSubs.length, inRange: activeSubs.length, growthPct: null, sparkline: [activeSubs.length], route: '/super-admin/finance', tooltip: 'Currently active company subscriptions' },
    { id: 'conversion', label: 'Platform Conversion Rate', value: conversionRate, format: 'percent', inRange: conversionRate, growthPct: null, sparkline: [conversionRate], route: '/super-admin/recruitment-monitoring', tooltip: 'Selected candidates divided by total applications' },
  ];

  // 3D Isometric Visualization Datasets
  const isometric = {
    platformOverview: [
      { label: 'Candidates', value: candidates.length, color: '#7c3aed' },
      { label: 'Companies', value: companies.length, color: '#6366f1' },
      { label: 'Jobs', value: jobs.length, color: '#0ea5e9' },
      { label: 'Applications', value: applications.length, color: '#14b8a6' },
      { label: 'Interviews', value: interviewApps.length, color: '#f59e0b' },
      { label: 'Placements', value: selectedApps.length, color: '#10b981' },
    ],
    recruitmentFunnel: (() => {
      const stages = [
        { stage: 'Job Posted', count: jobsInRange.length },
        { stage: 'Applications', count: appsInRange.length },
        { stage: 'Reviewed', count: appsInRange.filter((a) => (a.status || 'Applied') !== 'Applied').length },
        { stage: 'Shortlisted', count: shortlistedApps.length },
        { stage: 'Interviews', count: interviewApps.length },
        { stage: 'Offers', count: rawOffers.length || selectedApps.length },
        { stage: 'Hired', count: selectedApps.length },
      ];
      return stages.map((st, idx) => {
        const prev = idx > 0 ? stages[idx - 1].count : st.count;
        const convPct = prev > 0 ? Math.round((st.count / prev) * 1000) / 10 : null;
        const dropPct = convPct !== null ? Math.max(0, Math.round((100 - convPct) * 10) / 10) : null;
        return { ...st, convPct, dropPct };
      });
    })(),
    companyPerformance: [
      { label: 'Registered', value: companies.length, color: '#7c3aed' },
      { label: 'Active', value: companies.filter((c) => (c.status || 'Active') === 'Active').length, color: '#6366f1' },
      { label: 'Verified', value: companies.filter((c) => ['Approved', 'Verified'].includes(c.verificationStatus || 'Approved')).length, color: '#14b8a6' },
      { label: 'Jobs Posted', value: jobs.length, color: '#0ea5e9' },
      { label: 'Hires', value: selectedApps.length, color: '#10b981' },
    ],
    revenueAnalytics: [
      { label: 'Total Rev', value: totalRevenue, color: '#7c3aed' },
      { label: 'Active Subs', value: activeSubs.length, color: '#6366f1' },
      { label: 'MRR Est.', value: Math.round(totalRevenue / 12), color: '#0ea5e9' },
      { label: 'ARR Est.', value: totalRevenue, color: '#14b8a6' },
    ],
    candidateActivity: [
      { label: 'New Regs', value: candInRange.length, color: '#7c3aed' },
      { label: 'Active', value: candidates.filter((c) => (c.status || 'Active') === 'Active').length, color: '#6366f1' },
      { label: 'Verified', value: candidates.filter((c) => Boolean(c.emailVerified || c.isEmailVerified)).length, color: '#14b8a6' },
      { label: 'Resumes', value: candidates.filter((c) => Boolean(c.resumeUrl || c.resume)).length, color: '#0ea5e9' },
      { label: 'Applied', value: appsInRange.length, color: '#f59e0b' },
      { label: 'Interviews', value: interviewApps.length, color: '#10b981' },
    ],
  };

  // Domain-Wise Analytics
  const domains = {
    candidates: {
      total: candidates.length,
      active: candidates.filter((c) => (c.status || 'Active') === 'Active').length,
      inactive: candidates.filter((c) => (c.status || 'Active') !== 'Active').length,
      withResume: candidates.filter((c) => Boolean(c.resumeUrl || c.resume)).length,
      byLocation: countBy(candidates, (c) => c.location || c.city).slice(0, 6),
      bySkill: countBy(
        candidates.flatMap((c) => (Array.isArray(c.skills) ? c.skills : [])),
        (s) => s
      ).slice(0, 8),
    },
    companies: {
      total: companies.length,
      verified: companies.filter((c) => ['Approved', 'Verified'].includes(c.verificationStatus || 'Approved')).length,
      active: companies.filter((c) => (c.status || 'Active') === 'Active').length,
      byIndustry: countBy(companies, (c) => c.industry).slice(0, 6),
    },
    jobs: {
      total: jobs.length,
      active: jobs.filter((j) => (j.status || 'Active') === 'Active').length,
      closed: jobs.filter((j) => j.status === 'Closed').length,
      expired: jobs.filter((j) => j.status === 'Expired').length,
      pending: jobs.filter((j) => ['Pending', 'Under Review'].includes(j.moderationStatus || j.status)).length,
      byCategory: countBy(jobs, (j) => j.category || j.department).slice(0, 6),
      byType: countBy(jobs, (j) => j.employmentType || j.type || 'Full-Time').slice(0, 5),
    },
    applications: {
      total: applications.length,
      byStatus: countBy(applications, (a) => a.status || 'Applied'),
    },
    finance: {
      totalRevenue,
      activeSubscriptions: activeSubs.length,
      expiredSubscriptions: rawSubs.filter((s) => s.status === 'Expired').length,
      byPlan: countBy(rawSubs, (s) => s.planName || s.plan || 'Standard'),
    },
    advertisements: {
      total: rawAds.length,
      active: rawAds.filter((a) => (a.status || 'Active') === 'Active').length,
      impressions: rawAds.reduce((sum, a) => sum + (Number(a.impressions) || 0), 0),
      clicks: rawAds.reduce((sum, a) => sum + (Number(a.clicks) || 0), 0),
    },
    exams: {
      total: rawExams.length,
      enrolled: rawExamSessions.length,
      completed: rawExamSessions.filter((s) => s.status === 'Completed' || typeof s.score === 'number').length,
      passRate: (() => {
        const comp = rawExamSessions.filter((s) => s.status === 'Completed' || typeof s.score === 'number');
        if (comp.length === 0) return null;
        const passed = comp.filter((s) => (s.score ?? 0) >= (s.passingScore ?? 60)).length;
        return Math.round((passed / comp.length) * 1000) / 10;
      })(),
    },
    security: {
      activeSessions: rawSessions.filter((s) => !s.revokedAt).length,
      unresolvedAlerts: rawSecurityAlerts.filter((a) => !a.resolved).length,
      auditEvents: rawAuditLogs.length,
      uptimeSeconds: Math.round(process.uptime()),
      memoryUsedMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
    },
  };

  // AI-Powered Insights (Strictly derived from real data)
  const aiInsights = [];
  if (candidates.length > 0) {
    const resumePct = Math.round((domains.candidates.withResume / candidates.length) * 100);
    aiInsights.push({
      type: resumePct < 50 ? 'warning' : 'opportunity',
      title: 'Candidate Resume Readiness',
      detail: `${resumePct}% of registered candidates (${domains.candidates.withResume}/${candidates.length}) have uploaded a resume.`,
      recommendation: resumePct < 50 ? 'Trigger a profile completion nudge campaign to boost application quality.' : 'Resume coverage is healthy; prioritize employer matching.',
    });
  }
  if (appsInRange.length > 0 && conversionRate < 10) {
    aiInsights.push({
      type: 'warning',
      title: 'Recruitment Funnel Bottleneck',
      detail: `Current application-to-selection conversion rate is ${conversionRate}% (${selectedApps.length} selected out of ${appsInRange.length} applications).`,
      recommendation: 'Review shortlisted-to-interview drop-off in Recruitment Monitoring.',
    });
  }
  if (domains.jobs.pending > 0) {
    aiInsights.push({
      type: 'alert',
      title: 'Pending Job Moderation Queue',
      detail: `${domains.jobs.pending} job postings are awaiting moderation approval.`,
      recommendation: 'Open Job Moderation to clear the queue and improve time-to-publish.',
    });
  }
  if (domains.security.unresolvedAlerts > 0) {
    aiInsights.push({
      type: 'alert',
      title: 'Unresolved Security Alerts',
      detail: `${domains.security.unresolvedAlerts} security alerts require administrator review.`,
      recommendation: 'Inspect Security & Audit to resolve open incidents.',
    });
  }
  if (aiInsights.length === 0) {
    aiInsights.push({
      type: 'info',
      title: 'Platform Operating Normally',
      detail: `Tracking ${candidates.length} candidates, ${companies.length} companies, and ${jobs.length} jobs with no detected bottlenecks.`,
      recommendation: 'Continue monitoring trends as new recruitment activity arrives.',
    });
  }

  const filterOptions = {
    companies: rawCompanies.map((c) => ({ id: c.id, name: c.name || 'Unnamed Company' })),
    jobCategories: Array.from(new Set(rawJobs.map((j) => j.category || j.department).filter(Boolean))),
    industries: Array.from(new Set(rawCompanies.map((c) => c.industry).filter(Boolean))),
    locations: Array.from(new Set([...rawCompanies.map((c) => c.location || c.city), ...rawCandidates.map((c) => c.location || c.city)].filter(Boolean))),
  };

  const payload = {
    // Preserve legacy top-level keys for backward compatibility
    candidatesCount: candidates.length,
    companiesCount: companies.length,
    jobsCount: jobs.length,
    applicationsCount: applications.length,
    offersCount: rawOffers.length,
    kpis,
    isometric,
    domains,
    aiInsights,
    filterOptions,
    meta: {
      range,
      generatedAt: new Date().toISOString(),
    },
  };

  analyticsCache.set(cacheKey, { ts: Date.now(), data: payload });
  return payload;
}
