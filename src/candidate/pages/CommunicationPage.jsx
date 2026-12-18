import { useEffect, useState } from 'react';
import { Bell, Plus } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import MessagingWorkspace from '../components/MessagingWorkspace';

export default function CommunicationPage() {
  const { candidate, token, apiFetch } = useCandidateAuth();
  const [data, setData] = useState({ messages: [], notifications: [], jobAlerts: [] });
  const [keywords, setKeywords] = useState('');

  const load = () => {
    apiFetch('/api/candidate/communication').then(setData);
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const markRead = async () => {
    await apiFetch('/api/candidate/notifications/read', { method: 'POST' });
    load();
  };

  const createAlert = async (e) => {
    e.preventDefault();
    if (!keywords.trim()) return;
    await apiFetch('/api/candidate/alerts', {
      method: 'POST',
      body: JSON.stringify({ keywords: keywords.trim() }),
    });
    setKeywords('');
    load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <MessagingWorkspace apiFetch={apiFetch} candidateId={candidate?.id} token={token} />
      <div className="cp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>Notifications</h1>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={markRead}>
            Mark all as read
          </button>
        </div>
        {data.notifications.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No notifications yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.notifications.map((n) => (
              <div key={n.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, background: n.read ? '#FFFFFF' : '#FEF2F2' }}>
                <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Bell size={14} color="var(--cp-primary)" /> {n.title}
                </div>
                <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 2 }}>{n.message}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="cp-grid-2">
        <div className="cp-card">
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>Job Alerts</h2>
          <form onSubmit={createAlert} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input className="cp-input" placeholder="e.g., React Developer, Bengaluru" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
            <button type="submit" className="cp-btn cp-btn-primary"><Plus size={16} /> Add</button>
          </form>
          {data.jobAlerts.map((a) => (
            <div key={a.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, fontSize: 13 }}>
              <strong>{a.keywords}</strong> • {a.frequency}
            </div>
          ))}
        </div>

        <div className="cp-card">
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>Referral Program</h2>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 12 }}>
            Invite peers to JobNest using your personal referral code:
          </p>
          <div style={{ padding: 12, background: '#FEF2F2', border: '1px dashed var(--cp-primary)', borderRadius: 8, fontWeight: 700, color: 'var(--cp-primary)', textAlign: 'center' }}>
            {candidate?.referralCode || 'JN-CANDIDATE'}
          </div>
        </div>
      </div>
    </div>
  );
}
