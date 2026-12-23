import { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Clock,
  FileWarning,
  Ban,
  XCircle,
  Search,
  Download,
  RefreshCw,
  Filter,
  Eye,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  X,
  FileText,
  Briefcase,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

const VERIFY_BADGE = {
  Approved: 'cp-badge-success',
  Verified: 'cp-badge-success',
  'Pending Review': 'cp-badge-warning',
  'Under Review': 'cp-badge-primary',
  'Documents Pending': 'cp-badge-warning',
  'Re-verification Required': 'cp-badge-warning',
  Suspended: 'cp-badge-error',
  Rejected: 'cp-badge-error',
};

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function SuperAdminCompanies() {
  const { apiFetch, token } = useSuperAdminAuth();

  const [companies, setCompanies] = useState([]);
  const [kpis, setKpis] = useState(null);
  const [industries, setIndustries] = useState([]);
  const [locations, setLocations] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  // Filters & Pagination
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('All');
  const [industry, setIndustry] = useState('All');
  const [location, setLocation] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Profile Drawer
  const [drawerCompany, setDrawerCompany] = useState(null);
  const [drawerData, setDrawerData] = useState(null);
  const [drawerTab, setDrawerTab] = useState('overview');
  const [drawerLoading, setDrawerLoading] = useState(false);

  // Action Modal
  const [actionModal, setActionModal] = useState(null);
  const [actionNote, setActionNote] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const debounceRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [searchInput]);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        ...(search ? { search } : {}),
        ...(verificationStatus !== 'All' ? { verificationStatus } : {}),
        ...(industry !== 'All' ? { industry } : {}),
        ...(location !== 'All' ? { location } : {}),
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
      });
      const data = await apiFetch(`/api/super-admin/companies?${params.toString()}`);
      setCompanies(data.companies || []);
      setKpis(data.kpis || null);
      setIndustries(data.industries || []);
      setLocations(data.locations || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Failed to load companies.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, page, limit, sortBy, search, verificationStatus, industry, location, dateFrom, dateTo]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setVerificationStatus('All');
    setIndustry('All');
    setLocation('All');
    setDateFrom('');
    setDateTo('');
    setSortBy('newest');
    setPage(1);
  };

  const openCompanyDrawer = async (company, initialTab = 'overview') => {
    setDrawerCompany(company);
    setDrawerTab(initialTab);
    setDrawerLoading(true);
    try {
      const data = await apiFetch(`/api/super-admin/companies/${company.id}`);
      setDrawerData(data);
    } catch (err) {
      showToast(err.message || 'Failed to load company details.', 'error');
    } finally {
      setDrawerLoading(false);
    }
  };

  const handleConfirmVerification = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    setActionSubmitting(true);
    try {
      await apiFetch(`/api/super-admin/companies/${actionModal.company.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ status: actionModal.targetStatus, note: actionNote }),
      });
      showToast(`${actionModal.company.name} marked as ${actionModal.targetStatus}.`);
      setActionModal(null);
      setActionNote('');
      loadCompanies();
      if (drawerCompany?.id === actionModal.company.id) {
        openCompanyDrawer(actionModal.company, drawerTab);
      }
    } catch (err) {
      showToast(err.message || 'Verification update failed.', 'error');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleDocumentReview = async (companyId, docId, decision) => {
    try {
      await apiFetch(`/api/super-admin/companies/${companyId}/documents/${docId}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, note: `Reviewed by Super Admin (${decision})` }),
      });
      showToast(`Document marked as ${decision}.`);
      if (drawerCompany) openCompanyDrawer(drawerCompany, 'documents');
    } catch (err) {
      showToast(err.message || 'Document review failed.', 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await fetch('/api/super-admin/companies/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jobnest-companies-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Company directory CSV exported.');
    } catch (err) {
      showToast(err.message || 'Failed to export CSV.', 'error');
    }
  };

  const kpiCards = [
    { label: 'Total Companies', value: kpis?.totalCompanies ?? '—', filter: 'All', icon: Building2, color: '#6d28d9' },
    { label: 'Verified', value: kpis?.verifiedCompanies ?? '—', filter: 'Verified', icon: CheckCircle2, color: '#16a34a' },
    { label: 'Pending Review', value: kpis?.pendingVerification ?? '—', filter: 'Pending', icon: Clock, color: '#d97706' },
    { label: 'Documents Pending', value: kpis?.documentsPending ?? '—', filter: 'Documents Pending', icon: FileWarning, color: '#ea580c' },
    { label: 'Suspended', value: kpis?.suspendedCompanies ?? '—', filter: 'Suspended', icon: Ban, color: '#dc2626' },
    { label: 'Rejected', value: kpis?.rejectedApplications ?? '—', filter: 'Rejected', icon: XCircle, color: '#64748b' },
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
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Company Management & Verification Center</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Review company registrations, verify compliance documents, and monitor recruitment risk.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={handleExportCsv}>
            <Download size={14} /> Export CSV
          </button>
          <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={loadCompanies} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Clickable KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
        {kpiCards.map((k) => {
          const Icon = k.icon;
          const active = verificationStatus === k.filter;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => { setVerificationStatus(k.filter); setPage(1); }}
              className="cp-card"
              style={{
                padding: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                textAlign: 'left',
                cursor: 'pointer',
                border: active ? `1.5px solid ${k.color}` : '1px solid var(--cp-border)',
              }}
            >
              <div style={{ width: 38, height: 38, borderRadius: 10, background: `${k.color}15`, color: k.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon size={18} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 500 }}>{k.label}</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--cp-text)' }}>{k.value}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="cp-card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 230px' }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--cp-text-muted)' }} />
          <input
            className="cp-input"
            style={{ paddingLeft: 32, width: '100%' }}
            placeholder="Search company name, email, or ID..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <select className="cp-input" style={{ width: 'auto' }} value={verificationStatus} onChange={(e) => { setVerificationStatus(e.target.value); setPage(1); }}>
          <option value="All">All Verification</option>
          <option value="Verified">Verified / Approved</option>
          <option value="Pending">Pending Review</option>
          <option value="Documents Pending">Documents Pending</option>
          <option value="Under Review">Under Review</option>
          <option value="Suspended">Suspended</option>
          <option value="Rejected">Rejected</option>
        </select>

        <select className="cp-input" style={{ width: 'auto' }} value={industry} onChange={(e) => { setIndustry(e.target.value); setPage(1); }}>
          <option value="All">All Industries</option>
          {industries.map((ind) => <option key={ind} value={ind}>{ind}</option>)}
        </select>

        <select className="cp-input" style={{ width: 'auto' }} value={location} onChange={(e) => { setLocation(e.target.value); setPage(1); }}>
          <option value="All">All Locations</option>
          {locations.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
        </select>

        <select className="cp-input" style={{ width: 'auto' }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="name">Company Name (A-Z)</option>
        </select>

        <input type="date" className="cp-input" style={{ width: 'auto' }} value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
        <input type="date" className="cp-input" style={{ width: 'auto' }} value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />

        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={clearFilters}>
          <Filter size={14} /> Clear
        </button>
      </div>

      {/* Directory Table */}
      <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
        {error ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--cp-error)' }}>{error}</div>
        ) : loading ? (
          <div style={{ padding: 36, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading company directory...</div>
        ) : companies.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: 'var(--cp-text-muted)' }}>No companies match your current filters.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--cp-border)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 14px' }}>Company</th>
                  <th style={{ padding: '12px 14px' }}>Industry & HQ</th>
                  <th style={{ padding: '12px 14px' }}>Official Email</th>
                  <th style={{ padding: '12px 14px' }}>Verification</th>
                  <th style={{ padding: '12px 14px' }}>Active Jobs</th>
                  <th style={{ padding: '12px 14px' }}>Registered</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((c) => {
                  const isVerified = ['Verified', 'Approved'].includes(c.verificationStatus);
                  const isSuspended = c.verificationStatus === 'Suspended';
                  return (
                    <tr key={c.id} style={{ borderBottom: '1px solid var(--cp-border)' }}>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 34, height: 34, borderRadius: 8, background: '#ede9fe', color: '#5b21b6', fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            {(c.name || 'C')[0].toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700 }}>{c.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', fontFamily: 'monospace' }}>{c.id}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div>{c.industry || '—'}</div>
                        <div style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>{c.location || '—'}</div>
                      </td>
                      <td style={{ padding: '12px 14px', color: 'var(--cp-text-muted)' }}>{c.officialEmail}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <span className={`cp-badge ${VERIFY_BADGE[c.verificationStatus] || 'cp-badge-primary'}`}>
                          {c.verificationStatus}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: 600 }}>{c.activeJobsCount}</td>
                      <td style={{ padding: '12px 14px' }}>{formatDate(c.createdAt)}</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => openCompanyDrawer(c, 'overview')}>
                            <Eye size={14} /> View
                          </button>
                          {!isVerified && !isSuspended && (
                            <button
                              type="button"
                              className="cp-btn cp-btn-primary cp-btn-sm"
                              onClick={() => setActionModal({ company: c, targetStatus: 'Verified', title: 'Approve & Verify Company' })}
                            >
                              Approve
                            </button>
                          )}
                          {!isSuspended ? (
                            <button
                              type="button"
                              className="cp-btn cp-btn-secondary cp-btn-sm"
                              onClick={() => setActionModal({ company: c, targetStatus: 'Suspended', title: 'Suspend Company', requireNote: true })}
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="cp-btn cp-btn-primary cp-btn-sm"
                              onClick={() => setActionModal({ company: c, targetStatus: 'Verified', title: 'Reactivate Company' })}
                            >
                              Reactivate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderTop: '1px solid var(--cp-border)', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
            Showing {companies.length} of {total} companies • Page {page} of {totalPages}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select className="cp-input" style={{ width: 'auto', padding: '4px 8px' }} value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}>
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft size={14} /> Prev
            </button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Company Profile Drawer */}
      {drawerCompany && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,0.45)', display: 'flex', justifyContent: 'flex-end' }} onClick={() => setDrawerCompany(null)}>
          <div style={{ width: '100%', maxWidth: 600, background: '#fff', height: '100%', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>{drawerCompany.name}</h2>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{drawerCompany.industry} • {drawerCompany.location}</div>
              </div>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setDrawerCompany(null)}><X size={16} /></button>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', borderBottom: '1px solid var(--cp-border)', paddingBottom: 10 }}>
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'contact', label: 'Contact' },
                { id: 'documents', label: 'Documents' },
                { id: 'recruitment', label: 'Recruitment' },
                { id: 'activity', label: 'Activity & Risk' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`cp-btn cp-btn-sm ${drawerTab === t.id ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
                  onClick={() => setDrawerTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {drawerLoading ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading company details...</div>
            ) : (
              <>
                {drawerTab === 'overview' && (
                  <div className="cp-card" style={{ padding: 16, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div><strong>Company ID:</strong> {drawerCompany.id}</div>
                    <div><strong>Industry:</strong> {drawerCompany.industry || '—'}</div>
                    <div><strong>Headquarters:</strong> {drawerCompany.location || '—'}</div>
                    <div><strong>Website:</strong> {drawerData?.company?.website || '—'}</div>
                    <div><strong>Organization Size:</strong> {drawerData?.company?.size || '—'}</div>
                    <div><strong>Description:</strong> {drawerData?.company?.description || 'No description provided.'}</div>
                    <div><strong>Verification Status:</strong> {drawerData?.company?.verificationStatus}</div>
                    <div><strong>Registered:</strong> {formatDate(drawerCompany.createdAt)}</div>
                  </div>
                )}

                {drawerTab === 'contact' && (
                  <div className="cp-card" style={{ padding: 16, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div><strong>Official Business Email:</strong> {drawerCompany.officialEmail}</div>
                    <div><strong>Contact Number:</strong> {drawerCompany.contactPhone}</div>
                    <div><strong>HR / Authorized Contact:</strong> {drawerCompany.hrContact}</div>
                  </div>
                )}

                {drawerTab === 'documents' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {(drawerData?.documents || []).length === 0 ? (
                      <div className="cp-card" style={{ padding: 20, textAlign: 'center', fontSize: 13, color: 'var(--cp-text-muted)' }}>
                        <FileText size={20} style={{ marginBottom: 6 }} />
                        <div>No verification documents uploaded yet.</div>
                      </div>
                    ) : (
                      drawerData.documents.map((doc) => (
                        <div key={doc.id} className="cp-card" style={{ padding: 14, fontSize: 13 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                            <span>{doc.type || doc.name}</span>
                            <span className="cp-badge cp-badge-primary">{doc.status || 'Pending'}</span>
                          </div>
                          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                            <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleDocumentReview(drawerCompany.id, doc.id, 'Verified')}>Approve Doc</button>
                            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleDocumentReview(drawerCompany.id, doc.id, 'Rejected')}>Reject</button>
                            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleDocumentReview(drawerCompany.id, doc.id, 'Replacement Requested')}>Request Replacement</button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {drawerTab === 'recruitment' && (
                  <div className="cp-card" style={{ padding: 16, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}><Briefcase size={15} /> Recruitment Overview</div>
                    <div><strong>Total Jobs Posted:</strong> {drawerData?.recruitment?.totalJobs ?? 0}</div>
                    <div><strong>Active Jobs:</strong> {drawerData?.recruitment?.activeJobs ?? 0}</div>
                    <div><strong>Pending Approvals:</strong> {drawerData?.recruitment?.pendingJobs ?? 0}</div>
                    <div><strong>Expired / Closed:</strong> {(drawerData?.recruitment?.expiredJobs ?? 0) + (drawerData?.recruitment?.closedJobs ?? 0)}</div>
                    <div><strong>Total Applications:</strong> {drawerData?.recruitment?.totalApplications ?? 0}</div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <Link to="/super-admin/job-moderation" className="cp-btn cp-btn-secondary cp-btn-sm"><ExternalLink size={13} /> Job Moderation</Link>
                      <Link to="/super-admin/recruitment-monitoring" className="cp-btn cp-btn-secondary cp-btn-sm"><ExternalLink size={13} /> Recruitment Monitoring</Link>
                    </div>
                  </div>
                )}

                {drawerTab === 'activity' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="cp-card" style={{ padding: 14 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <ShieldAlert size={15} color="#d97706" /> Trust & Risk Signals
                      </div>
                      {(drawerData?.riskSignals || []).length === 0 ? (
                        <div style={{ fontSize: 12, color: '#16a34a' }}>No risk signals detected.</div>
                      ) : (
                        drawerData.riskSignals.map((r, i) => (
                          <div key={i} style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, color: '#92400e', marginBottom: 4 }}>
                            <AlertTriangle size={13} /> {r.message}
                          </div>
                        ))
                      )}
                    </div>
                    <div className="cp-card" style={{ padding: 14 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Verification & Audit Timeline</div>
                      {(drawerData?.auditLogs || []).length === 0 ? (
                        <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>No audit events recorded.</div>
                      ) : (
                        drawerData.auditLogs.map((l) => (
                          <div key={l.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--cp-border)', fontSize: 12 }}>
                            <div style={{ fontWeight: 600 }}>{l.action}</div>
                            <div style={{ color: 'var(--cp-text-muted)' }}>{l.details}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Verification Confirmation Modal */}
      {actionModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form className="cp-card" style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={handleConfirmVerification}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{actionModal.title}</h3>
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
              Company: <strong>{actionModal.company.name}</strong> → <strong>{actionModal.targetStatus}</strong>
            </div>
            <textarea
              className="cp-input"
              rows={3}
              placeholder={actionModal.requireNote ? 'Reason (required)...' : 'Optional administrative remarks...'}
              value={actionNote}
              onChange={(e) => setActionNote(e.target.value)}
              required={Boolean(actionModal.requireNote)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setActionModal(null)}>Cancel</button>
              <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm" disabled={actionSubmitting}>
                {actionSubmitting ? 'Updating...' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
