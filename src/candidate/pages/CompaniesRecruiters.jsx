import { useCallback, useEffect, useState } from 'react';
import {
  Users,
  UserCheck,
  Building2,
  Calendar,
  Newspaper,
  ShieldCheck,
  Layers,
  UserPlus,
  Clock,
  Check,
  X,
  Search,
  MapPin,
  Briefcase,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

const BADGE_STYLES = {
  INTERNSHIP: { bg: '#E8F7EE', color: '#16834A', border: '#B8E7C9', label: 'INTERNSHIP' },
  HIRING: { bg: '#F1EAFE', color: '#7542C8', border: '#D9C6F5', label: 'HIRING' },
  WORKING: { bg: '#E8F1FF', color: '#2563C7', border: '#C5D9FC', label: 'WORKING' },
};

function StatusTag({ type }) {
  const s = BADGE_STYLES[type];
  if (!s) return null;
  return (
    <span
      style={{
        display: 'inline-block',
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: '0.04em',
        padding: '2px 8px',
        borderRadius: 999,
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
      }}
    >
      {s.label}
    </span>
  );
}

export default function CompaniesRecruiters() {
  const { apiFetch } = useCandidateAuth();
  const [sidebarTab, setSidebarTab] = useState('all'); // all | connections | following | companies
  const [mainTab, setMainTab] = useState('grow'); // grow | catchup
  const [search, setSearch] = useState('');
  const [network, setNetwork] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadNetwork = useCallback(async () => {
    try {
      const data = await apiFetch('/api/candidate/network/overview');
      setNetwork(data);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadNetwork();
  }, [loadNetwork]);

  const handleConnect = async (person) => {
    await apiFetch('/api/candidate/network/connect', {
      method: 'POST',
      body: JSON.stringify({ targetId: person.id, targetName: person.fullName }),
    });
    loadNetwork();
  };

  const handleRespond = async (invId, decision) => {
    await apiFetch(`/api/candidate/network/invitations/${invId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    loadNetwork();
  };

  const handleFollow = async (targetId, targetName, targetType) => {
    await apiFetch('/api/candidate/network/follow', {
      method: 'POST',
      body: JSON.stringify({ targetId, targetName, targetType }),
    });
    loadNetwork();
  };

  const handleDismiss = async (targetId) => {
    await apiFetch('/api/candidate/network/feedback', {
      method: 'POST',
      body: JSON.stringify({ targetId, action: 'DISMISS' }),
    });
    loadNetwork();
  };

  const counts = network?.counts || {};
  const q = search.trim().toLowerCase();
  const people = (network?.peopleYouMayKnow || []).filter(
    (p) =>
      !q ||
      p.fullName.toLowerCase().includes(q) ||
      p.headline.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      (p.skills || []).some((s) => s.toLowerCase().includes(q))
  );
  const companies = (network?.suggestedCompanies || []).filter(
    (c) => !q || c.name?.toLowerCase().includes(q) || c.industry?.toLowerCase().includes(q)
  );
  const recruiters = (network?.suggestedRecruiters || []).filter(
    (r) => !q || r.fullName.toLowerCase().includes(q) || r.company.toLowerCase().includes(q)
  );
  const receivedInvites = network?.invitations?.received || [];

  const sidebarItems = [
    { id: 'all', label: 'Manage my network', icon: Users, count: null },
    { id: 'connections', label: 'Connections', icon: UserCheck, count: counts.connections ?? 0 },
    { id: 'following', label: 'Following & followers', icon: Layers, count: (counts.following ?? 0) + (counts.followers ?? 0) },
    { id: 'companies', label: 'Pages & Companies', icon: Building2, count: counts.pages ?? 0 },
    { id: 'events', label: 'Events', icon: Calendar, count: counts.events ?? 0 },
    { id: 'newsletters', label: 'Newsletters', icon: Newspaper, count: counts.newsletters ?? 0 },
    { id: 'verifications', label: 'Network verifications', icon: ShieldCheck, count: null },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 260px) 1fr', gap: 20, alignItems: 'start' }}>
      {/* LEFT SIDEBAR: Manage My Network */}
      <aside className="cp-card" style={{ padding: 14, position: 'sticky', top: 80 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, margin: '4px 8px 12px', color: '#172033' }}>
          Manage my network
        </h2>
        <div style={{ display: 'grid', gap: 4 }}>
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = sidebarTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSidebarTab(item.id)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '9px 10px',
                  borderRadius: 10,
                  border: 'none',
                  cursor: 'pointer',
                  background: active ? '#EEF2FF' : 'transparent',
                  color: active ? '#4338CA' : '#475569',
                  fontWeight: active ? 700 : 500,
                  fontSize: 13.5,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                  <Icon size={16} /> {item.label}
                </span>
                {item.count !== null && (
                  <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>{item.count}</span>
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* CENTER CONTENT */}
      <div style={{ display: 'grid', gap: 18 }}>
        {/* Top Tabs + Search */}
        <div className="cp-card" style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', gap: 16 }}>
            <button
              type="button"
              onClick={() => setMainTab('grow')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: mainTab === 'grow' ? '2.5px solid #16A34A' : '2.5px solid transparent',
                padding: '6px 4px',
                fontWeight: 700,
                fontSize: 14.5,
                color: mainTab === 'grow' ? '#16A34A' : '#64748B',
                cursor: 'pointer',
              }}
            >
              Grow
            </button>
            <button
              type="button"
              onClick={() => setMainTab('catchup')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: mainTab === 'catchup' ? '2.5px solid #16A34A' : '2.5px solid transparent',
                padding: '6px 4px',
                fontWeight: 700,
                fontSize: 14.5,
                color: mainTab === 'catchup' ? '#16A34A' : '#64748B',
                cursor: 'pointer',
              }}
            >
              Catch up
            </button>
          </div>
          <div style={{ position: 'relative', minWidth: 240, flex: '0 1 320px' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#94A3B8' }} />
            <input
              placeholder="Search people, skills, companies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '7px 10px 7px 32px', borderRadius: 10, border: '1px solid var(--cp-border)', fontSize: 13 }}
            />
          </div>
        </div>

        {loading ? (
          <div className="cp-card" style={{ padding: 24, color: '#64748B' }}>Loading professional network...</div>
        ) : mainTab === 'catchup' ? (
          <div className="cp-card" style={{ padding: 18, display: 'grid', gap: 10 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Recent Network Activity</h3>
            {(network?.catchUpActivities || []).length === 0 ? (
              <p style={{ fontSize: 13.5, color: '#64748B', margin: 0 }}>No recent activity yet. Connect with professionals or follow companies to see updates here.</p>
            ) : (
              network.catchUpActivities.map((act) => (
                <div key={act.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 10, fontSize: 13.5 }}>
                  <strong>{act.actorName}</strong> — {act.message}
                  <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}>{new Date(act.timestamp).toLocaleString()}</div>
                </div>
              ))
            )}
          </div>
        ) : (
          <>
            {/* Invitations */}
            <div className="cp-card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: receivedInvites.length ? 12 : 0 }}>
                <span style={{ fontWeight: 700, fontSize: 14.5 }}>
                  {receivedInvites.length > 0 ? `Invitations (${receivedInvites.length})` : 'No pending invitations'}
                </span>
                <span style={{ fontSize: 12.5, color: '#64748B', fontWeight: 600 }}>Manage</span>
              </div>
              {receivedInvites.map((inv) => (
                <div key={inv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--cp-border)' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{inv.fromName}</div>
                    <div style={{ fontSize: 12, color: '#64748B' }}>Wants to connect with you</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleRespond(inv.id, 'REJECTED')}>Ignore</button>
                    <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleRespond(inv.id, 'ACCEPTED')}>Accept</button>
                  </div>
                </div>
              ))}
            </div>

            {/* People You May Know (4-Column Responsive Grid) */}
            {sidebarTab !== 'companies' && (
              <div className="cp-card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>People you may know</h3>
                  <span style={{ fontSize: 12.5, color: '#64748B' }}>ML-matched by skills &amp; background</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 14 }}>
                  {people.map((person, idx) => (
                    <div
                      key={person.id}
                      style={{
                        border: '1px solid var(--cp-border)',
                        borderRadius: 14,
                        background: '#FFFFFF',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        position: 'relative',
                      }}
                    >
                      {/* Top Cover + Dismiss */}
                      <div style={{ height: 58, background: idx % 2 === 0 ? 'linear-gradient(135deg, #4338CA, #6D28D9)' : 'linear-gradient(135deg, #0F766E, #2563EB)', position: 'relative' }}>
                        <button
                          type="button"
                          onClick={() => handleDismiss(person.id)}
                          aria-label="Dismiss"
                          style={{ position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: '50%', background: 'rgba(15,23,42,0.55)', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <X size={13} />
                        </button>
                      </div>

                      {/* Overlapping Avatar + Info */}
                      <div style={{ padding: '0 14px 14px', marginTop: -30, textAlign: 'center', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          {person.avatarUrl ? (
                            <img src={person.avatarUrl} alt={person.fullName} style={{ width: 62, height: 62, borderRadius: '50%', objectFit: 'cover', border: '3px solid #fff', margin: '0 auto 8px', display: 'block', background: '#E2E8F0' }} />
                          ) : (
                            <div style={{ width: 62, height: 62, borderRadius: '50%', background: '#EEF2FF', color: '#4338CA', border: '3px solid #fff', margin: '0 auto 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
                              {person.fullName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div style={{ fontWeight: 700, fontSize: 14.5, color: '#172033' }}>{person.fullName}</div>
                          <div style={{ fontSize: 12, color: '#475569', marginTop: 2, minHeight: 32 }}>{person.headline}</div>
                          <div style={{ margin: '6px 0' }}>
                            <StatusTag type={person.workStatus} />
                          </div>
                          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 4 }}>{person.explanation}</div>
                        </div>

                        <div style={{ marginTop: 12 }}>
                          <div style={{ fontSize: 11.5, color: '#64748B', marginBottom: 8 }}>
                            {person.mutualConnections} mutual connections
                          </div>
                          {person.connectionStatus === 'CONNECTED' ? (
                            <button type="button" disabled className="cp-btn cp-btn-secondary cp-btn-sm" style={{ width: '100%', borderRadius: 999, color: '#16A34A', borderColor: '#B8E7C9' }}>
                              <Check size={14} /> Connected
                            </button>
                          ) : person.connectionStatus === 'PENDING' ? (
                            <button type="button" disabled className="cp-btn cp-btn-secondary cp-btn-sm" style={{ width: '100%', borderRadius: 999 }}>
                              <Clock size={14} /> Pending
                            </button>
                          ) : (
                            <button type="button" onClick={() => handleConnect(person)} className="cp-btn cp-btn-secondary cp-btn-sm" style={{ width: '100%', borderRadius: 999, color: '#2563EB', borderColor: '#2563EB' }}>
                              <UserPlus size={14} /> Connect
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Suggested Recruiters */}
            {sidebarTab !== 'companies' && (
              <div className="cp-card" style={{ padding: 18 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 12px' }}>Suggested Recruiters</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
                  {recruiters.map((rec) => (
                    <div key={rec.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 14, background: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 8 }}>
                          <strong style={{ fontSize: 14 }}>{rec.fullName}</strong>
                          <StatusTag type={rec.hiringType} />
                        </div>
                        <div style={{ fontSize: 12.5, color: '#475569', marginTop: 2 }}>{rec.designation} at {rec.company}</div>
                        <div style={{ fontSize: 12, color: '#64748B', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={12} /> {rec.location}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleFollow(rec.id, rec.fullName, 'RECRUITER')}
                        className={`cp-btn cp-btn-sm ${rec.isFollowing ? 'cp-btn-secondary' : 'cp-btn-primary'}`}
                        style={{ borderRadius: 999 }}
                      >
                        {rec.isFollowing ? 'Following' : 'Follow Recruiter'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Suggested Companies */}
            <div className="cp-card" style={{ padding: 18 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 12px' }}>Suggested Companies</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
                {companies.map((comp) => (
                  <div key={comp.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 14, background: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 32, height: 32, borderRadius: 8, background: '#EEF2FF', color: '#4338CA', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                            {(comp.name || 'C').slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14.5 }}>{comp.name}</div>
                            <div style={{ fontSize: 12, color: '#64748B' }}>{comp.industry}</div>
                          </div>
                        </div>
                        {comp.openJobsCount > 0 && <StatusTag type="HIRING" />}
                      </div>
                      <p style={{ fontSize: 12.5, color: '#475569', margin: '6px 0' }}>{comp.description}</p>
                      <div style={{ fontSize: 12, color: '#64748B', display: 'flex', justifyContent: 'space-between' }}>
                        <span>{comp.employees || '1,000+'} employees</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Briefcase size={12} /> {comp.openJobsCount} Open Jobs
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleFollow(comp.id, comp.name, 'COMPANY')}
                      className={`cp-btn cp-btn-sm ${comp.isFollowing ? 'cp-btn-secondary' : 'cp-btn-primary'}`}
                      style={{ borderRadius: 999 }}
                    >
                      {comp.isFollowing ? `Following (${comp.followersCount})` : 'Follow'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
