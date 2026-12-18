import { useEffect, useState } from 'react';
import { Upload, Trash2, Sparkles, Printer } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

export default function ResumeTools() {
  const { candidate, apiFetch } = useCandidateAuth();
  const [tab, setTab] = useState('manage');
  const [resumes, setResumes] = useState([]);
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  const loadResumes = () => {
    apiFetch('/api/candidate/resumes').then((d) => setResumes(d.resumes || []));
  };

  useEffect(() => {
    loadResumes();
  }, [apiFetch]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await apiFetch('/api/candidate/resumes', {
      method: 'POST',
      body: JSON.stringify({
        fileName: file.name,
        fileSize: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        fileType: file.type || 'application/pdf',
      }),
    });
    loadResumes();
  };

  const handleDelete = async (id) => {
    await apiFetch(`/api/candidate/resumes/${id}`, { method: 'DELETE' });
    loadResumes();
  };

  const runAnalysis = async () => {
    if (!resumeText.trim() || !jobDescription.trim()) return;
    setAnalyzing(true);
    try {
      const res = await apiFetch('/api/candidate/resumes/analyze', {
        method: 'POST',
        body: JSON.stringify({ resumeText, jobDescription }),
      });
      setAnalysis(res);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Resume &amp; AI Tools</h1>

      <div className="cp-tabs">
        <button type="button" className={`cp-tab ${tab === 'manage' ? 'active' : ''}`} onClick={() => setTab('manage')}>
          Resume Management
        </button>
        <button type="button" className={`cp-tab ${tab === 'builder' ? 'active' : ''}`} onClick={() => setTab('builder')}>
          Resume Builder &amp; Export
        </button>
        <button type="button" className={`cp-tab ${tab === 'ats' ? 'active' : ''}`} onClick={() => setTab('ats')}>
          ATS Keyword Analyzer
        </button>
      </div>

      {tab === 'manage' && (
        <div>
          <label className="cp-btn cp-btn-primary" style={{ marginBottom: 16, cursor: 'pointer' }}>
            <Upload size={16} /> Upload Resume (PDF/DOCX)
            <input type="file" accept=".pdf,.doc,.docx" style={{ display: 'none' }} onChange={handleFileUpload} />
          </label>

          {resumes.length === 0 ? (
            <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No resumes uploaded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {resumes.map((r) => (
                <div key={r.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{r.fileName}</div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{r.fileSize} • Uploaded {new Date(r.uploadedAt).toLocaleDateString()}</div>
                  </div>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleDelete(r.id)}>
                    <Trash2 size={14} color="var(--cp-error)" /> Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'builder' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>Live preview generated from your JobNest profile.</p>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Export PDF
            </button>
          </div>
          <div style={{ padding: 24, border: '1px solid var(--cp-border)', borderRadius: 12, background: '#FAFAFA' }}>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--cp-primary)' }}>{candidate?.fullName}</h2>
            <p style={{ fontSize: 14, color: 'var(--cp-text-muted)', marginBottom: 12 }}>
              {candidate?.email} • {candidate?.mobile} • {candidate?.location || 'India'}
            </p>
            {candidate?.summary && <p style={{ fontSize: 14, marginBottom: 14 }}>{candidate.summary}</p>}
            {candidate?.skills?.length > 0 && (
              <div>
                <strong style={{ fontSize: 13 }}>Skills:</strong> {(candidate.skills || []).join(', ')}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'ats' && (
        <div className="cp-grid-2">
          <div>
            <div className="cp-form-group">
              <label className="cp-label">Paste Your Resume Text</label>
              <textarea className="cp-textarea" rows={6} value={resumeText} onChange={(e) => setResumeText(e.target.value)} placeholder="Paste resume content..." />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Paste Target Job Description</label>
              <textarea className="cp-textarea" rows={6} value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} placeholder="Paste job description..." />
            </div>
            <button type="button" className="cp-btn cp-btn-primary" onClick={runAnalysis} disabled={analyzing}>
              <Sparkles size={16} /> {analyzing ? 'Analyzing...' : 'Analyze Keyword Match'}
            </button>
          </div>

          <div className="cp-card" style={{ background: '#FAFAFA' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>ATS Keyword Analysis</h3>
            {!analysis ? (
              <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>
                Enter your resume text and a job description to calculate real keyword alignment.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--cp-primary)' }}>
                  {analysis.keywordMatchScore}% Match
                </div>
                <div>
                  <strong style={{ fontSize: 13 }}>Missing Keywords:</strong>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    {analysis.missingKeywords.map((kw) => (
                      <span key={kw} className="cp-badge cp-badge-warning">{kw}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
