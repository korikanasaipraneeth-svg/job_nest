import { useEffect, useState, useCallback } from 'react';
import {
  CreditCard,
  Building2,
  TrendingUp,
  Layers,
  Receipt,
  Ticket,
  Settings,
  History,
  RefreshCw,
  Edit3,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

const TABS = [
  { id: 'overview', label: 'Overview', icon: TrendingUp },
  { id: 'plans', label: 'Subscription Plans', icon: Layers },
  { id: 'subscriptions', label: 'Company Subscriptions', icon: Building2 },
  { id: 'payments', label: 'Payments & Invoices', icon: Receipt },
  { id: 'coupons', label: 'Coupons & Discounts', icon: Ticket },
  { id: 'settings', label: 'Finance Settings', icon: Settings },
  { id: 'audit', label: 'Audit History', icon: History },
];

export default function SuperAdminFinance() {
  const { apiFetch } = useSuperAdminAuth();

  const [tab, setTab] = useState('overview');
  const [data, setData] = useState({
    plans: [],
    subscriptions: [],
    transactions: [],
    invoices: [],
    coupons: [],
    settings: {},
    kpis: {},
    auditLogs: [],
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [subSearch, setSubSearch] = useState('');
  const [subPlanFilter, setSubPlanFilter] = useState('All');

  // Modals
  const [editPlan, setEditPlan] = useState(null);
  const [planForm, setPlanForm] = useState({ monthlyPrice: 0, jobLimit: 0, teamLimit: 0, storageGb: 0 });
  const [subModal, setSubModal] = useState(null);
  const [subForm, setSubForm] = useState({ planName: 'Free / Starter', status: 'Active', reason: '' });

  const [couponForm, setCouponForm] = useState({ code: '', name: '', discountType: 'percentage', discountValue: 20, usageLimit: 100 });
  const [settingsForm, setSettingsForm] = useState({});

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadFinance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/super-admin/finance');
      setData(res);
      setSettingsForm(res.settings || {});
    } catch (err) {
      showToast(err.message || 'Failed to load finance data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  const handleSavePlan = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/super-admin/finance/plans/${editPlan.id}`, {
        method: 'PATCH',
        body: JSON.stringify(planForm),
      });
      showToast('Subscription plan updated.');
      setEditPlan(null);
      loadFinance();
    } catch (err) {
      showToast(err.message || 'Plan update failed.', 'error');
    }
  };

  const handleUpdateSubscription = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/super-admin/finance/subscriptions/${subModal.companyId}`, {
        method: 'POST',
        body: JSON.stringify(subForm),
      });
      showToast(`Updated subscription for ${subModal.companyName}.`);
      setSubModal(null);
      loadFinance();
    } catch (err) {
      showToast(err.message || 'Subscription update failed.', 'error');
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/super-admin/finance/coupons', {
        method: 'POST',
        body: JSON.stringify(couponForm),
      });
      setCouponForm({ code: '', name: '', discountType: 'percentage', discountValue: 20, usageLimit: 100 });
      showToast('Coupon created.');
      loadFinance();
    } catch (err) {
      showToast(err.message || 'Failed to create coupon.', 'error');
    }
  };

  const handleToggleCoupon = async (id) => {
    try {
      await apiFetch(`/api/super-admin/finance/coupons/${id}/status`, { method: 'POST' });
      showToast('Coupon status updated.');
      loadFinance();
    } catch (err) {
      showToast(err.message || 'Failed to update coupon.', 'error');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/super-admin/finance/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      showToast('Finance settings saved.');
      loadFinance();
    } catch (err) {
      showToast(err.message || 'Failed to save settings.', 'error');
    }
  };

  const kpis = data.kpis || {};
  const kpiCards = [
    { label: 'Total Companies', value: kpis.totalCompanies ?? 0 },
    { label: 'Active Subscriptions', value: kpis.activeSubscriptions ?? 0 },
    { label: 'Free Plan', value: kpis.freeCompanies ?? 0 },
    { label: 'Paid Subscriptions', value: kpis.paidSubscriptions ?? 0 },
    { label: 'MRR', value: `₹${(kpis.mrr ?? 0).toLocaleString('en-IN')}` },
    { label: 'ARR', value: `₹${(kpis.arr ?? 0).toLocaleString('en-IN')}` },
    { label: 'Collected Revenue', value: `₹${(kpis.collectedRevenue ?? 0).toLocaleString('en-IN')}` },
    { label: 'Pending Payments', value: kpis.pendingPayments ?? 0 },
  ];

  const filteredSubs = (data.subscriptions || []).filter((s) => {
    const q = subSearch.trim().toLowerCase();
    if (q && !s.companyName.toLowerCase().includes(q) && !s.companyId.toLowerCase().includes(q)) return false;
    if (subPlanFilter !== 'All' && s.planName !== subPlanFilter) return false;
    return true;
  });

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
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Subscription & Finance</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Manage SaaS plans, company subscriptions, GST, coupons, and financial audit logs.
          </p>
        </div>
        <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={loadFinance} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="cp-card" style={{ padding: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`cp-btn cp-btn-sm ${tab === t.id ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
              onClick={() => setTab(t.id)}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
            {kpiCards.map((k) => (
              <div key={k.label} className="cp-card" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 500 }}>{k.label}</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--cp-primary)', marginTop: 4 }}>{k.value}</div>
              </div>
            ))}
          </div>
          <div className="cp-grid-3">
            {(data.plans || []).map((p) => (
              <div key={p.name} className="cp-card">
                <h3 style={{ fontWeight: 700, margin: 0 }}>{p.name}</h3>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--cp-primary)', margin: '6px 0' }}>{p.price}</div>
                <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>Active Companies: {p.activeCompanies}</div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginTop: 6 }}>
                  Jobs: {p.jobLimit} • Team: {p.teamLimit} • Storage: {p.storageGb}GB
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Plans */}
      {tab === 'plans' && (
        <div className="cp-grid-3">
          {(data.plans || []).map((p) => (
            <div key={p.id || p.name} className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontWeight: 700, margin: 0 }}>{p.name}</h3>
                <span className={`cp-badge ${p.active !== false ? 'cp-badge-success' : 'cp-badge-error'}`}>{p.active !== false ? 'Active' : 'Inactive'}</span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--cp-primary)' }}>{p.price}</div>
              <div style={{ fontSize: 13 }}><strong>Job Limit:</strong> {p.jobLimit}</div>
              <div style={{ fontSize: 13 }}><strong>Team Members:</strong> {p.teamLimit}</div>
              <div style={{ fontSize: 13 }}><strong>Storage:</strong> {p.storageGb} GB</div>
              <div style={{ fontSize: 13 }}><strong>Active Companies:</strong> {p.activeCompanies}</div>
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                style={{ marginTop: 8 }}
                onClick={() => {
                  setEditPlan(p);
                  setPlanForm({ monthlyPrice: p.monthlyPrice, jobLimit: p.jobLimit, teamLimit: p.teamLimit, storageGb: p.storageGb });
                }}
              >
                <Edit3 size={14} /> Configure Plan
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Company Subscriptions */}
      {tab === 'subscriptions' && (
        <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: 14, borderBottom: '1px solid var(--cp-border)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--cp-text-muted)' }} />
              <input className="cp-input" style={{ paddingLeft: 30, width: '100%' }} placeholder="Search company..." value={subSearch} onChange={(e) => setSubSearch(e.target.value)} />
            </div>
            <select className="cp-input" style={{ width: 'auto' }} value={subPlanFilter} onChange={(e) => setSubPlanFilter(e.target.value)}>
              <option value="All">All Plans</option>
              {(data.plans || []).map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
            </select>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--cp-border)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 14px' }}>Company</th>
                  <th style={{ padding: '12px 14px' }}>Plan</th>
                  <th style={{ padding: '12px 14px' }}>Cycle</th>
                  <th style={{ padding: '12px 14px' }}>Amount</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubs.map((s) => (
                  <tr key={s.id} style={{ borderBottom: '1px solid var(--cp-border)' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 600 }}>{s.companyName}</td>
                    <td style={{ padding: '12px 14px' }}><span className="cp-badge cp-badge-primary">{s.planName}</span></td>
                    <td style={{ padding: '12px 14px' }}>{s.billingCycle}</td>
                    <td style={{ padding: '12px 14px' }}>₹{(s.amount || 0).toLocaleString('en-IN')}</td>
                    <td style={{ padding: '12px 14px' }}><span className={`cp-badge ${s.status === 'Active' ? 'cp-badge-success' : 'cp-badge-error'}`}>{s.status}</span></td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <button
                        type="button"
                        className="cp-btn cp-btn-secondary cp-btn-sm"
                        onClick={() => {
                          setSubModal(s);
                          setSubForm({ planName: s.planName, status: s.status, reason: '' });
                        }}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payments & Invoices */}
      {tab === 'payments' && (
        <div className="cp-card" style={{ padding: 24, textAlign: 'center', fontSize: 13, color: 'var(--cp-text-muted)' }}>
          <CreditCard size={24} style={{ marginBottom: 8 }} />
          <div style={{ fontWeight: 600, color: 'var(--cp-text)' }}>Payment Gateway & Invoice Ledger</div>
          <div>{(data.transactions || []).length === 0 ? 'No payment transactions recorded yet. Connect Razorpay/Stripe webhooks to record live transactions.' : `${data.transactions.length} transactions recorded.`}</div>
        </div>
      )}

      {/* Coupons */}
      {tab === 'coupons' && (
        <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <form onSubmit={handleCreateCoupon} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="cp-input" placeholder="Code (e.g. LAUNCH20)" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} required />
            <input className="cp-input" placeholder="Coupon Name" value={couponForm.name} onChange={(e) => setCouponForm({ ...couponForm, name: e.target.value })} required />
            <input type="number" className="cp-input" style={{ width: 110 }} placeholder="Value" value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })} required />
            <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm"><Plus size={14} /> Create Coupon</button>
          </form>
          {(data.coupons || []).length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No coupons created yet.</div>
          ) : (
            data.coupons.map((c) => (
              <div key={c.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div><strong>{c.code}</strong> — {c.name} ({c.discountValue}%)</div>
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleToggleCoupon(c.id)}>
                  {c.active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Settings */}
      {tab === 'settings' && (
        <form className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 500 }} onSubmit={handleSaveSettings}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>GST & Billing Configuration</h3>
          <label className="cp-label">Default Currency</label>
          <input className="cp-input" value={settingsForm.currency || 'INR'} onChange={(e) => setSettingsForm({ ...settingsForm, currency: e.target.value })} />
          <label className="cp-label">GST Rate (%)</label>
          <input type="number" className="cp-input" value={settingsForm.gstRate ?? 18} onChange={(e) => setSettingsForm({ ...settingsForm, gstRate: Number(e.target.value) })} />
          <label className="cp-label">Grace Period (Days)</label>
          <input type="number" className="cp-input" value={settingsForm.gracePeriodDays ?? 7} onChange={(e) => setSettingsForm({ ...settingsForm, gracePeriodDays: Number(e.target.value) })} />
          <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm">Save Finance Settings</button>
        </form>
      )}

      {/* Audit History */}
      {tab === 'audit' && (
        <div className="cp-card">
          <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>Financial Audit History</h3>
          {(data.auditLogs || []).length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No financial audit events recorded yet.</div>
          ) : (
            data.auditLogs.map((l) => (
              <div key={l.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--cp-border)', fontSize: 12 }}>
                <div style={{ fontWeight: 600 }}>{l.action}</div>
                <div style={{ color: 'var(--cp-text-muted)' }}>{l.details}</div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Edit Plan Modal */}
      {editPlan && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form className="cp-card" style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 10 }} onSubmit={handleSavePlan}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Configure {editPlan.name}</h3>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setEditPlan(null)}><X size={16} /></button>
            </div>
            <label className="cp-label">Monthly Price (₹)</label>
            <input type="number" className="cp-input" value={planForm.monthlyPrice} onChange={(e) => setPlanForm({ ...planForm, monthlyPrice: Number(e.target.value) })} />
            <label className="cp-label">Job Posting Limit</label>
            <input type="number" className="cp-input" value={planForm.jobLimit} onChange={(e) => setPlanForm({ ...planForm, jobLimit: Number(e.target.value) })} />
            <label className="cp-label">Team Member Limit</label>
            <input type="number" className="cp-input" value={planForm.teamLimit} onChange={(e) => setPlanForm({ ...planForm, teamLimit: Number(e.target.value) })} />
            <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm">Save Plan</button>
          </form>
        </div>
      )}

      {/* Manage Subscription Modal */}
      {subModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form className="cp-card" style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 10 }} onSubmit={handleUpdateSubscription}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Manage {subModal.companyName}</h3>
            <select className="cp-select" value={subForm.planName} onChange={(e) => setSubForm({ ...subForm, planName: e.target.value })}>
              {(data.plans || []).map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
            </select>
            <select className="cp-select" value={subForm.status} onChange={(e) => setSubForm({ ...subForm, status: e.target.value })}>
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Expired">Expired</option>
            </select>
            <input className="cp-input" placeholder="Reason for change..." value={subForm.reason} onChange={(e) => setSubForm({ ...subForm, reason: e.target.value })} required />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setSubModal(null)}>Cancel</button>
              <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm">Update Subscription</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
