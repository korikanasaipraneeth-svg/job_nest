import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Calendar,
  Ban,
  ChevronRight,
  ChevronDown,
  Filter,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import './MyApplications.css';

export default function MyApplications() {
  const { apiFetch } = useCandidateAuth();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState('All');

  const load = () => {
    apiFetch('/api/candidate/applications').then((d) => setApplications(d.applications || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const handleWithdraw = async (id) => {
    await apiFetch(`/api/candidate/applications/${id}/withdraw`, { method: 'POST' });
    load();
  };

  const filtered = applications.filter((a) => filter === 'All' || a.status === filter);

  const getStatusClass = (status) => {
    if (status === 'Withdrawn') return 'is-withdrawn';
    if (status === 'Selected') return 'is-selected';
    return '';
  };

  return (
    <section className="ma-container">
      <div className="ma-header">
        <div className="ma-header-left">
          <div className="ma-icon-box" aria-hidden="true">
            <Briefcase size={28} strokeWidth={2} />
          </div>
          <div className="ma-header-divider" aria-hidden="true" />
          <div>
            <h1 className="ma-title">My Applications</h1>
            <p className="ma-subtitle">Track and manage your job applications.</p>
          </div>
        </div>

        <div className="ma-filter-wrap">
          <Filter size={15} className="ma-filter-icon" aria-hidden="true" />
          <select
            className="ma-filter-select"
            aria-label="Filter applications by status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Under Review">Under Review</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="Interview">Interview</option>
            <option value="Selected">Selected</option>
            <option value="Withdrawn">Withdrawn</option>
          </select>
          <ChevronDown size={15} className="ma-filter-chevron" aria-hidden="true" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ma-empty">No applications found.</div>
      ) : (
        <div className="ma-list">
          {filtered.map((app) => {
            const isTcs = app.company?.toLowerCase().includes('tcs');
            const initials = (app.company || 'JN')
              .split(/\s+/)
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div key={app.id} className="ma-row">
                <div className="ma-row-left">
                  <div className="ma-logo-box" aria-hidden="true">
                    {isTcs ? (
                      <span className="ma-logo-tcs">tcs</span>
                    ) : (
                      <span className="ma-logo-initials">{initials}</span>
                    )}
                  </div>
                  <div className="ma-row-divider" aria-hidden="true" />
                  <div className="ma-info">
                    <h2 className="ma-job-title">{app.jobTitle}</h2>
                    <div className="ma-meta">
                      <span className="ma-meta-item">
                        <Building2 size={14} />
                        <span>{app.company}</span>
                      </span>
                      <span className="ma-meta-sep" aria-hidden="true" />
                      <span className="ma-meta-item">
                        <Calendar size={14} />
                        <span>Applied {new Date(app.appliedAt).toLocaleDateString('en-GB')}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="ma-row-actions">
                  <span className={`ma-status-badge ${getStatusClass(app.status)}`}>
                    <span className="ma-status-dot" aria-hidden="true" />
                    <span>{app.status}</span>
                  </span>

                  {app.status !== 'Withdrawn' && (
                    <button
                      type="button"
                      className="ma-withdraw-btn"
                      onClick={() => handleWithdraw(app.id)}
                    >
                      <Ban size={14} />
                      <span>Withdraw</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="ma-details-btn"
                    aria-label={`View details for ${app.jobTitle}`}
                    onClick={() => navigate('/candidate/jobs')}
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
