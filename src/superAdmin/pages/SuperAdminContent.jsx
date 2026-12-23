import { useEffect, useState, useCallback } from 'react';
import {
  LayoutGrid,
  Image as ImageIcon,
  Megaphone,
  HelpCircle,
  FileText,
  BookOpen,
  FolderOpen,
  Globe,
  CalendarClock,
  History,
  Plus,
  Search,
  Edit3,
  Trash2,
  CheckCircle2,
  Clock,
  FileEdit,
  Archive,
  RefreshCw,
  X,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

const SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'Banner', label: 'Banners', icon: ImageIcon },
  { id: 'Announcement', label: 'Announcements', icon: Megaphone },
  { id: 'FAQ', label: 'FAQs', icon: HelpCircle },
  { id: 'Page', label: 'Website Pages', icon: FileText },
  { id: 'Blog', label: 'Blogs & Articles', icon: BookOpen },
  { id: 'media', label: 'Media Library', icon: FolderOpen },
  { id: 'seo', label: 'SEO Management', icon: Globe },
  { id: 'scheduling', label: 'Publishing & Scheduling', icon: CalendarClock },
  { id: 'history', label: 'Activity History', icon: History },
];

const FAQ_CATEGORIES = [
  'Job Seekers',
  'Employers',
  'Company Verification',
  'Registration',
  'Account Management',
  'Job Applications',
  'Payments',
  'Technical Support',
  'General Questions',
];

const STATUS_BADGE = {
  Published: 'cp-badge-success',
  Draft: 'cp-badge-secondary',
  Scheduled: 'cp-badge-primary',
  'Pending Approval': 'cp-badge-warning',
  Approved: 'cp-badge-success',
  Unpublished: 'cp-badge-secondary',
  Expired: 'cp-badge-error',
  Archived: 'cp-badge-secondary',
};

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function SuperAdminContent() {
  const { apiFetch } = useSuperAdminAuth();

  const [section, setSection] = useState('overview');
  const [content, setContent] = useState([]);
  const [kpis, setKpis] = useState(null);
  const [media, setMedia] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Create/Edit Modal
  const [editorModal, setEditorModal] = useState(null);
  const [form, setForm] = useState({
    type: 'Banner',
    title: '',
    slug: '',
    category: 'General Questions',
    description: '',
    ctaText: '',
    ctaUrl: '',
    status: 'Draft',
    startDate: '',
    expiryDate: '',
    metaTitle: '',
    metaDescription: '',
  });
  const [saving, setSaving] = useState(false);

  // Media Upload
  const [mediaForm, setMediaForm] = useState({ name: '', category: 'General', url: '' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const typeParam = ['Banner', 'Announcement', 'FAQ', 'Page', 'Blog'].includes(section) ? section : 'All';
      const params = new URLSearchParams({
        type: typeParam,
        limit: '50',
        ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
        ...(search ? { search } : {}),
      });
      const d = await apiFetch(`/api/super-admin/content?${params.toString()}`);
      setContent(d.content || []);
      setKpis(d.kpis || null);
      setMedia(d.media || []);
      setAuditLogs(d.auditLogs || []);
    } catch (err) {
      showToast(err.message || 'Failed to load CMS data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, section, statusFilter, search]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateModal = (type = 'Banner') => {
    setForm({
      type,
      title: '',
      slug: '',
      category: type === 'FAQ' ? 'Job Seekers' : 'General',
      description: '',
      ctaText: '',
      ctaUrl: '',
      status: 'Draft',
      startDate: '',
      expiryDate: '',
      metaTitle: '',
      metaDescription: '',
    });
    setEditorModal({ mode: 'create' });
  };

  const openEditModal = (item) => {
    setForm({
      type: item.type || 'Banner',
      title: item.title || '',
      slug: item.slug || '',
      category: item.category || 'General',
      description: item.description || item.body || '',
      ctaText: item.ctaText || '',
      ctaUrl: item.ctaUrl || '',
      status: item.status || 'Draft',
      startDate: item.startDate ? item.startDate.slice(0, 16) : '',
      expiryDate: item.expiryDate ? item.expiryDate.slice(0, 16) : '',
      metaTitle: item.metaTitle || '',
      metaDescription: item.metaDescription || '',
    });
    setEditorModal({ mode: 'edit', id: item.id });
  };

  const handleSaveContent = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      if (editorModal.mode === 'create') {
        await apiFetch('/api/super-admin/content', { method: 'POST', body: JSON.stringify(form) });
        showToast(`${form.type} created.`);
      } else {
        await apiFetch(`/api/super-admin/content/${editorModal.id}`, { method: 'PATCH', body: JSON.stringify(form) });
        showToast(`${form.type} updated.`);
      }
      setEditorModal(null);
      loadAll();
    } catch (err) {
      showToast(err.message || 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, nextStatus) => {
    try {
      await apiFetch(`/api/super-admin/content/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast(`Status updated to ${nextStatus}.`);
      loadAll();
    } catch (err) {
      showToast(err.message || 'Status update failed.', 'error');
    }
  };

  const handleDeleteContent = async (id) => {
    try {
      await apiFetch(`/api/super-admin/content/${id}`, { method: 'DELETE' });
      showToast('Content deleted.');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    }
  };

  const handleAddMedia = async (e) => {
    e.preventDefault();
    if (!mediaForm.name.trim() || !mediaForm.url.trim()) return;
    try {
      await apiFetch('/api/super-admin/content/media', { method: 'POST', body: JSON.stringify(mediaForm) });
      setMediaForm({ name: '', category: 'General', url: '' });
      showToast('Media added to library.');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Media upload failed.', 'error');
    }
  };

  const handleDeleteMedia = async (id) => {
    try {
      await apiFetch(`/api/super-admin/content/media/${id}`, { method: 'DELETE' });
      showToast('Media removed.');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Failed to remove media.', 'error');
    }
  };

  const kpiCards = [
    { label: 'Total Content', value: kpis?.totalContent ?? '—', icon: LayoutGrid, color: '#6d28d9' },
    { label: 'Published', value: kpis?.publishedContent ?? '—', icon: CheckCircle2, color: '#16a34a' },
    { label: 'Drafts', value: kpis?.draftContent ?? '—', icon: FileEdit, color: '#64748b' },
    { label: 'Scheduled', value: kpis?.scheduledContent ?? '—', icon: CalendarClock, color: '#2563eb' },
    { label: 'Pending Approval', value: kpis?.pendingApproval ?? '—', icon: Clock, color: '#d97706' },
    { label: 'Expired', value: kpis?.expiredContent ?? '—', icon: Archive, color: '#dc2626' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 1200,
            padding: '12px 18px',
            borderRadius: 10,
            background: toast.type === 'error' ? '#fef2f2' : '#f0fdf4',
            border: `1px solid ${toast.type === 'error' ? '#fecaca' : '#bbf7d0'}`,
            color: toast.type === 'error' ? '#991b1b' : '#166534',
            fontWeight: 600,
            fontSize: 13,
            boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Website & Content Management (CMS)</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Manage public JobNest banners, announcements, FAQs, pages, blogs, media, and SEO.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => openCreateModal(['Banner', 'Announcement', 'FAQ', 'Page', 'Blog'].includes(section) ? section : 'Banner')}>
            <Plus size={14} /> Create Content
          </button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={loadAll} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Section Navigation */}
      <div className="cp-card" style={{ padding: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.id}
              type="button"
              className={`cp-btn cp-btn-sm ${section === s.id ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
              onClick={() => setSection(s.id)}
            >
              <Icon size={14} /> {s.label}
            </button>
          );
        })}
      </div>

      {/* Overview */}
      {section === 'overview' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
            {kpiCards.map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="cp-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: `${k.color}15`, color: k.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{k.label}</div>
                    <div style={{ fontSize: 20, fontWeight: 700 }}>{k.value}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="cp-card" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 700, marginRight: 8 }}>Quick Actions:</span>
            {['Banner', 'Announcement', 'FAQ', 'Page', 'Blog'].map((t) => (
              <button key={t} type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => openCreateModal(t)}>
                <Plus size={13} /> New {t}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Media Library */}
      {section === 'media' && (
        <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <form onSubmit={handleAddMedia} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="cp-input" placeholder="Media name..." value={mediaForm.name} onChange={(e) => setMediaForm({ ...mediaForm, name: e.target.value })} required />
            <input className="cp-input" style={{ flex: '1 1 240px' }} placeholder="Image or PDF URL..." value={mediaForm.url} onChange={(e) => setMediaForm({ ...mediaForm, url: e.target.value })} required />
            <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm"><Plus size={14} /> Add Media</button>
          </form>
          {media.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--cp-text-muted)', fontSize: 13 }}>No media assets uploaded yet.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
              {media.map((m) => (
                <div key={m.id} className="cp-card" style={{ padding: 12, fontSize: 12 }}>
                  <div style={{ fontWeight: 700 }}>{m.name}</div>
                  <div style={{ color: 'var(--cp-text-muted)', wordBreak: 'break-all', margin: '4px 0 8px' }}>{m.url}</div>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" style={{ color: 'var(--cp-error)' }} onClick={() => handleDeleteMedia(m.id)}>
                    <Trash2 size={13} /> Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Activity History */}
      {section === 'history' && (
        <div className="cp-card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Content Activity History</h2>
          {auditLogs.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No content audit events recorded yet.</div>
          ) : (
            auditLogs.map((l) => (
              <div key={l.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--cp-border)', fontSize: 12 }}>
                <div style={{ fontWeight: 600 }}>{l.action}</div>
                <div style={{ color: 'var(--cp-text-muted)' }}>{l.details} • {formatDate(l.createdAt)}</div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Content Table (Overview, Banners, Announcements, FAQs, Pages, Blogs, SEO, Scheduling) */}
      {!['media', 'history'].includes(section) && (
        <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: 14, borderBottom: '1px solid var(--cp-border)', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--cp-text-muted)' }} />
              <input className="cp-input" style={{ paddingLeft: 30, width: '100%' }} placeholder="Search title, category, or slug..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="cp-input" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Pending Approval">Pending Approval</option>
              <option value="Expired">Expired</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          {loading ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading content...</div>
          ) : content.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--cp-text-muted)' }}>No content items found.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--cp-border)', textAlign: 'left' }}>
                    <th style={{ padding: '12px 14px' }}>Type</th>
                    <th style={{ padding: '12px 14px' }}>Title</th>
                    <th style={{ padding: '12px 14px' }}>Status</th>
                    <th style={{ padding: '12px 14px' }}>Updated</th>
                    <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {content.map((c) => (
                    <tr key={c.id} style={{ borderBottom: '1px solid var(--cp-border)' }}>
                      <td style={{ padding: '12px 14px' }}><span className="cp-badge cp-badge-primary">{c.type}</span></td>
                      <td style={{ padding: '12px 14px', fontWeight: 600 }}>
                        <div>{c.title}</div>
                        {c.slug && <div style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>/{c.slug}</div>}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span className={`cp-badge ${STATUS_BADGE[c.status] || 'cp-badge-secondary'}`}>{c.status}</span>
                      </td>
                      <td style={{ padding: '12px 14px', color: 'var(--cp-text-muted)' }}>{formatDate(c.updatedAt || c.createdAt)}</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => openEditModal(c)} title="Edit">
                            <Edit3 size={14} />
                          </button>
                          {c.status !== 'Published' ? (
                            <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleStatusChange(c.id, 'Published')}>Publish</button>
                          ) : (
                            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleStatusChange(c.id, 'Unpublished')}>Unpublish</button>
                          )}
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" style={{ color: 'var(--cp-error)' }} onClick={() => handleDeleteContent(c.id)} title="Delete">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Modal */}
      {editorModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form className="cp-card" style={{ width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={handleSaveContent}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{editorModal.mode === 'create' ? 'Create Content' : 'Edit Content'}</h3>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setEditorModal(null)}><X size={16} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <select className="cp-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="Banner">Banner</option>
                <option value="Announcement">Announcement</option>
                <option value="FAQ">FAQ</option>
                <option value="Page">Website Page</option>
                <option value="Blog">Blog / Article</option>
              </select>
              <select className="cp-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="Draft">Draft</option>
                <option value="Pending Approval">Pending Approval</option>
                <option value="Published">Published</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
            <input className="cp-input" placeholder="Title / Question..." value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            {['Page', 'Blog'].includes(form.type) && (
              <input className="cp-input" placeholder="URL Slug (e.g. about-us)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            )}
            {form.type === 'FAQ' && (
              <select className="cp-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {FAQ_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
            <textarea className="cp-input" rows={4} placeholder="Description / Answer / Body content..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input className="cp-input" placeholder="CTA Text (optional)" value={form.ctaText} onChange={(e) => setForm({ ...form, ctaText: e.target.value })} />
              <input className="cp-input" placeholder="CTA URL (optional)" value={form.ctaUrl} onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input type="datetime-local" className="cp-input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} title="Start / Schedule Date" />
              <input type="datetime-local" className="cp-input" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} title="Expiry Date" />
            </div>
            <input className="cp-input" placeholder="SEO Meta Title (optional)" value={form.metaTitle} onChange={(e) => setForm({ ...form, metaTitle: e.target.value })} />
            <input className="cp-input" placeholder="SEO Meta Description (optional)" value={form.metaDescription} onChange={(e) => setForm({ ...form, metaDescription: e.target.value })} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setEditorModal(null)}>Cancel</button>
              <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save Content'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
