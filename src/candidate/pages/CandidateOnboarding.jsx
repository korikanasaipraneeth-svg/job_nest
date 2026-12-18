import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ArrowRight, ArrowLeft, Loader2 } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import '../candidate.css';

export default function CandidateOnboarding() {
  const navigate = useNavigate();
  const { candidate, setCandidate, apiFetch } = useCandidateAuth();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: candidate?.fullName || '',
    photoUrl: candidate?.photoUrl || '',
    location: candidate?.location || '',
    highestEducation: candidate?.highestEducation || '',
    totalExperience: candidate?.totalExperience || '',
    currentDesignation: candidate?.currentDesignation || '',
    skillsInput: (candidate?.skills || []).join(', '),
    preferredRoles: candidate?.preferredRoles || '',
    preferredLocations: candidate?.preferredLocations || '',
    preferredEmploymentType: candidate?.preferredEmploymentType || 'Full-time',
    expectedSalary: candidate?.expectedSalary || '',
    noticePeriod: candidate?.noticePeriod || 'Immediate',
  });

  const handleSave = async (complete = false) => {
    setSaving(true);
    try {
      const skills = form.skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiFetch('/api/candidate/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: form.fullName,
          photoUrl: form.photoUrl,
          location: form.location,
          highestEducation: form.highestEducation,
          totalExperience: form.totalExperience,
          currentDesignation: form.currentDesignation,
          skills,
          preferredRoles: form.preferredRoles,
          preferredLocations: form.preferredLocations,
          preferredEmploymentType: form.preferredEmploymentType,
          expectedSalary: form.expectedSalary,
          noticePeriod: form.noticePeriod,
          onboardingCompleted: complete ? true : candidate?.onboardingCompleted,
        }),
      });
      setCandidate(res.candidate);
      if (complete) {
        navigate('/candidate/dashboard', { replace: true });
      } else {
        setStep((s) => Math.min(3, s + 1));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cp-auth-shell">
      <div className="cp-auth-card cp-auth-wide">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div className="cp-brand-row" style={{ marginBottom: 0 }}>
            <div className="cp-brand-mark">J</div>
            <span className="cp-brand-name">JobNest Onboarding</span>
          </div>
          <span className="cp-badge cp-badge-primary">Step {step} of 3</span>
        </div>

        <div style={{ height: 6, background: '#F1F5F9', borderRadius: 999, overflow: 'hidden', marginBottom: 24 }}>
          <div style={{ height: '100%', width: `${(step / 3) * 100}%`, background: 'var(--cp-primary)', transition: 'width 0.3s ease' }} />
        </div>

        {step === 1 && (
          <div>
            <h2 className="cp-auth-title">Basic Details</h2>
            <p className="cp-auth-subtitle">Tell us who you are and where you&apos;re based.</p>

            <div className="cp-form-group">
              <label className="cp-label">Full Name</label>
              <input className="cp-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Current Location</label>
              <input className="cp-input" placeholder="e.g., Bengaluru, Karnataka" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Highest Education</label>
              <input className="cp-input" placeholder="e.g., B.Tech Computer Science" value={form.highestEducation} onChange={(e) => setForm({ ...form, highestEducation: e.target.value })} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 className="cp-auth-title">Experience &amp; Skills</h2>
            <p className="cp-auth-subtitle">Help recruiters match you with the right roles.</p>

            <div className="cp-grid-2">
              <div className="cp-form-group">
                <label className="cp-label">Total Experience</label>
                <input className="cp-input" placeholder="e.g., 3 years" value={form.totalExperience} onChange={(e) => setForm({ ...form, totalExperience: e.target.value })} />
              </div>
              <div className="cp-form-group">
                <label className="cp-label">Current Designation</label>
                <input className="cp-input" placeholder="e.g., Frontend Engineer" value={form.currentDesignation} onChange={(e) => setForm({ ...form, currentDesignation: e.target.value })} />
              </div>
            </div>

            <div className="cp-form-group">
              <label className="cp-label">Key Skills (comma-separated)</label>
              <input className="cp-input" placeholder="React, TypeScript, Node.js, SQL" value={form.skillsInput} onChange={(e) => setForm({ ...form, skillsInput: e.target.value })} />
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 className="cp-auth-title">Career Preferences</h2>
            <p className="cp-auth-subtitle">Set your job preferences. You can update these anytime.</p>

            <div className="cp-grid-2">
              <div className="cp-form-group">
                <label className="cp-label">Preferred Job Roles</label>
                <input className="cp-input" placeholder="e.g., Senior Frontend Engineer" value={form.preferredRoles} onChange={(e) => setForm({ ...form, preferredRoles: e.target.value })} />
              </div>
              <div className="cp-form-group">
                <label className="cp-label">Preferred Work Location</label>
                <input className="cp-input" placeholder="e.g., Bengaluru / Remote" value={form.preferredLocations} onChange={(e) => setForm({ ...form, preferredLocations: e.target.value })} />
              </div>
            </div>

            <div className="cp-grid-3">
              <div className="cp-form-group">
                <label className="cp-label">Employment Type</label>
                <select className="cp-select" value={form.preferredEmploymentType} onChange={(e) => setForm({ ...form, preferredEmploymentType: e.target.value })}>
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                </select>
              </div>
              <div className="cp-form-group">
                <label className="cp-label">Expected Salary</label>
                <input className="cp-input" placeholder="e.g., ₹18L - ₹24L" value={form.expectedSalary} onChange={(e) => setForm({ ...form, expectedSalary: e.target.value })} />
              </div>
              <div className="cp-form-group">
                <label className="cp-label">Notice Period</label>
                <select className="cp-select" value={form.noticePeriod} onChange={(e) => setForm({ ...form, noticePeriod: e.target.value })}>
                  <option value="Immediate">Immediate</option>
                  <option value="15 Days">15 Days</option>
                  <option value="30 Days">30 Days</option>
                  <option value="60 Days">60 Days</option>
                  <option value="90 Days">90 Days</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--cp-border)' }}>
          <div style={{ display: 'flex', gap: 10 }}>
            {step > 1 && (
              <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft size={16} /> Back
              </button>
            )}
            <button type="button" className="cp-btn cp-btn-secondary" onClick={() => handleSave(true)} disabled={saving}>
              Skip to Dashboard
            </button>
          </div>

          {step < 3 ? (
            <button type="button" className="cp-btn cp-btn-primary" onClick={() => handleSave(false)} disabled={saving}>
              {saving ? <Loader2 size={16} /> : <>Save &amp; Continue <ArrowRight size={16} /></>}
            </button>
          ) : (
            <button type="button" className="cp-btn cp-btn-primary" onClick={() => handleSave(true)} disabled={saving}>
              {saving ? <Loader2 size={16} /> : <><CheckCircle2 size={16} /> Complete Setup</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
