/**
 * Builds a Google Jobs-compatible Schema.org JobPosting JSON-LD object.
 */
export function buildJobPostingJsonLd(job = {}) {
  const workMode = String(job.workMode || '').toLowerCase();
  const empType = String(job.employmentType || 'FULL_TIME')
    .toUpperCase()
    .replace(/[\s-]+/g, '_');

  const jsonLd = {
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title || '',
    description: job.description || job.title || '',
    datePosted: job.postedAt || new Date().toISOString().slice(0, 10),
    validThrough: job.deadline || undefined,
    employmentType: empType,
    hiringOrganization: {
      '@type': 'Organization',
      name: job.company || 'JobNest Employer',
    },
    jobLocationType: workMode === 'remote' ? 'TELECOMMUTE' : undefined,
    jobLocation:
      workMode === 'remote'
        ? undefined
        : {
            '@type': 'Place',
            address: {
              '@type': 'PostalAddress',
              addressLocality: String(job.location || 'India').split(',')[0].trim(),
              addressCountry: 'IN',
            },
          },
    skills: Array.isArray(job.skills) ? job.skills.join(', ') : undefined,
  };

  // Strip undefined properties cleanly
  return JSON.parse(JSON.stringify(jsonLd));
}

const SCRIPT_ID = 'jobnest-jobposting-jsonld';

/**
 * Injects or removes the JobPosting JSON-LD script tag in document <head>.
 */
export function syncJobPostingJsonLd(job) {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(SCRIPT_ID);
  if (!job) {
    if (existing) existing.remove();
    return;
  }
  const script = existing || document.createElement('script');
  script.id = SCRIPT_ID;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(buildJobPostingJsonLd(job));
  if (!existing) {
    document.head.appendChild(script);
  }
}
