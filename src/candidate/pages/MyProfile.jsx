import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Plus, Trash2, CheckCircle2, Mail, Phone, MapPin, ChevronRight, Upload, Camera } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

export default function MyProfile() {
  const { candidate, setCandidate, apiFetch } = useCandidateAuth();
  const navigate = useNavigate();
  const [mainTab, setMainTab] = useState('edit');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const [form, setForm] = useState({
    fullName: candidate?.fullName || '',
    mobile: candidate?.mobile || '',
    location: candidate?.location || '',
    headline: candidate?.headline || '',
    summary: candidate?.summary || '',
    currentDesignation: candidate?.currentDesignation || '',
    totalExperience: candidate?.totalExperience || '',
    preferredRoles: candidate?.preferredRoles || '',
    preferredLocations: candidate?.preferredLocations || '',
    expectedSalary: candidate?.expectedSalary || '',
    photoUrl: candidate?.photoUrl || '',
    bannerUrl: candidate?.bannerUrl || '',
    skills: candidate?.skills || [],
    education: candidate?.education || [],
    experience: candidate?.experience || [],
    languages: candidate?.languages || ['English'],
  });

  const [newSkill, setNewSkill] = useState('');
  const [posts, setPosts] = useState(() => JSON.parse(localStorage.getItem('jobnest_profile_posts') || '[]'));
  const [postFilter, setPostFilter] = useState('Posts');
  const [showPostModal, setShowPostModal] = useState(false);
  const [postText, setPostText] = useState('');
  const [postMedia, setPostMedia] = useState(null);

  const handlePublishPost = (e) => {
    e.preventDefault();
    if (!postText.trim() && !postMedia) return;
    const next = [
      {
        id: Date.now(),
        author: form.fullName || 'Candidate',
        text: postText.trim(),
        media: postMedia,
        createdAt: new Date().toLocaleString(),
      },
      ...posts,
    ];
    setPosts(next);
    localStorage.setItem('jobnest_profile_posts', JSON.stringify(next));
    setPostText('');
    setPostMedia(null);
    setShowPostModal(false);
  };

  const saveProfile = async (updated = form) => {
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await apiFetch('/api/candidate/profile', {
        method: 'PUT',
        body: JSON.stringify(updated),
      });
      setCandidate(res.candidate);
      setSavedMsg('Profile saved successfully.');
      setTimeout(() => setSavedMsg(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const completion = candidate?.profileCompletion ?? 50;
  const initial = (form.fullName || 'C').charAt(0).toUpperCase();

  const handleImageUpload = (field) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = field === 'photoUrl' ? 400 : 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        const next = { ...form, [field]: compressed };
        setForm(next);
        saveProfile(next);
      };
      img.onerror = () => {
        const next = { ...form, [field]: reader.result };
        setForm(next);
        saveProfile(next);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* TOP PROFILE BANNER & HEADER CARD (LINKEDIN-STYLE) */}
      <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            height: 160,
            background: form.bannerUrl
              ? `url(${form.bannerUrl}) center/cover no-repeat`
              : 'linear-gradient(135deg, #171B3A 0%, #6900C7 60%, #007C69 100%)',
            position: 'relative',
          }}
        >
          <label
            style={{
              position: 'absolute',
              right: 16,
              top: 16,
              background: '#FFFFFF',
              color: 'var(--cp-primary)',
              padding: '6px 12px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            }}
          >
            <Camera size={14} /> Update Banner
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload('bannerUrl')} />
          </label>
        </div>

        <div className="jn-grid-profile-header" style={{ padding: '0 24px 24px', alignItems: 'end' }}>
          <div>
            <div style={{ position: 'relative', width: 108, height: 108, marginTop: -54, marginBottom: 12 }}>
              <div
                style={{
                  width: 108,
                  height: 108,
                  borderRadius: '50%',
                  border: '4px solid #FFFFFF',
                  background: form.photoUrl ? `url(${form.photoUrl}) center/cover no-repeat` : 'var(--cp-primary)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 34,
                  fontWeight: 800,
                  boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
                }}
              >
                {!form.photoUrl && initial}
              </div>
              <label
                title="Update Profile Photo"
                style={{
                  position: 'absolute',
                  right: 2,
                  bottom: 2,
                  width: 30,
                  height: 30,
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
                <Camera size={14} />
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload('photoUrl')} />
              </label>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <h1 style={{ fontSize: 22, fontWeight: 800 }}>{form.fullName || 'Candidate'}</h1>
              <span className="cp-badge cp-badge-primary">{completion}% Complete</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 8 }}>
              {form.currentDesignation || 'Job Seeker'} • {form.headline || 'Add your professional headline'}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 12, color: 'var(--cp-text-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={13} /> {form.location || 'India'}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Phone size={13} /> {form.mobile}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Mail size={13} /> {candidate?.email}</span>
            </div>
          </div>

          <div style={{ background: '#FFF7ED', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>Add education</span>
              <span className="cp-badge cp-badge-success">↑ 10%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>Add profile summary</span>
              <span className="cp-badge cp-badge-success">↑ 8%</span>
            </div>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-sm cp-btn-full" onClick={() => saveProfile()} disabled={saving}>
              <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>

      {savedMsg && (
        <div className="cp-alert cp-alert-success">
          <CheckCircle2 size={16} /> <span>{savedMsg}</span>
        </div>
      )}

      {/* ACTIVITY & CREATE A POST SECTION */}
      <div className="cp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Activity</h2>
            <div style={{ fontSize: 12, color: 'var(--cp-primary)', fontWeight: 600 }}>1,406 followers</div>
          </div>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setShowPostModal(true)}>
            Create a post
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {['Posts', 'Comments', 'Videos', 'Images', 'Documents'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setPostFilter(tab)}
              className={`cp-btn cp-btn-sm ${postFilter === tab ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {posts.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No posts yet. Click &ldquo;Create a post&rdquo; to share your thoughts.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {posts.map((p) => (
              <div key={p.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 12 }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{p.author}</div>
                <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', marginBottom: 6 }}>{p.createdAt}</div>
                <p style={{ fontSize: 14, lineHeight: 1.5 }}>{p.text}</p>
                {p.media?.type?.startsWith('image/') && (
                  <img
                    src={p.media.url}
                    alt={p.media.name}
                    style={{ marginTop: 10, width: '100%', maxHeight: 320, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--cp-border)' }}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showPostModal && (
        <div
          onClick={() => setShowPostModal(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 120, background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handlePublishPost}
            className="cp-card"
            style={{ width: '100%', maxWidth: 580, padding: 22, borderRadius: 14 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 16,
                  }}
                >
                  {(form.fullName || 'C').slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{form.fullName || 'Candidate'}</div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11.5, padding: '3px 10px', borderRadius: 999, border: '1px solid var(--cp-border)', background: '#F8FAFC', fontWeight: 600 }}>
                      👁 Post to Anyone ▾
                    </span>
                    <span style={{ fontSize: 11.5, padding: '3px 10px', borderRadius: 999, border: '1px solid var(--cp-border)', background: '#F8FAFC', fontWeight: 600 }}>
                      💬 Comments: Anyone ▾
                    </span>
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setShowPostModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--cp-text-muted)' }}>
                ✕
              </button>
            </div>

            <textarea
              className="cp-textarea"
              rows={5}
              placeholder="What do you want to talk about?"
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              style={{ marginBottom: 12, border: 'none', fontSize: 15, resize: 'vertical', padding: 8 }}
            />

            {postMedia && (
              <div style={{ position: 'relative', marginBottom: 12, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--cp-border)', background: '#F8FAFC' }}>
                <button
                  type="button"
                  onClick={() => setPostMedia(null)}
                  style={{ position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: '50%', border: 'none', background: 'rgba(15,23,42,0.75)', color: '#fff', cursor: 'pointer', fontSize: 14 }}
                >
                  ✕
                </button>
                {postMedia.type?.startsWith('image/') ? (
                  <img src={postMedia.url} alt={postMedia.name} style={{ width: '100%', maxHeight: 260, objectFit: 'contain', display: 'block' }} />
                ) : (
                  <div style={{ padding: 14, fontSize: 13, fontWeight: 600 }}>📎 {postMedia.name}</div>
                )}
              </div>
            )}

            {/* Bottom LinkedIn-style Toolbar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, borderTop: '1px solid var(--cp-border)', paddingTop: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    if (!postText.trim()) return;
                    setPostText((prev) => `${prev.trim()}\n\n#JobNest #CareerGrowth #Hiring`);
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: '1px solid var(--cp-border)',
                    background: '#FFFBEB',
                    color: '#92400E',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  ✨ Polish your post
                </button>
                <button
                  type="button"
                  title="Add Emoji"
                  onClick={() => setPostText((prev) => `${prev} 🚀`)}
                  style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--cp-border)', background: '#F8FAFC', cursor: 'pointer', fontSize: 15 }}
                >
                  😊
                </button>
                <button
                  type="button"
                  title="Bold"
                  onClick={() => setPostText((prev) => `${prev} **highlight**`)}
                  style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--cp-border)', background: '#F8FAFC', cursor: 'pointer', fontWeight: 800, fontSize: 14 }}
                >
                  B
                </button>
                <label
                  title="Upload Image, Video, or Document"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    border: '1px solid var(--cp-border)',
                    background: '#F8FAFC',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 15,
                  }}
                >
                  🖼️
                  <input
                    type="file"
                    accept="image/*,video/*,.pdf,.doc,.docx"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = () => {
                          setPostMedia({ url: reader.result, name: file.name, type: file.type });
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setShowPostModal(false)}>Cancel</button>
                <button type="submit" className="cp-btn cp-btn-primary" disabled={!postText.trim() && !postMedia}>Post</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MAIN TABS: VIEW & EDIT | ACTIVITY INSIGHTS */}
      <div className="cp-tabs" style={{ marginBottom: 0 }}>
        <button type="button" className={`cp-tab ${mainTab === 'edit' ? 'active' : ''}`} onClick={() => setMainTab('edit')}>
          View &amp; Edit
        </button>
        <button type="button" className={`cp-tab ${mainTab === 'insights' ? 'active' : ''}`} onClick={() => setMainTab('insights')}>
          Activity insights
        </button>
      </div>

      {mainTab === 'edit' ? (
        <div className="jn-grid-profile-body">
          {/* QUICK LINKS */}
          <div className="cp-card" style={{ position: 'sticky', top: 84, padding: 16 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Quick links</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[
                ['sec-pref', 'Preference'],
                ['sec-edu', 'Education'],
                ['sec-skills', 'Key skills'],
                ['sec-lang', 'Languages'],
                ['sec-intern', 'Internships'],
                ['sec-proj', 'Projects'],
                ['sec-summary', 'Profile summary'],
                ['sec-acc', 'Accomplishments'],
                ['sec-resume', 'Resume'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollTo(id)}
                  style={{ textAlign: 'left', background: 'none', border: 'none', padding: '7px 8px', borderRadius: 8, fontSize: 13, color: 'var(--cp-text)', cursor: 'pointer' }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT STACKED SECTIONS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div id="sec-pref" className="cp-card">
              <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Your career preferences</h2>
              <div className="cp-grid-3">
                <div className="cp-form-group">
                  <label className="cp-label">Preferred Roles</label>
                  <input className="cp-input" value={form.preferredRoles} onChange={(e) => setForm({ ...form, preferredRoles: e.target.value })} placeholder="e.g., Frontend Engineer" />
                </div>
                <div className="cp-form-group">
                  <label className="cp-label">Preferred Location</label>
                  <input className="cp-input" value={form.preferredLocations} onChange={(e) => setForm({ ...form, preferredLocations: e.target.value })} placeholder="e.g., Bengaluru / Remote" />
                </div>
                <div className="cp-form-group">
                  <label className="cp-label">Expected Salary</label>
                  <input className="cp-input" value={form.expectedSalary} onChange={(e) => setForm({ ...form, expectedSalary: e.target.value })} placeholder="e.g., ₹18L - ₹24L" />
                </div>
              </div>
            </div>

            <div id="sec-edu" className="cp-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ fontSize: 16, fontWeight: 700 }}>Education</h2>
                <button
                  type="button"
                  className="cp-btn cp-btn-secondary cp-btn-sm"
                  onClick={() => setForm({ ...form, education: [...form.education, { degree: '', institution: '', year: '' }] })}
                >
                  <Plus size={14} /> Add
                </button>
              </div>
              {form.education.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>Add your degree and college details.</p>
              ) : (
                form.education.map((edu, idx) => (
                  <div key={idx} className="cp-grid-3" style={{ marginBottom: 10 }}>
                    <input className="cp-input" placeholder="Degree" value={edu.degree} onChange={(e) => {
                      const next = [...form.education];
                      next[idx].degree = e.target.value;
                      setForm({ ...form, education: next });
                    }} />
                    <input className="cp-input" placeholder="Institution" value={edu.institution} onChange={(e) => {
                      const next = [...form.education];
                      next[idx].institution = e.target.value;
                      setForm({ ...form, education: next });
                    }} />
                    <input className="cp-input" placeholder="Year" value={edu.year} onChange={(e) => {
                      const next = [...form.education];
                      next[idx].year = e.target.value;
                      setForm({ ...form, education: next });
                    }} />
                  </div>
                ))
              )}
            </div>

            <div id="sec-skills" className="cp-card">
              <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Key skills</h2>
              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <input className="cp-input" placeholder="Add skill (e.g., React)" value={newSkill} onChange={(e) => setNewSkill(e.target.value)} />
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
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {form.skills.map((skill) => (
                  <span key={skill} className="cp-badge cp-badge-neutral" style={{ padding: '6px 12px' }}>
                    {skill}
                    <button type="button" style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 4 }} onClick={() => setForm({ ...form, skills: form.skills.filter((s) => s !== skill) })}>
                      <Trash2 size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div id="sec-lang" className="cp-card">
              <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Languages</h2>
              <input
                className="cp-input"
                placeholder="e.g. English, Hindi, Telugu (comma separated)"
                value={(form.languages || ['English']).join(', ')}
                onChange={(e) =>
                  setForm({
                    ...form,
                    languages: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
              />
            </div>

            <div id="sec-intern" className="cp-card">
              <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Internships</h2>
              <textarea
                className="cp-textarea"
                rows={3}
                placeholder="Talk about the company you interned at, what projects you undertook and what special skills you learned..."
                value={form.internships || ''}
                onChange={(e) => setForm({ ...form, internships: e.target.value })}
              />
            </div>

            <div id="sec-proj" className="cp-card">
              <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Projects</h2>
              <textarea
                className="cp-textarea"
                rows={3}
                placeholder="Talk about your projects that made you proud and contributed to your learnings..."
                value={form.projects || ''}
                onChange={(e) => setForm({ ...form, projects: e.target.value })}
              />
            </div>

            <div id="sec-summary" className="cp-card">
              <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Profile Summary</h2>
              <textarea className="cp-textarea" rows={4} placeholder="Write a meaningful summary of your career and skills..." value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
            </div>

            <div id="sec-acc" className="cp-card">
              <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>Accomplishments</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="cp-label">Certifications</label>
                  <input
                    className="cp-input"
                    placeholder="Talk about any certified courses that you completed"
                    value={form.certifications || ''}
                    onChange={(e) => setForm({ ...form, certifications: e.target.value })}
                  />
                </div>
                <div>
                  <label className="cp-label">Awards</label>
                  <input
                    className="cp-input"
                    placeholder="Talk about any special recognitions that you received"
                    value={form.awards || ''}
                    onChange={(e) => setForm({ ...form, awards: e.target.value })}
                  />
                </div>
                <div>
                  <label className="cp-label">Competitive exams &amp; Academic achievements</label>
                  <input
                    className="cp-input"
                    placeholder="Add ranks, hackathons, or honors"
                    value={form.achievements || ''}
                    onChange={(e) => setForm({ ...form, achievements: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div id="sec-resume" className="cp-card">
              <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Resume</h2>
              <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 14 }}>
                Your resume is the first impression you make on potential employers.
              </p>
              <div style={{ border: '1.5px dashed var(--cp-border)', borderRadius: 12, padding: 24, textAlign: 'center', marginBottom: 12 }}>
                <button type="button" className="cp-btn cp-btn-secondary" onClick={() => navigate('/candidate/resume')}>
                  <Upload size={15} /> Upload resume
                </button>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginTop: 8 }}>Supported formats: doc, docx, rtf, pdf, up to 2MB</div>
              </div>
              <div style={{ background: '#F4EAFE', borderRadius: 12, padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Don&apos;t have a resume yet?</div>
                  <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Create a job-winning resume with our simple resume builder</div>
                </div>
                <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => navigate('/candidate/resume')}>
                  Create resume
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="cp-grid-2">
          <div className="cp-card" style={{ background: '#FFFBEB' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Guided Learning Plan</h2>
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 12 }}>4 phases • 410 hours</p>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => navigate('/candidate/learning-plan')}>
              Start learning <ChevronRight size={14} />
            </button>
          </div>
          <div className="cp-card">
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Readiness &amp; Interview Preparation</h2>
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 12 }}>Practice aptitude, coding, and mock interviews.</p>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/interviews')}>
              Start preparing <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
