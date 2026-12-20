import { useState } from 'react';
import { Bell, CheckCircle2, MapPin, Briefcase, Sparkles, Clock } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

export default function JobAlertsPage() {
  const [form, setForm] = useState({
    keywords: '',
    location: 'Bengaluru',
    experience: '0–2 Years',
    workMode: 'Hybrid',
    frequency: 'Daily Digest',
    email: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.keywords.trim() || !form.email.trim()) return;
    setSubmitted(true);
  };

  return (
    <PublicPageLayout
      badge="Job Seekers • Free Service"
      title="Create Free Job Alert"
      subtitle="Receive instant, curated job notifications matched to your skills, preferred cities, and experience level—with zero spam."
      icon={Bell}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, alignItems: 'start' }}>
        <div style={{ background: '#fff', borderRadius: 18, padding: 28, border: '1px solid rgba(148,163,184,0.22)', boxShadow: '0 8px 30px rgba(15,23,42,0.04)' }}>
          {submitted ? (
            <div style={{ textAlign: 'center', padding: '24px 12px' }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#DCFCE7', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                <CheckCircle2 size={28} />
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 800, color: '#0F172A' }}>Job Alert Activated</h2>
              <p style={{ margin: '0 0 20px', fontSize: 14.5, color: '#475569', lineHeight: 1.6 }}>
                We&apos;ll send <strong>{form.frequency}</strong> alerts for <strong>{form.keywords}</strong> in <strong>{form.location}</strong> ({form.experience}) to <strong>{form.email}</strong>.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                style={{ background: '#4338CA', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
              >
                Create Another Alert
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#1E293B', marginBottom: 6 }}>
                  Role, Skills, or Keywords *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. React Developer, Data Analyst, Product Manager"
                  value={form.keywords}
                  onChange={(e) => setForm({ ...form, keywords: e.target.value })}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '11px 14px', borderRadius: 10, border: '1px solid rgba(148,163,184,0.35)', fontSize: 14, outline: 'none' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#1E293B', marginBottom: 6 }}>
                    Preferred Location
                  </label>
                  <select
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    style={{ width: '100%', padding: '11px 12px', borderRadius: 10, border: '1px solid rgba(148,163,184,0.35)', fontSize: 14, background: '#fff' }}
                  >
                    <option>Bengaluru</option>
                    <option>Hyderabad</option>
                    <option>Pune</option>
                    <option>Delhi NCR</option>
                    <option>Mumbai</option>
                    <option>Chennai</option>
                    <option>Remote (India)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#1E293B', marginBottom: 6 }}>
                    Experience Level
                  </label>
                  <select
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                    style={{ width: '100%', padding: '11px 12px', borderRadius: 10, border: '1px solid rgba(148,163,184,0.35)', fontSize: 14, background: '#fff' }}
                  >
                    <option>Fresher / Intern</option>
                    <option>0–2 Years</option>
                    <option>2–5 Years</option>
                    <option>5–8 Years</option>
                    <option>8+ Years</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#1E293B', marginBottom: 6 }}>
                    Work Mode
                  </label>
                  <select
                    value={form.workMode}
                    onChange={(e) => setForm({ ...form, workMode: e.target.value })}
                    style={{ width: '100%', padding: '11px 12px', borderRadius: 10, border: '1px solid rgba(148,163,184,0.35)', fontSize: 14, background: '#fff' }}
                  >
                    <option>Hybrid</option>
                    <option>Remote</option>
                    <option>On-site</option>
                    <option>Any</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#1E293B', marginBottom: 6 }}>
                    Alert Frequency
                  </label>
                  <select
                    value={form.frequency}
                    onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                    style={{ width: '100%', padding: '11px 12px', borderRadius: 10, border: '1px solid rgba(148,163,184,0.35)', fontSize: 14, background: '#fff' }}
                  >
                    <option>Instant</option>
                    <option>Daily Digest</option>
                    <option>Weekly Summary</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#1E293B', marginBottom: 6 }}>
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '11px 14px', borderRadius: 10, border: '1px solid rgba(148,163,184,0.35)', fontSize: 14, outline: 'none' }}
                />
              </div>

              <button
                type="submit"
                style={{ background: 'linear-gradient(135deg, #4338CA, #6D28D9)', color: '#fff', border: 'none', borderRadius: 12, padding: '13px 20px', fontWeight: 700, fontSize: 15, cursor: 'pointer', marginTop: 4 }}
              >
                Create Free Job Alert
              </button>
            </form>
          )}
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 22, border: '1px solid rgba(148,163,184,0.22)' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700, color: '#0F172A' }}>Why JobNest Alerts?</h3>
            <div style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <Sparkles size={18} color="#4338CA" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#1E293B' }}>Skill-Matched Roles</div>
                  <div style={{ fontSize: 13.5, color: '#64748B', lineHeight: 1.5 }}>Only receive openings that match your tech stack and experience band.</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <Clock size={18} color="#16A34A" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#1E293B' }}>Early-Applicant Advantage</div>
                  <div style={{ fontSize: 13.5, color: '#64748B', lineHeight: 1.5 }}>Apply within the first few hours of a job going live on JobNest.</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <MapPin size={18} color="#6D28D9" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#1E293B' }}>Verified Employers Only</div>
                  <div style={{ fontSize: 13.5, color: '#64748B', lineHeight: 1.5 }}>Every company is domain-verified before they can post openings.</div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ background: '#EEF2FF', borderRadius: 16, padding: 22, border: '1px solid rgba(67,56,202,0.18)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14, color: '#4338CA', marginBottom: 6 }}>
              <Briefcase size={16} /> Pro Tip
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: '#3730A3', lineHeight: 1.55 }}>
              Complete your JobNest profile and take a Skill Assessment to get 3x higher recruiter response rates when you apply.
            </p>
          </div>
        </div>
      </div>
    </PublicPageLayout>
  );
}
