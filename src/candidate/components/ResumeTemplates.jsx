export const RESUME_TEMPLATES = [
  { id: 'ats-classic', name: 'ATS Classic', desc: 'Single-column B&W, ATS-friendly', accent: '#111827' },
  { id: 'modern-professional', name: 'Modern Professional', desc: 'Clean hierarchy with accent color', accent: '#5B21B6' },
  { id: 'software-developer', name: 'Software Developer', desc: 'Tech skills & project-focused', accent: '#2563EB' },
  { id: 'fresher-graduate', name: 'Fresher / Graduate', desc: 'Education-first & academic projects', accent: '#059669' },
  { id: 'experienced-professional', name: 'Experienced Professional', desc: 'Experience-first career summary', accent: '#0F766E' },
  { id: 'executive', name: 'Executive', desc: 'Leadership & career highlights', accent: '#1E293B' },
  { id: 'creative', name: 'Creative', desc: 'Modern visual identity & portfolio', accent: '#DB2777' },
  { id: 'academic', name: 'Academic', desc: 'Research, publications & education', accent: '#4338CA' },
  { id: 'minimalist', name: 'Minimalist', desc: 'Ultra-clean whitespace & typography', accent: '#374151' },
  { id: 'two-column-pro', name: 'Two-Column Pro', desc: 'Structured header & crisp dividers', accent: '#7C3AED' },
  { id: 'tech-lead', name: 'Tech Lead', desc: 'Architecture, impact & team leadership', accent: '#0284C7' },
  { id: 'product-design', name: 'Product & Design', desc: 'Case studies, UX & product metrics', accent: '#E11D48' },
  { id: 'consulting', name: 'Consulting', desc: 'Structured executive & analytical layout', accent: '#0F172A' },
  { id: 'startup', name: 'Startup', desc: 'Bold modern header & high-impact tags', accent: '#EA580C' },
];

export const SAMPLE_PREVIEW_DATA = {
  personal: {
    fullName: 'Aarav Mehta',
    professionalTitle: 'Full-Stack Software Engineer',
    email: 'aarav@example.com',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    summary: 'Full-stack engineer with experience building scalable React, Node.js, and PostgreSQL web applications.',
  },
  experience: [
    { id: '1', jobTitle: 'Software Engineer', company: 'TechCorp', startDate: '2024', current: true, responsibilities: 'Built high-throughput APIs and responsive React dashboards.' },
  ],
  projects: [
    { id: '1', title: 'AI Resume Engine', description: 'Automated resume parsing and ATS scoring platform.', technologies: ['React', 'Node.js'] },
  ],
  education: [
    { id: '1', degree: 'B.Tech in Computer Science', institution: 'NIT', graduationYear: '2024', cgpa: '8.9' },
  ],
  skills: { technical: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Docker'] },
};

export default function ResumeTemplateRenderer({
  templateId = 'ats-classic',
  data = {},
  styleConfig = {},
  sectionOrder = ['summary', 'experience', 'projects', 'education', 'skills', 'certifications'],
  hiddenSections = [],
}) {
  const {
    fontFamily = 'Inter, system-ui, sans-serif',
    fontSize = 12.5,
    accentColor = '#5B21B6',
    marginPx = 28,
  } = styleConfig;

  const isBAndW = templateId === 'ats-classic';
  const primary = isBAndW ? '#111827' : accentColor;
  const p = data.personal || {};
  const edu = data.education || [];
  const exp = data.experience || [];
  const proj = data.projects || [];
  const certs = data.certifications || [];
  const skills = data.skills?.technical || [];

  const isVisible = (key) => !hiddenSections.includes(key);

  const headingStyle = {
    fontSize: fontSize + 1.5,
    fontWeight: 700,
    color: primary,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    borderBottom: `1.5px solid ${isBAndW ? '#111827' : primary}`,
    paddingBottom: 3,
    marginBottom: 8,
    marginTop: 14,
  };

  const renderSection = (key) => {
    if (!isVisible(key)) return null;

    if (key === 'summary' && p.summary) {
      return (
        <div key="summary">
          <div style={headingStyle}>Professional Summary</div>
          <p style={{ margin: 0, lineHeight: 1.5, color: '#1f2937' }}>{p.summary}</p>
        </div>
      );
    }

    if (key === 'experience' && exp.length > 0) {
      return (
        <div key="experience">
          <div style={headingStyle}>Work Experience</div>
          {exp.map((ex, i) => (
            <div key={ex.id || i} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>{ex.jobTitle} — {ex.company}</span>
                <span style={{ fontSize: fontSize - 1, color: '#4b5563' }}>
                  {ex.startDate} – {ex.current ? 'Present' : ex.endDate}
                </span>
              </div>
              {ex.responsibilities && (
                <p style={{ margin: '3px 0 0', lineHeight: 1.45, color: '#374151' }}>{ex.responsibilities}</p>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (key === 'projects' && proj.length > 0) {
      return (
        <div key="projects">
          <div style={headingStyle}>Projects</div>
          {proj.map((pr, i) => (
            <div key={pr.id || i} style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>{pr.title}</span>
                {pr.duration && <span style={{ fontSize: fontSize - 1, color: '#4b5563' }}>{pr.duration}</span>}
              </div>
              {pr.description && <p style={{ margin: '2px 0 0', lineHeight: 1.45, color: '#374151' }}>{pr.description}</p>}
              {pr.technologies?.length > 0 && (
                <div style={{ fontSize: fontSize - 1, color: '#4b5563', marginTop: 2 }}>
                  Tech: {pr.technologies.join(', ')}
                </div>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (key === 'education' && edu.length > 0) {
      return (
        <div key="education">
          <div style={headingStyle}>Education</div>
          {edu.map((ed, i) => (
            <div key={ed.id || i} style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontWeight: 700 }}>{ed.degree} {ed.department ? `in ${ed.department}` : ''}</div>
                <div style={{ color: '#374151' }}>{ed.institution}</div>
              </div>
              <div style={{ textAlign: 'right', fontSize: fontSize - 1, color: '#4b5563' }}>
                <div>{ed.graduationYear}</div>
                {ed.cgpa && <div>CGPA/Score: {ed.cgpa}</div>}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (key === 'skills' && skills.length > 0) {
      return (
        <div key="skills">
          <div style={headingStyle}>Skills</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {skills.map((s, i) => (
              <span
                key={i}
                style={{
                  padding: templateId === 'ats-classic' ? '0 4px' : '2px 8px',
                  borderRadius: 4,
                  background: isBAndW ? 'transparent' : `${primary}14`,
                  border: isBAndW ? 'none' : `1px solid ${primary}30`,
                  fontSize: fontSize - 0.5,
                  color: '#111827',
                }}
              >
                {s}{isBAndW && i < skills.length - 1 ? ' •' : ''}
              </span>
            ))}
          </div>
        </div>
      );
    }

    if (key === 'certifications' && certs.length > 0) {
      return (
        <div key="certifications">
          <div style={headingStyle}>Certifications</div>
          {certs.map((c, i) => (
            <div key={c.id || i} style={{ marginBottom: 4 }}>
              <strong>{c.name}</strong> {c.issuer ? `— ${c.issuer}` : ''} {c.issueDate ? `(${c.issueDate})` : ''}
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  const isSidebarLayout = ['two-column-pro', 'creative', 'product-design'].includes(templateId);
  const isDarkBanner = ['executive', 'tech-lead', 'startup'].includes(templateId);

  if (isSidebarLayout) {
    return (
      <div
        id="resume-print-area"
        style={{
          width: '100%',
          maxWidth: 794,
          minHeight: 1123,
          margin: '0 auto',
          background: '#FFFFFF',
          color: '#111827',
          fontFamily,
          fontSize,
          display: 'grid',
          gridTemplateColumns: '250px 1fr',
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.08)',
          borderRadius: 4,
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ background: `${primary}12`, borderRight: `2px solid ${primary}25`, padding: 22 }}>
          <h1 style={{ margin: 0, fontSize: fontSize + 8, fontWeight: 800, color: primary }}>
            {p.fullName || 'Your Name'}
          </h1>
          {p.professionalTitle && (
            <div style={{ fontSize: fontSize, fontWeight: 600, color: '#374151', marginTop: 4 }}>
              {p.professionalTitle}
            </div>
          )}
          <div style={{ fontSize: fontSize - 1, color: '#4b5563', marginTop: 12, display: 'grid', gap: 4 }}>
            {p.email && <span>{p.email}</span>}
            {p.phone && <span>{p.phone}</span>}
            {p.location && <span>{p.location}</span>}
            {p.linkedinUrl && <span>{p.linkedinUrl}</span>}
            {p.githubUrl && <span>{p.githubUrl}</span>}
          </div>
          {renderSection('skills')}
          {renderSection('education')}
          {renderSection('certifications')}
        </div>
        <div style={{ padding: marginPx }}>
          {renderSection('summary')}
          {renderSection('experience')}
          {renderSection('projects')}
        </div>
      </div>
    );
  }

  return (
    <div
      id="resume-print-area"
      style={{
        width: '100%',
        maxWidth: 794,
        minHeight: 1123,
        margin: '0 auto',
        background: '#FFFFFF',
        color: '#111827',
        fontFamily,
        fontSize,
        padding: isDarkBanner ? 0 : marginPx,
        boxShadow: '0 4px 20px rgba(15, 23, 42, 0.08)',
        borderRadius: 4,
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {/* Header */}
      <div
        style={{
          background: isDarkBanner ? primary : 'transparent',
          color: isDarkBanner ? '#FFFFFF' : 'inherit',
          borderBottom: isDarkBanner
            ? 'none'
            : templateId === 'modern-professional' || templateId === 'consulting'
            ? `3px solid ${primary}`
            : '1px solid #d1d5db',
          padding: isDarkBanner ? '24px 28px' : '0 0 12px 0',
          marginBottom: 12,
          textAlign: templateId === 'ats-classic' || templateId === 'academic' ? 'center' : 'left',
        }}
      >
        <h1 style={{ margin: 0, fontSize: fontSize + 10, fontWeight: 800, color: isDarkBanner ? '#FFFFFF' : primary }}>
          {p.fullName || 'Your Name'}
        </h1>
        {p.professionalTitle && (
          <div style={{ fontSize: fontSize + 1, fontWeight: 600, color: isDarkBanner ? '#E2E8F0' : '#374151', marginTop: 2 }}>
            {p.professionalTitle}
          </div>
        )}
        <div style={{ fontSize: fontSize - 1, color: isDarkBanner ? '#CBD5E1' : '#4b5563', marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: templateId === 'ats-classic' || templateId === 'academic' ? 'center' : 'flex-start' }}>
          {p.email && <span>{p.email}</span>}
          {p.phone && <span>• {p.phone}</span>}
          {p.location && <span>• {p.location}</span>}
          {p.linkedinUrl && <span>• {p.linkedinUrl}</span>}
          {p.githubUrl && <span>• {p.githubUrl}</span>}
        </div>
      </div>

      {/* Sections */}
      <div style={{ padding: isDarkBanner ? `0 ${marginPx}px ${marginPx}px` : 0 }}>
        {sectionOrder.map((sec) => renderSection(sec))}
      </div>
    </div>
  );
}
