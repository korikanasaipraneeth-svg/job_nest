import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  User,
  GraduationCap,
  Briefcase,
  FileText,
  HelpCircle,
  ClipboardCheck,
  AlertCircle,
} from 'lucide-react';

const STEPS = [
  { id: 1, label: 'Personal', icon: User },
  { id: 2, label: 'Education', icon: GraduationCap },
  { id: 3, label: 'Professional', icon: Briefcase },
  { id: 4, label: 'Documents', icon: FileText },
  { id: 5, label: 'Questions', icon: HelpCircle },
  { id: 6, label: 'Review', icon: ClipboardCheck },
];

export default function ApplicationWizardModal({
  job,
  candidate,
  resumes = [],
  apiFetch,
  onClose,
  onSuccess,
}) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');

  // Step 1: Personal Info
  const [personalInfo, setPersonalInfo] = useState({
    fullName: candidate?.fullName || '',
    email: candidate?.email || '',
    phone: candidate?.phone || '',
    location: candidate?.location || '',
    linkedin: candidate?.linkedin || '',
    github: candidate?.github || '',
    portfolio: candidate?.portfolio || '',
  });

  // Step 2: Education
  const firstEdu = Array.isArray(candidate?.education) && candidate.education[0] ? candidate.education[0] : {};
  const [education, setEducation] = useState({
    qualification: firstEdu.qualification || 'B.Tech / B.E.',
    degree: firstEdu.degree || '',
    specialization: firstEdu.specialization || '',
    institution: firstEdu.institution || firstEdu.college || '',
    graduationYear: firstEdu.graduationYear || firstEdu.year || '',
    score: firstEdu.score || firstEdu.cgpa || '',
  });

  // Step 3: Professional
  const [professionalInfo, setProfessionalInfo] = useState({
    employmentStatus: candidate?.experience?.length ? 'Experienced' : 'Fresher',
    totalExperience: candidate?.totalExperience || (candidate?.experience?.length ? '2+ years' : '0 years'),
    currentCompany: candidate?.currentCompany || '',
    currentDesignation: candidate?.currentDesignation || candidate?.headline || '',
    noticePeriod: candidate?.noticePeriod || 'Immediate',
    skills: Array.isArray(candidate?.skills) ? candidate.skills.join(', ') : '',
  });

  // Step 4: Documents
  const [selectedResumeId, setSelectedResumeId] = useState(resumes[0]?.id || '');
  const [coverLetter, setCoverLetter] = useState('');

  // Step 5: Employer Questions
  const employerQuestions = Array.isArray(job?.questions) ? job.questions : [];
  const [answers, setAnswers] = useState({});

  // Step 6: Declaration
  const [declared, setDeclared] = useState(false);

  const validateCurrentStep = () => {
    setError('');
    if (step === 1) {
      if (!personalInfo.fullName.trim() || !personalInfo.email.trim()) {
        setError('Full name and email address are required.');
        return false;
      }
    }
    if (step === 6 && !declared) {
      setError('Please confirm the declaration before submitting.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setStep((s) => Math.min(6, s + 1));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateCurrentStep()) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch('/api/candidate/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: job.id,
          personalInfo,
          education: [education],
          professionalInfo,
          resumeId: selectedResumeId || undefined,
          coverLetter: coverLetter.trim() || undefined,
          answers: employerQuestions.map((q, idx) => ({
            question: q.question || q,
            answer: answers[idx] || '',
          })),
        }),
      });
      const ref = res?.application?.referenceNumber || res?.application?.id || 'CONFIRMED';
      setSubmittedRef(ref);
      onSuccess?.(res.application);
    } catch (err) {
      setError(err.message || 'Failed to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        zIndex: 80,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="cp-card"
        style={{
          maxWidth: 680,
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          style={{ position: 'absolute', top: 14, right: 14, background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <X size={20} color="#667085" />
        </button>

        {submittedRef ? (
          <div style={{ textAlign: 'center', padding: '24px 12px' }}>
            <CheckCircle2 size={48} color="#059669" style={{ margin: '0 auto 12px' }} />
            <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700, color: '#172033' }}>
              Application Submitted!
            </h2>
            <p style={{ margin: '0 0 12px', fontSize: 13.5, color: '#475467' }}>
              Your application for <strong>{job.title}</strong> at <strong>{job.company}</strong> has been sent to the hiring team.
            </p>
            <div style={{ display: 'inline-block', padding: '8px 16px', borderRadius: 8, background: '#F6EDFF', color: '#7000C8', fontWeight: 700, fontSize: 13, marginBottom: 18 }}>
              Reference: {submittedRef}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              <Link to="/candidate/applications" className="cp-btn cp-btn-primary">
                Track Application
              </Link>
              <button type="button" className="cp-btn cp-btn-secondary" onClick={onClose}>
                Back to Jobs
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#172033' }}>
                Apply to {job.title}
              </h3>
              <div style={{ fontSize: 12.5, color: '#667085' }}>{job.company} • {job.location}</div>
            </div>

            {/* Stepper */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingBottom: 10, borderBottom: '1px solid var(--cp-border)' }}>
              {STEPS.map((s) => {
                const Icon = s.icon;
                const active = step === s.id;
                const done = step > s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => s.id < step && setStep(s.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '5px 10px',
                      borderRadius: 999,
                      fontSize: 11.5,
                      fontWeight: 600,
                      border: '1px solid',
                      borderColor: active ? '#7000C8' : done ? '#D8B4FE' : 'var(--cp-border)',
                      background: active ? '#7000C8' : done ? '#F6EDFF' : '#fff',
                      color: active ? '#fff' : done ? '#7000C8' : '#667085',
                      cursor: s.id < step ? 'pointer' : 'default',
                    }}
                  >
                    <Icon size={12} /> {s.id}. {s.label}
                  </button>
                );
              })}
            </div>

            {error && (
              <div className="cp-alert cp-alert-error">
                <AlertCircle size={15} /> <span>{error}</span>
              </div>
            )}

            {/* Step 1: Personal */}
            {step === 1 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Full Name *</label>
                  <input className="cp-input" value={personalInfo.fullName} onChange={(e) => setPersonalInfo({ ...personalInfo, fullName: e.target.value })} required />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Email Address *</label>
                  <input className="cp-input" type="email" value={personalInfo.email} onChange={(e) => setPersonalInfo({ ...personalInfo, email: e.target.value })} required />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Mobile Number</label>
                  <input className="cp-input" value={personalInfo.phone} onChange={(e) => setPersonalInfo({ ...personalInfo, phone: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Current Location</label>
                  <input className="cp-input" value={personalInfo.location} onChange={(e) => setPersonalInfo({ ...personalInfo, location: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>LinkedIn URL</label>
                  <input className="cp-input" value={personalInfo.linkedin} onChange={(e) => setPersonalInfo({ ...personalInfo, linkedin: e.target.value })} placeholder="https://linkedin.com/in/..." />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Portfolio / GitHub URL</label>
                  <input className="cp-input" value={personalInfo.portfolio} onChange={(e) => setPersonalInfo({ ...personalInfo, portfolio: e.target.value })} placeholder="https://github.com/..." />
                </div>
              </div>
            )}

            {/* Step 2: Education */}
            {step === 2 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Highest Qualification</label>
                  <input className="cp-input" value={education.qualification} onChange={(e) => setEducation({ ...education, qualification: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Degree / Specialization</label>
                  <input className="cp-input" value={education.specialization} onChange={(e) => setEducation({ ...education, specialization: e.target.value })} placeholder="e.g. Computer Science" />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>College / University</label>
                  <input className="cp-input" value={education.institution} onChange={(e) => setEducation({ ...education, institution: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Graduation Year & CGPA</label>
                  <input className="cp-input" value={education.graduationYear} onChange={(e) => setEducation({ ...education, graduationYear: e.target.value })} placeholder="e.g. 2024 • 8.5 CGPA" />
                </div>
              </div>
            )}

            {/* Step 3: Professional */}
            {step === 3 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Candidate Type</label>
                  <select className="cp-select" value={professionalInfo.employmentStatus} onChange={(e) => setProfessionalInfo({ ...professionalInfo, employmentStatus: e.target.value })}>
                    <option value="Fresher">Fresher</option>
                    <option value="Experienced">Experienced</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Total Experience</label>
                  <input className="cp-input" value={professionalInfo.totalExperience} onChange={(e) => setProfessionalInfo({ ...professionalInfo, totalExperience: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Current Company</label>
                  <input className="cp-input" value={professionalInfo.currentCompany} onChange={(e) => setProfessionalInfo({ ...professionalInfo, currentCompany: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Notice Period</label>
                  <input className="cp-input" value={professionalInfo.noticePeriod} onChange={(e) => setProfessionalInfo({ ...professionalInfo, noticePeriod: e.target.value })} />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Technical Skills</label>
                  <input className="cp-input" value={professionalInfo.skills} onChange={(e) => setProfessionalInfo({ ...professionalInfo, skills: e.target.value })} placeholder="React, Node.js, TypeScript..." />
                </div>
              </div>
            )}

            {/* Step 4: Documents */}
            {step === 4 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Select Resume</label>
                  {resumes.length > 0 ? (
                    <select className="cp-select" value={selectedResumeId} onChange={(e) => setSelectedResumeId(e.target.value)}>
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>{r.title || r.fileName || 'Resume'}</option>
                      ))}
                    </select>
                  ) : (
                    <div style={{ fontSize: 12.5, color: '#667085', background: '#F8F9FC', padding: 10, borderRadius: 8 }}>
                      No uploaded resumes found. Your profile will be attached, or upload one in <Link to="/candidate/resumes">Resume Tools</Link>.
                    </div>
                  )}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Cover Letter (Optional)</label>
                  <textarea className="cp-input" rows={4} value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} placeholder="Briefly explain why you are a great fit..." />
                </div>
              </div>
            )}

            {/* Step 5: Employer Questions */}
            {step === 5 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {employerQuestions.length === 0 ? (
                  <div style={{ fontSize: 13, color: '#667085', background: '#F8F9FC', padding: 14, borderRadius: 8 }}>
                    No additional employer-specific questions are required for this role. Click Next to review your application.
                  </div>
                ) : (
                  employerQuestions.map((q, idx) => (
                    <div key={idx}>
                      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
                        {q.question || q}
                      </label>
                      <input
                        className="cp-input"
                        value={answers[idx] || ''}
                        onChange={(e) => setAnswers({ ...answers, [idx]: e.target.value })}
                      />
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Step 6: Review */}
            {step === 6 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                <div style={{ background: '#F8F9FC', padding: 12, borderRadius: 8 }}>
                  <strong>Personal:</strong> {personalInfo.fullName} ({personalInfo.email}) • {personalInfo.location || 'N/A'}
                </div>
                <div style={{ background: '#F8F9FC', padding: 12, borderRadius: 8 }}>
                  <strong>Education:</strong> {education.qualification} {education.specialization ? `in ${education.specialization}` : ''} {education.institution ? `• ${education.institution}` : ''}
                </div>
                <div style={{ background: '#F8F9FC', padding: 12, borderRadius: 8 }}>
                  <strong>Professional:</strong> {professionalInfo.employmentStatus} ({professionalInfo.totalExperience}) • Skills: {professionalInfo.skills || 'N/A'}
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
                  <input type="checkbox" checked={declared} onChange={(e) => setDeclared(e.target.checked)} />
                  I confirm that all information provided is accurate and complete.
                </label>
              </div>
            )}

            {/* Navigation Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid var(--cp-border)' }}>
              <button
                type="button"
                className="cp-btn cp-btn-secondary"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
              >
                <ChevronLeft size={14} /> Previous
              </button>
              {step < 6 ? (
                <button type="button" className="cp-btn cp-btn-primary" onClick={handleNext}>
                  Next <ChevronRight size={14} />
                </button>
              ) : (
                <button type="submit" className="cp-btn cp-btn-primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Confirm & Submit Application'}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
