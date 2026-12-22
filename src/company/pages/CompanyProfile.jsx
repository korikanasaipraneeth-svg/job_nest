import { useState } from 'react';
import {
  Save,
  CheckCircle2,
  MapPin,
  Globe,
  Building2,
  Users,
  ChevronRight,
  Camera,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyProfile() {
  const { company, setCompany, apiFetch } = useCompanyAuth();
  const [mainTab, setMainTab] = useState('edit');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const [form, setForm] = useState({
    name: company?.name || '',
    website: company?.website || '',
    industry: company?.industry || '',
    size: company?.size || '',
    location: company?.location || '',
    foundedYear: company?.foundedYear || '',
    companyType: company?.companyType || '',
    tagline: company?.tagline || '',
    description: company?.description || '',
    mission: company?.mission || '',
    benefits: company?.benefits || ['Health Insurance', 'Flexible Hours', 'Learning & Development'],
    linkedinUrl: company?.linkedinUrl || '',
    careersUrl: company?.careersUrl || '',
    hrEmail: company?.hrEmail || '',
    hrPhone: company?.hrPhone || '',
    hiringLead: company?.hiringLead || '',
    logoUrl: company?.logoUrl || '',
    bannerUrl: company?.bannerUrl || '',
  });
  const [newBenefit, setNewBenefit] = useState('');

  const [posts, setPosts] = useState(() =>
    JSON.parse(localStorage.getItem('jobnest_company_posts') || '[]')
  );
  const [postFilter, setPostFilter] = useState('Posts');
  const [showPostModal, setShowPostModal] = useState(false);
  const [postText, setPostText] = useState('');
  const [postMedia, setPostMedia] = useState(null);

  const saveProfile = async (updated = form) => {
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await apiFetch('/api/company/profile', {
        method: 'PUT',
        body: JSON.stringify(updated),
      });
      setCompany(res.company);
      setSavedMsg('Company profile updated successfully.');
      setTimeout(() => setSavedMsg(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await saveProfile(form);
  };

  const handlePublishPost = (e) => {
    e.preventDefault();
    if (!postText.trim() && !postMedia) return;
    const next = [
      {
        id: Date.now(),
        author: form.name || 'Company',
        text: postText.trim(),
        media: postMedia,
        createdAt: new Date().toLocaleString(),
      },
      ...posts,
    ];
    setPosts(next);
    localStorage.setItem('jobnest_company_posts', JSON.stringify(next));
    setPostText('');
    setPostMedia(null);
    setShowPostModal(false);
  };

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleImageUpload = (field) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = field === 'logoUrl' ? 400 : 1200;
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

  const initial = (form.name || 'C').charAt(0).toUpperCase();
  const completionFields = [form.name, form.website, form.industry, form.location, form.size, form.description];
  const completion = Math.round((completionFields.filter((v) => String(v || '').trim().length > 0).length / completionFields.length) * 100);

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
                  background: form.logoUrl ? `url(${form.logoUrl}) center/cover no-repeat` : 'var(--cp-primary)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 34,
                  fontWeight: 800,
                  boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
                }}
              >
                {!form.logoUrl && initial}
              </div>
              <label
                title="Update Company Logo"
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
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload('logoUrl')} />
              </label>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 22, fontWeight: 800 }}>{form.name || 'Company Name'}</h1>
              <span className="cp-badge cp-badge-primary">{company?.verificationStatus || 'Pending'}</span>
              <span className="cp-badge cp-badge-success">{completion}% Complete</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 8 }}>
              {form.industry || 'Add your industry'} • {form.size || 'Company size not set'}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 12, color: 'var(--cp-text-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={13} /> {form.location || 'Location not set'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Globe size={13} /> {form.website || 'Add company website'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Building2 size={13} /> {form.industry || 'Industry'}
              </span>
            </div>
          </div>

          <div style={{ background: '#FFF7ED', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>Company Website</span>
              <span className={`cp-badge ${form.website ? 'cp-badge-success' : 'cp-badge-primary'}`}>
                {form.website ? 'Added' : 'Missing'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>Company Description</span>
              <span className={`cp-badge ${form.description ? 'cp-badge-success' : 'cp-badge-primary'}`}>
                {form.description ? 'Added' : 'Missing'}
              </span>
            </div>
            <button
              type="button"
              className="cp-btn cp-btn-primary cp-btn-sm cp-btn-full"
              onClick={() => saveProfile()}
              disabled={saving}
            >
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
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Company Updates &amp; Activity</h2>
            <div style={{ fontSize: 12, color: 'var(--cp-primary)', fontWeight: 600 }}>Employer Brand Feed</div>
          </div>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setShowPostModal(true)}>
            Create a post
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {['Posts', 'Hiring', 'Culture', 'Events', 'Documents'].map((tab) => (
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
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
            No updates yet. Click &ldquo;Create a post&rdquo; to share company news, hiring announcements, or culture highlights.
          </p>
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
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 120,
            background: 'rgba(15,23,42,0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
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
                  {initial}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{form.name || 'Company'}</div>
                  <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Post to Employer Feed</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                style={{ border: 'none', background: 'transparent', fontSize: 20, cursor: 'pointer', color: 'var(--cp-text-muted)', lineHeight: 1 }}
              >
                ×
              </button>
            </div>

            <textarea
              className="cp-textarea"
              rows={6}
              placeholder="Share a company milestone, open role, or culture update..."
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              style={{ border: 'none', background: 'transparent', padding: '4px 0', fontSize: 15, resize: 'none', outline: 'none' }}
              autoFocus
            />

            {postMedia && (
              <div style={{ marginBottom: 12, padding: 10, border: '1px solid var(--cp-border)', borderRadius: 10, background: '#F8FAFC' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, fontWeight: 600 }}>
                  <span>Attached: {postMedia.name}</span>
                  <button
                    type="button"
                    onClick={() => setPostMedia(null)}
                    style={{ border: 'none', background: 'transparent', color: '#DC2626', cursor: 'pointer', fontWeight: 700 }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, borderTop: '1px solid var(--cp-border)', paddingTop: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    if (!postText.trim()) return;
                    setPostText((prev) => `${prev.trim()}\n\n#JobNest #Hiring #Careers`);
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
                <label
                  title="Upload Image or Document"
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

      {/* MAIN TABS: VIEW & EDIT | VERIFICATION STATUS */}
      <div className="cp-tabs" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className={`cp-tab ${mainTab === 'edit' ? 'active' : ''}`}
          onClick={() => setMainTab('edit')}
        >
          General Information
        </button>
        <button
          type="button"
          className={`cp-tab ${mainTab === 'verification' ? 'active' : ''}`}
          onClick={() => setMainTab('verification')}
        >
          Verification Status
        </button>
      </div>

      {mainTab === 'edit' ? (
        <div className="jn-grid-profile-body">
          {/* QUICK LINKS */}
          <div className="cp-card" style={{ position: 'sticky', top: 84, padding: 16 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Quick links</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[
                ['sec-general', 'General Information'],
                ['sec-about', 'Description & Mission'],
                ['sec-benefits', 'Culture & Benefits'],
                ['sec-links', 'Social & Careers Links'],
                ['sec-contact', 'Hiring Contact'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollTo(id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 10px',
                    borderRadius: 10,
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: 500,
                    color: 'var(--cp-text)',
                  }}
                >
                  <span>{label}</span>
                  <ChevronRight size={14} color="var(--cp-text-muted)" />
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT COLUMN: STRUCTURED PROFILE CARDS */}
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div id="sec-general" className="cp-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ fontSize: 17, fontWeight: 700 }}>General Information</h2>
                <span style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Core organization details</span>
              </div>
              <div className="cp-grid-2">
                <div className="cp-form-group">
                  <label className="cp-label">Company Name</label>
                  <input
                    className="cp-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. TCS Digital"
                  />
                </div>
                <div className="cp-form-group">
                  <label className="cp-label">Website</label>
                  <input
                    className="cp-input"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>
                <div className="cp-form-group">
                  <label className="cp-label">Industry</label>
                  <input
                    className="cp-input"
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    placeholder="e.g. IT Services & Consulting"
                  />
                </div>
                <div className="cp-form-group">
                  <label className="cp-label">Location</label>
                  <input
                    className="cp-input"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Bengaluru, India"
                  />
                </div>
                <div className="cp-form-group">
                  <label className="cp-label">Company Size</label>
                  <select
                    className="cp-input"
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                  >
                    <option value="">Select company size</option>
                    <option value="1-10 employees">1-10 employees</option>
                    <option value="11-50 employees">11-50 employees</option>
                    <option value="51-200 employees">51-200 employees</option>
                    <option value="201-500 employees">201-500 employees</option>
                    <option value="501-1000 employees">501-1000 employees</option>
                    <option value="1000+ employees">1000+ employees</option>
                  </select>
                </div>
                <div className="cp-form-group">
                  <label className="cp-label">Founded Year</label>
                  <input
                    className="cp-input"
                    value={form.foundedYear}
                    onChange={(e) => setForm({ ...form, foundedYear: e.target.value })}
                    placeholder="e.g. 2012"
                  />
                </div>
                <div className="cp-form-group">
                  <label className="cp-label">Company Type</label>
                  <select
                    className="cp-input"
                    value={form.companyType}
                    onChange={(e) => setForm({ ...form, companyType: e.target.value })}
                  >
                    <option value="">Select company type</option>
                    <option value="Public Company">Public Company</option>
                    <option value="Private Limited">Private Limited</option>
                    <option value="Startup">Startup</option>
                    <option value="MNC / Enterprise">MNC / Enterprise</option>
                    <option value="Non-Profit">Non-Profit</option>
                  </select>
                </div>
              </div>
            </div>

            <div id="sec-about" className="cp-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ fontSize: 17, fontWeight: 700 }}>Company Description &amp; Mission</h2>
                <span style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Visible to candidates</span>
              </div>
              <div className="cp-form-group">
                <label className="cp-label">Company Tagline</label>
                <input
                  className="cp-input"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  placeholder="e.g. Building the next generation of cloud & AI solutions"
                />
              </div>
              <div className="cp-form-group">
                <label className="cp-label">About the Company</label>
                <textarea
                  className="cp-textarea"
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe your company mission, products, culture, and what makes it a great place to work..."
                />
              </div>
              <div className="cp-form-group" style={{ marginBottom: 0 }}>
                <label className="cp-label">Mission &amp; Vision</label>
                <textarea
                  className="cp-textarea"
                  rows={3}
                  value={form.mission}
                  onChange={(e) => setForm({ ...form, mission: e.target.value })}
                  placeholder="Share your long-term vision and core values..."
                />
              </div>
            </div>

            <div id="sec-benefits" className="cp-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ fontSize: 17, fontWeight: 700 }}>Culture, Perks &amp; Benefits</h2>
                <span style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Attract top talent</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {(form.benefits || []).map((b, idx) => (
                  <span
                    key={`${b}-${idx}`}
                    className="cp-badge cp-badge-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12.5 }}
                  >
                    {b}
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, benefits: form.benefits.filter((_, i) => i !== idx) })}
                      style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', fontWeight: 700, padding: 0 }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="cp-input"
                  value={newBenefit}
                  onChange={(e) => setNewBenefit(e.target.value)}
                  placeholder="Add a perk (e.g. Remote Work, Stock Options, Annual Bonus)"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const val = newBenefit.trim();
                      if (val && !form.benefits.includes(val)) {
                        setForm({ ...form, benefits: [...form.benefits, val] });
                        setNewBenefit('');
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  className="cp-btn cp-btn-secondary"
                  onClick={() => {
                    const val = newBenefit.trim();
                    if (val && !form.benefits.includes(val)) {
                      setForm({ ...form, benefits: [...form.benefits, val] });
                      setNewBenefit('');
                    }
                  }}
                >
                  Add
                </button>
              </div>
            </div>

            <div id="sec-links" className="cp-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ fontSize: 17, fontWeight: 700 }}>Social &amp; Recruitment Links</h2>
                <span style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>External presence</span>
              </div>
              <div className="cp-grid-2">
                <div className="cp-form-group" style={{ marginBottom: 0 }}>
                  <label className="cp-label">LinkedIn Page URL</label>
                  <input
                    className="cp-input"
                    value={form.linkedinUrl}
                    onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                    placeholder="https://linkedin.com/company/..."
                  />
                </div>
                <div className="cp-form-group" style={{ marginBottom: 0 }}>
                  <label className="cp-label">Careers Page URL</label>
                  <input
                    className="cp-input"
                    value={form.careersUrl}
                    onChange={(e) => setForm({ ...form, careersUrl: e.target.value })}
                    placeholder="https://example.com/careers"
                  />
                </div>
              </div>
            </div>

            <div id="sec-contact" className="cp-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ fontSize: 17, fontWeight: 700 }}>Contact &amp; Hiring Team</h2>
                <span style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Recruitment point of contact</span>
              </div>
              <div className="cp-grid-2" style={{ marginBottom: 16 }}>
                <div className="cp-form-group">
                  <label className="cp-label">Primary Hiring Lead</label>
                  <input
                    className="cp-input"
                    value={form.hiringLead}
                    onChange={(e) => setForm({ ...form, hiringLead: e.target.value })}
                    placeholder="e.g. Priya Sharma (Head of Talent)"
                  />
                </div>
                <div className="cp-form-group">
                  <label className="cp-label">HR / Recruitment Email</label>
                  <input
                    className="cp-input"
                    value={form.hrEmail}
                    onChange={(e) => setForm({ ...form, hrEmail: e.target.value })}
                    placeholder="careers@company.com"
                  />
                </div>
                <div className="cp-form-group" style={{ marginBottom: 0 }}>
                  <label className="cp-label">Contact Phone</label>
                  <input
                    className="cp-input"
                    value={form.hrPhone}
                    onChange={(e) => setForm({ ...form, hrPhone: e.target.value })}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>
              <button type="submit" className="cp-btn cp-btn-primary" disabled={saving}>
                <Save size={16} /> {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShieldCheck size={20} color="var(--cp-primary)" />
              <h2 style={{ fontSize: 17, fontWeight: 700 }}>Verification &amp; Compliance Status</h2>
            </div>
            <span className="cp-badge cp-badge-primary">{company?.verificationStatus || 'Pending'}</span>
          </div>

          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)', marginBottom: 16 }}>
            Current Status: <strong style={{ color: 'var(--cp-text)' }}>{company?.verificationStatus || 'Pending'}</strong>
          </p>

          {(company?.verificationHistory || []).length === 0 ? (
            <div style={{ padding: 14, borderRadius: 12, border: '1px solid var(--cp-border)', fontSize: 13, color: 'var(--cp-text-muted)' }}>
              No verification history entries recorded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(company?.verificationHistory || []).map((h, i) => (
                <div
                  key={i}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    border: '1px solid var(--cp-border)',
                    fontSize: 13,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div>
                    <strong>{h.status}</strong> — {h.note}
                  </div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--cp-text-muted)', whiteSpace: 'nowrap' }}>
                    <Clock size={13} /> {new Date(h.date).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
