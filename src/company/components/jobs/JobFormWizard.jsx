import { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Plus,
  Save,
  Send,
  X,
} from 'lucide-react';

const SECTIONS = [
  { id: 1, title: 'Basic Info' },
  { id: 2, title: 'Location & Work' },
  { id: 3, title: 'Experience' },
  { id: 4, title: 'Compensation' },
  { id: 5, title: 'Skills' },
  { id: 6, title: 'Description' },
  { id: 7, title: 'Settings & Publish' },
];

const DEFAULT_FORM = {
  title: '',
  department: 'Engineering',
  category: 'Software & IT',
  employmentType: 'Full-time',
  vacancies: 1,
  recruiterAssigned: '',
  country: '',
  state: '',
  city: '',
  location: '',
  workMode: 'Hybrid',
  officeLocation: '',
  travelRequirements: 'None',
  experienceLevel: 'Mid-Level',
  minExperience: 1,
  maxExperience: 4,
  educationQualification: "Bachelor's Degree",
  requiredDegree: '',
  requiredCertifications: '',
  industryExperience: '',
  salaryType: 'Annual',
  minSalary: '',
  maxSalary: '',
  currency: 'USD',
  salaryNegotiable: true,
  additionalCompensation: '',
  bonusIncentives: '',
  skills: [],
  preferredSkills: [],
  softSkills: [],
  toolsTech: [],
  mandatoryQualifications: '',
  additionalRequirements: '',
  overview: '',
  description: '',
  responsibilities: '',
  requiredQualifications: '',
  preferredQualifications: '',
  benefits: '',
  additionalInfo: '',
  applicationDeadline: '',
  publicationDate: new Date().toISOString().slice(0, 10),
  visibility: 'Public',
  submissionMethod: 'JobNest Portal',
  requireResume: true,
  autoExpire: false,
};

export default function JobFormWizard({ initialData, companyName, teamMembers = [], onClose, onSave }) {
  const [step, setStep] = useState(0);
  const [preview, setPreview] = useState(false);
  const [form, setForm] = useState(() => ({
    ...DEFAULT_FORM,
    ...(initialData || {}),
    skills: Array.isArray(initialData?.skills) ? initialData.skills : [],
    preferredSkills: Array.isArray(initialData?.preferredSkills) ? initialData.preferredSkills : [],
    softSkills: Array.isArray(initialData?.softSkills) ? initialData.softSkills : [],
    toolsTech: Array.isArray(initialData?.toolsTech) ? initialData.toolsTech : [],
  }));
  const [skillInputs, setSkillInputs] = useState({ skills: '', preferredSkills: '', softSkills: '', toolsTech: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const addTag = (field) => {
    const val = (skillInputs[field] || '').trim();
    if (!val) return;
    if (!form[field].some((s) => s.toLowerCase() === val.toLowerCase())) {
      setField(field, [...form[field], val]);
    }
    setSkillInputs((prev) => ({ ...prev, [field]: '' }));
  };

  const removeTag = (field, tag) => {
    setField(
      field,
      form[field].filter((s) => s !== tag)
    );
  };

  const validate = (isPublish) => {
    if (!form.title.trim()) return 'Job Title is required.';
    if (isPublish && !form.description.trim()) return 'Job Description is required to publish.';
    const minS = Number(form.minSalary) || 0;
    const maxS = Number(form.maxSalary) || 0;
    if (minS > 0 && maxS > 0 && minS > maxS) return 'Minimum salary cannot exceed maximum salary.';
    return '';
  };

  const handleAction = async (status) => {
    const err = validate(status === 'Active');
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({ ...form, status }, initialData?.id);
    } catch (e) {
      setError(e?.message || 'Failed to save job.');
    } finally {
      setSaving(false);
    }
  };

  if (preview) {
    return (
      <div className="cp-card" style={{ borderRadius: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--cp-border)' }}>
          <div>
            <span className="cp-badge cp-badge-purple">Candidate Preview</span>
            <h2 style={{ fontSize: 20, fontWeight: 800, margin: '6px 0 2px' }}>{form.title || 'Untitled Job'}</h2>
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
              {companyName || 'Company'} • {form.location || [form.city, form.state, form.country].filter(Boolean).join(', ') || 'Remote'} • {form.workMode} • {form.employmentType}
            </div>
          </div>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setPreview(false)}>
            Back to Editing
          </button>
        </div>

        <div className="cp-grid-3" style={{ marginBottom: 16, fontSize: 13.5 }}>
          <div><strong>Department:</strong> {form.department}</div>
          <div><strong>Experience:</strong> {form.minExperience} - {form.maxExperience} yrs ({form.experienceLevel})</div>
          <div><strong>Salary:</strong> {form.minSalary && form.maxSalary ? `${form.currency} ${form.minSalary} - ${form.maxSalary} (${form.salaryType})` : 'Competitive'}</div>
          <div><strong>Vacancies:</strong> {form.vacancies}</div>
          <div><strong>Deadline:</strong> {form.applicationDeadline || 'Open until filled'}</div>
        </div>

        {form.skills.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <strong style={{ fontSize: 13 }}>Required Skills:</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {form.skills.map((s) => <span key={s} className="cp-badge cp-badge-purple">{s}</span>)}
            </div>
          </div>
        )}

        <div style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
          {form.overview && <p><strong>Overview:</strong><br />{form.overview}</p>}
          <p><strong>Description:</strong><br />{form.description || 'No description provided.'}</p>
          {form.responsibilities && <p><strong>Responsibilities:</strong><br />{form.responsibilities}</p>}
          {form.benefits && <p><strong>Benefits:</strong><br />{form.benefits}</p>}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--cp-border)' }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setPreview(false)}>Edit Job</button>
          <button type="button" className="cp-btn cp-btn-primary" disabled={saving} onClick={() => handleAction('Active')}>
            <Send size={15} /> Publish Job
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cp-card" style={{ borderRadius: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
            {initialData?.id ? `Edit Job (${initialData.jobCode || initialData.id})` : 'Create & Publish Job'}
          </h2>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '2px 0 0' }}>
            Complete all relevant sections or save as a draft anytime.
          </p>
        </div>
        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={onClose}>
          <X size={16} /> Cancel
        </button>
      </div>

      {/* Progress Stepper */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 12, marginBottom: 16, borderBottom: '1px solid var(--cp-border)' }}>
        {SECTIONS.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(idx)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 8,
              border: `1px solid ${idx === step ? '#7000CC' : 'var(--cp-border)'}`,
              background: idx === step ? '#F3E8FF' : idx < step ? '#F0FDF4' : '#fff',
              color: idx === step ? '#7000CC' : idx < step ? '#16A34A' : 'var(--cp-text-muted)',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {idx < step ? <CheckCircle2 size={14} /> : <span>{s.id}.</span>}
            <span>{s.title}</span>
          </button>
        ))}
      </div>

      {error && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--cp-error-bg)', color: 'var(--cp-error)', fontSize: 13, fontWeight: 600, marginBottom: 14 }}>
          {error}
        </div>
      )}

      {step === 0 && (
        <div className="cp-grid-3">
          <div>
            <label className="cp-label">Job Title *</label>
            <input className="cp-input" placeholder="e.g. Senior Frontend Engineer" value={form.title} onChange={(e) => setField('title', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Department</label>
            <input className="cp-input" value={form.department} onChange={(e) => setField('department', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Job Category</label>
            <input className="cp-input" value={form.category} onChange={(e) => setField('category', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Employment Type</label>
            <select className="cp-select" value={form.employmentType} onChange={(e) => setField('employmentType', e.target.value)}>
              {['Full-time', 'Part-time', 'Contract', 'Internship', 'Temporary'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="cp-label">Number of Vacancies</label>
            <input type="number" min="1" className="cp-input" value={form.vacancies} onChange={(e) => setField('vacancies', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Recruiter Assignment</label>
            <select className="cp-select" value={form.recruiterAssigned} onChange={(e) => setField('recruiterAssigned', e.target.value)}>
              <option value="">Select Recruiter</option>
              {teamMembers.map((m) => (
                <option key={m.id || m.email} value={m.name || m.email}>{m.name || m.email} ({m.role})</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="cp-grid-3">
          <div>
            <label className="cp-label">Country</label>
            <input className="cp-input" value={form.country} onChange={(e) => setField('country', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">State</label>
            <input className="cp-input" value={form.state} onChange={(e) => setField('state', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">City</label>
            <input className="cp-input" value={form.city} onChange={(e) => setField('city', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Full Location Display</label>
            <input className="cp-input" placeholder="e.g. Bengaluru, Karnataka" value={form.location} onChange={(e) => setField('location', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Work Mode</label>
            <select className="cp-select" value={form.workMode} onChange={(e) => setField('workMode', e.target.value)}>
              {['On-site', 'Hybrid', 'Remote'].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="cp-label">Office Location</label>
            <input className="cp-input" value={form.officeLocation} onChange={(e) => setField('officeLocation', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Travel Requirements</label>
            <input className="cp-input" value={form.travelRequirements} onChange={(e) => setField('travelRequirements', e.target.value)} />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="cp-grid-3">
          <div>
            <label className="cp-label">Experience Level</label>
            <select className="cp-select" value={form.experienceLevel} onChange={(e) => setField('experienceLevel', e.target.value)}>
              {['Entry-Level', 'Mid-Level', 'Senior', 'Lead / Principal', 'Executive'].map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="cp-label">Min Experience (Years)</label>
            <input type="number" min="0" className="cp-input" value={form.minExperience} onChange={(e) => setField('minExperience', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Max Experience (Years)</label>
            <input type="number" min="0" className="cp-input" value={form.maxExperience} onChange={(e) => setField('maxExperience', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Education Qualification</label>
            <input className="cp-input" value={form.educationQualification} onChange={(e) => setField('educationQualification', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Required Certifications</label>
            <input className="cp-input" value={form.requiredCertifications} onChange={(e) => setField('requiredCertifications', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Industry Experience</label>
            <input className="cp-input" value={form.industryExperience} onChange={(e) => setField('industryExperience', e.target.value)} />
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="cp-grid-3">
          <div>
            <label className="cp-label">Salary Type</label>
            <select className="cp-select" value={form.salaryType} onChange={(e) => setField('salaryType', e.target.value)}>
              {['Annual', 'Monthly', 'Hourly'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="cp-label">Minimum Salary</label>
            <input type="number" min="0" className="cp-input" value={form.minSalary} onChange={(e) => setField('minSalary', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Maximum Salary</label>
            <input type="number" min="0" className="cp-input" value={form.maxSalary} onChange={(e) => setField('maxSalary', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Currency</label>
            <select className="cp-select" value={form.currency} onChange={(e) => setField('currency', e.target.value)}>
              {['USD', 'INR', 'EUR', 'GBP'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="cp-label">Bonus & Incentives</label>
            <input className="cp-input" value={form.bonusIncentives} onChange={(e) => setField('bonusIncentives', e.target.value)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 24 }}>
            <input type="checkbox" id="jobSalNeg" checked={form.salaryNegotiable} onChange={(e) => setField('salaryNegotiable', e.target.checked)} />
            <label htmlFor="jobSalNeg" style={{ fontSize: 13.5, fontWeight: 500 }}>Salary Negotiable</label>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="cp-grid-2">
          {[
            { key: 'skills', label: 'Required Technical Skills' },
            { key: 'preferredSkills', label: 'Preferred Technical Skills' },
            { key: 'softSkills', label: 'Soft Skills' },
            { key: 'toolsTech', label: 'Required Tools & Technologies' },
          ].map(({ key, label }) => (
            <div key={key}>
              <label className="cp-label">{label}</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="cp-input"
                  placeholder="Add & press Enter"
                  value={skillInputs[key]}
                  onChange={(e) => setSkillInputs((p) => ({ ...p, [key]: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag(key))}
                />
                <button type="button" className="cp-btn cp-btn-secondary" onClick={() => addTag(key)}>
                  <Plus size={14} />
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {form[key].map((tag) => (
                  <span key={tag} className="cp-badge cp-badge-purple">
                    {tag}
                    <X size={12} style={{ cursor: 'pointer' }} onClick={() => removeTag(key, tag)} />
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {step === 5 && (
        <div className="cp-grid-2">
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="cp-label">Job Overview</label>
            <textarea className="cp-textarea" rows={2} value={form.overview} onChange={(e) => setField('overview', e.target.value)} />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="cp-label">Job Description *</label>
            <textarea className="cp-textarea" rows={4} value={form.description} onChange={(e) => setField('description', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Key Responsibilities</label>
            <textarea className="cp-textarea" rows={3} value={form.responsibilities} onChange={(e) => setField('responsibilities', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Benefits & Perks</label>
            <textarea className="cp-textarea" rows={3} value={form.benefits} onChange={(e) => setField('benefits', e.target.value)} />
          </div>
        </div>
      )}

      {step === 6 && (
        <div className="cp-grid-3">
          <div>
            <label className="cp-label">Application Deadline</label>
            <input type="date" className="cp-input" value={form.applicationDeadline} onChange={(e) => setField('applicationDeadline', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Publication Date</label>
            <input type="date" className="cp-input" value={form.publicationDate} onChange={(e) => setField('publicationDate', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Job Visibility</label>
            <select className="cp-select" value={form.visibility} onChange={(e) => setField('visibility', e.target.value)}>
              {['Public', 'Internal Only', 'Private Link'].map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" id="reqResume" checked={form.requireResume} onChange={(e) => setField('requireResume', e.target.checked)} />
            <label htmlFor="reqResume" style={{ fontSize: 13.5, fontWeight: 500 }}>Require Resume</label>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" id="autoExp" checked={form.autoExpire} onChange={(e) => setField('autoExpire', e.target.checked)} />
            <label htmlFor="autoExp" style={{ fontSize: 13.5, fontWeight: 500 }}>Auto-expire on deadline</label>
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--cp-border)', flexWrap: 'wrap', gap: 10 }}>
        <button type="button" className="cp-btn cp-btn-secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          <ChevronLeft size={16} /> Previous
        </button>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setPreview(true)}>
            <Eye size={15} /> Preview Job
          </button>
          <button type="button" className="cp-btn cp-btn-secondary" disabled={saving} onClick={() => handleAction('Draft')}>
            <Save size={15} /> Save as Draft
          </button>
          {step < SECTIONS.length - 1 ? (
            <button type="button" className="cp-btn cp-btn-primary" onClick={() => setStep((s) => s + 1)}>
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button type="button" className="cp-btn cp-btn-primary" disabled={saving} onClick={() => handleAction('Active')}>
              <Send size={15} /> Publish Job
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
