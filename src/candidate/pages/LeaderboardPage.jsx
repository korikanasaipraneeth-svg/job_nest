import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, Zap } from 'lucide-react';

const LEAGUES = ['Iron', 'Bronze', 'Silver', 'Gold', 'Master', 'Grand Master', 'Ninja Dominator'];

export default function LeaderboardPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('weekly');
  const exp = Number(localStorage.getItem('jobnest_exp') || 0);

  const standings = [
    { name: 'Riya Sharma', exp: 90 },
    { name: 'Arjun Verma', exp: 80 },
    { name: 'You (Candidate)', exp, isYou: true },
  ].sort((a, b) => b.exp - a.exp);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cp-bg)', padding: '24px 16px' }}>
      <div style={{ maxWidth: 880, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/learning-plan')}>
            <ArrowLeft size={15} /> Back to Learning Plan
          </button>
        </div>

        <div className="cp-tabs">
          <button type="button" className={`cp-tab ${tab === 'weekly' ? 'active' : ''}`} onClick={() => setTab('weekly')}>Weekly leaderboard</button>
          <button type="button" className={`cp-tab ${tab === 'college' ? 'active' : ''}`} onClick={() => setTab('college')}>College leaderboard</button>
        </div>

        <div className="cp-card" style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Your league</h2>
          <p style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginBottom: 16 }}>
            To level up your league, stay on top of the leaderboard each week
          </p>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            {LEAGUES.map((l, i) => (
              <div key={l} style={{ textAlign: 'center', fontSize: 12, opacity: i === 0 ? 1 : 0.45 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: i === 0 ? '#F4EAFE' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 4px' }}>
                  <Trophy size={15} color={i === 0 ? 'var(--cp-primary)' : '#64748B'} />
                </div>
                <span style={{ fontWeight: i === 0 ? 700 : 400 }}>{l}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="cp-card">
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14, textAlign: 'center' }}>
            Solve problems &amp; earn 100 EXP to unlock leaderboard
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
            {standings.map((row, idx) => (
              <div
                key={row.name}
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  border: row.isYou ? '1.5px solid var(--cp-primary)' : '1px solid var(--cp-border)',
                  background: row.isYou ? '#F4EAFE' : '#FFFFFF',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontWeight: row.isYou ? 700 : 500 }}>#{idx + 1} • {row.name}</span>
                <span style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Zap size={14} color="#F59E0B" /> {row.exp} EXP
                </span>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center' }}>
            <button type="button" className="cp-btn cp-btn-primary" onClick={() => navigate('/candidate/learning-plan')}>
              Solve problem of the day
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
