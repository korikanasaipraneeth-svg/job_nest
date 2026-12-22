import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  LifeBuoy,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

const TABS = [
  'Subscription & Overview',
  'Payment Methods',
  'Payment Gateway',
  'Billing History & Refunds',
  'Billing Information',
  'Support & Notifications',
];

export default function CompanySettings() {
  const { company, user, logout, apiFetch } = useCompanyAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('Subscription & Overview');
  const [billing, setBilling] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Forms
  const [pmForm, setPmForm] = useState({ provider: 'Razorpay', type: 'Card', brand: 'Visa', last4: '', expiryMonth: '12', expiryYear: '2028', upiId: '' });
  const [gwForm, setGwForm] = useState({ provider: 'Razorpay', environment: 'test', enabled: false, publicKey: '', secretKey: '', webhookSecret: '' });
  const [detailsForm, setDetailsForm] = useState({});
  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'Billing Issue', priority: 'Medium', description: '' });
  const [refundForm, setRefundForm] = useState({ transactionId: '', amount: '', reason: '' });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, tRes] = await Promise.all([
        apiFetch('/api/company/billing'),
        apiFetch('/api/company/support/tickets').catch(() => ({ tickets: [] })),
      ]);
      setBilling(bRes);
      setTickets(tRes.tickets || []);
      if (bRes.gatewayConfig) {
        setGwForm((prev) => ({
          ...prev,
          provider: bRes.gatewayConfig.provider || 'Razorpay',
          environment: bRes.gatewayConfig.environment || 'test',
          enabled: Boolean(bRes.gatewayConfig.enabled),
          publicKey: bRes.gatewayConfig.publicKey || '',
        }));
      }
      if (bRes.billingDetails) setDetailsForm(bRes.billingDetails);
    } catch (e) {
      showToast(e?.message || 'Failed to load billing settings', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const addPaymentMethod = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/company/billing/payment-methods', { method: 'POST', body: JSON.stringify(pmForm) });
      showToast('Payment method added.');
      setPmForm({ provider: 'Razorpay', type: 'Card', brand: 'Visa', last4: '', expiryMonth: '12', expiryYear: '2028', upiId: '' });
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Failed to add payment method', 'error');
    }
  };

  const setDefaultPM = async (id) => {
    await apiFetch(`/api/company/billing/payment-methods/${id}/default`, { method: 'POST' });
    showToast('Default payment method updated.');
    loadAll();
  };

  const removePM = async (id) => {
    if (!window.confirm('Remove this payment method?')) return;
    await apiFetch(`/api/company/billing/payment-methods/${id}`, { method: 'DELETE' });
    showToast('Payment method removed.');
    loadAll();
  };

  const saveGateway = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/company/billing/gateway/config', { method: 'POST', body: JSON.stringify(gwForm) });
      showToast('Gateway configuration saved.');
      setGwForm((p) => ({ ...p, secretKey: '', webhookSecret: '' }));
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Failed to save gateway config', 'error');
    }
  };

  const testGateway = async () => {
    try {
      await apiFetch('/api/company/billing/gateway/test', { method: 'POST' });
      showToast('Gateway connection verified.');
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Gateway verification failed', 'error');
    }
  };

  const saveBillingDetails = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/company/billing/details', { method: 'PUT', body: JSON.stringify(detailsForm) });
      showToast('Billing information saved.');
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Failed to save billing details', 'error');
    }
  };

  const submitTicket = async (e) => {
    e.preventDefault();
    if (!ticketForm.subject || !ticketForm.description) return;
    try {
      await apiFetch('/api/company/support/tickets', { method: 'POST', body: JSON.stringify(ticketForm) });
      showToast('Support ticket raised.');
      setTicketForm({ subject: '', category: 'Billing Issue', priority: 'Medium', description: '' });
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Failed to raise ticket', 'error');
    }
  };

  const submitRefund = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/company/billing/refunds', { method: 'POST', body: JSON.stringify(refundForm) });
      showToast('Refund request submitted.');
      setRefundForm({ transactionId: '', amount: '', reason: '' });
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Refund request failed', 'error');
    }
  };

  const sub = billing?.subscription || { plan: 'Starter', status: 'Active', billingCycle: 'Monthly', price: 0, jobLimit: 5, jobsUsed: 0 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 90,
            padding: '12px 18px',
            borderRadius: 10,
            background: toast.type === 'error' ? 'var(--cp-error)' : 'var(--cp-text)',
            color: '#fff',
            fontSize: 13.5,
            fontWeight: 600,
            boxShadow: 'var(--cp-shadow-md)',
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Billing &amp; Settings</h1>
          <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Manage subscription plans, payment methods, gateway configuration, invoices, and support.
          </p>
        </div>
        <button
          type="button"
          className="cp-btn cp-btn-danger"
          onClick={() => {
            logout();
            navigate('/company/login', { replace: true });
          }}
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      {/* Overview KPI Cards */}
      <div className="cp-grid-4">
        <div className="cp-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Current Subscription</div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{sub.plan}</div>
        </div>
        <div className="cp-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Active Job Usage</div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{sub.jobsUsed} / {sub.jobLimit}</div>
        </div>
        <div className="cp-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Total Transactions</div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{billing?.transactions?.length || 0}</div>
        </div>
        <div className="cp-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Open Support Tickets</div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{tickets.filter((t) => t.status === 'Open').length}</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--cp-border)', paddingBottom: 8, overflowX: 'auto' }}>
        {TABS.map((t) => (
          <button key={t} type="button" className={`cp-btn cp-btn-sm ${tab === t ? 'cp-btn-primary' : 'cp-btn-secondary'}`} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="cp-card" style={{ padding: 32, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading billing settings...</div>
      ) : (
        <>
          {/* TAB 1: SUBSCRIPTION */}
          {tab === 'Subscription & Overview' && (
            <div className="cp-grid-2">
              <div className="cp-card">
                <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Award size={18} color="var(--cp-primary)" /> Current Subscription
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }}>
                  <div><strong>Company:</strong> {company?.name}</div>
                  <div><strong>Account Owner:</strong> {user?.name || user?.fullName} ({user?.email})</div>
                  <div><strong>Plan:</strong> {sub.plan} <span className="cp-badge cp-badge-success">{sub.status}</span></div>
                  <div><strong>Billing Cycle:</strong> {sub.billingCycle}</div>
                  <div><strong>Next Renewal:</strong> {sub.nextBillingDate || 'N/A (Free / Starter)'}</div>
                </div>
              </div>
              <div className="cp-card">
                <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={18} color="var(--cp-success)" /> Gateway Status
                </h2>
                <div style={{ fontSize: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div><strong>Provider:</strong> {billing?.gatewayConfig?.provider}</div>
                  <div><strong>Environment:</strong> <span className="cp-badge cp-badge-info">{billing?.gatewayConfig?.environment}</span></div>
                  <div><strong>Connection:</strong> {billing?.gatewayConfig?.connectionStatus}</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PAYMENT METHODS */}
          {tab === 'Payment Methods' && (
            <div className="cp-grid-2">
              <div className="cp-card">
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Add Tokenized Payment Method</h3>
                <form onSubmit={addPaymentMethod} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="cp-grid-2">
                    <div>
                      <label className="cp-label">Method Type</label>
                      <select className="cp-select" value={pmForm.type} onChange={(e) => setPmForm({ ...pmForm, type: e.target.value })}>
                        <option value="Card">Credit / Debit Card</option>
                        <option value="UPI">UPI</option>
                        <option value="NetBanking">Net Banking</option>
                      </select>
                    </div>
                    <div>
                      <label className="cp-label">Provider</label>
                      <select className="cp-select" value={pmForm.provider} onChange={(e) => setPmForm({ ...pmForm, provider: e.target.value })}>
                        <option value="Razorpay">Razorpay</option>
                        <option value="Stripe">Stripe</option>
                      </select>
                    </div>
                  </div>
                  {pmForm.type === 'UPI' ? (
                    <div><label className="cp-label">UPI ID *</label><input className="cp-input" placeholder="company@okicici" value={pmForm.upiId} onChange={(e) => setPmForm({ ...pmForm, upiId: e.target.value })} /></div>
                  ) : (
                    <div className="cp-grid-3">
                      <div><label className="cp-label">Card Brand</label><input className="cp-input" value={pmForm.brand} onChange={(e) => setPmForm({ ...pmForm, brand: e.target.value })} /></div>
                      <div><label className="cp-label">Last 4 Digits *</label><input maxLength={4} className="cp-input" placeholder="4242" value={pmForm.last4} onChange={(e) => setPmForm({ ...pmForm, last4: e.target.value })} /></div>
                      <div><label className="cp-label">Expiry (MM/YYYY)</label><input className="cp-input" value={`${pmForm.expiryMonth}/${pmForm.expiryYear}`} onChange={(e) => { const [m, y] = e.target.value.split('/'); setPmForm({ ...pmForm, expiryMonth: m || '', expiryYear: y || '' }); }} /></div>
                    </div>
                  )}
                  <button type="submit" className="cp-btn cp-btn-primary btn-sm"><Plus size={14} /> Save Payment Method</button>
                </form>
              </div>

              <div className="cp-card">
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Saved Payment Methods</h3>
                {(billing?.paymentMethods || []).length === 0 ? (
                  <p style={{ color: 'var(--cp-text-muted)', fontSize: 13.5 }}>No payment methods saved yet.</p>
                ) : (
                  billing.paymentMethods.map((m) => (
                    <div key={m.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{m.label} {m.isDefault && <span className="cp-badge cp-badge-success">Default</span>}</div>
                        <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{m.provider} • {m.type}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {!m.isDefault && <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setDefaultPM(m.id)}>Set Default</button>}
                        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" style={{ color: 'var(--cp-error)' }} onClick={() => removePM(m.id)}><Trash2 size={13} /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: PAYMENT GATEWAY */}
          {tab === 'Payment Gateway' && (
            <div className="cp-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Payment Gateway Configuration</h3>
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={testGateway}><RefreshCw size={14} /> Test Connection</button>
              </div>
              <form onSubmit={saveGateway} className="cp-grid-2">
                <div>
                  <label className="cp-label">Provider</label>
                  <select className="cp-select" value={gwForm.provider} onChange={(e) => setGwForm({ ...gwForm, provider: e.target.value })}>
                    <option value="Razorpay">Razorpay</option>
                    <option value="Stripe">Stripe</option>
                  </select>
                </div>
                <div>
                  <label className="cp-label">Environment</label>
                  <select className="cp-select" value={gwForm.environment} onChange={(e) => setGwForm({ ...gwForm, environment: e.target.value })}>
                    <option value="test">Sandbox / Test Mode</option>
                    <option value="live">Live / Production Mode</option>
                  </select>
                </div>
                <div><label className="cp-label">Public Key / Key ID</label><input className="cp-input" value={gwForm.publicKey} onChange={(e) => setGwForm({ ...gwForm, publicKey: e.target.value })} /></div>
                <div><label className="cp-label">Secret Key {billing?.gatewayConfig?.hasSecret && '(Configured)'}</label><input type="password" className="cp-input" placeholder="••••••••" value={gwForm.secretKey} onChange={(e) => setGwForm({ ...gwForm, secretKey: e.target.value })} /></div>
                <div><label className="cp-label">Webhook Signing Secret</label><input type="password" className="cp-input" placeholder="••••••••" value={gwForm.webhookSecret} onChange={(e) => setGwForm({ ...gwForm, webhookSecret: e.target.value })} /></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 24 }}>
                  <input type="checkbox" id="gwEn" checked={gwForm.enabled} onChange={(e) => setGwForm({ ...gwForm, enabled: e.target.checked })} />
                  <label htmlFor="gwEn" style={{ fontSize: 13.5, fontWeight: 600 }}>Enable Payment Gateway</label>
                </div>
                <div style={{ gridColumn: '1 / -1' }}><button type="submit" className="cp-btn cp-btn-primary">Save Configuration</button></div>
              </form>
            </div>
          )}

          {/* TAB 4: BILLING HISTORY & REFUNDS */}
          {tab === 'Billing History & Refunds' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="cp-card">
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Billing History &amp; Invoices</h3>
                <div className="cp-table-wrap">
                  <table className="cp-table">
                    <thead>
                      <tr><th>Invoice</th><th>Transaction ID</th><th>Plan</th><th>Amount</th><th>Tax</th><th>Total</th><th>Status</th><th>Date</th></tr>
                    </thead>
                    <tbody>
                      {(billing?.transactions || []).length === 0 ? (
                        <tr><td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--cp-text-muted)' }}>No transactions recorded yet.</td></tr>
                      ) : (
                        billing.transactions.map((t) => (
                          <tr key={t.id}>
                            <td style={{ fontWeight: 700 }}>{t.invoiceNumber}</td>
                            <td>{t.id}</td>
                            <td>{t.plan}</td>
                            <td>{t.currency} {t.amount}</td>
                            <td>{t.currency} {t.tax}</td>
                            <td><strong>{t.currency} {t.totalAmount}</strong></td>
                            <td><span className="cp-badge cp-badge-info">{t.status}</span></td>
                            <td>{new Date(t.createdAt).toLocaleDateString()}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="cp-card">
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Request Refund</h3>
                <form onSubmit={submitRefund} className="cp-grid-4" style={{ alignItems: 'end' }}>
                  <div><label className="cp-label">Transaction ID</label><input className="cp-input" value={refundForm.transactionId} onChange={(e) => setRefundForm({ ...refundForm, transactionId: e.target.value })} /></div>
                  <div><label className="cp-label">Amount</label><input type="number" className="cp-input" value={refundForm.amount} onChange={(e) => setRefundForm({ ...refundForm, amount: e.target.value })} /></div>
                  <div><label className="cp-label">Reason</label><input className="cp-input" value={refundForm.reason} onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })} /></div>
                  <button type="submit" className="cp-btn cp-btn-secondary">Submit Refund</button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 5: BILLING INFORMATION */}
          {tab === 'Billing Information' && (
            <div className="cp-card">
              <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>Billing Details</h3>
              <form onSubmit={saveBillingDetails} className="cp-grid-3">
                <div><label className="cp-label">Company Name</label><input className="cp-input" value={detailsForm.companyName || ''} onChange={(e) => setDetailsForm({ ...detailsForm, companyName: e.target.value })} /></div>
                <div><label className="cp-label">Contact Person</label><input className="cp-input" value={detailsForm.contactPerson || ''} onChange={(e) => setDetailsForm({ ...detailsForm, contactPerson: e.target.value })} /></div>
                <div><label className="cp-label">Billing Email</label><input type="email" className="cp-input" value={detailsForm.billingEmail || ''} onChange={(e) => setDetailsForm({ ...detailsForm, billingEmail: e.target.value })} /></div>
                <div><label className="cp-label">Phone</label><input className="cp-input" value={detailsForm.phone || ''} onChange={(e) => setDetailsForm({ ...detailsForm, phone: e.target.value })} /></div>
                <div><label className="cp-label">GSTIN / Tax ID</label><input className="cp-input" value={detailsForm.gstin || ''} onChange={(e) => setDetailsForm({ ...detailsForm, gstin: e.target.value })} /></div>
                <div><label className="cp-label">Country</label><input className="cp-input" value={detailsForm.country || ''} onChange={(e) => setDetailsForm({ ...detailsForm, country: e.target.value })} /></div>
                <div style={{ gridColumn: '1 / -1' }}><label className="cp-label">Registered Address</label><input className="cp-input" value={detailsForm.address || ''} onChange={(e) => setDetailsForm({ ...detailsForm, address: e.target.value })} /></div>
                <div style={{ gridColumn: '1 / -1' }}><button type="submit" className="cp-btn cp-btn-primary">Save Billing Information</button></div>
              </form>
            </div>
          )}

          {/* TAB 6: SUPPORT & NOTIFICATIONS */}
          {tab === 'Support & Notifications' && (
            <div className="cp-grid-2">
              <div className="cp-card">
                <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>Raise Support Ticket</h3>
                <form onSubmit={submitTicket} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div><label className="cp-label">Subject *</label><input className="cp-input" value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} /></div>
                  <div className="cp-grid-2">
                    <div>
                      <label className="cp-label">Category</label>
                      <select className="cp-select" value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}>
                        {['Billing Issue', 'Payment Failure', 'Subscription Issue', 'Invoice Request', 'Refund Request', 'Other'].map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="cp-label">Priority</label>
                      <select className="cp-select" value={ticketForm.priority} onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}>
                        {['Low', 'Medium', 'High', 'Urgent'].map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>
                  <div><label className="cp-label">Description *</label><textarea className="cp-textarea" rows={3} value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} /></div>
                  <button type="submit" className="cp-btn cp-btn-primary">Raise Support Ticket</button>
                </form>
              </div>
              <div className="cp-card">
                <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>Support Ticket History ({tickets.length})</h3>
                {tickets.length === 0 ? (
                  <p style={{ color: 'var(--cp-text-muted)', fontSize: 13.5 }}>No support tickets raised yet.</p>
                ) : (
                  tickets.map((t) => (
                    <div key={t.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, fontSize: 13 }}>
                      <div style={{ fontWeight: 700 }}>{t.subject} <span className="cp-badge cp-badge-info">{t.status}</span></div>
                      <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginTop: 2 }}>{t.id} • {t.category || 'General'} • {t.priority || 'Medium'}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
