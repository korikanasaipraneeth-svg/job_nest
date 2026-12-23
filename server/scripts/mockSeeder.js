import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { hashPassword } from '../utils/password.js';
import { analyzePostNLP } from '../ml/nlpEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(__dirname, '../data/db.json');

// Deterministic PRNG (Mulberry32)
function createRng(seed = 20261223) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createRng(20261223);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const pickN = (arr, n) => {
  const copy = [...arr];
  const out = [];
  while (out.length < n && copy.length) {
    const idx = Math.floor(rng() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
};
const randInt = (min, max) => Math.floor(rng() * (max - min + 1)) + min;

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
  'Ananya', 'Diya', 'Saanvi', 'Aadhya', 'Kiara', 'Pari', 'Myra', 'Ira', 'Riya', 'Kavya',
  'Rohan', 'Karthik', 'Nikhil', 'Siddharth', 'Rahul', 'Priya', 'Neha', 'Pooja', 'Sneha', 'Meera',
];
const LAST_NAMES = [
  'Sharma', 'Verma', 'Patel', 'Reddy', 'Nair', 'Iyer', 'Kulkarni', 'Gupta', 'Mehta', 'Joshi',
  'Mandala', 'Munjeri', 'Rao', 'Desai', 'Bhat', 'Agarwal', 'Kapoor', 'Malhotra', 'Singh', 'Das',
];
const CITIES = [
  'Bengaluru, Karnataka', 'Hyderabad, Telangana', 'Pune, Maharashtra', 'Mumbai, Maharashtra',
  'Chennai, Tamil Nadu', 'Gurugram, Haryana', 'Noida, Uttar Pradesh', 'Delhi NCR', 'Remote',
];
const DOMAINS = [
  'Software Development', 'Artificial Intelligence', 'Machine Learning', 'Data Science',
  'Data Analytics', 'Cloud Computing', 'Cybersecurity', 'DevOps', 'UI/UX Design',
  'Product Management', 'Testing and QA', 'Digital Marketing', 'Finance', 'Human Resources',
];
const SKILL_POOL = [
  'Python', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL', 'PostgreSQL', 'MongoDB',
  'AWS', 'Docker', 'Kubernetes', 'Machine Learning', 'Deep Learning', 'NLP', 'Data Science',
  'Java', 'Spring Boot', 'Go', 'Figma', 'UI/UX', 'System Design', 'DevOps', 'CI/CD', 'Cybersecurity',
];
const EXP_LEVELS = ['Fresher', '0-1 years', '1-3 years', '3-5 years', '5-8 years', '8-12 years', '12+ years'];
const INDUSTRIES = [
  'IT Services', 'Product-Based', 'FinTech', 'EdTech', 'HealthTech', 'E-commerce', 'SaaS', 'Consulting',
];
const JOB_STATUSES = ['Active', 'Published', 'Paused', 'Draft', 'Pending Approval', 'Closed'];
const APP_STATUSES = [
  'Applied', 'Viewed', 'Under Review', 'Shortlisted', 'Assessment Pending',
  'Interview Scheduled', 'Interview Completed', 'Selected', 'Offer Released', 'Rejected',
];

const HASHTAGS_100 = [
  '#Hiring', '#JobOpening', '#SoftwareDeveloper', '#MachineLearning', '#ArtificialIntelligence',
  '#DataScience', '#PythonDeveloper', '#ReactDeveloper', '#JavaDeveloper', '#FullStackDeveloper',
  '#Internship', '#RemoteJobs', '#CareerGrowth', '#FreshersHiring', '#TechCareers',
  '#CloudComputing', '#CyberSecurity', '#DevOps', '#UIUXDesign', '#ProductManagement',
  '#NodeJS', '#TypeScript', '#AWS', '#Kubernetes', '#Docker', '#SystemDesign',
  '#InterviewTips', '#Coding', '#WebDevelopment', '#Frontend', '#Backend', '#TechJobs',
  '#BengaluruJobs', '#HyderabadJobs', '#PuneJobs', '#MumbaiJobs', '#StartupJobs',
  '#FinTech', '#EdTech', '#SaaS', '#DataAnalytics', '#SQL', '#PostgreSQL', '#MongoDB',
  '#DeepLearning', '#NLP', '#GenerativeAI', '#LLM', '#MLOps', '#Agile', '#Scrum',
  '#QAEngineering', '#AutomationTesting', '#Flutter', '#AndroidDev', '#iOSDev',
  '#Leadership', '#Mentorship', '#Networking', '#WorkCulture', '#HybridWork',
  '#CareerAdvice', '#ResumeTips', '#JobSearch', '#OpenToWork', '#TechCommunity',
  '#OpenSource', '#GitHub', '#JavaScript', '#NextJS', '#TailwindCSS', '#GraphQL',
  '#RESTAPI', '#Microservices', '#Linux', '#Git', '#CICD', '#Terraform', '#Azure',
  '#GCP', '#BigData', '#Spark', '#Tableau', '#PowerBI', '#BusinessAnalysis',
  '#DigitalMarketing', '#SEO', '#GrowthHacking', '#HRTech', '#TalentAcquisition',
  '#Recruiting', '#CampusHiring', '#GraduateJobs', '#Engineering', '#Innovation',
  '#WomenInTech', '#Accessibility', '#Performance', '#Security', '#Scalability',
];

function makeAvatarSvg(initials, bg = '#4f46e5') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" rx="60" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="44" font-weight="bold">${initials}</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function makePosterSvg(title, company, location) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#312e81"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="800" height="420" fill="url(#g)"/><text x="48" y="110" fill="#a5b4fc" font-family="Arial, sans-serif" font-size="22" font-weight="bold">WE ARE HIRING</text><text x="48" y="185" fill="#ffffff" font-family="Arial, sans-serif" font-size="38" font-weight="bold">${title.slice(0, 34)}</text><text x="48" y="245" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="24">${company} • ${location}</text><rect x="48" y="300" width="180" height="48" rx="24" fill="#6366f1"/><text x="138" y="330" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="18" font-weight="bold">Apply Now</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function readDb() {
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function writeDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function cleanMockData(db) {
  const arrayKeys = [
    'candidates', 'resumes', 'applications', 'savedJobs', 'followedCompanies',
    'messages', 'notifications', 'jobAlerts', 'jobs', 'companies', 'courses',
    'companyUsers', 'companyTeam', 'interviews', 'offers', 'companyMessages',
    'feedPosts', 'feedLikes', 'feedComments', 'feedSavedPosts', 'feedFollows',
    'advertisements', 'connections', 'conversations', 'hashtags',
  ];
  let removed = 0;
  for (const key of arrayKeys) {
    if (!Array.isArray(db[key])) continue;
    const before = db[key].length;
    db[key] = db[key].filter((item) => !item?.isMock && !String(item?.id || '').startsWith('mock-'));
    removed += before - db[key].length;
  }
  return removed;
}

function seedAll(db) {
  cleanMockData(db);
  const demoPasswordHash = hashPassword('Demo@1234');
  const now = Date.now();

  // Ensure arrays exist
  for (const k of [
    'candidates', 'resumes', 'applications', 'savedJobs', 'followedCompanies',
    'messages', 'notifications', 'jobs', 'companies', 'courses', 'companyUsers',
    'interviews', 'feedPosts', 'feedLikes', 'feedComments', 'feedSavedPosts',
    'feedFollows', 'advertisements', 'connections', 'conversations', 'hashtags',
  ]) {
    if (!Array.isArray(db[k])) db[k] = [];
  }

  // 1. 28 Companies + Company Users
  const mockCompanies = [];
  const mockCompanyUsers = [];
  for (let i = 1; i <= 28; i++) {
    const industry = INDUSTRIES[i % INDUSTRIES.length];
    const city = CITIES[i % CITIES.length];
    const name = `${pick(['Apex', 'Nova', 'Vertex', 'Pulse', 'Zenith', 'Quantum', 'Cloud', 'Nexa', 'Vanguard', 'Stratos'])} ${industry.split(' ')[0]} ${i}`;
    const compId = `mock-comp-${i}`;
    const initials = name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    mockCompanies.push({
      id: compId,
      isMock: true,
      name,
      logo: makeAvatarSvg(initials, '#0f172a'),
      industry,
      size: pick(['11-50', '51-200', '201-500', '501-1000', '1000+']),
      headquarters: city,
      establishedYear: randInt(2005, 2023),
      website: `https://company${i}.example.com`,
      description: `${name} is a leading ${industry} organization building scalable enterprise and consumer products.`,
      verified: i <= 22,
      status: i <= 22 ? 'verified' : 'pending',
      rating: Number((3.8 + rng() * 1.1).toFixed(1)),
      totalEmployees: randInt(30, 5000),
      createdAt: new Date(now - randInt(10, 300) * 86400000).toISOString(),
    });

    mockCompanyUsers.push({
      id: `mock-rec-${i}`,
      isMock: true,
      companyId: compId,
      name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      email: `recruiter${i}@mockportal.dev`,
      passwordHash: demoPasswordHash,
      role: i % 3 === 0 ? 'hiring_manager' : 'recruiter',
      designation: i % 3 === 0 ? 'Engineering Manager' : 'Technical Recruiter',
      company: name,
      verified: true,
      createdAt: new Date(now - randInt(5, 100) * 86400000).toISOString(),
    });
  }
  db.companies.push(...mockCompanies);
  db.companyUsers.push(...mockCompanyUsers);

  // 2. 55 Candidates + Resumes
  const mockCandidates = [];
  const mockResumes = [];
  for (let i = 1; i <= 55; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 3) % LAST_NAMES.length];
    const fullName = `${first} ${last}`;
    const domain = DOMAINS[i % DOMAINS.length];
    const exp = EXP_LEVELS[i % EXP_LEVELS.length];
    const skills = pickN(SKILL_POOL, randInt(4, 8));
    const city = CITIES[i % CITIES.length];
    const candId = `mock-cand-${i}`;

    mockCandidates.push({
      id: candId,
      isMock: true,
      name: fullName,
      email: `candidate${i}@mockportal.dev`,
      passwordHash: demoPasswordHash,
      phone: `+91 98${randInt(10000000, 99999999)}`,
      location: city,
      headline: `${domain} Specialist | ${skills.slice(0, 3).join(' • ')}`,
      bio: `Passionate ${domain} professional (${exp}) with hands-on experience in ${skills.join(', ')}.`,
      experienceLevel: exp,
      skills,
      interests: [domain.toLowerCase(), ...skills.slice(0, 3).map((s) => s.toLowerCase())],
      expectedSalary: `${randInt(5, 35)} LPA`,
      noticePeriod: pick(['Immediate', '15 days', '30 days', '60 days']),
      workModePreference: pick(['Remote', 'Hybrid', 'Onsite']),
      avatar: makeAvatarSvg(`${first[0]}${last[0]}`, '#4f46e5'),
      profileCompletion: randInt(75, 100),
      visibility: 'public',
      status: 'active',
      createdAt: new Date(now - randInt(1, 180) * 86400000).toISOString(),
    });

    mockResumes.push({
      id: `mock-res-${i}`,
      isMock: true,
      candidateId: candId,
      title: `${fullName} - ${domain} Resume`,
      summary: `Results-driven ${domain} professional with ${exp} experience.`,
      skills,
      atsScore: randInt(68, 96),
      isDemoAnalysis: true,
      updatedAt: new Date(now - randInt(1, 30) * 86400000).toISOString(),
    });
  }
  db.candidates.push(...mockCandidates);
  db.resumes.push(...mockResumes);

  // 3. 110 Jobs
  const mockJobs = [];
  for (let i = 1; i <= 110; i++) {
    const comp = mockCompanies[i % mockCompanies.length];
    const rec = mockCompanyUsers[i % mockCompanyUsers.length];
    const domain = DOMAINS[i % DOMAINS.length];
    const reqSkills = pickN(SKILL_POOL, randInt(3, 6));
    const workMode = pick(['Remote', 'Hybrid', 'Onsite']);
    const empType = i % 7 === 0 ? 'Internship' : pick(['Full-time', 'Contract', 'Part-time']);
    const status = JOB_STATUSES[i % JOB_STATUSES.length];

    mockJobs.push({
      id: `mock-job-${i}`,
      isMock: true,
      companyId: comp.id,
      companyName: comp.name,
      recruiterId: rec.id,
      title: `${pick(['Junior', 'Senior', 'Lead', 'Associate', ''])} ${domain} ${empType === 'Internship' ? 'Intern' : 'Engineer'}`.trim(),
      description: `We are looking for a talented ${domain} professional to join ${comp.name}. Required skills: ${reqSkills.join(', ')}.`,
      skills: reqSkills,
      experience: EXP_LEVELS[i % EXP_LEVELS.length],
      salary: empType === 'Internship' ? '₹20k - ₹35k / month' : `₹${randInt(6, 18)}L - ₹${randInt(20, 42)}L`,
      location: workMode === 'Remote' ? 'Remote' : comp.headquarters,
      workMode,
      employmentType: empType,
      vacancies: randInt(1, 5),
      status,
      featured: i % 5 === 0,
      applicationsCount: 0,
      createdAt: new Date(now - randInt(1, 60) * 86400000).toISOString(),
    });
  }
  db.jobs.push(...mockJobs);

  // 4. 220 Applications + 55 Interviews
  const mockApps = [];
  const mockInterviews = [];
  for (let i = 1; i <= 220; i++) {
    const cand = mockCandidates[i % mockCandidates.length];
    const job = mockJobs[(i * 3) % mockJobs.length];
    const status = APP_STATUSES[i % APP_STATUSES.length];
    const matched = cand.skills.filter((s) => job.skills.includes(s));
    const atsScore = Math.min(98, 45 + matched.length * 14);
    const appId = `mock-app-${i}`;

    job.applicationsCount = (job.applicationsCount || 0) + 1;
    mockApps.push({
      id: appId,
      isMock: true,
      candidateId: cand.id,
      candidateName: cand.name,
      jobId: job.id,
      jobTitle: job.title,
      companyId: job.companyId,
      companyName: job.companyName,
      status,
      atsScore,
      matchedSkills: matched,
      appliedAt: new Date(now - randInt(1, 45) * 86400000).toISOString(),
    });

    if (i <= 55) {
      mockInterviews.push({
        id: `mock-int-${i}`,
        isMock: true,
        applicationId: appId,
        candidateId: cand.id,
        candidateName: cand.name,
        jobId: job.id,
        jobTitle: job.title,
        companyId: job.companyId,
        companyName: job.companyName,
        type: pick(['HR Interview', 'Technical Interview', 'Coding Assessment', 'Managerial Interview', 'Final Interview']),
        status: pick(['Scheduled', 'Completed', 'Pending']),
        scheduledAt: new Date(now + randInt(-10, 14) * 86400000).toISOString(),
        meetingLink: `https://meet.mockportal.dev/room-${i}`,
        technicalScore: randInt(65, 95),
        communicationScore: randInt(70, 95),
      });
    }
  }
  db.applications.push(...mockApps);
  db.interviews.push(...mockInterviews);

  // 5. 100 Hashtags & 110 Social Feed Posts
  db.hashtags.push(...HASHTAGS_100.map((tag, idx) => ({ id: `mock-tag-${idx + 1}`, isMock: true, tag, count: randInt(5, 80) })));

  const postCategories = [
    'hiring', 'internship', 'job_opportunity', 'tech_discussion', 'career_advice',
    'achievement', 'certification', 'company_update', 'interview_tips',
  ];
  const mockPosts = [];
  for (let i = 1; i <= 110; i++) {
    const isCompany = i % 2 === 0;
    const author = isCompany ? mockCompanies[i % mockCompanies.length] : mockCandidates[i % mockCandidates.length];
    const postType = postCategories[i % postCategories.length];
    const tags = pickN(HASHTAGS_100, randInt(2, 4));
    const skills = pickN(SKILL_POOL, 3);
    const content = isCompany
      ? `We are expanding our ${skills[0]} & ${skills[1]} engineering teams at ${author.name}! Looking for passionate builders in ${author.headquarters}. ${tags.join(' ')}`
      : `Excited to share my recent work on ${skills[0]} and ${skills[1]}! Building scalable systems and learning every day. ${tags.join(' ')}`;

    const hasImage = i % 3 === 0;
    const job = isCompany && ['hiring', 'internship', 'job_opportunity'].includes(postType)
      ? mockJobs[i % mockJobs.length]
      : null;

    const mediaObj = hasImage
      ? {
          dataUrl: makePosterSvg(
            job ? job.title : `${skills[0]} Engineering`,
            author.name,
            isCompany ? author.headquarters : author.location
          ),
          mimeType: 'image/svg+xml',
          filename: `poster-${i}.svg`,
          caption: `${author.name} - ${postType.replace('_', ' ')}`,
          altText: `Poster for ${author.name}`,
          visibility: 'public',
          uploadedAt: new Date(now - i * 3600000).toISOString(),
          uploaderName: author.name,
        }
      : null;

    mockPosts.push({
      id: `mock-post-${i}`,
      isMock: true,
      authorId: author.id,
      authorRole: isCompany ? 'company' : 'candidate',
      authorName: author.name,
      authorDesignation: isCompany ? 'Official Company Page' : author.headline,
      authorCompany: isCompany ? author.name : '',
      authorAvatar: isCompany ? author.logo : author.avatar,
      authorVerified: Boolean(author.verified || i % 3 === 0),
      postType,
      visibility: 'public',
      content,
      hashtags: tags.map((t) => t.toLowerCase()),
      media: mediaObj,
      mediaItems: mediaObj ? [mediaObj] : [],
      nlpMetadata: analyzePostNLP(content, postType),
      jobAttachment: job
        ? {
            jobId: job.id,
            title: job.title,
            location: job.location,
            workMode: job.workMode,
            salary: job.salary,
          }
        : null,
      isDraft: false,
      likesCount: randInt(3, 120),
      commentsCount: randInt(0, 18),
      sharesCount: randInt(0, 25),
      createdAt: new Date(now - i * 3600000).toISOString(),
      updatedAt: new Date(now - i * 3600000).toISOString(),
    });
  }
  db.feedPosts.push(...mockPosts);

  // 6. 55 Conversations & 110 Notifications & 10 Ads
  for (let i = 1; i <= 55; i++) {
    const cand = mockCandidates[i % mockCandidates.length];
    const rec = mockCompanyUsers[i % mockCompanyUsers.length];
    db.conversations.push({
      id: `mock-conv-${i}`,
      isMock: true,
      participants: [cand.id, rec.id],
      lastMessage: `Hi ${cand.name.split(' ')[0]}, we reviewed your profile for our open role!`,
      updatedAt: new Date(now - i * 7200000).toISOString(),
    });
  }

  for (let i = 1; i <= 110; i++) {
    const cand = mockCandidates[i % mockCandidates.length];
    db.notifications.push({
      id: `mock-notif-${i}`,
      isMock: true,
      userId: cand.id,
      type: pick(['job_recommendation', 'application_update', 'interview_invite', 'new_message', 'connection_request']),
      title: pick(['New Job Match', 'Application Shortlisted', 'Interview Scheduled', 'New Message']),
      message: `Update for ${cand.name}: check your dashboard for details.`,
      read: i % 3 === 0,
      createdAt: new Date(now - i * 5400000).toISOString(),
    });
  }

  for (let i = 1; i <= 10; i++) {
    const comp = mockCompanies[i % mockCompanies.length];
    db.advertisements.push({
      id: `mock-ad-${i}`,
      isMock: true,
      title: `${comp.name} Careers 2027`,
      companyId: comp.id,
      companyName: comp.name,
      placement: i % 2 === 0 ? 'landing_flash' : 'dashboard_banner',
      status: i <= 8 ? 'active' : 'expired',
      impressions: randInt(500, 15000),
      clicks: randInt(40, 1200),
      startDate: new Date(now - 10 * 86400000).toISOString(),
      endDate: new Date(now + (i <= 8 ? 30 : -2) * 86400000).toISOString(),
    });
  }
}

function validateDb(db) {
  const compIds = new Set((db.companies || []).map((c) => c.id));
  const candIds = new Set((db.candidates || []).map((c) => c.id));
  const jobIds = new Set((db.jobs || []).map((j) => j.id));

  const orphanJobs = (db.jobs || []).filter((j) => j.isMock && !compIds.has(j.companyId)).length;
  const orphanApps = (db.applications || []).filter((a) => a.isMock && (!candIds.has(a.candidateId) || !jobIds.has(a.jobId))).length;

  return {
    counts: {
      candidates: (db.candidates || []).length,
      companies: (db.companies || []).length,
      companyUsers: (db.companyUsers || []).length,
      jobs: (db.jobs || []).length,
      applications: (db.applications || []).length,
      interviews: (db.interviews || []).length,
      feedPosts: (db.feedPosts || []).length,
      hashtags: (db.hashtags || []).length,
      conversations: (db.conversations || []).length,
      notifications: (db.notifications || []).length,
      advertisements: (db.advertisements || []).length,
    },
    integrity: { orphanJobs, orphanApps, valid: orphanJobs === 0 && orphanApps === 0 },
  };
}

const args = new Set(process.argv.slice(2));
const db = readDb();

if (args.has('--clean')) {
  const removed = cleanMockData(db);
  writeDb(db);
  console.log(JSON.stringify({ action: 'clean', removed }));
} else if (args.has('--validate')) {
  console.log(JSON.stringify({ action: 'validate', ...validateDb(db) }, null, 2));
} else {
  seedAll(db);
  writeDb(db);
  console.log(JSON.stringify({ action: 'seed', ...validateDb(db) }, null, 2));
}
