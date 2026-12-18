import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Flame, Award, Play, Crown } from 'lucide-react';
import bronzeImg from '../../assets/ranks/bronze.jpg';
import silverImg from '../../assets/ranks/silver.jpg';
import goldImg from '../../assets/ranks/gold.jpg';
import diamondImg from '../../assets/ranks/diamond.jpg';
import heroicImg from '../../assets/ranks/heroic.jpg';

const RANKS = [
  { name: 'Bronze', range: '0 - 50', min: 0, max: 50, img: bronzeImg, glow: 'rgba(180, 83, 9, 0.35)' },
  { name: 'Silver', range: '51 - 100', min: 51, max: 100, img: silverImg, glow: 'rgba(100, 116, 139, 0.35)' },
  { name: 'Gold', range: '101 - 150', min: 101, max: 150, img: goldImg, glow: 'rgba(234, 179, 8, 0.4)' },
  { name: 'Diamond', range: '151 - 200', min: 151, max: 200, img: diamondImg, glow: 'rgba(14, 165, 233, 0.4)' },
  { name: 'Heroic', range: '201 - 250', min: 201, max: 250, img: heroicImg, glow: 'rgba(105, 0, 199, 0.4)' },
  { name: 'Unbeatable', range: '250+', min: 251, max: Infinity, img: heroicImg, glow: 'rgba(220, 38, 38, 0.45)', isUnbeatable: true },
];

export default function DailyQuizDetailsPage() {
  const { quizTitle } = useParams();
  const navigate = useNavigate();
  const title = decodeURIComponent(quizTitle || 'SQL');
  const streak = Number(localStorage.getItem('jobnest_quiz_streak') || 0);

  const activeRankIndex = RANKS.findIndex((r) => streak >= r.min && streak <= r.max);
  const upcomingIndex = activeRankIndex === -1 ? 0 : activeRankIndex;

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #F4EAFE 0%, #FDFCFE 240px)', padding: '24px 16px' }}>
      <div style={{ maxWidth: 920, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/dashboard')}>
            <ArrowLeft size={15} /> Back to Dashboard
          </button>
        </div>

        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>{title}</h1>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--cp-text-muted)', letterSpacing: '0.05em', marginBottom: 4 }}>
            IDEAL FOR THESE ROLES
          </div>
          <p style={{ fontSize: 13, color: 'var(--cp-text)' }}>
            Software Development Engineer • Software Development Engineer Test • Full Stack Developer
          </p>
        </div>

        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>🪙 {streak} Streak Points • Royal Rank Progression</div>
            <span className="cp-badge cp-badge-primary">Current / Upcoming: {RANKS[upcomingIndex].name}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: 12, textAlign: 'center' }}>
            {RANKS.map((r, idx) => {
              const isActive = idx === upcomingIndex;
              return (
                <div
                  key={r.name}
                  style={{
                    padding: 14,
                    border: isActive ? '1.5px solid var(--cp-primary)' : '1px solid var(--cp-border)',
                    borderRadius: 14,
                    background: isActive ? 'linear-gradient(180deg, #FFFFFF 0%, #F4EAFE 100%)' : '#FFFFFF',
                    boxShadow: isActive ? `0 10px 26px ${r.glow}` : 'none',
                    animation: `cpSlideUp 0.35s ease ${idx * 0.06}s both`,
                    transition: 'transform 0.25s ease, filter 0.25s ease',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                    {r.isUnbeatable && <Crown size={13} color={isActive ? '#6900C7' : '#94A3B8'} />}
                    {r.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', marginBottom: 10 }}>{r.range} streak</div>
                  <img
                    src={r.img}
                    alt={`${r.name} Rank`}
                    style={{
                      width: 68,
                      height: 68,
                      objectFit: 'cover',
                      borderRadius: 12,
                      margin: '0 auto',
                      display: 'block',
                      filter: isActive ? 'none' : 'grayscale(100%) opacity(0.5)',
                      transition: 'filter 0.3s ease',
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="cp-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15, marginBottom: 14 }}>
            <Flame size={18} color="var(--cp-primary)" /> {String(streak).padStart(2, '0')} Days streak
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            {['17/12', '18/12', '19/12', '20/12', '21/12', '22/12', '23/12'].map((d, i) => (
              <div key={d} style={{ textAlign: 'center', fontSize: 12 }}>
                <div style={{ color: i === 0 ? 'var(--cp-primary)' : '#CBD5E1', marginBottom: 4 }}>
                  <Flame size={18} />
                </div>
                <span style={{ fontWeight: i === 0 ? 700 : 400 }}>{d}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Award size={16} color="var(--cp-primary)" /> Quiz timeline
            </div>
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>
              {streak > 0 ? `${streak} day(s) streak active` : 'No quiz attempts yet'}
            </div>
          </div>
          <button type="button" className="cp-btn cp-btn-primary" onClick={() => navigate(`/candidate/quiz/${encodeURIComponent(title)}`)}>
            <Play size={15} /> Start Quiz
          </button>
        </div>
      </div>
    </div>
  );
}
