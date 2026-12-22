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

const STEPS = [
  { id: 'A', title: 'Basic Info' },
  { id: 'B', title: 'Location & Work' },
  { id: 'C', title: 'Requirements' },
  { id: 'D', title: 'Compensation' },
  { id: 'E', title: 'Job Description' },
  { id: 'F', title: 'Hiring Plan' },
  { id: 'G', title: 'Review & Submit' },
];

const INITIAL_FORM = {
  title: '',
  department: 'Engineering',
  category: 'Software & IT',
  headcount: 1,
  employmentType: 'Full-time',
  priority: 'Medium',
  positionType: 'New Position',
  replacementEmployee: '',
  hiringReason: '',
  country: '',
  state: '',
  city: '',
  officeBranch: '',
  workMode: 'Hybrid',
  workingDays: 'Mon - Fri',
  shiftTiming: 'Day Shift',
  workingHours: '9:00 AM - 6:00 PM',
  travelRequirements: 'None',
  minExperience: 1,
  maxExperience: 5,
  minEducation: "Bachelor's Degree",
  preferredEducation: '',
  requiredSkills: [],
  preferredSkills: [],
  certifications: '',
  languageRequirements: 'English',
  additionalQualifications: '',
  minSalary: '',
  maxSalary: '',
  currency: 'USD',
  salaryPeriod: 'Annual',
  variablePay: '',
  performanceBonus: '',
  additionalBenefits: '',
  recruitmentBudget: '',
  negotiableSalary: true,
  description: {
    overview: '',
    responsibilities: '',
    requiredSkillsText: '',
    preferredSkillsText: '',
    educationRequirements: '',
    experienceRequirements: '',
    benefits: '',
    additionalInfo: '',
  },
  hiringManager: '',
  assignedRecruiter: '',
  interviewPanel: [],
  expectedJoiningDate: '',
  targetCompletionDate: '',
  interviewRounds: 3,
  interviewType: 'Technical + HR',
  recruitmentTimeline: '30 Days',
  hiringBudget: '',
  approver: '',
  supportingDocuments: [],
};

export default function RequisitionWizard({ initialData, teamMembers = [], onClose, onSaved }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
    ...(initialData || {}),
    description: {
      ...INITIAL_FORM.description,
      ...(typeof initialData?.description === 'object' ? initialData.description : { overview: initialData?.description || '' }),
    },
  }));
  const [reqSkillInput, setReqSkillInput] = useState('');
  const [prefSkillInput, setPrefSkillInput] = useState('');
  const [previewDesc, setPreviewDesc] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));
  const setDescField = (key, val) =>
    setForm((prev) => ({ ...prev, description: { ...prev.description, [key]: val } }));

  const addSkill = (field, inputVal, setInput) => {
    const trimmed = inputVal.trim();
    if (!trimmed) return;
    if (form[field].some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setInput('');
      return;
    }
    setField(field, [...form[field], trimmed]);
    setInput('');
  };

  const removeSkill = (field, skill) => {
    setField(
      field,
      form[field].filter((s) => s !== skill)
    );
  };

  const validateStep = () => {
    setError('');
    if (step === 0) {
      if (!form.title.trim()) return 'Job Title / Designation is required.';
      if (!form.department.trim()) return 'Department is required.';
      if (Number(form.headcount) < 1) return 'Number of openings must be at least 1.';
    }
    if (step === 3) {
      const minS = Number(form.minSalary) || 0;
      const maxS = Number(form.maxSalary) || 0;
      if (minS > 0 && maxS > 0 && minS > maxS) {
        return 'Minimum salary cannot exceed maximum salary.';
      }
    }
    return '';
  };

  const handleNext = () => {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleSubmit = async (action) => {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onSaved({ ...form, action }, initialData?.id);
    } catch (e) {
      setError(e?.message || 'Failed to save requisition.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cp-card" style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
            {initialData?.id ? `Edit Requisition (${initialData.reqCode || initialData.id})` : 'Create New Hiring Requisition'}
          </h2>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Complete the sections below to save a draft or submit for approval.
          </p>
        </div>
        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={onClose}>
          <X size={16} /> Close
        </button>
      </div>

      {/* Stepper */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 12, marginBottom: 16, borderBottom: '1px solid var(--cp-border)' }}>
        {STEPS.map((s, idx) => {
          const active = idx === step;
          const done = idx < step;
          return (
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
                border: `1px solid ${active ? 'var(--cp-primary)' : 'var(--cp-border)'}`,
                background: active ? 'var(--cp-primary-light)' : done ? '#F0FDF4' : '#fff',
                color: active ? 'var(--cp-primary)' : done ? 'var(--cp-success)' : 'var(--cp-text-muted)',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {done ? <CheckCircle2 size={14} /> : <span>{s.id}.</span>}
              <span>{s.title}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--cp-error-bg)', color: 'var(--cp-error)', fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
          {error}
        </div>
      )}

      {/* SECTION A */}
      {step === 0 && (
        <div className="cp-grid-3">
          <div>
            <label className="cp-label">Job Title / Designation *</label>
            <input className="cp-input" placeholder="e.g. Senior Backend Engineer" value={form.title} onChange={(e) => setField('title', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Department *</label>
            <input className="cp-input" placeholder="e.g. Engineering" value={form.department} onChange={(e) => setField('department', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Job Category</label>
            <input className="cp-input" placeholder="e.g. Software & IT" value={form.category} onChange={(e) => setField('category', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Number of Openings *</label>
            <input type="number" min="1" className="cp-input" value={form.headcount} onChange={(e) => setField('headcount', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Employment Type</label>
            <select className="cp-select" value={form.employmentType} onChange={(e) => setField('employmentType', e.target.value)}>
              {['Full-time', 'Part-time', 'Contract', 'Internship', 'Temporary'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="cp-label">Hiring Priority</label>
            <select className="cp-select" value={form.priority} onChange={(e) => setField('priority', e.target.value)}>
              {['Low', 'Medium', 'High', 'Urgent'].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="cp-label">Position Type</label>
            <select className="cp-select" value={form.positionType} onChange={(e) => setField('positionType', e.target.value)}>
              <option value="New Position">New Position</option>
              <option value="Replacement">Replacement</option>
            </select>
          </div>
          {form.positionType === 'Replacement' && (
            <div>
              <label className="cp-label">Replacement Employee</label>
              <input className="cp-input" placeholder="Employee name / ID" value={form.replacementEmployee} onChange={(e) => setField('replacementEmployee', e.target.value)} />
            </div>
          )}
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="cp-label">Hiring Reason / Business Justification</label>
            <textarea className="cp-textarea" placeholder="Explain why this role is needed..." value={form.hiringReason} onChange={(e) => setField('hiringReason', e.target.value)} />
          </div>
        </div>
      )}

      {/* SECTION B */}
      {step === 1 && (
        <div className="cp-grid-3">
          <div>
            <label className="cp-label">Country</label>
            <input className="cp-input" placeholder="e.g. India / United States" value={form.country} onChange={(e) => setField('country', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">State</label>
            <input className="cp-input" placeholder="e.g. Karnataka / California" value={form.state} onChange={(e) => setField('state', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">City</label>
            <input className="cp-input" placeholder="e.g. Bengaluru / San Francisco" value={form.city} onChange={(e) => setField('city', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Office / Branch</label>
            <input className="cp-input" placeholder="e.g. HQ Tower B" value={form.officeBranch} onChange={(e) => setField('officeBranch', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Work Mode</label>
            <select className="cp-select" value={form.workMode} onChange={(e) => setField('workMode', e.target.value)}>
              {['On-site', 'Hybrid', 'Remote'].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="cp-label">Working Days</label>
            <input className="cp-input" value={form.workingDays} onChange={(e) => setField('workingDays', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Shift Timing</label>
            <input className="cp-input" value={form.shiftTiming} onChange={(e) => setField('shiftTiming', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Working Hours</label>
            <input className="cp-input" value={form.workingHours} onChange={(e) => setField('workingHours', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Travel Requirements</label>
            <input className="cp-input" value={form.travelRequirements} onChange={(e) => setField('travelRequirements', e.target.value)} />
          </div>
        </div>
      )}

      {/* SECTION C */}
      {step === 2 && (
        <div className="cp-grid-2">
          <div>
            <label className="cp-label">Minimum Experience (Years)</label>
            <input type="number" min="0" className="cp-input" value={form.minExperience} onChange={(e) => setField('minExperience', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Maximum Experience (Years)</label>
            <input type="number" min="0" className="cp-input" value={form.maxExperience} onChange={(e) => setField('maxExperience', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Minimum Education</label>
            <input className="cp-input" value={form.minEducation} onChange={(e) => setField('minEducation', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Preferred Education</label>
            <input className="cp-input" value={form.preferredEducation} onChange={(e) => setField('preferredEducation', e.target.value)} />
          </div>

          <div>
            <label className="cp-label">Required Skills</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="cp-input"
                placeholder="Type skill & press Add"
                value={reqSkillInput}
                onChange={(e) => setReqSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill('requiredSkills', reqSkillInput, setReqSkillInput))}
              />
              <button type="button" className="cp-btn cp-btn-secondary" onClick={() => addSkill('requiredSkills', reqSkillInput, setReqSkillInput)}>
                <Plus size={14} /> Add
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {form.requiredSkills.map((s) => (
                <span key={s} className="cp-badge cp-badge-purple">
                  {s}
                  <X size={12} style={{ cursor: 'pointer' }} onClick={() => removeSkill('requiredSkills', s)} />
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="cp-label">Preferred Skills</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="cp-input"
                placeholder="Type skill & press Add"
                value={prefSkillInput}
                onChange={(e) => setPrefSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill('preferredSkills', prefSkillInput, setPrefSkillInput))}
              />
              <button type="button" className="cp-btn cp-btn-secondary" onClick={() => addSkill('preferredSkills', prefSkillInput, setPrefSkillInput)}>
                <Plus size={14} /> Add
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {form.preferredSkills.map((s) => (
                <span key={s} className="cp-badge cp-badge-neutral">
                  {s}
                  <X size={12} style={{ cursor: 'pointer' }} onClick={() => removeSkill('preferredSkills', s)} />
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="cp-label">Certifications</label>
            <input className="cp-input" placeholder="e.g. AWS Solutions Architect" value={form.certifications} onChange={(e) => setField('certifications', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Language Requirements</label>
            <input className="cp-input" value={form.languageRequirements} onChange={(e) => setField('languageRequirements', e.target.value)} />
          </div>
        </div>
      )}

      {/* SECTION D */}
      {step === 3 && (
        <div className="cp-grid-3">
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
              {['USD', 'INR', 'EUR', 'GBP'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="cp-label">Salary Period</label>
            <select className="cp-select" value={form.salaryPeriod} onChange={(e) => setField('salaryPeriod', e.target.value)}>
              {['Annual', 'Monthly', 'Hourly'].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="cp-label">Variable Pay / Bonus</label>
            <input className="cp-input" placeholder="e.g. 15% performance bonus" value={form.variablePay} onChange={(e) => setField('variablePay', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Recruitment Budget</label>
            <input type="number" min="0" className="cp-input" placeholder="e.g. 5000" value={form.recruitmentBudget} onChange={(e) => setField('recruitmentBudget', e.target.value)} />
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" id="negSalary" checked={form.negotiableSalary} onChange={(e) => setField('negotiableSalary', e.target.checked)} />
            <label htmlFor="negSalary" style={{ fontSize: 13.5, fontWeight: 500 }}>Salary is negotiable based on experience</label>
          </div>
        </div>
      )}

      {/* SECTION E */}
      {step === 4 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setPreviewDesc((p) => !p)}>
              <Eye size={14} /> {previewDesc ? 'Edit Mode' : 'Preview Description'}
            </button>
          </div>
          {previewDesc ? (
            <div className="cp-card" style={{ background: 'var(--cp-bg)' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{form.title || 'Job Title'}</h3>
              <p style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>{form.description.overview || 'No overview provided.'}</p>
              {form.description.responsibilities && (
                <>
                  <h4 style={{ fontSize: 14, fontWeight: 700, marginTop: 12 }}>Responsibilities</h4>
                  <p style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>{form.description.responsibilities}</p>
                </>
              )}
              {form.description.benefits && (
                <>
                  <h4 style={{ fontSize: 14, fontWeight: 700, marginTop: 12 }}>Benefits</h4>
                  <p style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>{form.description.benefits}</p>
                </>
              )}
            </div>
          ) : (
            <div className="cp-grid-2">
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="cp-label">Job Overview</label>
                <textarea className="cp-textarea" placeholder="Summarize the role and impact..." value={form.description.overview} onChange={(e) => setDescField('overview', e.target.value)} />
              </div>
              <div>
                <label className="cp-label">Job Responsibilities</label>
                <textarea className="cp-textarea" placeholder="• Bullet point responsibilities..." value={form.description.responsibilities} onChange={(e) => setDescField('responsibilities', e.target.value)} />
              </div>
              <div>
                <label className="cp-label">Benefits & Perks</label>
                <textarea className="cp-textarea" placeholder="Health insurance, remote stipend..." value={form.description.benefits} onChange={(e) => setDescField('benefits', e.target.value)} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION F */}
      {step === 5 && (
        <div className="cp-grid-3">
          <div>
            <label className="cp-label">Hiring Manager</label>
            <select className="cp-select" value={form.hiringManager} onChange={(e) => setField('hiringManager', e.target.value)}>
              <option value="">Select Hiring Manager</option>
              {teamMembers.map((m) => (
                <option key={m.id || m.email} value={m.name || m.email}>{m.name || m.email} ({m.role})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="cp-label">Assigned Recruiter</label>
            <select className="cp-select" value={form.assignedRecruiter} onChange={(e) => setField('assignedRecruiter', e.target.value)}>
              <option value="">Select Recruiter</option>
              {teamMembers.map((m) => (
                <option key={m.id || m.email} value={m.name || m.email}>{m.name || m.email} ({m.role})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="cp-label">Expected Joining Date</label>
            <input type="date" className="cp-input" value={form.expectedJoiningDate} onChange={(e) => setField('expectedJoiningDate', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Target Completion Date</label>
            <input type="date" className="cp-input" value={form.targetCompletionDate} onChange={(e) => setField('targetCompletionDate', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Interview Rounds</label>
            <input type="number" min="1" max="10" className="cp-input" value={form.interviewRounds} onChange={(e) => setField('interviewRounds', e.target.value)} />
          </div>
          <div>
            <label className="cp-label">Interview Type</label>
            <input className="cp-input" value={form.interviewType} onChange={(e) => setField('interviewType', e.target.value)} />
          </div>
        </div>
      )}

      {/* SECTION G */}
      {step === 6 && (
        <div className="cp-card" style={{ background: 'var(--cp-bg)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Requisition Summary</h3>
          <div className="cp-grid-3" style={{ fontSize: 13.5 }}>
            <div><strong>Job Title:</strong> {form.title || '—'}</div>
            <div><strong>Department:</strong> {form.department || '—'}</div>
            <div><strong>Openings:</strong> {form.headcount}</div>
            <div><strong>Employment Type:</strong> {form.employmentType}</div>
            <div><strong>Priority:</strong> {form.priority}</div>
            <div><strong>Work Mode:</strong> {form.workMode}</div>
            <div><strong>Location:</strong> {[form.city, form.state, form.country].filter(Boolean).join(', ') || '—'}</div>
            <div><strong>Salary Range:</strong> {form.minSalary && form.maxSalary ? `${form.currency} ${form.minSalary} - ${form.maxSalary}` : 'Competitive'}</div>
            <div><strong>Hiring Manager:</strong> {form.hiringManager || '—'}</div>
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--cp-border)' }}>
        <button type="button" className="cp-btn cp-btn-secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          <ChevronLeft size={16} /> Previous
        </button>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="cp-btn cp-btn-secondary" disabled={submitting} onClick={() => handleSubmit('draft')}>
            <Save size={15} /> Save as Draft
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" className="cp-btn cp-btn-primary" onClick={handleNext}>
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button type="button" className="cp-btn cp-btn-primary" disabled={submitting} onClick={() => handleSubmit('submit')}>
              <Send size={15} /> Submit for Approval
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
