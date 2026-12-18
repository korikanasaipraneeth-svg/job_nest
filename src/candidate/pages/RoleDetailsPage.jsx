import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Briefcase, FileText, TrendingUp, Star, Flag } from 'lucide-react';

export default function RoleDetailsPage() {
  const { roleTitle } = useParams();
  const navigate = useNavigate();
  const title = decodeURIComponent(roleTitle || 'Senior Frontend Engineer');
  const [tab, setTab] = useState('overview');

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cp-bg)', padding: '24px 16px' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto' }}>
        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" style={{ marginBottom: 16 }} onClick={() => navigate('/candidate/dashboard')}>
          <ArrowLeft size={15} /> Back to Dashboard
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 20, alignItems: 'start' }} className="cp-grid-2">
          {/* LEFT MAIN COLUMN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="cp-card">
              <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>{title}</h1>
              <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 14 }}>in Internet, IT / Software / Product</p>
              <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap', marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Avg. Salary</div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>₹12L - ₹24L</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Key Skills</div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>React, TypeScript, System Design, Problem Solving, APIs</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setTab('salary')}>
                  <TrendingUp size={14} /> Explore salary insights
                </button>
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/jobs')}>
                  <Briefcase size={14} /> Find jobs
                </button>
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/resume')}>
                  <FileText size={14} /> Build a resume
                </button>
              </div>
            </div>

            <div className="cp-tabs" style={{ marginBottom: 0 }}>
              <button type="button" className={`cp-tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>Overview</button>
              <button type="button" className={`cp-tab ${tab === 'salary' ? 'active' : ''}`} onClick={() => setTab('salary')}>Salary trends</button>
              <button type="button" className={`cp-tab ${tab === 'alumni' ? 'active' : ''}`} onClick={() => setTab('alumni')}>Alumni insights</button>
            </div>

            {tab === 'overview' && (
              <>
                <div className="cp-card">
                  <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>Role at a glance</h2>
                  <ul style={{ paddingLeft: 18, fontSize: 13, color: 'var(--cp-text)', lineHeight: 1.8 }}>
                    <li>Design, build, and scale high-performance web applications.</li>
                    <li>Collaborate with product, design, and backend teams.</li>
                    <li>Write clean, maintainable, well-tested code.</li>
                  </ul>
                </div>

                <div className="cp-card">
                  <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>Who is this role great for?</h2>
                  {[
                    'Analytical problem-solvers who enjoy building user-facing products',
                    'Strong communicators and collaborative team players',
                    'Curious, outcome-focused engineers',
                  ].map((item) => (
                    <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 8 }}>
                      <CheckCircle2 size={16} color="#16A34A" /> <span>{item}</span>
                    </div>
                  ))}
                </div>

                <div className="cp-card">
                  <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Role highlights</h2>
                  <div className="cp-grid-3">
                    {[
                      ['Work life balance', '3.8'],
                      ['Job security', '3.7'],
                      ['Job satisfaction', '3.9'],
                    ].map(([label, rating]) => (
                      <div key={label} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 12, textAlign: 'center' }}>
                        <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginBottom: 4 }}>{label}</div>
                        <div style={{ fontWeight: 700, fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {rating} <Star size={14} fill="#F59E0B" color="#F59E0B" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="cp-card">
                  <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Career growth path</h2>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: 12, fontWeight: 600 }}>
                    {['Associate Engineer', title, 'Senior Lead', 'Engineering Manager / VP'].map((step) => (
                      <div key={step} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Flag size={14} color="var(--cp-primary)" /> {step}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === 'salary' && (
              <div className="cp-card">
                <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Salary trends (0–3 years)</h2>
                <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 16 }}>2026 Average salary: <strong>₹14,50,000 / yr</strong> (+8.2% YoY)</p>
                <svg viewBox="0 0 400 120" style={{ width: '100%', height: 140 }}>
                  <defs>
                    <linearGradient id="salGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6900C7" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#6900C7" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d="M 20 90 Q 110 40, 200 65 T 380 25 L 380 110 L 20 110 Z" fill="url(#salGrad)" />
                  <path d="M 20 90 Q 110 40, 200 65 T 380 25" fill="none" stroke="#6900C7" strokeWidth="3" />
                </svg>
              </div>
            )}

            {tab === 'alumni' && (
              <div className="cp-card" style={{ textAlign: 'center', padding: 36 }}>
                <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Alumni insights</h2>
                <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
                  We are currently gathering verified alumni career trajectories for this role.
                </p>
              </div>
            )}
          </div>

          {/* RIGHT SIDEBAR */}
          <div className="cp-card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Check if you fit well for this role</h3>
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 14 }}>
              Take our quick readiness test to evaluate your skills and get a personalized learning plan.
            </p>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-full" onClick={() => navigate('/candidate/interviews')}>
              Check readiness
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
