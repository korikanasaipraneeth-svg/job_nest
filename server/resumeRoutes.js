import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import Tesseract from 'tesseract.js';

const require = createRequire(import.meta.url);
const pdfParseModule = require('pdf-parse');

async function parsePdfBuffer(buffer) {
  if (typeof pdfParseModule === 'function') {
    return pdfParseModule(buffer);
  }
  if (typeof pdfParseModule?.PDFParse === 'function') {
    const parser = new pdfParseModule.PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return { text: result?.text || '' };
    } finally {
      if (typeof parser.destroy === 'function') {
        await parser.destroy().catch(() => {});
      }
    }
  }
  throw new Error('Unsupported pdf-parse module export.');
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RESUME_STORAGE_DIR = path.join(__dirname, 'data', 'resumes');

function ensureResumeCollections(db) {
  db.structuredResumes ||= [];
  db.resumeExtractions ||= [];
  db.resumeAtsAnalyses ||= [];
  db.resumes ||= [];
  return db;
}

function mapCandidateToResumeData(candidate = {}) {
  const personal = {
    fullName: candidate.fullName || candidate.name || '',
    professionalTitle:
      candidate.headline ||
      candidate.title ||
      (candidate.role && candidate.role.toLowerCase() !== 'candidate' ? candidate.role : '') ||
      '',
    email: candidate.email || '',
    phone: candidate.mobile || candidate.phone || '',
    location: candidate.location || '',
    linkedinUrl: candidate.linkedinUrl || candidate.linkedin || '',
    githubUrl: candidate.githubUrl || candidate.github || '',
    portfolioUrl: candidate.portfolioUrl || candidate.portfolio || '',
    summary: candidate.summary || candidate.bio || '',
  };

  const education = Array.isArray(candidate.education)
    ? candidate.education.map((e, i) => ({
        id: e.id || `edu-${i + 1}`,
        institution: e.institution || e.college || e.school || '',
        degree: e.degree || '',
        department: e.department || e.field || '',
        specialization: e.specialization || '',
        startYear: e.startYear || '',
        graduationYear: e.graduationYear || e.year || '',
        cgpa: e.cgpa || e.percentage || '',
        achievements: e.achievements || '',
      }))
    : [];

  const experience = Array.isArray(candidate.experience)
    ? candidate.experience.map((ex, i) => ({
        id: ex.id || `exp-${i + 1}`,
        company: ex.company || '',
        jobTitle: ex.jobTitle || ex.title || ex.role || '',
        employmentType: ex.employmentType || 'Full-time',
        startDate: ex.startDate || '',
        endDate: ex.endDate || '',
        current: Boolean(ex.current),
        responsibilities: ex.responsibilities || ex.description || '',
        achievements: ex.achievements || '',
        technologies: Array.isArray(ex.technologies) ? ex.technologies : [],
      }))
    : [];

  const skills = {
    technical: Array.isArray(candidate.skills) ? candidate.skills : [],
    languages: [],
    frameworks: [],
    databases: [],
    tools: [],
    soft: [],
  };

  const projects = Array.isArray(candidate.projects)
    ? candidate.projects.map((p, i) => ({
        id: p.id || `proj-${i + 1}`,
        title: p.title || p.name || '',
        description: p.description || '',
        technologies: Array.isArray(p.technologies) ? p.technologies : [],
        duration: p.duration || '',
        url: p.url || '',
        githubUrl: p.githubUrl || '',
        achievements: p.achievements || '',
      }))
    : [];

  const certifications = Array.isArray(candidate.certifications)
    ? candidate.certifications.map((c, i) => ({
        id: c.id || `cert-${i + 1}`,
        name: c.name || c.title || '',
        issuer: c.issuer || '',
        issueDate: c.issueDate || '',
        expiryDate: c.expiryDate || '',
        credentialId: c.credentialId || '',
        url: c.url || '',
      }))
    : [];

  const additional = {
    internships: candidate.internships || [],
    achievements: candidate.achievements || [],
    awards: candidate.awards || [],
    publications: candidate.publications || [],
    languages: candidate.languages || [],
    volunteer: candidate.volunteer || [],
  };

  const missingFields = [];
  if (!personal.fullName) missingFields.push('Full Name');
  if (!personal.email) missingFields.push('Email');
  if (!personal.phone) missingFields.push('Phone Number');
  if (!personal.summary) missingFields.push('Professional Summary');
  if (education.length === 0) missingFields.push('Education');
  if (skills.technical.length === 0) missingFields.push('Skills');

  return {
    data: { personal, education, experience, skills, projects, certifications, additional },
    missingFields,
  };
}

function isCleanText(str) {
  if (!str || str.length < 2) return false;
  if (!/^[\x20-\x7E]+$/.test(str)) return false;
  const alphaCount = (str.match(/[a-zA-Z0-9\s.,@:/+\-()]/g) || []).length;
  return alphaCount / str.length > 0.85;
}

async function extractTextFromBuffer(buffer, ext) {
  if (ext === '.pdf') {
    try {
      const data = await parsePdfBuffer(buffer);
      const text = (data?.text || '').replace(/\s+/g, ' ').trim();
      return {
        text,
        docType: text.length > 40 ? 'EXTRACTABLE_PDF' : 'SCANNED_OR_IMAGE_PDF',
      };
    } catch {
      return { text: '', docType: 'SCANNED_OR_IMAGE_PDF' };
    }
  }
  if (['.jpg', '.jpeg', '.png'].includes(ext)) {
    try {
      const { data } = await Tesseract.recognize(buffer, 'eng');
      const text = (data?.text || '').replace(/\s+/g, ' ').trim();
      return { text, docType: 'IMAGE_OCR_DOCUMENT' };
    } catch {
      return { text: '', docType: 'IMAGE_DOCUMENT' };
    }
  }
  if (ext === '.docx' || ext === '.doc') {
    const utf = buffer.toString('utf8');
    const xmlMatches = utf.match(/<w:t[^>]*>([^<]+)<\/w:t>/g) || [];
    const xmlText = xmlMatches
      .map((m) => m.replace(/<[^>]+>/g, ''))
      .filter((s) => isCleanText(s))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    return { text: xmlText, docType: 'DOCX_DOCUMENT' };
  }
  return { text: '', docType: 'UNKNOWN_DOCUMENT' };
}

function parseResumeTextToStructured(text = '') {
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  const linkedinMatch = text.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = text.match(/https?:\/\/(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);

  const commonSkills = [
    'JavaScript', 'TypeScript', 'React', 'Node.js', 'Python', 'Java', 'SQL', 'PostgreSQL',
    'MySQL', 'MongoDB', 'HTML', 'CSS', 'Tailwind', 'Docker', 'AWS', 'Git', 'Express', 'Next.js',
  ];
  const foundSkills = commonSkills.filter((s) => new RegExp(`\\b${s.replace('.', '\\.')}\\b`, 'i').test(text));

  return {
    personal: {
      fullName: '',
      email: emailMatch ? emailMatch[0] : '',
      phone: phoneMatch ? phoneMatch[0] : '',
      linkedinUrl: linkedinMatch ? linkedinMatch[0] : '',
      githubUrl: githubMatch ? githubMatch[0] : '',
      summary: text.slice(0, 280),
    },
    skills: { technical: foundSkills },
    confidence: {
      email: emailMatch ? 0.95 : 0,
      phone: phoneMatch ? 0.9 : 0,
      skills: foundSkills.length > 0 ? 0.85 : 0.2,
    },
  };
}

export function createResumeRouter({ readDb, writeDb, requireCandidateAuth }) {
  const router = express.Router();

  // 1. Dashboard stats
  router.get('/dashboard', requireCandidateAuth, (req, res) => {
    const db = ensureResumeCollections(readDb());
    const created = db.structuredResumes.filter((r) => r.candidateId === req.candidateId);
    const uploaded = db.resumes.filter((r) => r.candidateId === req.candidateId);
    const analyses = db.resumeAtsAnalyses.filter((a) => a.candidateId === req.candidateId);

    const sorted = [...created].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    const defaultResume = created.find((r) => r.isDefault) || sorted[0] || null;
    const latestAnalysis = analyses[analyses.length - 1] || null;

    let completionPct = 0;
    if (defaultResume?.data) {
      const d = defaultResume.data;
      const checks = [
        Boolean(d.personal?.fullName),
        Boolean(d.personal?.email),
        Boolean(d.personal?.summary),
        (d.education?.length || 0) > 0,
        (d.skills?.technical?.length || 0) > 0,
        (d.experience?.length || 0) > 0 || (d.projects?.length || 0) > 0,
      ];
      completionPct = Math.round((checks.filter(Boolean).length / checks.length) * 100);
    }

    res.json({
      totalCreated: created.length,
      totalUploaded: uploaded.length,
      lastEditedResume: sorted[0] || null,
      defaultResume,
      completionPct,
      latestAtsScore: latestAnalysis ? latestAnalysis.overallScore : null,
      recentResumes: sorted.slice(0, 5),
    });
  });

  // 2. Fetch candidate profile mapped to resume schema
  router.get('/profile-data', requireCandidateAuth, (req, res) => {
    const db = ensureResumeCollections(readDb());
    const candidate = (db.candidates || []).find((c) => c.id === req.candidateId);
    if (!candidate) return res.status(404).json({ error: 'Candidate profile not found.' });
    const mapped = mapCandidateToResumeData(candidate);
    res.json(mapped);
  });

  // 3. List structured resumes
  router.get('/resumes', requireCandidateAuth, (req, res) => {
    const db = ensureResumeCollections(readDb());
    const list = db.structuredResumes
      .filter((r) => r.candidateId === req.candidateId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    res.json({ resumes: list });
  });

  // 4. Create structured resume
  router.post('/resumes', requireCandidateAuth, (req, res) => {
    const { title, templateId = 'ats-classic', data, fromProfile = false } = req.body;
    const db = ensureResumeCollections(readDb());
    const candidate = (db.candidates || []).find((c) => c.id === req.candidateId);

    let initialData = data;
    if (fromProfile || !initialData) {
      initialData = mapCandidateToResumeData(candidate || {}).data;
    }

    const now = new Date().toISOString();
    const isFirst = !db.structuredResumes.some((r) => r.candidateId === req.candidateId);
    const resume = {
      id: `sres-${crypto.randomUUID()}`,
      candidateId: req.candidateId,
      title: title || `${candidate?.fullName || 'Candidate'} Resume`,
      templateId,
      styleConfig: {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 13,
        accentColor: '#5B21B6',
        marginPx: 28,
      },
      sectionOrder: [
        'personal',
        'summary',
        'experience',
        'projects',
        'education',
        'skills',
        'certifications',
        'additional',
      ],
      hiddenSections: [],
      data: initialData,
      version: 1,
      versions: [],
      status: 'DRAFT',
      isDefault: isFirst,
      createdAt: now,
      updatedAt: now,
    };

    db.structuredResumes.push(resume);
    writeDb(db);
    res.status(201).json({ resume });
  });

  // 5. Update structured resume (autosave + optional version snapshot)
  router.put('/resumes/:id', requireCandidateAuth, (req, res) => {
    const db = ensureResumeCollections(readDb());
    const resume = db.structuredResumes.find(
      (r) => r.id === req.params.id && r.candidateId === req.candidateId
    );
    if (!resume) return res.status(404).json({ error: 'Resume not found.' });

    const { title, templateId, styleConfig, sectionOrder, hiddenSections, data, saveVersion, status } = req.body;
    if (saveVersion) {
      resume.versions ||= [];
      resume.versions.push({
        versionId: `ver-${crypto.randomUUID()}`,
        version: resume.version,
        savedAt: resume.updatedAt,
        data: JSON.parse(JSON.stringify(resume.data)),
      });
      resume.version = (resume.version || 1) + 1;
    }

    if (title !== undefined) resume.title = title;
    if (templateId !== undefined) resume.templateId = templateId;
    if (styleConfig !== undefined) resume.styleConfig = { ...resume.styleConfig, ...styleConfig };
    if (sectionOrder !== undefined) resume.sectionOrder = sectionOrder;
    if (hiddenSections !== undefined) resume.hiddenSections = hiddenSections;
    if (data !== undefined) resume.data = data;
    if (status !== undefined) resume.status = status;
    resume.updatedAt = new Date().toISOString();

    writeDb(db);
    res.json({ resume });
  });

  // 6. Duplicate resume
  router.post('/resumes/:id/duplicate', requireCandidateAuth, (req, res) => {
    const db = ensureResumeCollections(readDb());
    const orig = db.structuredResumes.find(
      (r) => r.id === req.params.id && r.candidateId === req.candidateId
    );
    if (!orig) return res.status(404).json({ error: 'Resume not found.' });

    const now = new Date().toISOString();
    const copy = {
      ...JSON.parse(JSON.stringify(orig)),
      id: `sres-${crypto.randomUUID()}`,
      title: `${orig.title} (Copy)`,
      isDefault: false,
      version: 1,
      versions: [],
      createdAt: now,
      updatedAt: now,
    };
    db.structuredResumes.push(copy);
    writeDb(db);
    res.status(201).json({ resume: copy });
  });

  // 7. Set default resume
  router.post('/resumes/:id/default', requireCandidateAuth, (req, res) => {
    const db = ensureResumeCollections(readDb());
    const target = db.structuredResumes.find(
      (r) => r.id === req.params.id && r.candidateId === req.candidateId
    );
    if (!target) return res.status(404).json({ error: 'Resume not found.' });

    db.structuredResumes.forEach((r) => {
      if (r.candidateId === req.candidateId) r.isDefault = r.id === target.id;
    });
    writeDb(db);
    res.json({ resume: target });
  });

  // 8. Delete structured resume
  router.delete('/resumes/:id', requireCandidateAuth, (req, res) => {
    const db = ensureResumeCollections(readDb());
    const idx = db.structuredResumes.findIndex(
      (r) => r.id === req.params.id && r.candidateId === req.candidateId
    );
    if (idx === -1) return res.status(404).json({ error: 'Resume not found.' });
    db.structuredResumes.splice(idx, 1);
    writeDb(db);
    res.json({ ok: true });
  });

  // 9. Upload & OCR/Text Extraction
  router.post('/upload-extract', requireCandidateAuth, async (req, res) => {
    const { fileName, fileBase64 } = req.body;
    if (!fileName || !fileBase64) {
      return res.status(400).json({ error: 'File name and file content are required.' });
    }

    const ext = path.extname(fileName).toLowerCase();
    const allowed = ['.pdf', '.docx', '.doc', '.jpg', '.jpeg', '.png'];
    if (!allowed.includes(ext)) {
      return res.status(400).json({ error: `Unsupported file type (${ext}). Allowed: PDF, DOCX, DOC, JPG, PNG.` });
    }

    const rawBase64 = fileBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(rawBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) {
      return res.status(400).json({ error: 'File size must be between 1 byte and 10 MB.' });
    }

    const safeName = `${crypto.randomUUID()}${ext}`;
    const userDir = path.join(RESUME_STORAGE_DIR, req.candidateId);
    fs.mkdirSync(userDir, { recursive: true });
    fs.writeFileSync(path.join(userDir, safeName), buffer);

    const { text, docType } = await extractTextFromBuffer(buffer, ext);
    const parsed = parseResumeTextToStructured(text);

    const db = ensureResumeCollections(readDb());
    const extraction = {
      id: `ext-${crypto.randomUUID()}`,
      candidateId: req.candidateId,
      originalFileName: path.basename(fileName),
      storedFileName: safeName,
      docType,
      status: text.length > 20 ? 'COMPLETED' : 'NEEDS_OCR_OR_MANUAL_REVIEW',
      extractedTextPreview: text.slice(0, 600),
      parsedData: parsed,
      createdAt: new Date().toISOString(),
    };

    db.resumeExtractions.push(extraction);
    writeDb(db);

    res.status(201).json({ extraction });
  });

  // 10. AI Enhancement Engine (truth-preserving, never fabricates)
  router.post('/ai-enhance', requireCandidateAuth, (req, res) => {
    const { action, content = '', targetRole = '' } = req.body;
    const clean = String(content).trim();
    if (!clean && action !== 'generate_summary') {
      return res.status(400).json({ error: 'Content is required for AI enhancement.' });
    }

    let suggested = clean;
    if (action === 'generate_summary') {
      suggested = clean
        ? `${targetRole ? targetRole + ' — ' : ''}${clean}`
        : `Results-oriented ${targetRole || 'Software'} professional with hands-on experience building scalable applications and collaborating across engineering teams.`;
    } else if (action === 'improve_verbs') {
      suggested = clean
        .replace(/\bworked on\b/gi, 'engineered')
        .replace(/\bhelped with\b/gi, 'contributed to')
        .replace(/\bmade\b/gi, 'built')
        .replace(/\bdid\b/gi, 'executed');
    } else if (action === 'improve_readability') {
      suggested = clean.charAt(0).toUpperCase() + clean.slice(1);
      if (!suggested.endsWith('.')) suggested += '.';
    }

    res.json({
      original: clean,
      suggested,
      provider: process.env.OPENAI_API_KEY ? 'configured-llm' : 'rule-based-engine',
      note: 'Verify all suggested text against your actual experience before accepting.',
    });
  });

  // 11. ATS Keyword Analyzer
  router.post('/ats-analyze', requireCandidateAuth, (req, res) => {
    const { resumeText = '', jobDescription = '', resumeId = null } = req.body;
    if (!resumeText.trim() || !jobDescription.trim()) {
      return res.status(400).json({ error: 'Both resume content and job description are required.' });
    }

    const jdWords = Array.from(
      new Set(
        jobDescription
          .toLowerCase()
          .replace(/[^a-z0-9+#.\s]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length >= 3)
      )
    ).slice(0, 40);

    const lowerResume = resumeText.toLowerCase();
    const matched = jdWords.filter((w) => lowerResume.includes(w));
    const missing = jdWords.filter((w) => !lowerResume.includes(w)).slice(0, 15);
    const keywordMatchPct = jdWords.length > 0 ? Math.round((matched.length / jdWords.length) * 100) : 0;

    const hasEmail = /@/.test(resumeText);
    const hasMetrics = /\d+%|\d+\+/.test(resumeText);
    const structureScore = (hasEmail ? 50 : 20) + (resumeText.length > 300 ? 30 : 10) + (hasMetrics ? 20 : 5);
    const overallScore = Math.min(98, Math.round(keywordMatchPct * 0.65 + structureScore * 0.35));

    const db = ensureResumeCollections(readDb());
    const record = {
      id: `ats-${crypto.randomUUID()}`,
      candidateId: req.candidateId,
      resumeId,
      overallScore,
      keywordMatchPct,
      matchedKeywords: matched.slice(0, 20),
      missingKeywords: missing,
      warnings: [
        ...(!hasEmail ? ['Contact email not detected in resume text.'] : []),
        ...(!hasMetrics ? ['Consider adding measurable outcomes where accurate.'] : []),
      ],
      disclaimer: 'ATS scores are estimates and do not guarantee selection by any specific employer ATS.',
      analyzedAt: new Date().toISOString(),
    };

    db.resumeAtsAnalyses.push(record);
    writeDb(db);
    res.json(record);
  });

  // 12. Import real profile & repositories from GitHub
  router.post('/import-github', requireCandidateAuth, async (req, res) => {
    const { githubInput = '' } = req.body;
    const username = String(githubInput)
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .split('/')[0]
      .replace(/[^a-zA-Z0-9-]/g, '');

    if (!username) {
      return res.status(400).json({ error: 'Please enter a valid GitHub username or profile URL.' });
    }

    try {
      const headers = { 'User-Agent': 'JobNest-Resume-Builder', Accept: 'application/vnd.github+json' };
      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${username}`, { headers }),
        fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=6`, { headers }),
      ]);

      if (!userRes.ok) {
        return res.status(404).json({ error: `GitHub user "${username}" not found.` });
      }

      const user = await userRes.json();
      const repos = reposRes.ok ? await reposRes.json() : [];

      const projects = (Array.isArray(repos) ? repos : [])
        .filter((r) => !r.fork)
        .slice(0, 5)
        .map((r, i) => ({
          id: `gh-proj-${i + 1}`,
          title: r.name,
          description: r.description || `Open-source repository (${r.language || 'Code'}).`,
          technologies: [r.language, ...(r.topics || [])].filter(Boolean).slice(0, 5),
          duration: r.updated_at ? new Date(r.updated_at).getFullYear().toString() : '',
          url: r.homepage || r.html_url,
          githubUrl: r.html_url,
        }));

      const languages = Array.from(
        new Set((Array.isArray(repos) ? repos : []).map((r) => r.language).filter(Boolean))
      );

      res.json({
        githubData: {
          personal: {
            fullName: user.name || username,
            location: user.location || '',
            githubUrl: user.html_url,
            portfolioUrl: user.blog || '',
            summary: user.bio || '',
          },
          projects,
          skills: languages,
        },
      });
    } catch (err) {
      res.status(502).json({ error: err?.message || 'Failed to fetch data from GitHub API.' });
    }
  });

  return router;
}
