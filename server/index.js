import express from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createCompanyRouter } from './companyRoutes.js';
import { createSuperAdminRouter } from './superAdminRoutes.js';
import { createExamRouter } from './examRoutes.js';
import { createResumeRouter } from './resumeRoutes.js';
import { createNetworkMlRouter } from './networkMlRoutes.js';
import { createMessagingRouter } from './messagingRoutes.js';
import {
  ensureAdvertisementCollections,
  getEligibleAdvertisements,
  syncAdvertisementStatuses,
} from './advertisementRoutes.js';
import { initPostgresSchema, checkPostgresHealth, closePostgresPool } from './db/postgres.js';
import { initRedis, checkRedisHealth, closeRedis } from './db/redis.js';
import { initMongo, checkMongoHealth, closeMongo } from './db/mongo.js';
import { initElasticsearch, checkElasticsearchHealth } from './db/elasticsearch.js';
import { checkSupabaseHealth } from './db/supabase.js';
import { runMigrations } from './db/migrate.js';
import { requestIdMiddleware, payloadMonitorMiddleware, requestTimeoutMiddleware } from './middleware/infra.js';
import { globalApiRateLimit, createCategoryRateLimit, sqlInjectionGuardMiddleware } from './middleware/security.js';
import { hashPassword, verifyPassword } from './utils/password.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const PORT = process.env.PORT || 5000;
const TOKEN_SECRET = process.env.CANDIDATE_TOKEN_SECRET || 'jobnest-dev-secret-key-change-in-prod';

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_DB = {
  candidates: [],
  resumes: [],
  applications: [],
  savedJobs: [],
  followedCompanies: [],
  messages: [],
  notifications: [],
  jobAlerts: [],
  supportTickets: [],
  resetTokens: [],
  verifyTokens: [],
  jobs: [
    {
      id: 'job-1',
      title: 'Senior Frontend Engineer',
      companyId: 'comp-1',
      company: 'TCS Digital',
      location: 'Bengaluru, Karnataka',
      workMode: 'Hybrid',
      employmentType: 'Full-time',
      experience: '3-6 years',
      salary: '₹18L - ₹26L',
      industry: 'IT Services',
      postedAt: '2026-12-14',
      deadline: '2027-01-15',
      skills: ['React', 'TypeScript', 'Tailwind CSS', 'REST APIs'],
      description: 'Build modern enterprise web applications with React and TypeScript.',
      responsibilities: [
        'Architect reusable UI components and design systems.',
        'Collaborate with product and backend teams on API contracts.',
        'Optimize Core Web Vitals and accessibility.',
      ],
    },
    {
      id: 'job-2',
      title: 'Full Stack Developer (Node + React)',
      companyId: 'comp-2',
      company: 'Flipkart',
      location: 'Bengaluru, Karnataka',
      workMode: 'On-site',
      employmentType: 'Full-time',
      experience: '2-5 years',
      salary: '₹22L - ₹32L',
      industry: 'E-Commerce',
      postedAt: '2026-12-15',
      deadline: '2027-01-20',
      skills: ['React', 'Node.js', 'PostgreSQL', 'Docker'],
      description: 'Scale high-throughput e-commerce experiences for millions of shoppers.',
      responsibilities: [
        'Develop end-to-end features across React and Node.js.',
        'Write unit and integration tests for critical flows.',
      ],
    },
    {
      id: 'job-3',
      title: 'Product Designer (UI/UX)',
      companyId: 'comp-3',
      company: 'Swiggy',
      location: 'Remote',
      workMode: 'Remote',
      employmentType: 'Full-time',
      experience: '2-4 years',
      salary: '₹15L - ₹22L',
      industry: 'Consumer Tech',
      postedAt: '2026-12-12',
      deadline: '2027-01-10',
      skills: ['Figma', 'Design Systems', 'Prototyping', 'User Research'],
      description: 'Craft intuitive consumer ordering and delivery workflows.',
      responsibilities: [
        'Lead end-to-end product design from discovery to handoff.',
        'Maintain and evolve the Swiggy design system.',
      ],
    },
    {
      id: 'job-4',
      title: 'Data Analyst',
      companyId: 'comp-4',
      company: 'PhonePe',
      location: 'Pune, Maharashtra',
      workMode: 'Hybrid',
      employmentType: 'Full-time',
      experience: '1-3 years',
      salary: '₹12L - ₹18L',
      industry: 'Fintech',
      postedAt: '2026-12-10',
      deadline: '2027-01-05',
      skills: ['SQL', 'Python', 'Power BI', 'Statistics'],
      description: 'Turn payment telemetry into actionable product insights.',
      responsibilities: [
        'Build executive dashboards and funnel analyses.',
        'Partner with growth teams on A/B experiments.',
      ],
    },
    {
      id: 'job-5',
      title: 'Software Engineer Intern',
      companyId: 'comp-5',
      company: 'Zoho',
      location: 'Chennai, Tamil Nadu',
      workMode: 'On-site',
      employmentType: 'Internship',
      experience: '0-1 years',
      salary: '₹35,000/month',
      industry: 'SaaS',
      postedAt: '2026-12-15',
      deadline: '2027-01-25',
      skills: ['JavaScript', 'Java', 'HTML', 'CSS'],
      description: 'Work alongside senior engineers on Zoho cloud productivity suites.',
      responsibilities: [
        'Implement UI modules and bug fixes.',
        'Participate in code reviews and sprint ceremonies.',
      ],
    },
  ],
  companies: [
    {
      id: 'comp-1',
      name: 'TCS Digital',
      industry: 'IT Services & Consulting',
      size: '10,000+ employees',
      location: 'Bengaluru, India',
      description: 'Global leader in IT services, consulting, and business solutions.',
      recruiter: { name: 'Ananya Sharma', role: 'Talent Acquisition Lead', authorized: true },
    },
    {
      id: 'comp-2',
      name: 'Flipkart',
      industry: 'E-Commerce',
      size: '5,000-10,000 employees',
      location: 'Bengaluru, India',
      description: 'India’s leading e-commerce marketplace empowering millions of sellers.',
      recruiter: { name: 'Rohan Verma', role: 'Senior Tech Recruiter', authorized: true },
    },
    {
      id: 'comp-3',
      name: 'Swiggy',
      industry: 'Consumer Tech',
      size: '5,000+ employees',
      location: 'Bengaluru, India',
      description: 'On-demand convenience platform transforming urban food and grocery delivery.',
      recruiter: { name: 'Meera Nair', role: 'Design & Product Recruiter', authorized: true },
    },
    {
      id: 'comp-4',
      name: 'PhonePe',
      industry: 'Fintech',
      size: '3,000+ employees',
      location: 'Pune, India',
      description: 'Digital payments and financial services platform.',
      recruiter: { name: 'Karthik Rao', role: 'Analytics Hiring Partner', authorized: true },
    },
    {
      id: 'comp-5',
      name: 'Zoho',
      industry: 'SaaS',
      size: '10,000+ employees',
      location: 'Chennai, India',
      description: 'Operating system for business with 55+ cloud applications.',
      recruiter: { name: 'Divya Krishnan', role: 'Campus & Early Talent', authorized: true },
    },
  ],
  courses: [
    {
      id: 'course-1',
      title: 'System Design for Frontend Engineers',
      provider: 'JobNest Learning (Integrated)',
      type: 'integrated',
      duration: '4h 30m',
      level: 'Intermediate',
      skills: ['React', 'Performance', 'Architecture'],
    },
    {
      id: 'course-2',
      title: 'SQL & Data Modeling for Product Analytics',
      provider: 'JobNest Learning (Integrated)',
      type: 'integrated',
      duration: '3h 15m',
      level: 'Beginner',
      skills: ['SQL', 'Analytics'],
    },
    {
      id: 'course-3',
      title: 'Full-Stack TypeScript & Node.js',
      provider: 'Coursera (External)',
      type: 'external',
      url: 'https://www.coursera.org',
      duration: '12h',
      level: 'Intermediate',
      skills: ['TypeScript', 'Node.js'],
    },
  ],
};

let memoryDb = null;
const TMP_DB_PATH = '/tmp/jobnest-db.json';

function readDb() {
  if (memoryDb) return memoryDb;
  try {
    if (fs.existsSync(TMP_DB_PATH)) {
      memoryDb = JSON.parse(fs.readFileSync(TMP_DB_PATH, 'utf-8'));
      return memoryDb;
    }
  } catch {
    // ignore tmp read error
  }
  if (!fs.existsSync(DB_PATH)) {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2));
    } catch {
      // read-only filesystem fallback
    }
    memoryDb = structuredClone(DEFAULT_DB);
    return memoryDb;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  memoryDb = JSON.parse(raw);
  return memoryDb;
}

function writeDb(db) {
  memoryDb = db;
  const serialized = JSON.stringify(db, null, 2);
  try {
    fs.writeFileSync(DB_PATH, serialized);
  } catch {
    try {
      fs.writeFileSync(TMP_DB_PATH, serialized);
    } catch {
      // keep in memoryDb if filesystem is completely read-only
    }
  }
}

function signToken(payload, expiresInMs = 7 * 24 * 60 * 60 * 1000) {
  const data = { ...payload, exp: Date.now() + expiresInMs };
  const encoded = Buffer.from(JSON.stringify(data)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
    if (!data || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

// Simple in-memory rate limiter for auth endpoints
const rateBuckets = new Map();
function rateLimit(maxRequests = 20, windowMs = 60 * 1000) {
  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > bucket.resetAt) {
      bucket.count = 0;
      bucket.resetAt = now + windowMs;
    }
    bucket.count += 1;
    rateBuckets.set(key, bucket);
    if (bucket.count > maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please try again in a minute.' });
    }
    next();
  };
}

function requireCandidateAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'candidate') {
    return res.status(401).json({ error: 'Unauthorized. Please log in.' });
  }
  req.candidateId = payload.id;
  next();
}

function sanitizeCandidate(c) {
  const { passwordHash, ...safe } = c;
  return safe;
}

function computeProfileCompletion(c) {
  const checks = [
    Boolean(c.fullName),
    Boolean(c.mobile),
    Boolean(c.location),
    Boolean(c.headline || c.currentDesignation),
    Boolean(c.summary),
    Array.isArray(c.skills) && c.skills.length > 0,
    Array.isArray(c.education) && c.education.length > 0,
    Array.isArray(c.experience) && c.experience.length > 0,
    Boolean(c.preferredRoles),
    Boolean(c.expectedSalary),
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
}

const app = express();
app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        connectSrc: ["'self'", "ws:", "wss:", "https:"],
      },
    },
    crossOriginEmbedderPolicy: false,
    hsts: { maxAge: 31536000, includeSubDomains: true },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);
app.use(compression({ threshold: 1024 }));
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : null;
app.use(
  cors({
    origin: allowedOrigins ? allowedOrigins : '*',
    credentials: Boolean(allowedOrigins),
  })
);
app.use(requestIdMiddleware);
app.use(payloadMonitorMiddleware);
app.use(requestTimeoutMiddleware());
app.disable('x-powered-by');
app.use(express.json({ limit: '15mb' }));
app.use('/api', globalApiRateLimit());
app.use('/api', sqlInjectionGuardMiddleware);
app.use('/api/candidate/login', createCategoryRateLimit('login'));
app.use('/api/company/login', createCategoryRateLimit('login'));
app.use('/api/super-admin/login', createCategoryRateLimit('login'));
app.use('/api/candidate/resend-verification', createCategoryRateLimit('otp_generate'));
app.use('/api/company/resend-verification', createCategoryRateLimit('otp_generate'));
app.use('/api/candidate/verify-email', createCategoryRateLimit('otp_verify'));
app.use('/api/company/verify-email', createCategoryRateLimit('otp_verify'));
app.use('/api/candidate/forgot-password', createCategoryRateLimit('password_reset'));
app.use('/api/candidate/reset-password', createCategoryRateLimit('password_reset'));
app.use('/api/company/forgot-password', createCategoryRateLimit('password_reset'));
app.use('/api/company/reset-password', createCategoryRateLimit('password_reset'));
app.use('/api/candidate/resumes/analyze', createCategoryRateLimit('upload'));
app.use('/api/company/communication/reports/generate', createCategoryRateLimit('report'));
app.use('/api/super-admin/backups', createCategoryRateLimit('report'));
app.use('/api/super-admin', createCategoryRateLimit('admin'));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Health check (liveness + readiness)
app.get('/api/health/live', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/health/ready', async (_req, res) => {
  try {
    const pg = await checkPostgresHealth();
    res.json({ status: 'ready', postgres: pg.connected });
  } catch {
    res.status(503).json({ status: 'not_ready' });
  }
});

app.get('/api/health', async (_req, res) => {
  const [pg, redis, mongo, es] = await Promise.all([
    checkPostgresHealth().catch((e) => ({ connected: false, error: e.message })),
    checkRedisHealth().catch((e) => ({ connected: false, error: e.message })),
    checkMongoHealth().catch((e) => ({ connected: false, error: e.message })),
    checkElasticsearchHealth().catch((e) => ({ connected: false, error: e.message })),
  ]);
  const supabase = checkSupabaseHealth();
  res.json({
    status: 'ok',
    service: 'jobnest-portal-api',
    databases: {
      postgres: pg,
      redis,
      mongodb: mongo,
      elasticsearch: es,
      supabase,
    },
  });
});

// Serve uploaded advertisement images
app.use('/uploads/ads', express.static(path.join(__dirname, 'uploads', 'ads')));

// PUBLIC POPUP & PLACEMENT ADVERTISEMENTS (managed by Super Admin)
app.get('/api/advertisements/eligible', (req, res) => {
  const placement = String(req.query.placement || 'Landing Page Flash Popup');
  const db = readDb();
  const changed = syncAdvertisementStatuses(db);
  if (changed) writeDb(db);
  const eligible = getEligibleAdvertisements(db, placement);
  res.json({
    ad: eligible[0] || null,
    ads: eligible,
    settings: db.advertisementSettings || { enabled: true, popupDelayMs: 700 },
  });
});

app.get('/api/advertisements/popup', (_req, res) => {
  const db = readDb();
  const changed = syncAdvertisementStatuses(db);
  if (changed) writeDb(db);
  const eligible = getEligibleAdvertisements(db, 'Landing Page Flash Popup');
  res.json({
    ad: eligible[0] || null,
    settings: db.advertisementSettings || { enabled: true, popupDelayMs: 700 },
  });
});

app.post('/api/advertisements/:id/impression', (req, res) => {
  const db = readDb();
  ensureAdvertisementCollections(db);
  const ad = db.advertisements.find((a) => a.id === req.params.id);
  if (ad) {
    ad.impressions = (ad.impressions || 0) + 1;
    writeDb(db);
  }
  res.json({ ok: true });
});

app.post('/api/advertisements/:id/click', (req, res) => {
  const db = readDb();
  ensureAdvertisementCollections(db);
  const ad = db.advertisements.find((a) => a.id === req.params.id);
  if (ad) {
    ad.clicks = (ad.clicks || 0) + 1;
    const visitorId = String(req.body?.visitorId || req.ip || 'anon').slice(0, 64);
    if (!Array.isArray(ad.clickVisitors)) ad.clickVisitors = [];
    if (!ad.clickVisitors.includes(visitorId)) {
      if (ad.clickVisitors.length < 5000) ad.clickVisitors.push(visitorId);
      ad.uniqueClicks = (ad.uniqueClicks || 0) + 1;
    }
    writeDb(db);
  }
  res.json({ ok: true });
});

// 1. REGISTER
app.post('/api/candidate/register', rateLimit(15, 60000), (req, res) => {
  const { fullName, email, mobile, password, location, experienceLevel, careerInterest } = req.body;
  if (!fullName || !email || !mobile || !password) {
    return res.status(400).json({ error: 'Full name, email, mobile number, and password are required.' });
  }
  const emailLower = String(email).trim().toLowerCase();
  const db = readDb();

  if (db.candidates.some((c) => c.email === emailLower)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  if (db.candidates.some((c) => c.mobile === String(mobile).trim())) {
    return res.status(409).json({ error: 'An account with this mobile number already exists.' });
  }

  const candidateId = `cand-${crypto.randomUUID()}`;
  const verifyTokenStr = crypto.randomBytes(24).toString('hex');

  const newCandidate = {
    id: candidateId,
    role: 'candidate',
    fullName: String(fullName).trim(),
    email: emailLower,
    mobile: String(mobile).trim(),
    passwordHash: hashPassword(password),
    emailVerified: false,
    onboardingCompleted: false,
    location: location || '',
    experienceLevel: experienceLevel || '',
    careerInterest: careerInterest || '',
    highestEducation: '',
    totalExperience: '',
    currentDesignation: '',
    headline: '',
    summary: '',
    photoUrl: '',
    skills: [],
    education: [],
    experience: [],
    certifications: [],
    projects: [],
    languages: ['English'],
    preferredRoles: '',
    preferredLocations: '',
    preferredEmploymentType: 'Full-time',
    expectedSalary: '',
    noticePeriod: 'Immediate',
    profileVisibility: 'Public',
    privacySettings: { showEmail: false, showMobile: false, allowRecruiterMessages: true },
    notificationPreferences: { jobAlerts: true, applicationUpdates: true, interviewReminders: true },
    subscription: { plan: 'Free', status: 'Active', renewals: [] },
    referralCode: `JN-${candidateId.slice(-6).toUpperCase()}`,
    createdAt: new Date().toISOString(),
  };

  db.candidates.push(newCandidate);
  db.verifyTokens.push({
    token: verifyTokenStr,
    candidateId,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  });
  db.notifications.push({
    id: `notif-${crypto.randomUUID()}`,
    candidateId,
    title: 'Welcome to JobNest!',
    message: 'Complete your profile to unlock personalized job matches.',
    read: false,
    createdAt: new Date().toISOString(),
  });

  writeDb(db);

  res.status(201).json({
    message: 'Account created successfully. Please verify your email.',
    ...(process.env.NODE_ENV !== 'production' ? { verificationToken: verifyTokenStr } : {}),
    candidate: sanitizeCandidate(newCandidate),
  });
});

// 2. VERIFY EMAIL
app.post('/api/candidate/verify-email', (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: 'Verification token is required.' });
  const db = readDb();
  const recordIdx = db.verifyTokens.findIndex((t) => t.token === token);
  if (recordIdx === -1) {
    return res.status(400).json({ error: 'Invalid or already used verification link.' });
  }
  const record = db.verifyTokens[recordIdx];
  if (Date.now() > record.expiresAt) {
    return res.status(400).json({ error: 'Verification link has expired. Please request a new one.' });
  }
  const candidate = db.candidates.find((c) => c.id === record.candidateId);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found.' });

  candidate.emailVerified = true;
  db.verifyTokens.splice(recordIdx, 1);
  writeDb(db);

  const authToken = signToken({ id: candidate.id, role: 'candidate' });
  res.json({
    message: 'Email verified successfully.',
    token: authToken,
    candidate: sanitizeCandidate(candidate),
  });
});

// 3. RESEND VERIFICATION
app.post('/api/candidate/resend-verification', rateLimit(10, 60000), (req, res) => {
  const { email } = req.body;
  const db = readDb();
  const candidate = db.candidates.find((c) => c.email === String(email || '').trim().toLowerCase());
  if (!candidate) {
    return res.json({ message: 'If an unverified account exists, a new verification link has been generated.' });
  }
  const newToken = crypto.randomBytes(24).toString('hex');
  db.verifyTokens.push({
    token: newToken,
    candidateId: candidate.id,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  });
  writeDb(db);
  res.json({
    message: 'Verification link regenerated.',
    ...(process.env.NODE_ENV !== 'production' ? { verificationToken: newToken } : {}),
  });
});

// 4. LOGIN
app.post('/api/candidate/login', rateLimit(20, 60000), (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const db = readDb();
  const candidate = db.candidates.find((c) => c.email === String(email).trim().toLowerCase());
  if (!candidate || !verifyPassword(password, candidate.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (!candidate.emailVerified) {
    return res.status(403).json({
      error: 'Please verify your email address before logging in.',
      needsVerification: true,
      email: candidate.email,
    });
  }
  const token = signToken({ id: candidate.id, role: 'candidate' });
  res.json({
    token,
    candidate: {
      ...sanitizeCandidate(candidate),
      profileCompletion: computeProfileCompletion(candidate),
    },
  });
});

// 4B. GOOGLE SIGN-IN (Requires GOOGLE_CLIENT_ID env var)
app.post('/api/candidate/google-auth', rateLimit(20, 60000), async (req, res) => {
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
    const db = readDb();
    let candidate = db.candidates.find((c) => c.email === email);
    if (!candidate) {
      candidate = {
        id: `cand-${crypto.randomUUID()}`,
        fullName: payload.name || email.split('@')[0],
        email,
        mobile: '',
        passwordHash: '',
        authProvider: 'google',
        avatarUrl: payload.picture || '',
        emailVerified: true,
        onboardingCompleted: false,
        skills: [],
        location: '',
        experienceLevel: '',
        careerInterest: '',
        createdAt: new Date().toISOString(),
        registeredAt: new Date().toISOString(),
        profileUpdatedAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
      };
      db.candidates.push(candidate);
      writeDb(db);
    } else if (!candidate.emailVerified) {
      candidate.emailVerified = true;
      if (!candidate.avatarUrl && payload.picture) candidate.avatarUrl = payload.picture;
      candidate.lastActiveAt = new Date().toISOString();
      writeDb(db);
    } else {
      candidate.lastActiveAt = new Date().toISOString();
      writeDb(db);
    }

    const token = signToken({ id: candidate.id, role: 'candidate' });
    res.json({
      token,
      candidate: {
        ...sanitizeCandidate(candidate),
        profileCompletion: computeProfileCompletion(candidate),
      },
    });
  } catch (err) {
    console.error('Google auth verification error:', err);
    res.status(502).json({ error: 'Could not verify Google sign-in right now.' });
  }
});

// 5. FORGOT PASSWORD
app.post('/api/candidate/forgot-password', rateLimit(10, 60000), (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required.' });
  const db = readDb();
  const candidate = db.candidates.find((c) => c.email === String(email).trim().toLowerCase());
  let resetToken = null;
  if (candidate) {
    resetToken = crypto.randomBytes(24).toString('hex');
    db.resetTokens.push({
      token: resetToken,
      candidateId: candidate.id,
      expiresAt: Date.now() + 30 * 60 * 1000,
    });
    writeDb(db);
  }
  // Never reveal whether email exists
  res.json({
    message: 'If an account with that email exists, a password reset link has been sent.',
    ...(resetToken && process.env.NODE_ENV !== 'production' ? { devResetToken: resetToken } : {}),
  });
});

// 6. RESET PASSWORD
app.post('/api/candidate/reset-password', rateLimit(10, 60000), (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) {
    return res.status(400).json({ error: 'Reset token and new password are required.' });
  }
  const db = readDb();
  const idx = db.resetTokens.findIndex((t) => t.token === token);
  if (idx === -1) {
    return res.status(400).json({ error: 'Invalid or already used reset token.' });
  }
  const record = db.resetTokens[idx];
  if (Date.now() > record.expiresAt) {
    db.resetTokens.splice(idx, 1);
    writeDb(db);
    return res.status(400).json({ error: 'Reset token has expired.' });
  }
  const candidate = db.candidates.find((c) => c.id === record.candidateId);
  if (!candidate) return res.status(404).json({ error: 'Account not found.' });

  candidate.passwordHash = hashPassword(newPassword);
  db.resetTokens.splice(idx, 1);
  writeDb(db);
  res.json({ message: 'Password updated successfully. You can now log in.' });
});

// 7. CURRENT CANDIDATE & PROFILE
app.get('/api/candidate/me', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const candidate = db.candidates.find((c) => c.id === req.candidateId);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found.' });
  res.json({
    candidate: {
      ...sanitizeCandidate(candidate),
      profileCompletion: computeProfileCompletion(candidate),
    },
  });
});

app.put('/api/candidate/profile', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const candidate = db.candidates.find((c) => c.id === req.candidateId);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found.' });

  const allowedFields = [
    'fullName', 'mobile', 'location', 'dateOfBirth', 'address', 'emergencyContact',
    'guardianName', 'guardianPhone', 'institution', 'course', 'branch', 'semester',
    'rollNumber', 'cgpa', 'githubUrl', 'linkedinUrl', 'portfolioUrl',
    'highestEducation', 'totalExperience', 'currentDesignation', 'headline', 'summary',
    'photoUrl', 'bannerUrl', 'skills', 'education', 'experience', 'certifications',
    'projects', 'languages', 'internships', 'awards', 'achievements',
    'preferredRoles', 'preferredLocations', 'preferredEmploymentType',
    'expectedSalary', 'noticePeriod', 'onboardingCompleted', 'profileVisibility',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      candidate[field] = req.body[field];
    }
  }
  candidate.updatedAt = new Date().toISOString();

  // Synchronize permitted personal info to candidate's applications
  (db.applications || []).forEach((a) => {
    if (a.candidateId === req.candidateId) {
      if (req.body.fullName) a.candidateName = req.body.fullName;
      if (req.body.location) a.location = req.body.location;
      if (req.body.skills) a.skills = req.body.skills;
    }
  });
  writeDb(db);

  res.json({
    candidate: {
      ...sanitizeCandidate(candidate),
      profileCompletion: computeProfileCompletion(candidate),
    },
  });
});

// 8. DASHBOARD SUMMARY
app.get('/api/candidate/dashboard', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const candidate = db.candidates.find((c) => c.id === req.candidateId);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found.' });

  const myApps = db.applications.filter((a) => a.candidateId === req.candidateId);
  const mySaved = db.savedJobs.filter((s) => s.candidateId === req.candidateId);
  const myNotifs = db.notifications.filter((n) => n.candidateId === req.candidateId);

  const statusSummary = {
    'Under Review': myApps.filter((a) => a.status === 'Under Review').length,
    Shortlisted: myApps.filter((a) => a.status === 'Shortlisted').length,
    Interview: myApps.filter((a) => a.status === 'Interview').length,
    Selected: myApps.filter((a) => a.status === 'Selected').length,
  };

  res.json({
    profileCompletion: computeProfileCompletion(candidate),
    totalApplications: myApps.length,
    savedJobsCount: mySaved.length,
    upcomingInterviewsCount: myApps.filter((a) => a.status === 'Interview').length,
    statusSummary,
    recommendedJobs: db.jobs.slice(0, 3),
    recentApplications: myApps.slice(-4).reverse(),
    unreadNotifications: myNotifs.filter((n) => !n.read).length,
  });
});

// 9. RESUMES & REAL KEYWORD ATS ANALYSIS
app.get('/api/candidate/resumes', requireCandidateAuth, (req, res) => {
  const db = readDb();
  res.json({ resumes: db.resumes.filter((r) => r.candidateId === req.candidateId) });
});

app.post('/api/candidate/resumes', requireCandidateAuth, (req, res) => {
  const { fileName, fileSize, fileType, contentText, templateName } = req.body;
  if (!fileName) return res.status(400).json({ error: 'Resume file name is required.' });
  const db = readDb();
  const newResume = {
    id: `res-${crypto.randomUUID()}`,
    candidateId: req.candidateId,
    fileName,
    fileSize: fileSize || '120 KB',
    fileType: fileType || 'application/pdf',
    contentText: contentText || '',
    templateName: templateName || 'Uploaded',
    uploadedAt: new Date().toISOString(),
  };
  db.resumes.push(newResume);
  writeDb(db);
  res.status(201).json({ resume: newResume });
});

app.delete('/api/candidate/resumes/:id', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const idx = db.resumes.findIndex((r) => r.id === req.params.id && r.candidateId === req.candidateId);
  if (idx === -1) return res.status(404).json({ error: 'Resume not found.' });
  db.resumes.splice(idx, 1);
  writeDb(db);
  res.json({ message: 'Resume deleted.' });
});

app.post('/api/candidate/resumes/analyze', requireCandidateAuth, (req, res) => {
  const { resumeText = '', jobDescription = '' } = req.body;
  if (!resumeText.trim() || !jobDescription.trim()) {
    return res.status(400).json({ error: 'Both resume text and job description are required for keyword analysis.' });
  }
  const normalize = (str) =>
    Array.from(
      new Set(
        str
          .toLowerCase()
          .replace(/[^a-z0-9+#.\s]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length > 2)
      )
    );
  const jdWords = normalize(jobDescription);
  const resWords = new Set(normalize(resumeText));
  const matched = jdWords.filter((w) => resWords.has(w));
  const missing = jdWords.filter((w) => !resWords.has(w)).slice(0, 12);
  const score = jdWords.length > 0 ? Math.min(100, Math.round((matched.length / jdWords.length) * 100)) : 0;

  res.json({
    keywordMatchScore: score,
    matchedKeywords: matched.slice(0, 15),
    missingKeywords: missing,
    suggestions: [
      missing.length > 0 ? `Consider incorporating relevant terms: ${missing.slice(0, 5).join(', ')}.` : 'Strong keyword alignment with the job description.',
      resumeText.length < 400 ? 'Expand your experience bullet points with measurable outcomes.' : 'Good resume length and detail.',
    ],
  });
});

// 9B. PUBLIC LIVE JOBS (No auth required)
app.get('/api/jobs', (req, res) => {
  const db = readDb();
  const companiesMap = new Map(
    (db.companies || []).map((c) => [
      c.id,
      {
        id: c.id,
        name: c.name,
        industry: c.industry || '',
        logoUrl: c.logoUrl || c.logo || '',
        verified: Boolean(c.verified || c.isVerified || c.verificationStatus === 'Approved'),
      },
    ])
  );

  const jobs = (db.jobs || [])
    .filter((j) => !j.status || ['Active', 'Open', 'Published'].includes(j.status))
    .map((j) => {
      const comp = companiesMap.get(j.companyId) || null;
      return {
        ...j,
        companyLogo: j.companyLogo || comp?.logoUrl || '',
        industry: j.industry || comp?.industry || '',
        companyVerified: Boolean(comp?.verified),
      };
    });

  res.json({ jobs, companies: Array.from(companiesMap.values()) });
});

app.get('/api/jobs/:jobId', (req, res) => {
  const db = readDb();
  const job = (db.jobs || []).find((j) => j.id === req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job not found.' });
  const comp = (db.companies || []).find((c) => c.id === job.companyId) || null;
  const similarJobs = (db.jobs || [])
    .filter(
      (j) =>
        j.id !== job.id &&
        (!j.status || ['Active', 'Open', 'Published'].includes(j.status))
    )
    .slice(0, 6);
  res.json({
    job: {
      ...job,
      companyLogo: job.companyLogo || comp?.logoUrl || '',
      industry: job.industry || comp?.industry || '',
    },
    company: comp
      ? {
          id: comp.id,
          name: comp.name,
          industry: comp.industry || '',
          logoUrl: comp.logoUrl || comp.logo || '',
          location: comp.location || comp.headquarters || '',
          website: comp.website || '',
          description: comp.description || '',
          verified: Boolean(comp.verified || comp.isVerified || comp.verificationStatus === 'Approved'),
        }
      : null,
    similarJobs,
  });
});

// 10. JOBS & SAVED JOBS
app.get('/api/candidate/jobs', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const savedIds = new Set(db.savedJobs.filter((s) => s.candidateId === req.candidateId).map((s) => s.jobId));
  const appliedIds = new Set(db.applications.filter((a) => a.candidateId === req.candidateId).map((a) => a.jobId));

  const jobs = db.jobs.map((j) => ({
    ...j,
    isSaved: savedIds.has(j.id),
    isApplied: appliedIds.has(j.id),
  }));
  res.json({ jobs });
});

app.post('/api/candidate/saved-jobs/:jobId', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const existsIdx = db.savedJobs.findIndex((s) => s.candidateId === req.candidateId && s.jobId === req.params.jobId);
  if (existsIdx !== -1) {
    db.savedJobs.splice(existsIdx, 1);
    writeDb(db);
    return res.json({ saved: false });
  }
  db.savedJobs.push({
    id: `save-${crypto.randomUUID()}`,
    candidateId: req.candidateId,
    jobId: req.params.jobId,
    savedAt: new Date().toISOString(),
  });
  writeDb(db);
  res.json({ saved: true });
});

// 11. APPLICATIONS
app.get('/api/candidate/applications', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const apps = db.applications.filter((a) => a.candidateId === req.candidateId);
  res.json({ applications: apps.reverse() });
});

app.post('/api/candidate/applications', requireCandidateAuth, (req, res) => {
  const {
    jobId,
    personalInfo,
    education,
    professionalInfo,
    resumeId,
    coverLetter,
    answers,
  } = req.body || {};

  if (!jobId) {
    return res.status(400).json({ error: 'Job ID is required.' });
  }

  const db = readDb();
  const job = db.jobs.find((j) => j.id === jobId);
  if (!job) return res.status(404).json({ error: 'Job not found.' });
  if (job.status && ['Closed', 'Expired', 'Draft'].includes(job.status)) {
    return res.status(400).json({ error: 'This job is no longer accepting applications.' });
  }

  const duplicate = db.applications.find(
    (a) => a.candidateId === req.candidateId && a.jobId === jobId && a.status !== 'Withdrawn'
  );
  if (duplicate) {
    return res.status(409).json({ error: 'You have already applied to this job.' });
  }

  const companyObj =
    (db.companies || []).find((c) => c.id === job.companyId || c.name === job.company) || null;
  const companyId = job.companyId || companyObj?.id || null;
  const now = new Date().toISOString();
  const referenceNumber = `APP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const newApp = {
    id: `app-${crypto.randomUUID()}`,
    referenceNumber,
    candidateId: req.candidateId,
    jobId: job.id,
    companyId,
    jobTitle: job.title,
    company: job.company,
    location: job.location,
    personalInfo: personalInfo || null,
    education: Array.isArray(education) ? education : [],
    professionalInfo: professionalInfo || null,
    resumeId: resumeId || null,
    coverLetter: coverLetter ? String(coverLetter).slice(0, 5000) : '',
    answers: Array.isArray(answers) ? answers : [],
    status: 'Submitted',
    appliedAt: now,
    updatedAt: now,
    timeline: [
      { stage: 'Submitted', date: now, completed: true },
    ],
  };

  db.applications.push(newApp);

  // Candidate notification
  if (Array.isArray(db.notifications)) {
    db.notifications.push({
      id: `notif-${crypto.randomUUID()}`,
      candidateId: req.candidateId,
      title: 'Application Submitted',
      message: `Your application for ${job.title} at ${job.company} (Ref: ${referenceNumber}) has been submitted.`,
      read: false,
      createdAt: now,
    });
  }

  // Employer / Company notification
  if (companyId) {
    if (!Array.isArray(db.companyNotifications)) db.companyNotifications = [];
    db.companyNotifications.push({
      id: `cnotif-${crypto.randomUUID()}`,
      companyId,
      title: 'New Job Application',
      message: `${personalInfo?.fullName || 'A candidate'} applied for ${job.title} (Ref: ${referenceNumber}).`,
      read: false,
      createdAt: now,
    });
  }
  db.notifications.push({
    id: `notif-${crypto.randomUUID()}`,
    candidateId: req.candidateId,
    title: 'Application Submitted',
    message: `Your application for ${job.title} at ${job.company} has been received.`,
    read: false,
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
  res.status(201).json({ application: newApp });
});

app.post('/api/candidate/applications/:id/withdraw', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const appRecord = db.applications.find((a) => a.id === req.params.id && a.candidateId === req.candidateId);
  if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
  appRecord.status = 'Withdrawn';
  appRecord.timeline.push({ stage: 'Withdrawn by Candidate', date: new Date().toISOString(), completed: true });
  writeDb(db);
  res.json({ application: appRecord });
});

// 12. COMPANIES
app.get('/api/candidate/companies', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const followed = new Set(db.followedCompanies.filter((f) => f.candidateId === req.candidateId).map((f) => f.companyId));
  const companies = db.companies.map((c) => ({
    ...c,
    isFollowed: followed.has(c.id),
    openJobsCount: db.jobs.filter((j) => j.companyId === c.id).length,
    jobs: db.jobs.filter((j) => j.companyId === c.id),
  }));
  res.json({ companies });
});

app.post('/api/candidate/companies/:id/toggle-follow', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const idx = db.followedCompanies.findIndex((f) => f.candidateId === req.candidateId && f.companyId === req.params.id);
  if (idx !== -1) {
    db.followedCompanies.splice(idx, 1);
    writeDb(db);
    return res.json({ followed: false });
  }
  db.followedCompanies.push({
    id: `follow-${crypto.randomUUID()}`,
    candidateId: req.candidateId,
    companyId: req.params.id,
    followedAt: new Date().toISOString(),
  });
  writeDb(db);
  res.json({ followed: true });
});

// 13. INTERVIEWS & ASSESSMENTS
app.get('/api/candidate/interviews', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const interviewApps = db.applications.filter((a) => a.candidateId === req.candidateId && a.status === 'Interview');
  res.json({
    upcomingInterviews: interviewApps,
    pastInterviews: [],
    assessments: [],
  });
});

// 14. CAREER DEVELOPMENT
app.get('/api/candidate/career', requireCandidateAuth, (_req, res) => {
  const db = readDb();
  res.json({
    courses: db.courses,
    salaryInsights: [
      { role: 'Frontend Engineer', range: '₹12L - ₹28L', demand: 'High' },
      { role: 'Full Stack Developer', range: '₹14L - ₹34L', demand: 'Very High' },
      { role: 'Data Analyst', range: '₹8L - ₹19L', demand: 'High' },
    ],
  });
});

// 15. COMMUNICATION
app.get('/api/candidate/communication', requireCandidateAuth, (req, res) => {
  const db = readDb();
  res.json({
    messages: db.messages.filter((m) => m.candidateId === req.candidateId),
    notifications: db.notifications.filter((n) => n.candidateId === req.candidateId).reverse(),
    jobAlerts: db.jobAlerts.filter((a) => a.candidateId === req.candidateId),
  });
});

app.post('/api/candidate/alerts', requireCandidateAuth, (req, res) => {
  const { keywords, location, frequency } = req.body;
  if (!keywords) return res.status(400).json({ error: 'Keywords are required for a job alert.' });
  const db = readDb();
  const alert = {
    id: `alert-${crypto.randomUUID()}`,
    candidateId: req.candidateId,
    keywords,
    location: location || 'Any',
    frequency: frequency || 'Daily',
    createdAt: new Date().toISOString(),
  };
  db.jobAlerts.push(alert);
  writeDb(db);
  res.status(201).json({ alert });
});

app.post('/api/candidate/notifications/read', requireCandidateAuth, (req, res) => {
  const db = readDb();
  db.notifications.forEach((n) => {
    if (n.candidateId === req.candidateId) n.read = true;
  });
  writeDb(db);
  res.json({ message: 'All notifications marked as read.' });
});

// 16b. DAILY QUIZZES & STUDENT QUESTIONS (Connected to Super Admin)
app.get('/api/candidate/quizzes', requireCandidateAuth, (_req, res) => {
  const db = readDb();
  db.dailyQuizzes ||= [
    { id: 'quiz-1', title: 'Data Structures & Algorithms', tags: ['Problem Solving', 'Algorithms', 'Data Structures'], participants: '98.1k' },
    { id: 'quiz-2', title: 'Aptitude', tags: ['Quant', 'LRDI', 'VARC'], participants: '77.2k' },
    { id: 'quiz-3', title: 'SQL', tags: ['Queries', 'Joins', 'Databases'], participants: '54.6k' },
    { id: 'quiz-4', title: 'System Design', tags: ['Scalability', 'Caching', 'APIs'], participants: '42.3k' },
    { id: 'quiz-5', title: 'React & Frontend', tags: ['Hooks', 'State', 'Performance'], participants: '63.8k' },
    { id: 'quiz-6', title: 'Python & Backend', tags: ['OOP', 'APIs', 'Async'], participants: '49.5k' },
  ];
  db.studentQuestions ||= [];
  res.json({ quizzes: db.dailyQuizzes, questions: db.studentQuestions.slice(-10).reverse() });
});

app.get('/api/candidate/quizzes/history', requireCandidateAuth, (req, res) => {
  const db = readDb();
  db.quizHistory ||= [];
  const history = db.quizHistory
    .filter((item) => item.userId === req.candidateId)
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
  const totalPoints = history.reduce((sum, item) => sum + (Number(item.coinsEarned) || 0), 0);
  res.json({ history, totalPoints });
});

app.post('/api/candidate/quizzes/history', requireCandidateAuth, (req, res) => {
  const { quizTitle, score, totalQuestions, coinsEarned } = req.body;
  if (!quizTitle) {
    return res.status(400).json({ error: 'quizTitle is required.' });
  }
  const db = readDb();
  db.quizHistory ||= [];
  const entry = {
    id: `qh-${crypto.randomUUID()}`,
    userId: req.candidateId,
    quizTitle,
    score: Number(score) || 0,
    totalQuestions: Number(totalQuestions) || 0,
    coinsEarned: Number(coinsEarned) || 0,
    completedAt: new Date().toISOString(),
  };
  db.quizHistory.push(entry);
  writeDb(db);
  res.status(201).json({ entry });
});

app.post('/api/candidate/questions', requireCandidateAuth, (req, res) => {
  const { question, topic } = req.body;
  if (!question || !question.trim()) return res.status(400).json({ error: 'Question is required.' });
  const db = readDb();
  const cand = db.candidates.find((c) => c.id === req.candidateId);
  db.studentQuestions ||= [];
  const item = {
    id: `q-${crypto.randomUUID()}`,
    candidateId: req.candidateId,
    candidateName: cand?.fullName || 'Candidate',
    topic: topic || 'General',
    question: question.trim(),
    createdAt: new Date().toISOString(),
  };
  db.studentQuestions.push(item);
  writeDb(db);
  res.status(201).json({ question: item });
});

// 16. ACCOUNT & SUPPORT
app.put('/api/candidate/account/settings', requireCandidateAuth, (req, res) => {
  const db = readDb();
  const candidate = db.candidates.find((c) => c.id === req.candidateId);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found.' });
  if (req.body.privacySettings) candidate.privacySettings = req.body.privacySettings;
  if (req.body.notificationPreferences) candidate.notificationPreferences = req.body.notificationPreferences;
  writeDb(db);
  res.json({ candidate: sanitizeCandidate(candidate) });
});

app.post('/api/candidate/account/change-password', requireCandidateAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ error: 'Current password and a new password (min 8 chars) are required.' });
  }
  const db = readDb();
  const candidate = db.candidates.find((c) => c.id === req.candidateId);
  if (!candidate || !verifyPassword(currentPassword, candidate.passwordHash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }
  candidate.passwordHash = hashPassword(newPassword);
  writeDb(db);
  res.json({ message: 'Password changed successfully.' });
});

app.get('/api/candidate/support/tickets', requireCandidateAuth, (req, res) => {
  const db = readDb();
  res.json({ tickets: db.supportTickets.filter((t) => t.candidateId === req.candidateId).reverse() });
});

app.post('/api/candidate/support/tickets', requireCandidateAuth, (req, res) => {
  const { subject, category, description } = req.body;
  if (!subject || !description) return res.status(400).json({ error: 'Subject and description are required.' });
  const db = readDb();
  const ticket = {
    id: `TKT-${Math.floor(100000 + Math.random() * 900000)}`,
    candidateId: req.candidateId,
    subject,
    category: category || 'General',
    description,
    status: 'Open',
    createdAt: new Date().toISOString(),
  };
  db.supportTickets.push(ticket);
  writeDb(db);
  res.status(201).json({ ticket });
});

const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, { cors: { origin: '*', methods: ['GET', 'POST'] } });
const onlineUsers = new Set();

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  const payload = verifyToken(token);
  if (payload?.id) {
    socket.userId = payload.id;
    socket.userRole = payload.role || 'candidate';
    socket.userScope = payload.scope || 'candidate';
    socket.companyId = payload.companyId || null;
  }
  next();
});

io.on('connection', (socket) => {
  if (socket.userId) {
    onlineUsers.add(socket.userId);
    socket.join(`user:${socket.userId}`);
    if (socket.companyId) socket.join(`company:${socket.companyId}`);
    if (socket.userScope === 'super_admin' || socket.userRole === 'super_admin' || socket.userRole === 'Super Admin') {
      socket.join('super_admin');
    }
    io.emit('user_online', { userId: socket.userId });
  }
  socket.on('join_conversation', (convId) => {
    if (convId) socket.join(convId);
  });
  socket.on('typing_start', ({ conversationId }) => {
    if (conversationId) socket.to(conversationId).emit('typing_start', { conversationId, userId: socket.userId });
  });
  socket.on('typing_stop', ({ conversationId }) => {
    if (conversationId) socket.to(conversationId).emit('typing_stop', { conversationId, userId: socket.userId });
  });
  socket.on('disconnect', () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      io.emit('user_offline', { userId: socket.userId });
    }
  });
});

// Mount Company Portal API
app.use(
  '/api/company',
  createCompanyRouter({
    readDb,
    writeDb,
    hashPassword,
    verifyPassword,
    signToken,
    verifyToken,
    rateLimit,
    io,
  })
);

// Mount Super Admin Portal API
app.use(
  '/api/super-admin',
  createSuperAdminRouter({
    readDb,
    writeDb,
    hashPassword,
    verifyPassword,
    signToken,
    verifyToken,
    rateLimit,
    io,
  })
);

app.use('/api/exams', createExamRouter({ readDb, writeDb, requireCandidateAuth, verifyToken, io }));
app.use('/api/candidate/resume-engine', createResumeRouter({ readDb, writeDb, requireCandidateAuth }));
app.use('/api/candidate/network', createNetworkMlRouter({ readDb, writeDb, requireCandidateAuth, io }));
app.use('/api/messages', createMessagingRouter({ readDb, writeDb, requireCandidateAuth, io, onlineUsers }));

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled API error:', err);
  res.status(err.status || 500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error.' : err.message || 'Internal server error.' });
});

initPostgresSchema()
  .then(async (r) => {
    if (r.connected) {
      console.log('PostgreSQL connected & schema verified.');
      await runMigrations('up').catch((err) => console.error('Migration error:', err.message));
    }
  })
  .catch((err) => console.error('PostgreSQL init error:', err.message));

initRedis()
  .then((r) => {
    if (r.connected) console.log('Redis connected.');
  })
  .catch((err) => console.error('Redis init error:', err.message));

initMongo()
  .then((r) => {
    if (r.connected) console.log('MongoDB connected.');
  })
  .catch((err) => console.error('MongoDB init error:', err.message));

initElasticsearch()
  .then((r) => {
    if (r.connected) console.log('Elasticsearch connected & indices verified.');
  })
  .catch((err) => console.error('Elasticsearch init error:', err.message));

httpServer.listen(PORT, () => {
  console.log(`JobNest Candidate API running on http://localhost:${PORT}`);
});

function gracefulShutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  httpServer.close(async () => {
    try {
      io.close();
      await Promise.allSettled([closePostgresPool(), closeRedis(), closeMongo()]);
    } catch (err) {
      console.error('Error during shutdown:', err);
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
