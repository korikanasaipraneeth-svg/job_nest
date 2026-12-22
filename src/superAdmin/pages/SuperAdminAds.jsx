import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';
import FlashAdCard from '../../components/FlashAdCard';
import {
  Plus,
  Play,
  Pause,
  Trash2,
  Eye,
  MousePointerClick,
  BarChart3,
  Settings as SettingsIcon,
  Calendar,
  Clock,
  Edit3,
  Monitor,
  Tablet,
  Smartphone,
  Upload,
  Search,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';

const AD_TYPES = [
  'Flash Offer',
  'Featured Company',
  'Featured Job',
  'Hiring Campaign',
  'Sponsored Promotion',
  'Internship Promotion',
  'Event Promotion',
  'General Advertisement',
];

const AD_PLACEMENTS = [
  'Landing Page Flash Popup',
  'Landing Page Banner',
  'Main Dashboard Advertisement',
  'Candidate Dashboard',
  'Company Dashboard',
  'Job Listing Page',
];

const FREQUENCIES = [
  { value: 'once_per_session', label: 'Once per browser session' },
  { value: 'once_per_day', label: 'Once per day' },
  { value: 'every_visit', label: 'Every new visit' },
  { value: 'custom', label: 'Custom frequency' },
];

function toLocalInputDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function toLocalInputTime(iso) {
  if (!iso) return '09:00';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '09:00';
  return d.toISOString().slice(11, 16);
}

function getRemainingDays(expiryIso) {
  if (!expiryIso) return '—';
  const diff = new Date(expiryIso).getTime() - Date.now();
  if (diff <= 0) return '0d';
  return `${Math.ceil(diff / 86400000)}d`;
}

function StatusBadge({ status }) {
  const map = {
    Active: { bg: '#dcfce7', color: '#166534' },
    Scheduled: { bg: '#dbeafe', color: '#1e40af' },
    Draft: { bg: '#f1f5f9', color: '#475569' },
    Expired: { bg: '#fee2e2', color: '#991b1b' },
    Inactive: { bg: '#fef3c7', color: '#92400e' },
  };
  const style = map[status] || map.Draft;
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 10px',
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 700,
        background: style.bg,
        color: style.color,
      }}
    >
      {status}
    </span>
  );
}

const EMPTY_FORM = () => {
  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  return {
    advertisementName: '',
    title: '',
    companyName: '',
    companyLogo: '',
    bannerImage: '',
    description: '',
    highlightsText: 'Remote Options, Competitive Benefits, Accelerate Your Growth',
    ctaText: 'Explore Opportunities',
    destinationUrl: '/jobs',
    externalUrl: '',
    advertisementType: 'Flash Offer',
    placements: ['Landing Page Flash Popup'],
    startDate: today,
    startTime: '00:00',
    expiryDate: nextWeek,
    expiryTime: '23:59',
    durationDays: 7,
    displayFrequency: 'once_per_session',
    maxDisplayCount: 1,
    priority: 80,
    status: 'Active',
  };
};

export default function SuperAdminAds() {
  const { apiFetch } = useSuperAdminAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [ads, setAds] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [settings, setSettings] = useState({
    enabled: true,
    timezone: 'Asia/Kolkata',
    popupDelayMs: 700,
    defaultFrequency: 'once_per_session',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [placementFilter, setPlacementFilter] = useState('All');

  // Form & Editing
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Preview Modal
  const [previewAd, setPreviewAd] = useState(null);
  const [previewViewport, setPreviewViewport] = useState('desktop');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [adsRes, analyticsRes] = await Promise.all([
        apiFetch('/api/super-admin/advertisements'),
        apiFetch('/api/super-admin/advertisements/analytics'),
      ]);
      setAds(adsRes.advertisements || []);
      if (adsRes.settings) setSettings(adsRes.settings);
      setAnalytics(analyticsRes);
    } catch (err) {
      setError(err.message || 'Failed to load advertisements');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleImageUpload = async (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be under 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch('/api/super-admin/advertisements/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: reader.result, prefix: field }),
        });
        setForm((prev) => ({ ...prev, [field]: res.url }));
        showToast('Image uploaded successfully');
      } catch (err) {
        setError(err.message || 'Image upload failed');
      }
    };
    reader.readAsDataURL(file);
  };

  const buildPayloadFromForm = (overrideStatus) => {
    const highlights = form.highlightsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3)
      .map((text, idx) => ({
        icon: ['briefcase', 'star', 'trending'][idx % 3],
        text,
      }));

    const startDatetime = new Date(`${form.startDate}T${form.startTime || '00:00'}:00`).toISOString();
    const expiryDatetime = new Date(`${form.expiryDate}T${form.expiryTime || '23:59'}:00`).toISOString();

    return {
      advertisementName: form.advertisementName || form.title,
      title: form.title,
      companyName: form.companyName,
      companyLogo: form.companyLogo,
      bannerImage: form.bannerImage,
      description: form.description,
      highlights,
      ctaText: form.ctaText,
      destinationUrl: form.destinationUrl,
      externalUrl: form.externalUrl,
      advertisementType: form.advertisementType,
      placements: form.placements,
      startDatetime,
      expiryDatetime,
      durationDays: Number(form.durationDays) || 7,
      displayFrequency: form.displayFrequency,
      maxDisplayCount: Number(form.maxDisplayCount) || 1,
      priority: Number(form.priority) || 50,
      status: overrideStatus || form.status,
    };
  };

  const handleSaveAd = async (overrideStatus) => {
    setError('');
    setSaving(true);
    try {
      const payload = buildPayloadFromForm(overrideStatus);
      if (editingId) {
        await apiFetch(`/api/super-admin/advertisements/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        showToast('Advertisement updated');
      } else {
        await apiFetch('/api/super-admin/advertisements', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Advertisement created');
      }
      setForm(EMPTY_FORM());
      setEditingId(null);
      setActiveTab('all');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to save advertisement');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (ad) => {
    setEditingId(ad.id);
    setForm({
      advertisementName: ad.advertisementName || ad.title || '',
      title: ad.title || '',
      companyName: ad.companyName || ad.advertiser || '',
      companyLogo: ad.companyLogo || '',
      bannerImage: ad.bannerImage || '',
      description: ad.description || '',
      highlightsText: Array.isArray(ad.highlights)
        ? ad.highlights.map((h) => h.text).join(', ')
        : '',
      ctaText: ad.ctaText || 'Explore Opportunities',
      destinationUrl: ad.destinationUrl || ad.ctaUrl || '/jobs',
      externalUrl: ad.externalUrl || '',
      advertisementType: ad.advertisementType || 'Flash Offer',
      placements: Array.isArray(ad.placements) ? ad.placements : ['Landing Page Flash Popup'],
      startDate: toLocalInputDate(ad.startDatetime),
      startTime: toLocalInputTime(ad.startDatetime),
      expiryDate: toLocalInputDate(ad.expiryDatetime),
      expiryTime: toLocalInputTime(ad.expiryDatetime),
      durationDays: ad.durationDays || 7,
      displayFrequency: ad.displayFrequency || 'once_per_session',
      maxDisplayCount: ad.maxDisplayCount || 1,
      priority: ad.priority || 50,
      status: ad.status || 'Active',
    });
    setActiveTab('create');
  };

  const handleToggleStatus = async (ad) => {
    const nextStatus = ad.status === 'Active' ? 'Inactive' : 'Active';
    await apiFetch(`/api/super-admin/advertisements/${ad.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    showToast(`Advertisement ${nextStatus === 'Active' ? 'activated' : 'deactivated'}`);
    loadAll();
  };

  const handleExtend = async (ad, days = 7) => {
    await apiFetch(`/api/super-admin/advertisements/${ad.id}/extend`, {
      method: 'POST',
      body: JSON.stringify({ days }),
    });
    showToast(`Extended by ${days} days`);
    loadAll();
  };

  const handleDelete = async (ad) => {
    if (!window.confirm(`Delete "${ad.advertisementName || ad.title}"? This cannot be undone.`)) return;
    await apiFetch(`/api/super-admin/advertisements/${ad.id}`, { method: 'DELETE' });
    showToast('Advertisement deleted');
    loadAll();
  };

  const handleRemoveDemo = async () => {
    if (!window.confirm('Remove all DEMO advertisements? Production advertisements will not be affected.')) return;
    const res = await apiFetch('/api/super-admin/advertisements/demo', { method: 'DELETE' });
    showToast(`Removed ${res.removed || 0} demo advertisements`);
    loadAll();
  };

  const handleSeedDemo = async () => {
    const res = await apiFetch('/api/super-admin/advertisements/seed-demo', { method: 'POST' });
    showToast(`Seeded ${res.added || 0} demo advertisements`);
    loadAll();
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await apiFetch('/api/super-admin/advertisements/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    });
    showToast('Advertisement settings saved');
  };

  const filteredAds = useMemo(() => {
    return ads.filter((ad) => {
      if (activeTab === 'scheduled' && ad.status !== 'Scheduled') return false;
      if (activeTab === 'active' && ad.status !== 'Active') return false;
      if (activeTab === 'expired' && ad.status !== 'Expired') return false;
      if (typeFilter !== 'All' && ad.advertisementType !== typeFilter) return false;
      if (placementFilter !== 'All' && !(ad.placements || []).includes(placementFilter)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${ad.advertisementName} ${ad.title} ${ad.companyName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ads, activeTab, typeFilter, placementFilter, search]);

  const navTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'all', label: `All Ads (${ads.length})` },
    { id: 'create', label: editingId ? 'Edit Advertisement' : 'Create Advertisement' },
    { id: 'scheduled', label: 'Scheduled' },
    { id: 'active', label: 'Active' },
    { id: 'expired', label: 'Expired' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'settings', label: 'Settings' },
  ];

  const summary = analytics?.summary || {
    totalAds: ads.length,
    activeAds: ads.filter((a) => a.status === 'Active').length,
    scheduledAds: ads.filter((a) => a.status === 'Scheduled').length,
    expiredAds: ads.filter((a) => a.status === 'Expired').length,
    totalImpressions: 0,
    totalClicks: 0,
    totalUniqueClicks: 0,
    ctr: 0,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Flash Advertisement Management</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>
            Control landing page flash popups, schedules, placements, and real-time analytics.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="cp-btn cp-btn-primary"
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_FORM());
              setActiveTab('create');
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Plus size={16} /> Create Advertisement
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {navTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`cp-btn ${activeTab === t.id ? 'cp-btn-primary' : ''}`}
            style={{
              padding: '8px 14px',
              fontSize: 13,
              background: activeTab === t.id ? undefined : '#fff',
              border: '1px solid var(--cp-border)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {toast && (
        <div
          role="status"
          style={{
            padding: '10px 14px',
            borderRadius: 8,
            background: '#dcfce7',
            color: '#166534',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            padding: '10px 14px',
            borderRadius: 8,
            background: '#fee2e2',
            color: '#991b1b',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
            {[
              { label: 'Total Advertisements', value: summary.totalAds },
              { label: 'Active Now', value: summary.activeAds },
              { label: 'Scheduled', value: summary.scheduledAds },
              { label: 'Total Impressions', value: summary.totalImpressions.toLocaleString() },
              { label: 'Total Clicks', value: summary.totalClicks.toLocaleString() },
              { label: 'Average CTR', value: `${summary.ctr}%` },
            ].map((kpi) => (
              <div key={kpi.label} className="cp-card">
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{kpi.label}</div>
                <div style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{kpi.value}</div>
              </div>
            ))}
          </div>

          <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Demo Advertisement Data</h3>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--cp-text-muted)' }}>
                Demo campaigns (Microsoft, Google, Amazon, Infosys) are clearly labeled as DEMO DATA and can be removed anytime without affecting production ads.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="cp-btn" onClick={handleSeedDemo}>
                Seed Demo Data
              </button>
              <button
                type="button"
                className="cp-btn"
                onClick={handleRemoveDemo}
                style={{ color: '#dc2626', borderColor: '#fecaca' }}
              >
                Remove Demo Data
              </button>
            </div>
          </div>
        </>
      )}

      {/* ALL / SCHEDULED / ACTIVE / EXPIRED TABLE */}
      {['all', 'scheduled', 'active', 'expired'].includes(activeTab) && (
        <div className="cp-card">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#94a3b8' }} />
              <input
                className="cp-input"
                style={{ paddingLeft: 32 }}
                placeholder="Search by name, title, or company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="cp-input" style={{ width: 180 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="All">All Types</option>
              {AD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select className="cp-input" style={{ width: 210 }} value={placementFilter} onChange={(e) => setPlacementFilter(e.target.value)}>
              <option value="All">All Placements</option>
              {AD_PLACEMENTS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {loading ? (
            <p style={{ color: 'var(--cp-text-muted)', fontSize: 13 }}>Loading advertisements...</p>
          ) : filteredAds.length === 0 ? (
            <p style={{ color: 'var(--cp-text-muted)', fontSize: 13 }}>No advertisements match your filters.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="cp-table">
                <thead>
                  <tr>
                    <th>Advertisement</th>
                    <th>Company</th>
                    <th>Type</th>
                    <th>Placement</th>
                    <th>Schedule</th>
                    <th>Remaining</th>
                    <th>Impr. / Clicks</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAds.map((ad) => (
                    <tr key={ad.id}>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{ad.advertisementName || ad.title}</div>
                        {ad.isDemo && (
                          <span style={{ fontSize: 10, fontWeight: 700, color: '#6366f1' }}>DEMO DATA</span>
                        )}
                      </td>
                      <td>{ad.companyName || ad.advertiser}</td>
                      <td style={{ fontSize: 12 }}>{ad.advertisementType || 'Flash Offer'}</td>
                      <td style={{ fontSize: 12 }}>{(ad.placements || []).join(', ')}</td>
                      <td style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>
                        <div>{toLocalInputDate(ad.startDatetime)}</div>
                        <div>to {toLocalInputDate(ad.expiryDatetime)}</div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{getRemainingDays(ad.expiryDatetime)}</td>
                      <td style={{ fontSize: 12 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginRight: 8 }}>
                          <Eye size={13} /> {ad.impressions || 0}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MousePointerClick size={13} /> {ad.clicks || 0}
                        </span>
                      </td>
                      <td><StatusBadge status={ad.status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button type="button" className="cp-btn" title="Preview" onClick={() => setPreviewAd(ad)} style={{ padding: '4px 8px' }}>
                            <Eye size={14} />
                          </button>
                          <button type="button" className="cp-btn" title="Edit" onClick={() => handleEdit(ad)} style={{ padding: '4px 8px' }}>
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="cp-btn"
                            title={ad.status === 'Active' ? 'Deactivate' : 'Activate'}
                            onClick={() => handleToggleStatus(ad)}
                            style={{ padding: '4px 8px' }}
                          >
                            {ad.status === 'Active' ? <Pause size={14} /> : <Play size={14} />}
                          </button>
                          <button
                            type="button"
                            className="cp-btn"
                            title="Extend +7 days"
                            onClick={() => handleExtend(ad, 7)}
                            style={{ padding: '4px 8px', fontSize: 11 }}
                          >
                            +7d
                          </button>
                          <button
                            type="button"
                            className="cp-btn"
                            title="Delete"
                            onClick={() => handleDelete(ad)}
                            style={{ padding: '4px 8px', color: '#dc2626' }}
                          >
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

      {/* CREATE / EDIT ADVERTISEMENT */}
      {activeTab === 'create' && (
        <div className="cp-card">
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 16px' }}>
            {editingId ? 'Edit Advertisement' : 'Create New Advertisement'}
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
            <div>
              <label className="cp-label">Advertisement Name *</label>
              <input className="cp-input" value={form.advertisementName} onChange={(e) => setForm({ ...form, advertisementName: e.target.value })} placeholder="e.g. Microsoft Hiring Campaign" />
            </div>
            <div>
              <label className="cp-label">Advertisement Title *</label>
              <input className="cp-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Exciting Career Opportunities Await!" />
            </div>
            <div>
              <label className="cp-label">Company Name *</label>
              <input className="cp-input" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="e.g. Microsoft" />
            </div>
            <div>
              <label className="cp-label">Advertisement Type</label>
              <select className="cp-input" value={form.advertisementType} onChange={(e) => setForm({ ...form, advertisementType: e.target.value })}>
                {AD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="cp-label">CTA Button Text</label>
              <input className="cp-input" value={form.ctaText} onChange={(e) => setForm({ ...form, ctaText: e.target.value })} />
            </div>
            <div>
              <label className="cp-label">Destination Application URL *</label>
              <input className="cp-input" value={form.destinationUrl} onChange={(e) => setForm({ ...form, destinationUrl: e.target.value })} placeholder="/jobs or https://..." />
            </div>
            <div>
              <label className="cp-label">External Website URL (Optional)</label>
              <input className="cp-input" value={form.externalUrl} onChange={(e) => setForm({ ...form, externalUrl: e.target.value })} placeholder="https://careers.example.com" />
            </div>
            <div>
              <label className="cp-label">Priority (Higher = Shown First)</label>
              <input type="number" className="cp-input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
            </div>
            <div>
              <label className="cp-label">Start Date</label>
              <input type="date" className="cp-input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div>
              <label className="cp-label">Start Time</label>
              <input type="time" className="cp-input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </div>
            <div>
              <label className="cp-label">Expiry Date</label>
              <input type="date" className="cp-input" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
            </div>
            <div>
              <label className="cp-label">Expiry Time</label>
              <input type="time" className="cp-input" value={form.expiryTime} onChange={(e) => setForm({ ...form, expiryTime: e.target.value })} />
            </div>
            <div>
              <label className="cp-label">Duration (Days)</label>
              <input type="number" min={1} className="cp-input" value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: e.target.value })} />
            </div>
            <div>
              <label className="cp-label">Display Frequency</label>
              <select className="cp-input" value={form.displayFrequency} onChange={(e) => setForm({ ...form, displayFrequency: e.target.value })}>
                {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
            <div>
              <label className="cp-label">Max Display Count</label>
              <input type="number" min={1} className="cp-input" value={form.maxDisplayCount} onChange={(e) => setForm({ ...form, maxDisplayCount: e.target.value })} />
            </div>
            <div>
              <label className="cp-label">Company Logo Upload</label>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => handleImageUpload(e, 'companyLogo')} />
            </div>
            <div>
              <label className="cp-label">Advertisement Banner/Image Upload</label>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => handleImageUpload(e, 'bannerImage')} />
            </div>
          </div>

          <div style={{ marginTop: 14 }}>
            <label className="cp-label">Short Description</label>
            <textarea className="cp-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Supporting description..." />
          </div>

          <div style={{ marginTop: 14 }}>
            <label className="cp-label">Additional Highlights (comma-separated, up to 3)</label>
            <input className="cp-input" value={form.highlightsText} onChange={(e) => setForm({ ...form, highlightsText: e.target.value })} />
          </div>

          <div style={{ marginTop: 14 }}>
            <label className="cp-label">Placements (Select one or more)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 6 }}>
              {AD_PLACEMENTS.map((p) => {
                const checked = form.placements.includes(p);
                return (
                  <label key={p} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setForm((prev) => ({
                          ...prev,
                          placements: checked
                            ? prev.placements.filter((item) => item !== p)
                            : [...prev.placements, p],
                        }))
                      }
                    />
                    {p}
                  </label>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 22 }}>
            <button type="button" className="cp-btn" disabled={saving} onClick={() => handleSaveAd('Draft')}>
              Save as Draft
            </button>
            <button
              type="button"
              className="cp-btn"
              onClick={() => setPreviewAd(buildPayloadFromForm(form.status))}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Eye size={15} /> Preview
            </button>
            <button type="button" className="cp-btn cp-btn-primary" disabled={saving} onClick={() => handleSaveAd('Active')}>
              {saving ? 'Saving...' : 'Publish Now'}
            </button>
            <button type="button" className="cp-btn" disabled={saving} onClick={() => handleSaveAd('Scheduled')}>
              Schedule Advertisement
            </button>
            <button
              type="button"
              className="cp-btn"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM());
                setActiveTab('all');
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ANALYTICS TAB */}
      {activeTab === 'analytics' && (
        <div className="cp-card">
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={18} /> Advertisement Performance Analytics
          </h2>
          <div style={{ overflowX: 'auto' }}>
            <table className="cp-table">
              <thead>
                <tr>
                  <th>Advertisement</th>
                  <th>Company</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Impressions</th>
                  <th>Clicks</th>
                  <th>Unique Clicks</th>
                  <th>CTR</th>
                </tr>
              </thead>
              <tbody>
                {(analytics?.performance || []).map((row) => (
                  <tr key={row.id}>
                    <td style={{ fontWeight: 600 }}>{row.advertisementName}</td>
                    <td>{row.companyName}</td>
                    <td>{row.advertisementType}</td>
                    <td><StatusBadge status={row.status} /></td>
                    <td>{row.impressions.toLocaleString()}</td>
                    <td>{row.clicks.toLocaleString()}</td>
                    <td>{row.uniqueClicks.toLocaleString()}</td>
                    <td style={{ fontWeight: 700, color: '#2563eb' }}>{row.ctr}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SETTINGS TAB */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="cp-card" style={{ maxWidth: 560 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <SettingsIcon size={18} /> Global Advertisement Settings
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={Boolean(settings.enabled)}
                onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })}
              />
              Enable Public Flash Advertisements
            </label>
            <div>
              <label className="cp-label">Timezone</label>
              <input className="cp-input" value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} />
            </div>
            <div>
              <label className="cp-label">Landing Page Popup Delay (ms)</label>
              <input type="number" className="cp-input" value={settings.popupDelayMs} onChange={(e) => setSettings({ ...settings, popupDelayMs: Number(e.target.value) })} />
            </div>
            <div>
              <label className="cp-label">Default Display Frequency</label>
              <select className="cp-input" value={settings.defaultFrequency} onChange={(e) => setSettings({ ...settings, defaultFrequency: e.target.value })}>
                {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
            <div>
              <button type="submit" className="cp-btn cp-btn-primary">Save Settings</button>
            </div>
          </div>
        </form>
      )}

      {/* LIVE PREVIEW MODAL */}
      {previewAd && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(6, 12, 28, 0.84)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', gap: 8, background: '#0f172a', padding: '6px 10px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.16)' }}>
            {[
              { id: 'desktop', icon: Monitor, label: 'Desktop' },
              { id: 'tablet', icon: Tablet, label: 'Tablet' },
              { id: 'mobile', icon: Smartphone, label: 'Mobile' },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setPreviewViewport(v.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600,
                  background: previewViewport === v.id ? '#2563eb' : 'transparent',
                  color: '#fff',
                }}
              >
                <v.icon size={14} /> {v.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPreviewAd(null)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '6px 12px',
                borderRadius: 999,
                border: 'none',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                background: 'rgba(255,255,255,0.12)',
                color: '#fff',
              }}
            >
              <X size={14} /> Close Preview
            </button>
          </div>

          <FlashAdCard
            ad={previewAd}
            viewportMode={previewViewport}
            isPreview
            onClose={() => setPreviewAd(null)}
            onCtaClick={() => showToast(`Preview CTA clicked → ${previewAd.destinationUrl || '/jobs'}`)}
          />
        </div>
      )}
    </div>
  );
}
