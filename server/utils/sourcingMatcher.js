import { analyzePostNLP, computeSemanticPostSimilarity } from '../ml/nlpEngine.js';

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * Tokenizes a recruiter Boolean query supporting:
 * - Quoted phrases: "full stack"
 * - Operators: AND, OR, NOT
 * - Parentheses are ignored gracefully if present
 */
function tokenizeBooleanQuery(query = '') {
  const tokens = [];
  const regex = /"([^"]+)"|(\S+)/g;
  let match;
  while ((match = regex.exec(String(query))) !== null) {
    const raw = (match[1] || match[2] || '').replace(/[()]/g, '').trim();
    if (!raw) continue;
    const upper = raw.toUpperCase();
    if (match[1]) {
      tokens.push({ type: 'TERM', value: raw.toLowerCase() });
    } else if (upper === 'AND' || upper === 'OR' || upper === 'NOT') {
      tokens.push({ type: upper, value: upper });
    } else {
      tokens.push({ type: 'TERM', value: raw.toLowerCase() });
    }
  }
  return tokens;
}

/**
 * Evaluates a Boolean search query against a candidate's combined searchable text.
 * - Default between adjacent terms is AND.
 * - OR groups split into alternative branches (DNF-style).
 * - NOT excludes any candidate matching the following term.
 */
export function matchesBooleanQuery(haystack = '', rawQuery = '') {
  const text = String(haystack).toLowerCase();
  const q = String(rawQuery || '').trim();
  if (!q) return true;

  const tokens = tokenizeBooleanQuery(q);
  if (!tokens.length) return true;

  // Split tokens by OR into branches; candidate matches if ANY branch matches
  const branches = [];
  let current = [];
  for (const tok of tokens) {
    if (tok.type === 'OR') {
      if (current.length) branches.push(current);
      current = [];
    } else {
      current.push(tok);
    }
  }
  if (current.length) branches.push(current);

  return branches.some((branch) => {
    let negateNext = false;
    for (const tok of branch) {
      if (tok.type === 'AND') continue;
      if (tok.type === 'NOT') {
        negateNext = true;
        continue;
      }
      const found = text.includes(tok.value);
      if (negateNext && found) return false;
      if (!negateNext && !found) return false;
      negateNext = false;
    }
    return true;
  });
}

/**
 * Builds a single lowercase searchable text blob for a candidate record.
 */
export function buildCandidateSearchText(c = {}) {
  return [
    c.fullName,
    c.email,
    c.phone,
    c.currentDesignation,
    c.currentCompany,
    c.appliedJob,
    c.location,
    c.highestQualification,
    c.noticePeriod,
    c.headline,
    c.summary,
    ...(Array.isArray(c.skills) ? c.skills : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

/**
 * Scores a candidate against a pasted Job Description using existing NLP engine.
 */
export function computeJdMatch(candidate = {}, jdText = '') {
  const jd = String(jdText || '').trim();
  if (!jd) return { score: null, matchedSkills: [], missingSkills: [], extractedSkills: [], extractedLocations: [] };

  const nlp = analyzePostNLP(jd);
  const candSkills = new Set((candidate.skills || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean));
  const candText = buildCandidateSearchText(candidate);

  const extractedSkills = nlp.skills || [];
  const matchedSkills = extractedSkills.filter((s) => candSkills.has(s) || candText.includes(s));
  const missingSkills = extractedSkills.filter((s) => !matchedSkills.includes(s));

  const skillRatio = extractedSkills.length ? matchedSkills.length / extractedSkills.length : 0.4;
  const semanticSim = computeSemanticPostSimilarity(jd, candText);
  const locHit =
    !nlp.locations?.length ||
    nlp.locations.some((loc) => String(candidate.location || '').toLowerCase().includes(loc));
  const locScore = locHit ? 1 : 0.25;

  const rawScore = Math.round((skillRatio * 0.55 + semanticSim * 0.30 + locScore * 0.15) * 100);
  return {
    score: Math.min(99, Math.max(15, rawScore)),
    matchedSkills,
    missingSkills,
    extractedSkills,
    extractedLocations: nlp.locations || [],
  };
}

/**
 * Normalizes distinct registration, activity, and profile-update timestamps + dormant flag (>1 yr).
 */
export function getCandidateTimestamps(c = {}) {
  const registeredAt = c.createdAt || c.registeredAt || c.appliedDate || '';
  const profileUpdatedAt = c.profileUpdatedAt || c.updatedAt || registeredAt;
  const lastActiveAt = c.lastActiveAt || c.lastLoginAt || c.lastActivity || profileUpdatedAt;

  const latestMs = Math.max(
    registeredAt ? new Date(registeredAt).getTime() : 0,
    profileUpdatedAt ? new Date(profileUpdatedAt).getTime() : 0,
    lastActiveAt ? new Date(lastActiveAt).getTime() : 0
  );
  const isDormant = latestMs > 0 && Date.now() - latestMs > ONE_YEAR_MS;

  return { registeredAt, profileUpdatedAt, lastActiveAt, isDormant };
}

export function maskEmail(email = '') {
  const str = String(email || '').trim();
  if (!str || !str.includes('@')) return 'Hidden';
  const [user, domain] = str.split('@');
  const visible = user.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, user.length - 2))}@${domain}`;
}

export function maskPhone(phone = '') {
  const str = String(phone || '').trim();
  if (!str) return 'Hidden';
  if (str.length <= 4) return '****';
  return `${'*'.repeat(Math.max(4, str.length - 4))}${str.slice(-4)}`;
}
