import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.join(__dirname, 'uploads', 'ads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export const AD_TYPES = [
  'Flash Offer',
  'Featured Company',
  'Featured Job',
  'Hiring Campaign',
  'Sponsored Promotion',
  'Internship Promotion',
  'Event Promotion',
  'General Advertisement',
];

export const AD_PLACEMENTS = [
  'Landing Page Flash Popup',
  'Landing Page Banner',
  'Main Dashboard Advertisement',
  'Candidate Dashboard',
  'Company Dashboard',
  'Job Listing Page',
];

export const DISPLAY_FREQUENCIES = [
  { value: 'once_per_session', label: 'Once per browser session' },
  { value: 'once_per_day', label: 'Once per day' },
  { value: 'every_visit', label: 'Every new visit' },
  { value: 'custom', label: 'Custom frequency' },
];

export function isValidDestinationUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  // Allow internal app routes starting with /
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  // Allow safe http/https URLs only
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildDemoAdvertisements() {
  const now = new Date();
  const addDays = (d) => new Date(now.getTime() + d * 86400000).toISOString();

  return [
    {
      id: 'ad-demo-microsoft',
      advertisementName: 'Microsoft Flash Career Offer (DEMO)',
      title: 'Exciting Career Opportunities Await!',
      companyName: 'Microsoft',
      companyLogo: '',
      bannerImage: '',
      description: 'Join Microsoft and be a part of something extraordinary. Shape the future with us!',
      highlights: [
        { icon: 'briefcase', text: 'Remote Options' },
        { icon: 'star', text: 'Competitive Benefits' },
        { icon: 'trending', text: 'Accelerate Your Growth' },
      ],
      ctaText: 'Explore Opportunities',
      destinationUrl: '/jobs?company=microsoft&demo=true',
      externalUrl: '',
      advertisementType: 'Flash Offer',
      placements: ['Landing Page Flash Popup'],
      startDatetime: addDays(-1),
      expiryDatetime: addDays(7),
      durationDays: 7,
      displayFrequency: 'once_per_session',
      maxDisplayCount: 1,
      priority: 100,
      status: 'Active',
      isDemo: true,
      impressions: 1240,
      clicks: 186,
      uniqueClicks: 162,
      clickVisitors: [],
      createdBy: 'System Demo Seeder',
      createdAt: addDays(-1),
      updatedAt: addDays(-1),
    },
    {
      id: 'ad-demo-google',
      advertisementName: 'Google Featured Company (DEMO)',
      title: 'Build Your Future with Google',
      companyName: 'Google',
      companyLogo: '',
      bannerImage: '',
      description: 'Discover exciting career opportunities and grow with innovative teams.',
      highlights: [
        { icon: 'sparkles', text: 'AI & Cloud Teams' },
        { icon: 'star', text: 'Global Impact' },
      ],
      ctaText: 'Explore Jobs',
      destinationUrl: '/companies?featured=google&demo=true',
      externalUrl: '',
      advertisementType: 'Featured Company',
      placements: ['Landing Page Banner'],
      startDatetime: addDays(2),
      expiryDatetime: addDays(12),
      durationDays: 10,
      displayFrequency: 'once_per_day',
      maxDisplayCount: 2,
      priority: 80,
      status: 'Scheduled',
      isDemo: true,
      impressions: 0,
      clicks: 0,
      uniqueClicks: 0,
      clickVisitors: [],
      createdBy: 'System Demo Seeder',
      createdAt: addDays(-1),
      updatedAt: addDays(-1),
    },
    {
      id: 'ad-demo-amazon',
      advertisementName: 'Amazon Hiring Campaign (DEMO)',
      title: 'New Career Opportunities at Amazon',
      companyName: 'Amazon',
      companyLogo: '',
      bannerImage: '',
      description: 'Explore technology, operations, and business career opportunities.',
      highlights: [
        { icon: 'briefcase', text: 'SDE & Operations' },
        { icon: 'trending', text: 'Fast-Track Hiring' },
      ],
      ctaText: 'View Opportunities',
      destinationUrl: '/jobs?company=amazon&demo=true',
      externalUrl: '',
      advertisementType: 'Hiring Campaign',
      placements: ['Landing Page Flash Popup'],
      startDatetime: addDays(0),
      expiryDatetime: addDays(5),
      durationDays: 5,
      displayFrequency: 'once_per_session',
      maxDisplayCount: 1,
      priority: 70,
      status: 'Draft',
      isDemo: true,
      impressions: 0,
      clicks: 0,
      uniqueClicks: 0,
      clickVisitors: [],
      createdBy: 'System Demo Seeder',
      createdAt: addDays(-1),
      updatedAt: addDays(-1),
    },
    {
      id: 'ad-demo-infosys',
      advertisementName: 'Infosys Internship Promotion (DEMO)',
      title: 'Start Your Professional Journey',
      companyName: 'Infosys',
      companyLogo: '',
      bannerImage: '',
      description: 'Discover internship opportunities and gain valuable industry experience.',
      highlights: [
        { icon: 'sparkles', text: 'Mentorship Included' },
        { icon: 'star', text: 'PPO Opportunities' },
      ],
      ctaText: 'Apply Now',
      destinationUrl: '/candidate/jobs?type=internship&demo=true',
      externalUrl: '',
      advertisementType: 'Internship Promotion',
      placements: ['Candidate Dashboard'],
      startDatetime: addDays(-1),
      expiryDatetime: addDays(15),
      durationDays: 15,
      displayFrequency: 'once_per_day',
      maxDisplayCount: 3,
      priority: 60,
      status: 'Active',
      isDemo: true,
      impressions: 540,
      clicks: 74,
      uniqueClicks: 68,
      clickVisitors: [],
      createdBy: 'System Demo Seeder',
      createdAt: addDays(-1),
      updatedAt: addDays(-1),
    },
  ];
}

export function ensureAdvertisementCollections(db) {
  if (!Array.isArray(db.advertisements) || db.advertisements.length === 0) {
    db.advertisements = buildDemoAdvertisements();
  }
  if (!db.advertisementSettings) {
    db.advertisementSettings = {
      enabled: true,
      timezone: 'Asia/Kolkata',
      popupDelayMs: 700,
      defaultFrequency: 'once_per_session',
      allowDemoData: true,
    };
  }
  return db;
}

export function syncAdvertisementStatuses(db) {
  ensureAdvertisementCollections(db);
  const now = Date.now();
  let changed = false;

  for (const ad of db.advertisements) {
    if (ad.status === 'Draft' || ad.status === 'Inactive') continue;
    const startMs = ad.startDatetime ? new Date(ad.startDatetime).getTime() : 0;
    const expiryMs = ad.expiryDatetime ? new Date(ad.expiryDatetime).getTime() : Infinity;

    if (Number.isFinite(expiryMs) && now >= expiryMs) {
      if (ad.status !== 'Expired') {
        ad.status = 'Expired';
        ad.updatedAt = new Date().toISOString();
        changed = true;
      }
    } else if (ad.status === 'Scheduled' && startMs <= now) {
      ad.status = 'Active';
      ad.updatedAt = new Date().toISOString();
      changed = true;
    }
  }
  return changed;
}

export function getEligibleAdvertisements(db, placement = 'Landing Page Flash Popup') {
  syncAdvertisementStatuses(db);
  if (db.advertisementSettings && db.advertisementSettings.enabled === false) {
    return [];
  }
  const now = Date.now();
  return db.advertisements
    .filter((ad) => {
      if (ad.status !== 'Active') return false;
      const startMs = ad.startDatetime ? new Date(ad.startDatetime).getTime() : 0;
      const expiryMs = ad.expiryDatetime ? new Date(ad.expiryDatetime).getTime() : Infinity;
      if (now < startMs || now >= expiryMs) return false;
      if (!isValidDestinationUrl(ad.destinationUrl || ad.ctaUrl)) return false;
      const placements = Array.isArray(ad.placements) ? ad.placements : [ad.placement || 'Landing Page Flash Popup'];
      return placements.includes(placement) || placements.includes('All');
    })
    .sort((a, b) => (b.priority || 0) - (a.priority || 0));
}

export function saveUploadedAdImage(dataUrl, prefix = 'ad') {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl || '');
  if (!match) {
    throw new Error('Invalid image format. Only PNG, JPG, WEBP, and SVG are allowed.');
  }
  const mime = match[1].toLowerCase();
  const ext = mime === 'image/jpeg' || mime === 'image/jpg' ? 'jpg' : mime === 'image/svg+xml' ? 'svg' : mime.split('/')[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 2 * 1024 * 1024) {
    throw new Error('Image size exceeds 2MB limit.');
  }
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const filePath = path.join(UPLOAD_DIR, filename);
  fs.writeFileSync(filePath, buffer);
  return `/uploads/ads/${filename}`;
}
