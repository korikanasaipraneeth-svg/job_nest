import { useNavigate } from 'react-router-dom';
import { BookOpen, Code2, Database, Cpu, MessageSquare, ArrowRight, PlayCircle } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

const TRACKS = [
  {
    icon: Code2,
    title: 'Data Structures & Algorithms',
    topics: 'Arrays, Trees, Graphs, Dynamic Programming, Sliding Window',
    questions: '120+ Timed Problems',
    color: '#4338CA',
    bg: '#EEF2FF',
  },
  {
    icon: Cpu,
    title: 'System Design & Architecture',
    topics: 'Load Balancing, Caching, Sharding, Rate Limiting, Microservices',
    questions: '35+ Case Studies',
    color: '#6D28D9',
    bg: '#F3E8FF',
  },
  {
    icon: Database,
    title: 'SQL & Database Internals',
    topics: 'Window Functions, Indexing, Query Optimization, Transactions',
    questions: '80+ Query Drills',
    color: '#0284C7',
    bg: '#E0F2FE',
  },
  {
    icon: MessageSquare,
    title: 'Behavioral & HR Rounds',
    topics: 'STAR Framework, Leadership Principles, Project Deep-Dives',
    questions: '40+ Mock Prompts',
    color: '#16A34A',
    bg: '#DCFCE7',
  },
];

export default function InterviewPrepPage() {
  const navigate = useNavigate();

  return (
    <PublicPageLayout
      badge="Resources • Interview Readiness"
      title="Interview Prep"
      subtitle="Master technical and behavioral interviews with structured practice tracks, timed daily quizzes, and real-world system design."
      icon={BookOpen}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
        {TRACKS.map((track) => {
          const Icon = track.icon;
          return (
            <div key={track.title} style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid rgba(148,163,184,0.22)', boxShadow: '0 6px 22px rgba(15,23,42,0.04)' }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: track.bg, color: track.color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                <Icon size={22} />
              </div>
              <h2 style={{ margin: '0 0 6px', fontSize: 17.5, fontWeight: 800, color: '#0F172A' }}>{track.title}</h2>
              <p style={{ margin: '0 0 12px', fontSize: 13.5, color: '#475569', lineHeight: 1.55 }}>{track.topics}</p>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: track.color }}>{track.questions}</div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 28, background: '#fff', borderRadius: 18, padding: '26px 28px', border: '1px solid rgba(148,163,184,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h3 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800, color: '#0F172A' }}>Take Today&apos;s Daily Quiz Challenge</h3>
          <p style={{ margin: 0, fontSize: 14, color: '#475569' }}>
            Sign in to your candidate account to attempt timed quizzes and track your readiness score.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/candidate/interviews')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#4338CA', color: '#fff', border: 'none', borderRadius: 12, padding: '12px 20px', fontWeight: 700, fontSize: 14.5, cursor: 'pointer' }}
        >
          <PlayCircle size={18} /> Launch Interview Prep <ArrowRight size={15} />
        </button>
      </div>
    </PublicPageLayout>
  );
}
