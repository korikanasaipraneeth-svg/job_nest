import { useEffect, useState, useCallback } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';
import { Plus, Play, Pause, Trash2, Eye, MousePointerClick } from 'lucide-react';

const INITIAL_FORM = {
  title: '',
  subtitle: '',
  advertiser: '',
  highlightText: '',
  detailLeft: '',
  detailRight: '',
  ctaText: 'Register Now',
  ctaUrl: '/candidate/jobs',
  deadlineText: '',
  placement: 'Popup',
};

export default function SuperAdminAds() {
  const { apiFetch } = useSuperAdminAuth();
  const [ads, setAds] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const loadAds = useCallback(() => {
    apiFetch('/api/super-admin/advertisements').then((d) => setAds(d.advertisements || []));
  }, [apiFetch]);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.advertiser.trim()) return;
    setSaving(true);
    try {
      await apiFetch('/api/super-admin/advertisements', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm(INITIAL_FORM);
      setShowForm(false);
      loadAds();
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (ad) => {
    const nextStatus = ad.status === 'Active' ? 'Paused' : 'Active';
    try {
      await apiFetch(`/api/super-admin/advertisements/${ad.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      loadAds();
    } catch (err) {
      window.alert(err?.message || 'Failed to update advertisement status.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this advertisement? This action cannot be undone.')) return;
    try {
      await apiFetch(`/api/super-admin/advertisements/${id}`, { method: 'DELETE' });
      loadAds();
    } catch (err) {
      window.alert(err?.message || 'Failed to delete advertisement.');
    }
  };

  return (
    <div className="cp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Advertisement &amp; Popup Ad Management</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>
            Create and control live popup advertisements shown to candidates.
          </p>
        </div>
        <button
          type="button"
          className="cp-btn cp-btn-primary"
          onClick={() => setShowForm((prev) => !prev)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Plus size={16} /> {showForm ? 'Cancel' : 'Create Popup Ad'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          style={{
            padding: 16,
            border: '1px solid var(--cp-border)',
            borderRadius: 10,
            marginBottom: 20,
            background: '#f8fafc',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
          }}
        >
          <div>
            <label className="cp-label">Headline Title *</label>
            <input
              className="cp-input"
              required
              placeholder="e.g. NATIONAL INNOVATION CHALLENGE 2.0"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div>
            <label className="cp-label">Advertiser / Sponsor *</label>
            <input
              className="cp-input"
              required
              placeholder="e.g. Innomax × JobNest"
              value={form.advertiser}
              onChange={(e) => setForm({ ...form, advertiser: e.target.value })}
            />
          </div>
          <div>
            <label className="cp-label">Subtitle</label>
            <input
              className="cp-input"
              placeholder="e.g. Innovate for a Better Tomorrow"
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
            />
          </div>
          <div>
            <label className="cp-label">Highlight / Prize Text</label>
            <input
              className="cp-input"
              placeholder="e.g. ₹ 10,00,000 TOTAL CASH PRIZES"
              value={form.highlightText}
              onChange={(e) => setForm({ ...form, highlightText: e.target.value })}
            />
          </div>
          <div>
            <label className="cp-label">Left Detail</label>
            <input
              className="cp-input"
              placeholder="e.g. 3rd & 4th Year Engineering Students"
              value={form.detailLeft}
              onChange={(e) => setForm({ ...form, detailLeft: e.target.value })}
            />
          </div>
          <div>
            <label className="cp-label">Right Detail</label>
            <input
              className="cp-input"
              placeholder="e.g. Team of 3–5 Students + 1 Faculty Mentor"
              value={form.detailRight}
              onChange={(e) => setForm({ ...form, detailRight: e.target.value })}
            />
          </div>
          <div>
            <label className="cp-label">CTA Button Text</label>
            <input
              className="cp-input"
              value={form.ctaText}
              onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
            />
          </div>
          <div>
            <label className="cp-label">CTA URL</label>
            <input
              className="cp-input"
              value={form.ctaUrl}
              onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })}
            />
          </div>
          <div>
            <label className="cp-label">Deadline / Footer Note</label>
            <input
              className="cp-input"
              placeholder="e.g. Submission Deadline: 20th Dec 2026, 11:00 PM"
              value={form.deadlineText}
              onChange={(e) => setForm({ ...form, deadlineText: e.target.value })}
            />
          </div>
          <div>
            <label className="cp-label">Placement</label>
            <select
              className="cp-input"
              value={form.placement}
              onChange={(e) => setForm({ ...form, placement: e.target.value })}
            >
              <option value="Popup">Popup</option>
              <option value="Homepage">Homepage</option>
              <option value="All">All</option>
            </select>
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="cp-btn cp-btn-primary" disabled={saving}>
              {saving ? 'Publishing...' : 'Publish Popup Ad'}
            </button>
          </div>
        </form>
      )}

      {ads.length === 0 ? (
        <p style={{ color: 'var(--cp-text-muted)', fontSize: 14 }}>No advertisements configured yet.</p>
      ) : (
        ads.map((a) => (
          <div
            key={a.id}
            style={{
              padding: 14,
              border: '1px solid var(--cp-border)',
              borderRadius: 10,
              marginBottom: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{a.title}</div>
              <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 2 }}>
                {a.advertiser} • Placement: <strong>{a.placement}</strong>
                {a.highlightText ? ` • ${a.highlightText}` : ''}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--cp-text-muted)' }}>
                <Eye size={14} /> {a.impressions || 0}
              </span>
              <span style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--cp-text-muted)' }}>
                <MousePointerClick size={14} /> {a.clicks || 0}
              </span>
              <span className={`cp-badge ${a.status === 'Active' ? 'cp-badge-success' : 'cp-badge-warning'}`}>
                {a.status}
              </span>
              <button
                type="button"
                className="cp-btn"
                onClick={() => toggleStatus(a)}
                title={a.status === 'Active' ? 'Pause Ad' : 'Activate Ad'}
                style={{ padding: '6px 10px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                {a.status === 'Active' ? <Pause size={14} /> : <Play size={14} />}
                {a.status === 'Active' ? 'Pause' : 'Run'}
              </button>
              <button
                type="button"
                className="cp-btn"
                onClick={() => handleDelete(a.id)}
                title="Delete Ad"
                style={{ padding: '6px 10px', color: '#dc2626' }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
