import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Briefcase,
  Camera,
  CheckCircle2,
  ChevronRight,
  Globe,
  Link2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

function asText(val) {
  if (val == null) return '';
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          return item.title || item.name || item.role || item.description || JSON.stringify(item);
        }
        return String(item ?? '');
      })
      .filter(Boolean)
      .join('\n');
  }
  return String(val);
}

function hasText(val) {
  return asText(val).trim().length > 0;
}

function ProfileScoreRing({ score = 0 }) {
  const pct = Math.max(0, Math.min(100, Number(score) || 0));
  const r = 28;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <div style={{ position: 'relative', width: 68, height: 68, flexShrink: 0 }}>
      <svg width="68" height="68" viewBox="0 0 68 68" aria-label={`Profile score ${pct}%`}>
        <circle cx="34" cy="34" r={r} fill="none" stroke="#E8E8ED" strokeWidth="6" />
        <circle
          cx="34"
          cy="34"
          r={r}
          fill="none"
          stroke={pct >= 80 ? '#007C69' : '#6A00C7'}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 34 34)"
          style={{ transition: 'stroke-dashoffset 0.35s ease' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 14,
          fontWeight: 800,
          color: 'var(--cp-text)',
        }}
      >
        {pct}%
      </div>
    </div>
  );
}

export default function MyProfile() {
  const { candidate, setCandidate, apiFetch } = useCandidateAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [editing, setEditing] = useState(null); // section id or null
  const [activeNav, setActiveNav] = useState('sec-summary');
  const [isBarPinned, setIsBarPinned] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsBarPinned(window.scrollY > 70);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const [form, setForm] = useState({
    fullName: asText(candidate?.fullName),
    mobile: asText(candidate?.mobile),
    location: asText(candidate?.location),
    headline: asText(candidate?.headline),
    summary: asText(candidate?.summary),
    currentDesignation: asText(candidate?.currentDesignation),
    totalExperience: asText(candidate?.totalExperience),
    preferredRoles: asText(candidate?.preferredRoles),
    preferredLocations: asText(candidate?.preferredLocations),
    expectedSalary: asText(candidate?.expectedSalary),
    photoUrl: asText(candidate?.photoUrl),
    skills: Array.isArray(candidate?.skills) ? candidate.skills : [],
    education: Array.isArray(candidate?.education) ? candidate.education : [],
    experience: Array.isArray(candidate?.experience) ? candidate.experience : [],
    languages: Array.isArray(candidate?.languages) ? candidate.languages : ['English'],
    internships: asText(candidate?.internships),
    projects: asText(candidate?.projects),
    certifications: asText(candidate?.certifications),
    awards: asText(candidate?.awards),
    achievements: asText(candidate?.achievements),
    linkedinUrl: asText(candidate?.linkedinUrl),
    githubUrl: asText(candidate?.githubUrl),
    portfolioUrl: asText(candidate?.portfolioUrl),
  });

  const [newSkill, setNewSkill] = useState('');
  const [newLang, setNewLang] = useState('');

  const saveProfile = async (updated = form) => {
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await apiFetch('/api/candidate/profile', {
        method: 'PUT',
        body: JSON.stringify(updated),
      });
      setCandidate(res.candidate);
      setEditing(null);
      setSavedMsg('Profile saved successfully.');
      setTimeout(() => setSavedMsg(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        const next = { ...form, photoUrl: compressed };
        setForm(next);
        saveProfile(next);
      };
      img.onerror = () => {
        const next = { ...form, photoUrl: reader.result };
        setForm(next);
        saveProfile(next);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const scrollToSection = (id, openEdit = false) => {
    setActiveNav(id);
    if (openEdit) setEditing(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const completion = candidate?.profileCompletion ?? 50;
  const initials =
    (form.fullName || 'C')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'C';

  const latestEdu = form.education?.[0];
  const lastUpdated = candidate?.updatedAt
    ? new Date(candidate.updatedAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'Recently';

  const pendingActions = [
    !form.photoUrl ? { label: 'Profile Picture', bonus: '+5%', target: 'sec-identity' } : null,
    !hasText(form.summary) ? { label: 'Profile Summary', bonus: '+8%', target: 'sec-summary' } : null,
    !form.education?.length ? { label: 'Education', bonus: '+10%', target: 'sec-edu' } : null,
    !form.skills?.length ? { label: 'Key Skills', bonus: '+10%', target: 'sec-skills' } : null,
    !hasText(form.preferredLocations) ? { label: 'Preferred Location', bonus: '+5%', target: 'sec-pref' } : null,
  ].filter(Boolean);

  const navSections = [
    { id: 'sec-summary', label: 'Profile summary', missing: !hasText(form.summary) },
    { id: 'sec-exp', label: 'Work experience', missing: !form.experience?.length && !hasText(form.internships) },
    { id: 'sec-skills', label: 'Skills', missing: !form.skills?.length },
    { id: 'sec-edu', label: 'Education', missing: !form.education?.length },
    { id: 'sec-pref', label: 'Job preferences', missing: !hasText(form.preferredRoles) || !hasText(form.preferredLocations) },
    { id: 'sec-proj', label: 'Projects', missing: !hasText(form.projects) },
    { id: 'sec-acc', label: 'Certifications & Awards', missing: !hasText(form.certifications) && !hasText(form.awards) },
    { id: 'sec-links', label: 'Social links', missing: !hasText(form.linkedinUrl) && !hasText(form.githubUrl) },
    { id: 'sec-lang', label: 'Languages', missing: !form.languages?.length },
  ];

  const sectionCardStyle = { padding: 20, borderRadius: 16, scrollMarginTop: 140 };

  const headerActionBtn = (id, isAdd = false) => (
    <button
      type="button"
      onClick={() => setEditing(editing === id ? null : id)}
      aria-label={isAdd ? 'Add entry' : 'Edit section'}
      style={{
        width: 32,
        height: 32,
        borderRadius: '50%',
        border: '1px solid transparent',
        background: editing === id ? 'var(--cp-lavender)' : 'transparent',
        color: editing === id ? 'var(--cp-primary)' : 'var(--cp-text-muted)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
      }}
    >
      {editing === id ? <X size={16} /> : isAdd ? <Plus size={18} /> : <Pencil size={15} />}
    </button>
  );

  const editFooter = (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
      <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setEditing(null)}>
        Cancel
      </button>
      <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" disabled={saving} onClick={() => saveProfile()}>
        <Save size={13} /> {saving ? 'Saving...' : 'Save'}
      </button>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* FULL-WIDTH FLUSH SECTION BAR WHEN SCROLLED (zero overlap / peeking cards) */}
      {isBarPinned && (
        <div
          style={{
            position: 'fixed',
            top: 64,
            left: 0,
            right: 0,
            zIndex: 42,
            background: '#FFFFFF',
            borderBottom: '1px solid var(--cp-border)',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div
            style={{
              maxWidth: 1280,
              margin: '0 auto',
              padding: '8px 24px',
              display: 'flex',
              justifyContent: 'center',
              gap: 6,
              overflowX: 'auto',
              scrollbarWidth: 'none',
            }}
          >
            {navSections.map((s) => {
              const active = activeNav === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => scrollToSection(s.id)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 999,
                    border: 'none',
                    background: active ? 'var(--cp-lavender)' : 'transparent',
                    color: active ? 'var(--cp-primary)' : 'var(--cp-text-muted)',
                    fontSize: 12.5,
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <span>{s.label}</span>
                  {s.missing && (
                    <span
                      style={{ width: 5, height: 5, borderRadius: '50%', background: '#EF4444' }}
                      title="Incomplete"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {savedMsg && (
        <div className="cp-alert cp-alert-success">
          <CheckCircle2 size={16} /> <span>{savedMsg}</span>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(270px, 310px) minmax(0, 1fr)',
          gap: 18,
          alignItems: 'start',
        }}
        className="jobs-feed-grid"
      >
        {/* LEFT STICKY SIDEBAR: IDENTITY + CONTACT + PROFILE SCORE */}
        <aside
          style={{
            position: 'sticky',
            top: isBarPinned ? 124 : 84,
            alignSelf: 'start',
            transition: 'top 0.15s ease',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {/* Identity Card */}
          <div id="sec-identity" className="cp-card" style={{ padding: 18, borderRadius: 16, scrollMarginTop: 100 }}>
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    background: form.photoUrl
                      ? `url(${form.photoUrl}) center/cover no-repeat`
                      : 'var(--cp-lavender)',
                    color: 'var(--cp-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 22,
                    fontWeight: 800,
                    border: '2px solid #FFFFFF',
                    boxShadow: '0 2px 10px rgba(106,0,199,0.12)',
                  }}
                >
                  {!form.photoUrl && initials}
                </div>
                <label
                  title="Update Profile Photo"
                  style={{
                    position: 'absolute',
                    right: -2,
                    bottom: -2,
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: '#FFFFFF',
                    border: '1px solid var(--cp-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: 'var(--cp-primary)',
                  }}
                >
                  <Camera size={12} />
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                </label>
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                  <h1 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: 'var(--cp-text)' }}>
                    {form.fullName || 'Candidate'}
                  </h1>
                  {headerActionBtn('sec-identity')}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--cp-primary)', marginTop: 2 }}>
                  {form.currentDesignation || 'Job Seeker'}
                </div>
                {latestEdu?.degree && (
                  <div style={{ fontSize: 12.5, color: 'var(--cp-text)', fontWeight: 600, marginTop: 6 }}>
                    {latestEdu.degree}
                  </div>
                )}
                {latestEdu?.institution && (
                  <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>
                    {latestEdu.institution}
                    {latestEdu.year ? ` • ${latestEdu.year}` : ''}
                  </div>
                )}
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <MapPin size={12} /> {form.location || 'India'}
                </div>
              </div>
            </div>

            {editing === 'sec-identity' && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--cp-border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <label className="cp-label" style={{ fontSize: 12 }}>Full Name</label>
                  <input className="cp-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                </div>
                <div>
                  <label className="cp-label" style={{ fontSize: 12 }}>Current Role / Status</label>
                  <input className="cp-input" placeholder="e.g., Student, UI/UX Designer" value={form.currentDesignation} onChange={(e) => setForm({ ...form, currentDesignation: e.target.value })} />
                </div>
                <div>
                  <label className="cp-label" style={{ fontSize: 12 }}>Headline</label>
                  <input className="cp-input" placeholder="Short professional tagline" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} />
                </div>
                <div>
                  <label className="cp-label" style={{ fontSize: 12 }}>Location</label>
                  <input className="cp-input" placeholder="e.g., Bengaluru, India" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                </div>
                <div>
                  <label className="cp-label" style={{ fontSize: 12 }}>Mobile Number</label>
                  <input className="cp-input" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
                </div>
                {editFooter}
              </div>
            )}

            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--cp-border)', fontSize: 11.5, color: 'var(--cp-text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={13} color="var(--cp-primary)" />
              <span>Profile last updated on: <strong>{lastUpdated}</strong></span>
            </div>
          </div>

          {/* Contact Card */}
          <div className="cp-card" style={{ padding: 16, borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--cp-text)' }}>
                <Phone size={14} color="var(--cp-text-muted)" /> {form.mobile || 'Add mobile number'}
              </span>
              <button type="button" onClick={() => setEditing('sec-identity')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--cp-text-muted)' }} aria-label="Edit mobile">
                <Pencil size={13} />
              </button>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--cp-text)', wordBreak: 'break-all' }}>
              <Mail size={14} color="var(--cp-text-muted)" style={{ flexShrink: 0 }} /> {candidate?.email || '—'}
            </div>
          </div>

          {/* Profile Score & Pending Actions Card */}
          <div className="cp-card" style={{ padding: 18, borderRadius: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: pendingActions.length ? 16 : 0 }}>
              <ProfileScoreRing score={completion} />
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--cp-text)' }}>Profile score</div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', lineHeight: 1.4, marginTop: 2 }}>
                  {completion >= 100
                    ? 'Great! Your profile stands out to recruiters.'
                    : 'Recruiters seek complete profiles — finish yours to stand out!'}
                </div>
              </div>
            </div>

            {pendingActions.length > 0 && (
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--cp-text)', marginBottom: 8 }}>
                  Pending actions
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {pendingActions.slice(0, 4).map((act) => (
                    <button
                      key={act.label}
                      type="button"
                      onClick={() => scrollToSection(act.target, true)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        borderRadius: 10,
                        border: '1px solid var(--cp-border)',
                        background: '#FFFFFF',
                        fontSize: 12.5,
                        color: 'var(--cp-text)',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        <AlertTriangle size={13} color="#D97706" />
                        <span style={{ fontWeight: 600 }}>{act.label}</span>
                        <span style={{ fontSize: 10.5, fontWeight: 700, padding: '1px 6px', borderRadius: 999, background: 'var(--cp-mint)', color: 'var(--cp-secondary)' }}>
                          {act.bonus}
                        </span>
                      </span>
                      <ChevronRight size={14} color="var(--cp-text-muted)" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT MAIN CONTENT */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          {/* In-Flow Horizontal Section Jump Bar (hands off to full-width bar on scroll) */}
          <nav
            aria-label="Profile sections"
            className="cp-card"
            style={{
              padding: '8px 12px',
              borderRadius: 14,
              display: 'flex',
              gap: 6,
              overflowX: 'auto',
              scrollbarWidth: 'none',
            }}
          >
            {navSections.map((s) => {
              const active = activeNav === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => scrollToSection(s.id)}
                  style={{
                    position: 'relative',
                    padding: '7px 12px',
                    borderRadius: 999,
                    border: 'none',
                    background: active ? 'var(--cp-lavender)' : 'transparent',
                    color: active ? 'var(--cp-primary)' : 'var(--cp-text-muted)',
                    fontSize: 12.5,
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <span>{s.label}</span>
                  {s.missing && (
                    <span
                      style={{ width: 5, height: 5, borderRadius: '50%', background: '#EF4444' }}
                      title="Incomplete"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Profile Summary */}
          <section id="sec-summary" className="cp-card" style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0 }}>Profile summary</h2>
              {headerActionBtn('sec-summary')}
            </div>
            {editing === 'sec-summary' ? (
              <>
                <textarea
                  className="cp-textarea"
                  rows={4}
                  placeholder="Write a concise summary highlighting your skills, projects, and career goals..."
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                />
                {editFooter}
              </>
            ) : (
              <p style={{ fontSize: 13.5, color: form.summary ? '#344054' : 'var(--cp-text-muted)', lineHeight: 1.65, margin: 0 }}>
                {form.summary || 'Add a short profile summary so recruiters quickly understand your background.'}
              </p>
            )}
          </section>

          {/* Resume */}
          <section id="sec-resume" className="cp-card" style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0 }}>Resume</h2>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/resume')}>
                <RefreshCw size={13} /> Manage / ATS Scan
              </button>
            </div>
            <div
              style={{
                border: '1px dashed var(--cp-border-strong)',
                borderRadius: 12,
                padding: '16px 18px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                background: 'var(--cp-bg)',
              }}
            >
              <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
                Upload your latest PDF/DOCX resume or build an ATS-friendly resume with JobNest Resume Tools.
              </div>
              <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => navigate('/candidate/resume')}>
                <Upload size={14} /> Upload / Build Resume
              </button>
            </div>
          </section>

          {/* Work Experience */}
          <section id="sec-exp" className="cp-card" style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0 }}>Work experience</h2>
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                onClick={() => {
                  setForm({
                    ...form,
                    experience: [...form.experience, { role: '', company: '', duration: '', description: '' }],
                  });
                  setEditing('sec-exp');
                }}
              >
                <Plus size={14} /> Add
              </button>
            </div>

            {editing === 'sec-exp' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {form.experience.map((exp, idx) => (
                  <div key={idx} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="cp-grid-3">
                      <input
                        className="cp-input"
                        placeholder="Role / Title"
                        value={exp.role || ''}
                        onChange={(e) => {
                          const next = [...form.experience];
                          next[idx] = { ...next[idx], role: e.target.value };
                          setForm({ ...form, experience: next });
                        }}
                      />
                      <input
                        className="cp-input"
                        placeholder="Company"
                        value={exp.company || ''}
                        onChange={(e) => {
                          const next = [...form.experience];
                          next[idx] = { ...next[idx], company: e.target.value };
                          setForm({ ...form, experience: next });
                        }}
                      />
                      <input
                        className="cp-input"
                        placeholder="e.g. Sep 2025 - Present"
                        value={exp.duration || ''}
                        onChange={(e) => {
                          const next = [...form.experience];
                          next[idx] = { ...next[idx], duration: e.target.value };
                          setForm({ ...form, experience: next });
                        }}
                      />
                    </div>
                    <textarea
                      className="cp-textarea"
                      rows={2}
                      placeholder="Key responsibilities and achievements..."
                      value={exp.description || ''}
                      onChange={(e) => {
                        const next = [...form.experience];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setForm({ ...form, experience: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, experience: form.experience.filter((_, i) => i !== idx) })}
                      style={{ alignSelf: 'flex-end', background: 'none', border: 'none', color: 'var(--cp-error)', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                ))}
                <div>
                  <label className="cp-label" style={{ fontSize: 12 }}>Internships Summary (optional)</label>
                  <textarea
                    className="cp-textarea"
                    rows={2}
                    value={form.internships}
                    onChange={(e) => setForm({ ...form, internships: e.target.value })}
                  />
                </div>
                {editFooter}
              </div>
            ) : form.experience.length === 0 && !form.internships ? (
              <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: 0 }}>
                Add your full-time roles or internships to strengthen your profile.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {form.experience.map((exp, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--cp-bg)', border: '1px solid var(--cp-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: 'var(--cp-primary)' }}>
                      <Briefcase size={17} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13.5, color: 'var(--cp-text-muted)' }}>{exp.company || 'Company'}</div>
                      <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--cp-text)' }}>{exp.role || 'Role'}</div>
                      {exp.duration && <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginTop: 2 }}>{exp.duration}</div>}
                      {exp.description && <p style={{ fontSize: 13, color: '#344054', lineHeight: 1.55, margin: '6px 0 0' }}>{exp.description}</p>}
                    </div>
                  </div>
                ))}
                {form.internships && (
                  <div style={{ fontSize: 13, color: '#344054', paddingTop: form.experience.length ? 10 : 0, borderTop: form.experience.length ? '1px solid var(--cp-border)' : 'none' }}>
                    <strong>Internships:</strong> {form.internships}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Skills */}
          <section id="sec-skills" className="cp-card" style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0 }}>Skills</h2>
              {headerActionBtn('sec-skills')}
            </div>
            {editing === 'sec-skills' && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <input
                  className="cp-input"
                  placeholder="Add skill (e.g., React, SQL, Python)"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const s = newSkill.trim();
                      if (s && !form.skills.includes(s)) {
                        setForm({ ...form, skills: [...form.skills, s] });
                        setNewSkill('');
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  className="cp-btn cp-btn-primary cp-btn-sm"
                  onClick={() => {
                    const s = newSkill.trim();
                    if (s && !form.skills.includes(s)) {
                      setForm({ ...form, skills: [...form.skills, s] });
                      setNewSkill('');
                    }
                  }}
                >
                  Add
                </button>
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {form.skills.length === 0 ? (
                <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: 0 }}>Add your top technical and soft skills.</p>
              ) : (
                form.skills.map((skill) => (
                  <span
                    key={skill}
                    style={{
                      fontSize: 12.5,
                      fontWeight: 500,
                      padding: '5px 12px',
                      borderRadius: 999,
                      background: '#F4F5F7',
                      color: 'var(--cp-text)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    {skill}
                    {editing === 'sec-skills' && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, skills: form.skills.filter((s) => s !== skill) })}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--cp-text-muted)' }}
                        aria-label={`Remove ${skill}`}
                      >
                        <X size={12} />
                      </button>
                    )}
                  </span>
                ))
              )}
            </div>
            {editing === 'sec-skills' && editFooter}
          </section>

          {/* Education */}
          <section id="sec-edu" className="cp-card" style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0 }}>Education</h2>
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                onClick={() => {
                  setForm({ ...form, education: [...form.education, { degree: '', institution: '', year: '' }] });
                  setEditing('sec-edu');
                }}
              >
                <Plus size={14} /> Add
              </button>
            </div>
            {editing === 'sec-edu' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {form.education.map((edu, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 110px auto', gap: 8, alignItems: 'center' }}>
                    <input
                      className="cp-input"
                      placeholder="Degree (e.g. B.Tech CSE)"
                      value={edu.degree || ''}
                      onChange={(e) => {
                        const next = [...form.education];
                        next[idx] = { ...next[idx], degree: e.target.value };
                        setForm({ ...form, education: next });
                      }}
                    />
                    <input
                      className="cp-input"
                      placeholder="Institution"
                      value={edu.institution || ''}
                      onChange={(e) => {
                        const next = [...form.education];
                        next[idx] = { ...next[idx], institution: e.target.value };
                        setForm({ ...form, education: next });
                      }}
                    />
                    <input
                      className="cp-input"
                      placeholder="Year"
                      value={edu.year || ''}
                      onChange={(e) => {
                        const next = [...form.education];
                        next[idx] = { ...next[idx], year: e.target.value };
                        setForm({ ...form, education: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, education: form.education.filter((_, i) => i !== idx) })}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--cp-error)' }}
                      aria-label="Remove education"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                {editFooter}
              </div>
            ) : form.education.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: 0 }}>Add your degree and college details.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {form.education.map((edu, idx) => (
                  <div key={idx}>
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--cp-text)' }}>{edu.degree}</div>
                    <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
                      {edu.institution}
                      {edu.year ? ` • ${edu.year}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Job Preferences */}
          <section id="sec-pref" className="cp-card" style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0 }}>Job preferences</h2>
              {headerActionBtn('sec-pref')}
            </div>
            {editing === 'sec-pref' ? (
              <>
                <div className="cp-grid-3">
                  <div>
                    <label className="cp-label" style={{ fontSize: 12 }}>Preferred Roles</label>
                    <input className="cp-input" value={form.preferredRoles} onChange={(e) => setForm({ ...form, preferredRoles: e.target.value })} placeholder="e.g., Frontend Engineer" />
                  </div>
                  <div>
                    <label className="cp-label" style={{ fontSize: 12 }}>Preferred Location</label>
                    <input className="cp-input" value={form.preferredLocations} onChange={(e) => setForm({ ...form, preferredLocations: e.target.value })} placeholder="e.g., Bengaluru / Remote" />
                  </div>
                  <div>
                    <label className="cp-label" style={{ fontSize: 12 }}>Expected Salary</label>
                    <input className="cp-input" value={form.expectedSalary} onChange={(e) => setForm({ ...form, expectedSalary: e.target.value })} placeholder="e.g., ₹10L - ₹15L" />
                  </div>
                </div>
                {editFooter}
              </>
            ) : (
              <div className="cp-grid-3" style={{ fontSize: 13 }}>
                <div>
                  <div style={{ color: 'var(--cp-text-muted)', marginBottom: 2 }}>Preferred Roles</div>
                  <div style={{ fontWeight: 600 }}>{form.preferredRoles || '—'}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--cp-text-muted)', marginBottom: 2 }}>Preferred Location</div>
                  <div style={{ fontWeight: 600 }}>{form.preferredLocations || '—'}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--cp-text-muted)', marginBottom: 2 }}>Expected Salary</div>
                  <div style={{ fontWeight: 600 }}>{form.expectedSalary || '—'}</div>
                </div>
              </div>
            )}
          </section>

          {/* Projects */}
          <section id="sec-proj" className="cp-card" style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0 }}>Projects</h2>
              {headerActionBtn('sec-proj', !form.projects)}
            </div>
            {editing === 'sec-proj' ? (
              <>
                <textarea className="cp-textarea" rows={3} placeholder="Highlight projects you built, tech stack, and outcomes..." value={form.projects} onChange={(e) => setForm({ ...form, projects: e.target.value })} />
                {editFooter}
              </>
            ) : (
              <p style={{ fontSize: 13.5, color: form.projects ? '#344054' : 'var(--cp-text-muted)', margin: 0, lineHeight: 1.6 }}>
                {form.projects || 'Showcase key projects that demonstrate your skills.'}
              </p>
            )}
          </section>

          {/* Certifications & Awards */}
          <section id="sec-acc" className="cp-card" style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0 }}>Certifications &amp; Awards</h2>
              {headerActionBtn('sec-acc', !form.certifications && !form.awards)}
            </div>
            {editing === 'sec-acc' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <label className="cp-label" style={{ fontSize: 12 }}>Certifications</label>
                  <input className="cp-input" placeholder="e.g., AWS Cloud Practitioner" value={form.certifications} onChange={(e) => setForm({ ...form, certifications: e.target.value })} />
                </div>
                <div>
                  <label className="cp-label" style={{ fontSize: 12 }}>Awards</label>
                  <input className="cp-input" placeholder="e.g., Hackathon Winner" value={form.awards} onChange={(e) => setForm({ ...form, awards: e.target.value })} />
                </div>
                <div>
                  <label className="cp-label" style={{ fontSize: 12 }}>Academic Achievements</label>
                  <input className="cp-input" placeholder="Ranks, honors, scholarships" value={form.achievements} onChange={(e) => setForm({ ...form, achievements: e.target.value })} />
                </div>
                {editFooter}
              </div>
            ) : !form.certifications && !form.awards && !form.achievements ? (
              <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: 0 }}>Add courses, certifications, or recognitions you earned.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                {form.certifications && <div><strong>Certifications:</strong> {form.certifications}</div>}
                {form.awards && <div><strong>Awards:</strong> {form.awards}</div>}
                {form.achievements && <div><strong>Achievements:</strong> {form.achievements}</div>}
              </div>
            )}
          </section>

          {/* Social Links */}
          <section id="sec-links" className="cp-card" style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0 }}>Social links</h2>
              {headerActionBtn('sec-links', !form.linkedinUrl && !form.githubUrl && !form.portfolioUrl)}
            </div>
            {editing === 'sec-links' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input className="cp-input" placeholder="LinkedIn URL" value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} />
                <input className="cp-input" placeholder="GitHub URL" value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} />
                <input className="cp-input" placeholder="Portfolio URL" value={form.portfolioUrl} onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })} />
                {editFooter}
              </div>
            ) : !form.linkedinUrl && !form.githubUrl && !form.portfolioUrl ? (
              <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: 0 }}>Add your LinkedIn, GitHub, or portfolio links.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                {form.linkedinUrl && (
                  <a href={form.linkedinUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cp-primary)', display: 'inline-flex', alignItems: 'center', gap: 7, textDecoration: 'none' }}>
                    <Link2 size={14} /> {form.linkedinUrl}
                  </a>
                )}
                {form.githubUrl && (
                  <a href={form.githubUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cp-primary)', display: 'inline-flex', alignItems: 'center', gap: 7, textDecoration: 'none' }}>
                    <Link2 size={14} /> {form.githubUrl}
                  </a>
                )}
                {form.portfolioUrl && (
                  <a href={form.portfolioUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cp-primary)', display: 'inline-flex', alignItems: 'center', gap: 7, textDecoration: 'none' }}>
                    <Globe size={14} /> {form.portfolioUrl}
                  </a>
                )}
              </div>
            )}
          </section>

          {/* Languages */}
          <section id="sec-lang" className="cp-card" style={sectionCardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0 }}>Languages</h2>
              {headerActionBtn('sec-lang')}
            </div>
            {editing === 'sec-lang' && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <input
                  className="cp-input"
                  placeholder="Add language (e.g., Hindi, Telugu)"
                  value={newLang}
                  onChange={(e) => setNewLang(e.target.value)}
                />
                <button
                  type="button"
                  className="cp-btn cp-btn-primary cp-btn-sm"
                  onClick={() => {
                    const l = newLang.trim();
                    if (l && !form.languages.includes(l)) {
                      setForm({ ...form, languages: [...form.languages, l] });
                      setNewLang('');
                    }
                  }}
                >
                  Add
                </button>
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(form.languages || []).map((lang) => (
                <span key={lang} style={{ fontSize: 12.5, fontWeight: 500, padding: '5px 12px', borderRadius: 999, background: '#F4F5F7', color: 'var(--cp-text)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  {lang}
                  {editing === 'sec-lang' && (
                    <button type="button" onClick={() => setForm({ ...form, languages: form.languages.filter((l) => l !== lang) })} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--cp-text-muted)' }}>
                      <X size={12} />
                    </button>
                  )}
                </span>
              ))}
            </div>
            {editing === 'sec-lang' && editFooter}
          </section>
        </div>
      </div>
    </div>
  );
}
