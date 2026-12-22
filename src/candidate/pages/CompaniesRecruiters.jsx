import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Building2,
  Calendar,
  Newspaper,
  ShieldCheck,
  Layers,
  Search,
  ArrowRight,
  MessageSquare,
  UserMinus,
  Ban,
  Bell,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import PeopleYouMayKnowSection from '../components/ProfileDiscovery/PeopleYouMayKnowSection';
import ProfileSuggestionCard from '../components/ProfileDiscovery/ProfileSuggestionCard';
import CompanyCard from '../../components/ui/CompanyCard';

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
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const sidebarTab = searchParams.get('sidebar') || 'all';
  const mainTab = searchParams.get('tab') || 'grow';

  const setSidebarTab = (next) => {
    const params = new URLSearchParams(searchParams);
    params.set('sidebar', next);
    if (next !== 'all' && params.get('tab') === 'invitations') {
      params.set('tab', 'grow');
    }
    setSearchParams(params);
  };

  const setMainTab = (next) => {
    const params = new URLSearchParams(searchParams);
    params.set('tab', next);
    if (next === 'grow' || next === 'catchup') {
      params.set('sidebar', 'all');
    }
    setSearchParams(params);
  };

  const [search, setSearch] = useState('');
  const [network, setNetwork] = useState(null);
  const [connectionsList, setConnectionsList] = useState([]);
  const [followsData, setFollowsData] = useState({ following: [], followers: [] });
  const [eventsList, setEventsList] = useState([]);
  const [newslettersList, setNewslettersList] = useState([]);
  const [verificationsList, setVerificationsList] = useState([]);
  const [notificationsList, setNotificationsList] = useState([]);
  const [followSubTab, setFollowSubTab] = useState('following');
  const [catchUpFilter, setCatchUpFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNetwork = useCallback(async () => {
    setError('');
    try {
      const data = await apiFetch('/api/candidate/network/overview');
      setNetwork(data);
    } catch (err) {
      setError(err?.message || 'Unable to load your network right now.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  const loadSidebarData = useCallback(async () => {
    try {
      if (sidebarTab === 'connections') {
        const res = await apiFetch(`/api/candidate/network/connections?q=${encodeURIComponent(search)}`);
        setConnectionsList(res.connections || []);
      } else if (sidebarTab === 'following') {
        const res = await apiFetch(`/api/candidate/network/follows?q=${encodeURIComponent(search)}`);
        setFollowsData({ following: res.following || [], followers: res.followers || [] });
      } else if (sidebarTab === 'events') {
        const res = await apiFetch('/api/candidate/network/events');
        setEventsList(res.events || []);
      } else if (sidebarTab === 'newsletters') {
        const res = await apiFetch('/api/candidate/network/newsletters');
        setNewslettersList(res.newsletters || []);
      } else if (sidebarTab === 'verifications') {
        const res = await apiFetch('/api/candidate/network/verifications');
        setVerificationsList(res.verifications || []);
      }
      if (mainTab === 'invitations') {
        const res = await apiFetch('/api/candidate/network/notifications');
        setNotificationsList(res.notifications || []);
      }
    } catch (err) {
      setError(err?.message || 'Unable to load section data.');
    }
  }, [apiFetch, sidebarTab, mainTab, search]);

  useEffect(() => {
    loadNetwork();
  }, [loadNetwork]);

  useEffect(() => {
    loadSidebarData();
  }, [loadSidebarData]);

  const handleConnect = async (person) => {
    try {
      setError('');
      await apiFetch('/api/candidate/network/connect', {
        method: 'POST',
        body: JSON.stringify({ targetId: person.id, targetName: person.fullName }),
      });
      await loadNetwork();
    } catch (err) {
      setError(err?.message || 'Could not send connection request.');
    }
  };

  const handleRespond = async (invId, decision) => {
    try {
      setError('');
      await apiFetch(`/api/candidate/network/invitations/${invId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      await loadNetwork();
    } catch (err) {
      setError(err?.message || 'Could not respond to invitation.');
    }
  };

  const handleFollow = async (targetId, targetName, targetType) => {
    try {
      setError('');
      await apiFetch('/api/candidate/network/follow', {
        method: 'POST',
        body: JSON.stringify({ targetId, targetName, targetType }),
      });
      await loadNetwork();
    } catch (err) {
      setError(err?.message || 'Could not update follow status.');
    }
  };

  const handleDismiss = async (targetId) => {
    try {
      setError('');
      await apiFetch('/api/candidate/network/feedback', {
        method: 'POST',
        body: JSON.stringify({ targetId, action: 'DISMISS' }),
      });
      await loadNetwork();
    } catch (err) {
      setError(err?.message || 'Could not dismiss suggestion.');
    }
  };

  const handleWithdraw = async (invId) => {
    try {
      setError('');
      await apiFetch(`/api/candidate/network/invitations/${invId}`, { method: 'DELETE' });
      await loadNetwork();
    } catch (err) {
      setError(err?.message || 'Could not withdraw invitation.');
    }
  };

  const handleRemoveConnection = async (targetId) => {
    try {
      setError('');
      await apiFetch(`/api/candidate/network/connections/${targetId}`, { method: 'DELETE' });
      await Promise.all([loadNetwork(), loadSidebarData()]);
    } catch (err) {
      setError(err?.message || 'Could not remove connection.');
    }
  };

  const handleBlock = async (targetId) => {
    try {
      setError('');
      await apiFetch('/api/candidate/network/block', {
        method: 'POST',
        body: JSON.stringify({ targetId }),
      });
      await Promise.all([loadNetwork(), loadSidebarData()]);
    } catch (err) {
      setError(err?.message || 'Could not block user.');
    }
  };

  const handleStartMessage = async (person) => {
    try {
      setError('');
      await apiFetch('/api/messages/conversations', {
        method: 'POST',
        body: JSON.stringify({
          targetId: person.id,
          targetName: person.fullName,
          targetRole: person.headline || 'Professional',
        }),
      });
      navigate('/candidate/messaging');
    } catch (err) {
      setError(err?.message || 'Messaging is only available for accepted connections.');
    }
  };

  const handleRsvpEvent = async (eventId) => {
    try {
      setError('');
      await apiFetch(`/api/candidate/network/events/${eventId}/rsvp`, { method: 'POST' });
      await loadSidebarData();
    } catch (err) {
      setError(err?.message || 'Could not update event RSVP.');
    }
  };

  const handleSubscribeNewsletter = async (nlId) => {
    try {
      setError('');
      await apiFetch(`/api/candidate/network/newsletters/${nlId}/subscribe`, { method: 'POST' });
      await loadSidebarData();
    } catch (err) {
      setError(err?.message || 'Could not update newsletter subscription.');
    }
  };

  const handleMarkNotificationRead = async (notifId) => {
    try {
      await apiFetch(`/api/candidate/network/notifications/${notifId}/read`, { method: 'PATCH' });
      await loadSidebarData();
    } catch {
      // ignore
    }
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
  const sentInvites = network?.invitations?.sent || [];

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
    <div className="jn-grid-network">
      {/* LEFT SIDEBAR: Manage My Network */}
      <aside className="cp-card" style={{ padding: 14, position: 'sticky', top: 80 }}>
        {error && (
          <div role="alert" className="cp-alert cp-alert-error" style={{ fontSize: 12, padding: '8px 10px', marginBottom: 10 }}>
            {error}
          </div>
        )}
        <h2 style={{ fontSize: 15, fontWeight: 700, margin: '4px 8px 12px', color: 'var(--cp-text)' }}>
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
        ) : sidebarTab === 'connections' ? (
          <div className="cp-card" style={{ padding: 18, display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Connections ({connectionsList.length})</h3>
            </div>
            {connectionsList.length === 0 ? (
              <p style={{ fontSize: 13.5, color: '#64748B', margin: 0 }}>No connections yet. Send connection requests from the Grow tab.</p>
            ) : (
              connectionsList.map((conn) => (
                <div key={conn.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, border: '1px solid var(--cp-border)', borderRadius: 10, gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{conn.fullName}</div>
                    <div style={{ fontSize: 12.5, color: '#64748B' }}>{conn.headline} • {conn.location}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleStartMessage(conn)}>
                      <MessageSquare size={14} /> Message
                    </button>
                    <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleRemoveConnection(conn.id)}>
                      <UserMinus size={14} /> Remove
                    </button>
                    <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleBlock(conn.id)} title="Block user">
                      <Ban size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : sidebarTab === 'following' ? (
          <div className="cp-card" style={{ padding: 18, display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', gap: 12, borderBottom: '1px solid var(--cp-border)', paddingBottom: 10 }}>
              <button
                type="button"
                className={`cp-btn cp-btn-sm ${followSubTab === 'following' ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
                onClick={() => setFollowSubTab('following')}
              >
                Following ({followsData.following.length})
              </button>
              <button
                type="button"
                className={`cp-btn cp-btn-sm ${followSubTab === 'followers' ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
                onClick={() => setFollowSubTab('followers')}
              >
                Followers ({followsData.followers.length})
              </button>
            </div>
            {(followSubTab === 'following' ? followsData.following : followsData.followers).length === 0 ? (
              <p style={{ fontSize: 13.5, color: '#64748B', margin: 0 }}>
                {followSubTab === 'following' ? 'You are not following anyone yet.' : 'No followers yet.'}
              </p>
            ) : (
              (followSubTab === 'following' ? followsData.following : followsData.followers).map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, border: '1px solid var(--cp-border)', borderRadius: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{item.name}</div>
                    <div style={{ fontSize: 12.5, color: '#64748B' }}>{item.subtitle}</div>
                  </div>
                  {followSubTab === 'following' && (
                    <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleFollow(item.id, item.name, item.targetType)}>
                      Unfollow
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        ) : sidebarTab === 'events' ? (
          <div className="cp-card" style={{ padding: 18, display: 'grid', gap: 12 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Networking Events</h3>
            {eventsList.map((evt) => (
              <div key={evt.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10, gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>{evt.title}</div>
                  <div style={{ fontSize: 12.5, color: '#64748B' }}>{evt.date} • {evt.mode} • {evt.attendees} attendees</div>
                </div>
                <button type="button" className={`cp-btn cp-btn-sm ${evt.rsvped ? 'cp-btn-secondary' : 'cp-btn-primary'}`} onClick={() => handleRsvpEvent(evt.id)}>
                  {evt.rsvped ? 'Going (Cancel)' : 'RSVP'}
                </button>
              </div>
            ))}
          </div>
        ) : sidebarTab === 'newsletters' ? (
          <div className="cp-card" style={{ padding: 18, display: 'grid', gap: 12 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Industry Newsletters</h3>
            {newslettersList.map((nl) => (
              <div key={nl.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10, gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>{nl.title}</div>
                  <div style={{ fontSize: 12.5, color: '#64748B' }}>By {nl.author} • {nl.frequency} • {nl.subscribers.toLocaleString()} subscribers</div>
                </div>
                <button type="button" className={`cp-btn cp-btn-sm ${nl.subscribed ? 'cp-btn-secondary' : 'cp-btn-primary'}`} onClick={() => handleSubscribeNewsletter(nl.id)}>
                  {nl.subscribed ? 'Subscribed' : 'Subscribe'}
                </button>
              </div>
            ))}
          </div>
        ) : sidebarTab === 'verifications' ? (
          <div className="cp-card" style={{ padding: 18, display: 'grid', gap: 12 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Network Verifications</h3>
            {verificationsList.map((v) => (
              <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{v.label}</div>
                  <div style={{ fontSize: 12.5, color: '#64748B' }}>{v.detail}</div>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: v.status === 'VERIFIED' ? '#16A34A' : '#64748B' }}>
                  {v.status === 'VERIFIED' ? <CheckCircle2 size={15} /> : <Clock size={15} />} {v.status}
                </span>
              </div>
            ))}
          </div>
        ) : mainTab === 'invitations' ? (
          <div className="cp-card" style={{ padding: 18, display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Manage Invitations & Notifications</h3>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setMainTab('grow')}>Back to Grow</button>
            </div>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Received Invitations ({receivedInvites.length})</h4>
              {receivedInvites.length === 0 ? <p style={{ fontSize: 13, color: '#64748B' }}>No pending received invitations.</p> : receivedInvites.map((inv) => (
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
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Sent Invitations ({sentInvites.length})</h4>
              {sentInvites.length === 0 ? <p style={{ fontSize: 13, color: '#64748B' }}>No pending sent invitations.</p> : sentInvites.map((inv) => (
                <div key={inv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--cp-border)' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{inv.toName}</div>
                    <div style={{ fontSize: 12, color: '#64748B' }}>Pending acceptance</div>
                  </div>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleWithdraw(inv.id)}>Withdraw</button>
                </div>
              ))}
            </div>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}><Bell size={15} /> Network Notifications</h4>
              {notificationsList.length === 0 ? <p style={{ fontSize: 13, color: '#64748B' }}>No notifications yet.</p> : notificationsList.map((n) => (
                <div key={n.id} onClick={() => handleMarkNotificationRead(n.id)} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 6, background: n.read ? 'transparent' : '#F8FAFC', cursor: 'pointer' }}>
                  <div style={{ fontWeight: n.read ? 500 : 700, fontSize: 13.5 }}>{n.title}</div>
                  <div style={{ fontSize: 12.5, color: '#64748B' }}>{n.message}</div>
                </div>
              ))}
            </div>
          </div>
        ) : mainTab === 'catchup' ? (
          <div className="cp-card" style={{ padding: 18, display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Recent Network Activity</h3>
              <div style={{ display: 'flex', gap: 6 }}>
                {['ALL', 'CONNECTION_ACCEPTED', 'FOLLOWED'].map((f) => (
                  <button key={f} type="button" className={`cp-btn cp-btn-sm ${catchUpFilter === f ? 'cp-btn-primary' : 'cp-btn-secondary'}`} onClick={() => setCatchUpFilter(f)}>
                    {f === 'ALL' ? 'All' : f === 'CONNECTION_ACCEPTED' ? 'Connections' : 'Follows'}
                  </button>
                ))}
              </div>
            </div>
            {(network?.catchUpActivities || []).filter((a) => catchUpFilter === 'ALL' || a.type === catchUpFilter).length === 0 ? (
              <p style={{ fontSize: 13.5, color: '#64748B', margin: 0 }}>No recent activity yet. Connect with professionals or follow companies to see updates here.</p>
            ) : (
              network.catchUpActivities
                .filter((a) => catchUpFilter === 'ALL' || a.type === catchUpFilter)
                .map((act) => (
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
                <button
                  type="button"
                  onClick={() => setMainTab('invitations')}
                  style={{ background: 'none', border: 'none', fontSize: 12.5, color: '#4338CA', fontWeight: 600, cursor: 'pointer' }}
                >
                  Manage {sentInvites.length > 0 ? `(${sentInvites.length} sent)` : ''}
                </button>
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
              <PeopleYouMayKnowSection
                title="People you may know"
                people={people}
                loading={loading}
                onConnect={handleConnect}
                onDismiss={handleDismiss}
              />
            )}

            {/* Suggested Recruiters */}
            {sidebarTab !== 'companies' && (
              <section className="pd-section-card" aria-label="Suggested Recruiters">
                <div className="pd-section-header">
                  <div>
                    <h3 className="pd-section-title">Suggested Recruiters</h3>
                  </div>
                </div>
                <div className="pd-grid">
                  {recruiters.map((rec) => (
                    <ProfileSuggestionCard
                      key={rec.id}
                      person={{
                        id: rec.id,
                        fullName: rec.fullName,
                        headline: `${rec.designation} at ${rec.company}`,
                        collegeOrCompany: rec.location,
                        avatarUrl: rec.avatarUrl,
                        coverUrl: rec.coverUrl,
                        verified: Boolean(rec.verified),
                        connectionStatus: rec.isFollowing ? 'CONNECTED' : 'NONE',
                        mutualConnections: Number(rec.mutualConnections || 0),
                        mutualPreview: rec.mutualPreview || [],
                      }}
                      connectLabel="Follow"
                      connectedLabel="Following"
                      onConnect={() => handleFollow(rec.id, rec.fullName, 'RECRUITER')}
                      onDismiss={(id) => handleDismiss(id)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Suggested Companies */}
            <section className="jn-sc-section">
              <div className="jn-sc-header">
                <div className="jn-sc-header-left">
                  <div className="jn-sc-icon-box" aria-hidden="true">
                    <Building2 size={22} />
                  </div>
                  <div className="jn-sc-divider" aria-hidden="true" />
                  <div>
                    <h3 className="jn-sc-title">Suggested Companies</h3>
                    <p className="jn-sc-subtitle">Discover top companies hiring right now</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="jn-sc-view-all"
                  onClick={() => setSidebarTab('companies')}
                >
                  <span>View All</span>
                  <ArrowRight size={15} />
                </button>
              </div>

              {companies.length === 0 ? (
                <div className="cp-card" style={{ padding: 24, textAlign: 'center', color: 'var(--cp-text-muted)' }}>
                  No companies match your search.
                </div>
              ) : (
                <div className="jn-sc-grid">
                  {companies.map((comp) => (
                    <CompanyCard
                      key={comp.id}
                      company={comp}
                      onFollow={(c) => handleFollow(c.id, c.name, 'COMPANY')}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
