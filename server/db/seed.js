import crypto from 'crypto';
import fs from 'fs';
import pg from 'pg';

const hashPassword = (pw) => {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
};

const dbPath = 'server/data/db.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));

// 1. Candidate
const candEmail = 'candidate@jobnest.in';
const candPw = 'Candidate@2026!';
if (!db.candidates.some((c) => c.email === candEmail)) {
  db.candidates.push({
    id: 'cand-demo-1',
    role: 'candidate',
    fullName: 'Aarav Mehta',
    email: candEmail,
    mobile: '+91 9876543210',
    passwordHash: hashPassword(candPw),
    emailVerified: true,
    onboardingCompleted: true,
    location: 'Bengaluru, Karnataka',
    currentDesignation: 'Frontend Engineer',
    totalExperience: '3 years',
    skills: ['React', 'TypeScript', 'Node.js'],
    profileVisibility: 'Public',
    subscription: { plan: 'Free', status: 'Active' },
    referralCode: 'JN-AARAV1',
    createdAt: new Date().toISOString(),
  });
}

// 2. Company & Employer User
const compEmail = 'employer@tcs.com';
const compPw = 'Employer@2026!';
db.companyUsers ||= [];
if (!db.companyUsers.some((u) => u.email === compEmail)) {
  db.companyUsers.push({
    id: 'cuser-demo-1',
    companyId: 'comp-1',
    fullName: 'Ananya Sharma',
    email: compEmail,
    mobile: '+91 9811122233',
    passwordHash: hashPassword(compPw),
    role: 'Company Owner',
    status: 'Active',
    emailVerified: true,
    createdAt: new Date().toISOString(),
  });
  const comp = db.companies.find((c) => c.id === 'comp-1');
  if (comp) {
    comp.verificationStatus = 'Approved';
    comp.setupCompleted = true;
  }
}

// 3. Super Admin
const adminEmail = 'admin@jobnest.in';
const adminPw = 'SuperAdmin@2026!';
db.superAdmins ||= [];
if (!db.superAdmins.some((a) => a.email === adminEmail)) {
  db.superAdmins.push({
    id: 'sa-root-1',
    fullName: 'Platform Super Admin',
    email: adminEmail,
    passwordHash: hashPassword(adminPw),
    role: 'Super Admin',
    status: 'Active',
    createdAt: new Date().toISOString(),
  });
}

fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

// Seed into PostgreSQL jobnest
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres@localhost:5432/jobnest',
});
await pool.query(
  'INSERT INTO candidates (full_name, email, mobile, password_hash, email_verified, onboarding_completed, location, current_designation) VALUES ($1,$2,$3,$4,true,true,$5,$6) ON CONFLICT (email) DO NOTHING',
  ['Aarav Mehta', candEmail, '+91 9876543210', hashPassword(candPw), 'Bengaluru, Karnataka', 'Frontend Engineer']
);
const compRes = await pool.query(
  'INSERT INTO companies (name, official_email, industry, location, verification_status, setup_completed) VALUES ($1,$2,$3,$4,$5,true) ON CONFLICT (official_email) DO UPDATE SET verification_status=$5 RETURNING id',
  ['TCS Digital', 'hr@tcs.com', 'IT Services & Consulting', 'Bengaluru, India', 'Approved']
);
await pool.query(
  'INSERT INTO company_users (company_id, full_name, email, password_hash, role, email_verified) VALUES ($1,$2,$3,$4,$5,true) ON CONFLICT (email) DO NOTHING',
  [compRes.rows[0].id, 'Ananya Sharma', compEmail, hashPassword(compPw), 'Company Owner']
);
await pool.query(
  'INSERT INTO super_admins (full_name, email, password_hash, role) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING',
  ['Platform Super Admin', adminEmail, hashPassword(adminPw), 'Super Admin']
);
await pool.end();
console.log('Seeded all 3 accounts in JSON DB and PostgreSQL!');
