import { normalizeSkill, computeCosineTextSimilarity } from '../networkMlRoutes.js';

const SKILL_TAXONOMY = [
  'python', 'javascript', 'typescript', 'react', 'node', 'java', 'c++', 'c#', 'go', 'rust',
  'sql', 'postgresql', 'mongodb', 'redis', 'elasticsearch', 'docker', 'kubernetes', 'aws',
  'azure', 'gcp', 'machine learning', 'deep learning', 'artificial intelligence', 'nlp',
  'computer vision', 'data science', 'pandas', 'numpy', 'tensorflow', 'pytorch', 'scikit-learn',
  'html', 'css', 'tailwind', 'next.js', 'express', 'fastapi', 'django', 'flask', 'spring boot',
  'android', 'ios', 'flutter', 'react native', 'figma', 'ui/ux', 'system design', 'devops',
  'ci/cd', 'git', 'linux', 'graphql', 'rest api', 'microservices', 'cybersecurity', 'blockchain',
];

const POST_CATEGORY_PATTERNS = [
  { category: 'internship', keywords: ['intern', 'internship', 'final year', 'final-year', 'stipend', 'trainee', 'fresher'] },
  { category: 'hiring', keywords: ['we are hiring', 'hiring', 'openings', 'vacancies', 'join our team', 'apply now', 'looking for'] },
  { category: 'job_opportunity', keywords: ['job opportunity', 'role', 'position', 'full time', 'full-time', 'part-time', 'remote role'] },
  { category: 'interview_tips', keywords: ['interview', 'system design', 'coding round', 'dsa', 'resume tip', 'preparation'] },
  { category: 'achievement', keywords: ['proud to share', 'excited to announce', 'certified', 'award', 'milestone', 'completed', 'graduated'] },
  { category: 'tech_discussion', keywords: ['architecture', 'benchmark', 'comparison', 'best practices', 'refactor', 'performance', 'llm', 'rag'] },
  { category: 'company_update', keywords: ['launch', 'announcing', 'partnership', 'office', 'quarter', 'product update', 'milestone'] },
  { category: 'career_advice', keywords: ['career', 'mentorship', 'advice', 'growth', 'learning', 'roadmap'] },
];

const LOCATION_KEYWORDS = [
  'bengaluru', 'bangalore', 'hyderabad', 'mumbai', 'pune', 'chennai', 'delhi', 'ncr',
  'noida', 'gurugram', 'gurgaon', 'kolkata', 'ahmedabad', 'remote', 'hybrid', 'onsite',
];

export function extractSkillsFromText(text = '') {
  const lower = ` ${String(text).toLowerCase()} `;
  const found = new Set();
  for (const skill of SKILL_TAXONOMY) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (regex.test(lower)) {
      found.add(normalizeSkill(skill));
    }
  }
  return [...found];
}

export function extractLocationsFromText(text = '') {
  const lower = String(text).toLowerCase();
  return LOCATION_KEYWORDS.filter((loc) => lower.includes(loc));
}

export function extractSalaryFromText(text = '') {
  const match = String(text).match(/(?:₹|\$|INR|USD)\s?\d+(?:\.\d+)?\s?(?:L|LPA|k|K|M)?(?:\s?-\s?(?:₹|\$|INR|USD)?\s?\d+(?:\.\d+)?\s?(?:L|LPA|k|K|M)?)?/i);
  return match ? match[0].trim() : null;
}

export function extractExperienceFromText(text = '') {
  const match = String(text).match(/(\d+\s*(?:\+|-|to)\s*\d*\s*(?:years?|yrs?)|fresher|final[- ]year)/i);
  return match ? match[0].trim() : null;
}

export function classifyPostContent(text = '', explicitType = '') {
  const lower = String(text).toLowerCase();
  if (explicitType && explicitType !== 'text') {
    return { category: explicitType, confidence: 0.95 };
  }
  let bestCategory = 'text';
  let bestHits = 0;
  for (const { category, keywords } of POST_CATEGORY_PATTERNS) {
    const hits = keywords.reduce((acc, kw) => (lower.includes(kw) ? acc + 1 : acc), 0);
    if (hits > bestHits) {
      bestHits = hits;
      bestCategory = category;
    }
  }
  const confidence = bestHits > 0 ? Math.min(0.95, 0.55 + bestHits * 0.12) : 0.6;
  return { category: bestCategory, confidence: Number(confidence.toFixed(2)) };
}

export function analyzePostNLP(text = '', explicitType = '') {
  const { category, confidence } = classifyPostContent(text, explicitType);
  const skills = extractSkillsFromText(text);
  const locations = extractLocationsFromText(text);
  const salary = extractSalaryFromText(text);
  const experience = extractExperienceFromText(text);

  return {
    category,
    confidence,
    skills,
    locations,
    salary,
    experience,
  };
}

export function computeSemanticPostSimilarity(textA = '', textB = '') {
  const baseSim = computeCosineTextSimilarity(textA, textB);
  const skillsA = new Set(extractSkillsFromText(textA));
  const skillsB = new Set(extractSkillsFromText(textB));
  if (!skillsA.size || !skillsB.size) return baseSim;
  const shared = [...skillsA].filter((s) => skillsB.has(s)).length;
  const skillOverlap = shared / Math.max(skillsA.size, skillsB.size);
  return Math.min(1, baseSim * 0.65 + skillOverlap * 0.35);
}
