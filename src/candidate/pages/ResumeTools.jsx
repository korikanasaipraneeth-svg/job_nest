import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  FileText,
  Wand2,
  LayoutTemplate,
  Upload,
  Target,
  Plus,
  Trash2,
  Copy,
  Star,
  Printer,
  Save,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import ResumeTemplateRenderer, { RESUME_TEMPLATES, SAMPLE_PREVIEW_DATA } from '../components/ResumeTemplates';

export default function ResumeTools() {
  const { apiFetch } = useCandidateAuth();
  const [tab, setTab] = useState('dashboard');

  // Dashboard & Lists
  const [dashboard, setDashboard] = useState(null);
  const [structuredResumes, setStructuredResumes] = useState([]);
  const [uploadedResumes, setUploadedResumes] = useState([]);

  // Active Editor State
  const [activeResume, setActiveResume] = useState(null);
  const [savingState, setSavingState] = useState('idle'); // idle | saving | saved | error
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [githubInput, setGithubInput] = useState('');
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubError, setGithubError] = useState('');
  const [zoom, setZoom] = useState(0.85);
  const autosaveTimerRef = useRef(null);

  // OCR Upload & Extract
  const [extracting, setExtracting] = useState(false);
  const [extractionResult, setExtractionResult] = useState(null);
  const [extractError, setExtractError] = useState('');

  // ATS Analyzer
  const [atsResumeId, setAtsResumeId] = useState('');
  const [atsText, setAtsText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [atsResult, setAtsResult] = useState(null);
  const [atsLoading, setAtsLoading] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [dash, sRes, uRes] = await Promise.all([
        apiFetch('/api/candidate/resume-engine/dashboard'),
        apiFetch('/api/candidate/resume-engine/resumes'),
        apiFetch('/api/candidate/resumes'),
      ]);
      setDashboard(dash);
      setStructuredResumes(sRes.resumes || []);
      setUploadedResumes(uRes.resumes || []);
      setActiveResume((prev) => prev || sRes.resumes?.[0] || null);
    } catch {
      // Handled gracefully
    }
  }, [apiFetch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateResume = async (fromProfile = true) => {
    const res = await apiFetch('/api/candidate/resume-engine/resumes', {
      method: 'POST',
      body: JSON.stringify({
        title: fromProfile ? 'Profile Resume' : 'New Custom Resume',
        fromProfile,
      }),
    });
    if (res?.resume) {
      setActiveResume(res.resume);
      setTab('builder');
      loadAll();
    }
  };

  const persistResume = useCallback(
    async (resumeToSave, saveVersion = false) => {
      if (!resumeToSave?.id) return;
      setSavingState('saving');
      try {
        const res = await apiFetch(`/api/candidate/resume-engine/resumes/${resumeToSave.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: resumeToSave.title,
            templateId: resumeToSave.templateId,
            styleConfig: resumeToSave.styleConfig,
            sectionOrder: resumeToSave.sectionOrder,
            hiddenSections: resumeToSave.hiddenSections,
            data: resumeToSave.data,
            saveVersion,
          }),
        });
        if (res?.resume) {
          setSavingState('saved');
          setLastSavedAt(new Date().toLocaleTimeString());
        }
      } catch {
        setSavingState('error');
      }
    },
    [apiFetch]
  );

  const updateActiveResume = (updater) => {
    setActiveResume((prev) => {
      if (!prev) return prev;
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = setTimeout(() => persistResume(next, false), 900);
      return next;
    });
  };

  const handleAiEnhance = async (action, content) => {
    setAiLoading(true);
    try {
      const res = await apiFetch('/api/candidate/resume-engine/ai-enhance', {
        method: 'POST',
        body: JSON.stringify({
          action,
          content,
          targetRole: activeResume?.data?.personal?.professionalTitle || '',
        }),
      });
      setAiSuggestion(res);
    } finally {
      setAiLoading(false);
    }
  };

  const handleImportGithub = async () => {
    if (!githubInput.trim() || !activeResume) return;
    setGithubLoading(true);
    setGithubError('');
    try {
      const res = await apiFetch('/api/candidate/resume-engine/import-github', {
        method: 'POST',
        body: JSON.stringify({ githubInput }),
      });
      const gh = res?.githubData;
      if (gh) {
        updateActiveResume((prev) => {
          const existingSkills = prev.data?.skills?.technical || [];
          const mergedSkills = Array.from(new Set([...existingSkills, ...(gh.skills || [])]));
          return {
            ...prev,
            data: {
              ...prev.data,
              personal: {
                ...prev.data?.personal,
                fullName: prev.data?.personal?.fullName || gh.personal?.fullName || '',
                location: prev.data?.personal?.location || gh.personal?.location || '',
                githubUrl: gh.personal?.githubUrl || prev.data?.personal?.githubUrl || '',
                portfolioUrl: prev.data?.personal?.portfolioUrl || gh.personal?.portfolioUrl || '',
                summary: prev.data?.personal?.summary || gh.personal?.summary || '',
              },
              projects: [...(prev.data?.projects || []), ...(gh.projects || [])],
              skills: { ...prev.data?.skills, technical: mergedSkills },
            },
          };
        });
      }
    } catch (err) {
      setGithubError(err?.message || 'Could not import from GitHub.');
    } finally {
      setGithubLoading(false);
    }
  };

  const handleUploadExtract = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtracting(true);
    setExtractError('');
    setExtractionResult(null);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch('/api/candidate/resume-engine/upload-extract', {
          method: 'POST',
          body: JSON.stringify({ fileName: file.name, fileBase64: reader.result }),
        });
        setExtractionResult(res.extraction);
        // Also register in legacy uploaded resumes list
        await apiFetch('/api/candidate/resumes', {
          method: 'POST',
          body: JSON.stringify({
            fileName: file.name,
            fileSize: `${Math.max(1, Math.round(file.size / 1024))} KB`,
            fileType: file.type || 'application/pdf',
          }),
        });
        loadAll();
      } catch (err) {
        setExtractError(err?.message || 'Extraction failed.');
      } finally {
        setExtracting(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBuildFromExtraction = async () => {
    if (!extractionResult?.parsedData) return;
    const p = extractionResult.parsedData;
    const res = await apiFetch('/api/candidate/resume-engine/resumes', {
      method: 'POST',
      body: JSON.stringify({
        title: `Extracted - ${extractionResult.originalFileName}`,
        fromProfile: false,
        data: {
          personal: {
            fullName: p.personal?.fullName || '',
            professionalTitle: '',
            email: p.personal?.email || '',
            phone: p.personal?.phone || '',
            location: '',
            linkedinUrl: p.personal?.linkedinUrl || '',
            githubUrl: p.personal?.githubUrl || '',
            portfolioUrl: '',
            summary: p.personal?.summary || '',
          },
          education: [],
          experience: [],
          skills: { technical: p.skills?.technical || [] },
          projects: [],
          certifications: [],
        },
      }),
    });
    if (res?.resume) {
      setActiveResume(res.resume);
      setTab('builder');
      loadAll();
    }
  };

  const handleRunAts = async () => {
    let textToAnalyze = atsText;
    if (atsResumeId) {
      const found = structuredResumes.find((r) => r.id === atsResumeId);
      if (found) {
        textToAnalyze = JSON.stringify(found.data);
      }
    }
    if (!textToAnalyze.trim() || !jobDescription.trim()) return;
    setAtsLoading(true);
    try {
      const res = await apiFetch('/api/candidate/resume-engine/ats-analyze', {
        method: 'POST',
        body: JSON.stringify({ resumeText: textToAnalyze, jobDescription, resumeId: atsResumeId || null }),
      });
      setAtsResult(res);
      loadAll();
    } finally {
      setAtsLoading(false);
    }
  };

  const moveSection = (idx, dir) => {
    if (!activeResume) return;
    const order = [...(activeResume.sectionOrder || [])];
    const target = idx + dir;
    if (target < 0 || target >= order.length) return;
    [order[idx], order[target]] = [order[target], order[idx]];
    updateActiveResume({ sectionOrder: order });
  };

  const toggleSectionVisibility = (sec) => {
    if (!activeResume) return;
    const hidden = new Set(activeResume.hiddenSections || []);
    if (hidden.has(sec)) hidden.delete(sec);
    else hidden.add(sec);
    updateActiveResume({ hiddenSections: Array.from(hidden) });
  };

  const handleExportPdf = async () => {
    const el = document.getElementById('resume-print-area');
    if (!el || !el.innerText.trim()) {
      setError('Resume preview is empty. Please add your resume details before exporting.');
      return;
    }
    setError('');

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((node) => node.outerHTML)
      .join('\n');

    const title = (activeResume?.data?.personal?.fullName || activeResume?.title || 'Resume').replace(/[<>:"/\\|?*]+/g, '_');

    doc.open();
    doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title} - Resume</title>
  ${styles}
  <style>
    @page { size: A4; margin: 10mm; }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    #resume-print-area {
      position: static !important;
      width: 100% !important;
      max-width: 794px !important;
      margin: 0 auto !important;
      box-shadow: none !important;
      transform: none !important;
      visibility: visible !important;
    }
    #resume-print-area * {
      visibility: visible !important;
    }
  </style>
</head>
<body>${el.outerHTML}</body>
</html>`);
    doc.close();

    try {
      if (iframe.contentWindow.document.fonts?.ready) {
        await iframe.contentWindow.document.fonts.ready;
      }
    } catch {
      // ignore font readiness errors
    }

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 1000);
    }, 250);
  };

  return (
    <div className="cp-card">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #resume-print-zoom-wrapper { transform: none !important; }
          #resume-print-area, #resume-print-area * { visibility: visible !important; }
          #resume-print-area {
            position: static !important;
            width: 100% !important;
            box-shadow: none !important;
            margin: 0 auto !important;
          }
        }
      `}</style>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Resume &amp; AI Tools</h1>
        <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleCreateResume(true)}>
          <Plus size={14} /> Build From Profile
        </button>
      </div>

      {/* 6 Navigation Tabs */}
      <div className="cp-tabs" style={{ flexWrap: 'wrap' }}>
        {[
          { id: 'dashboard', label: 'Resume Dashboard', icon: LayoutDashboard },
          { id: 'manage', label: 'My Resumes', icon: FileText },
          { id: 'builder', label: 'AI Resume Builder', icon: Wand2 },
          { id: 'templates', label: 'Resume Templates', icon: LayoutTemplate },
          { id: 'extract', label: 'Upload & Extract', icon: Upload },
          { id: 'ats', label: 'ATS Analyzer', icon: Target },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`cp-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. RESUME DASHBOARD */}
      {tab === 'dashboard' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <div className="cp-card" style={{ padding: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Created Resumes</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{dashboard?.totalCreated ?? 0}</div>
            </div>
            <div className="cp-card" style={{ padding: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Uploaded Files</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{dashboard?.totalUploaded ?? 0}</div>
            </div>
            <div className="cp-card" style={{ padding: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Profile Completion</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{dashboard?.completionPct ?? 0}%</div>
            </div>
            <div className="cp-card" style={{ padding: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Latest ATS Estimate</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>
                {dashboard?.latestAtsScore !== null && dashboard?.latestAtsScore !== undefined
                  ? `${dashboard.latestAtsScore}%`
                  : '—'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="cp-btn cp-btn-primary" onClick={() => handleCreateResume(true)}>
              <Wand2 size={15} /> Build From Profile
            </button>
            <button type="button" className="cp-btn cp-btn-secondary" onClick={() => handleCreateResume(false)}>
              <Plus size={15} /> Create Blank Resume
            </button>
            <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setTab('extract')}>
              <Upload size={15} /> Upload &amp; Extract
            </button>
            <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setTab('templates')}>
              <LayoutTemplate size={15} /> Browse Templates
            </button>
            <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setTab('ats')}>
              <Target size={15} /> Analyze Resume
            </button>
          </div>
        </div>
      )}

      {/* 2. MY RESUMES */}
      {tab === 'manage' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Builder Resumes ({structuredResumes.length})</h3>
            {structuredResumes.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)' }}>No builder resumes yet. Click "Build From Profile" to create one.</p>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {structuredResumes.map((r) => (
                  <div key={r.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                        {r.title}
                        {r.isDefault && <span className="cp-badge cp-badge-primary">Default</span>}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>
                        Template: {r.templateId} • v{r.version || 1} • Updated {new Date(r.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => { setActiveResume(r); setTab('builder'); }}>
                        Edit
                      </button>
                      <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => apiFetch(`/api/candidate/resume-engine/resumes/${r.id}/duplicate`, { method: 'POST' }).then(loadAll)}>
                        <Copy size={13} /> Duplicate
                      </button>
                      {!r.isDefault && (
                        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => apiFetch(`/api/candidate/resume-engine/resumes/${r.id}/default`, { method: 'POST' }).then(loadAll)}>
                          <Star size={13} /> Set Default
                        </button>
                      )}
                      <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => apiFetch(`/api/candidate/resume-engine/resumes/${r.id}`, { method: 'DELETE' }).then(loadAll)}>
                        <Trash2 size={13} color="var(--cp-error)" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Uploaded Original Files ({uploadedResumes.length})</h3>
            {uploadedResumes.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)' }}>No uploaded files yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {uploadedResumes.map((r) => (
                  <div key={r.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{r.fileName}</div>
                      <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{r.fileSize} • Uploaded {new Date(r.uploadedAt).toLocaleDateString()}</div>
                    </div>
                    <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => apiFetch(`/api/candidate/resumes/${r.id}`, { method: 'DELETE' }).then(loadAll)}>
                      <Trash2 size={14} color="var(--cp-error)" /> Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. AI RESUME BUILDER (Two-Panel Workspace) */}
      {tab === 'builder' && (
        !activeResume ? (
          <div style={{ textAlign: 'center', padding: 32 }}>
            <p style={{ marginBottom: 12, color: 'var(--cp-text-muted)' }}>Select or create a resume to start editing.</p>
            <button type="button" className="cp-btn cp-btn-primary" onClick={() => handleCreateResume(true)}>
              <Wand2 size={15} /> Build From My Profile
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18, alignItems: 'start' }}>
            {/* LEFT PANEL: Editor */}
            <div style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <input
                  type="text"
                  value={activeResume.title}
                  onChange={(e) => updateActiveResume({ title: e.target.value })}
                  style={{ fontWeight: 700, fontSize: 15, padding: '6px 10px', borderRadius: 6, border: '1px solid var(--cp-border)', flex: 1 }}
                />
                <span style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>
                  {savingState === 'saving' ? 'Saving...' : savingState === 'saved' ? `Saved ${lastSavedAt}` : ''}
                </span>
                <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => persistResume(activeResume, true)}>
                  <Save size={13} /> Save Version
                </button>
              </div>

              {/* Import from GitHub */}
              <div className="cp-card" style={{ padding: 12, display: 'grid', gap: 8, background: '#F8FAFC' }}>
                <strong style={{ fontSize: 13.5 }}>Import from GitHub</strong>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    placeholder="GitHub username or URL (e.g. octocat)"
                    value={githubInput}
                    onChange={(e) => setGithubInput(e.target.value)}
                    style={{ flex: 1, padding: 8, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 13 }}
                  />
                  <button
                    type="button"
                    className="cp-btn cp-btn-primary cp-btn-sm"
                    disabled={githubLoading}
                    onClick={handleImportGithub}
                  >
                    {githubLoading ? 'Importing...' : 'Import'}
                  </button>
                </div>
                {githubError && <div style={{ fontSize: 12, color: '#dc2626' }}>{githubError}</div>}
              </div>

              {/* Personal Info */}
              <div className="cp-card" style={{ padding: 12, display: 'grid', gap: 8 }}>
                <strong style={{ fontSize: 13.5 }}>Personal Information</strong>
                <input
                  placeholder="Full Name"
                  value={activeResume.data?.personal?.fullName || ''}
                  onChange={(e) => updateActiveResume({ data: { ...activeResume.data, personal: { ...activeResume.data.personal, fullName: e.target.value } } })}
                  style={{ padding: 8, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 13 }}
                />
                <input
                  placeholder="Professional Title"
                  value={activeResume.data?.personal?.professionalTitle || ''}
                  onChange={(e) => updateActiveResume({ data: { ...activeResume.data, personal: { ...activeResume.data.personal, professionalTitle: e.target.value } } })}
                  style={{ padding: 8, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 13 }}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    placeholder="Email"
                    value={activeResume.data?.personal?.email || ''}
                    onChange={(e) => updateActiveResume({ data: { ...activeResume.data, personal: { ...activeResume.data.personal, email: e.target.value } } })}
                    style={{ padding: 8, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 13 }}
                  />
                  <input
                    placeholder="Phone"
                    value={activeResume.data?.personal?.phone || ''}
                    onChange={(e) => updateActiveResume({ data: { ...activeResume.data, personal: { ...activeResume.data.personal, phone: e.target.value } } })}
                    style={{ padding: 8, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 13 }}
                  />
                </div>
              </div>

              {/* Summary + AI Enhance */}
              <div className="cp-card" style={{ padding: 12, display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13.5 }}>Professional Summary</strong>
                  <button
                    type="button"
                    className="cp-btn cp-btn-secondary cp-btn-sm"
                    disabled={aiLoading}
                    onClick={() => handleAiEnhance('generate_summary', activeResume.data?.personal?.summary || '')}
                  >
                    <Sparkles size={12} /> {aiLoading ? 'Enhancing...' : 'AI Enhance'}
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={activeResume.data?.personal?.summary || ''}
                  onChange={(e) => updateActiveResume({ data: { ...activeResume.data, personal: { ...activeResume.data.personal, summary: e.target.value } } })}
                  style={{ padding: 8, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 13 }}
                />
                {aiSuggestion && (
                  <div style={{ padding: 10, background: '#F5F3FF', borderRadius: 8, border: '1px solid #DDD6FE', fontSize: 12.5 }}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>AI Suggestion ({aiSuggestion.provider}):</div>
                    <p style={{ margin: '0 0 8px' }}>{aiSuggestion.suggested}</p>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="cp-btn cp-btn-primary cp-btn-sm"
                        onClick={() => {
                          updateActiveResume({ data: { ...activeResume.data, personal: { ...activeResume.data.personal, summary: aiSuggestion.suggested } } });
                          setAiSuggestion(null);
                        }}
                      >
                        Accept
                      </button>
                      <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setAiSuggestion(null)}>
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Skills */}
              <div className="cp-card" style={{ padding: 12, display: 'grid', gap: 8 }}>
                <strong style={{ fontSize: 13.5 }}>Skills (comma separated)</strong>
                <input
                  value={(activeResume.data?.skills?.technical || []).join(', ')}
                  onChange={(e) =>
                    updateActiveResume({
                      data: {
                        ...activeResume.data,
                        skills: { ...activeResume.data.skills, technical: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) },
                      },
                    })
                  }
                  style={{ padding: 8, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 13 }}
                />
              </div>

              {/* Work Experience */}
              <div className="cp-card" style={{ padding: 12, display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13.5 }}>Work Experience</strong>
                  <button
                    type="button"
                    className="cp-btn cp-btn-secondary cp-btn-sm"
                    onClick={() =>
                      updateActiveResume({
                        data: {
                          ...activeResume.data,
                          experience: [
                            ...(activeResume.data?.experience || []),
                            { id: `exp-${Date.now()}`, company: '', jobTitle: '', startDate: '', endDate: '', responsibilities: '' },
                          ],
                        },
                      })
                    }
                  >
                    <Plus size={12} /> Add
                  </button>
                </div>
                {(activeResume.data?.experience || []).map((ex, i) => (
                  <div key={ex.id || i} style={{ padding: 8, border: '1px solid var(--cp-border)', borderRadius: 6, display: 'grid', gap: 6 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        placeholder="Job Title"
                        value={ex.jobTitle || ''}
                        onChange={(e) => {
                          const next = [...activeResume.data.experience];
                          next[i] = { ...next[i], jobTitle: e.target.value };
                          updateActiveResume({ data: { ...activeResume.data, experience: next } });
                        }}
                        style={{ flex: 1, padding: 6, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 12.5 }}
                      />
                      <input
                        placeholder="Company"
                        value={ex.company || ''}
                        onChange={(e) => {
                          const next = [...activeResume.data.experience];
                          next[i] = { ...next[i], company: e.target.value };
                          updateActiveResume({ data: { ...activeResume.data, experience: next } });
                        }}
                        style={{ flex: 1, padding: 6, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 12.5 }}
                      />
                      <button
                        type="button"
                        className="cp-btn cp-btn-secondary cp-btn-sm"
                        onClick={() => {
                          const next = activeResume.data.experience.filter((_, idx) => idx !== i);
                          updateActiveResume({ data: { ...activeResume.data, experience: next } });
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Responsibilities & achievements..."
                      value={ex.responsibilities || ''}
                      onChange={(e) => {
                        const next = [...activeResume.data.experience];
                        next[i] = { ...next[i], responsibilities: e.target.value };
                        updateActiveResume({ data: { ...activeResume.data, experience: next } });
                      }}
                      style={{ padding: 6, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 12.5 }}
                    />
                  </div>
                ))}
              </div>

              {/* Projects */}
              <div className="cp-card" style={{ padding: 12, display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13.5 }}>Projects</strong>
                  <button
                    type="button"
                    className="cp-btn cp-btn-secondary cp-btn-sm"
                    onClick={() =>
                      updateActiveResume({
                        data: {
                          ...activeResume.data,
                          projects: [
                            ...(activeResume.data?.projects || []),
                            { id: `proj-${Date.now()}`, title: '', description: '', technologies: [] },
                          ],
                        },
                      })
                    }
                  >
                    <Plus size={12} /> Add
                  </button>
                </div>
                {(activeResume.data?.projects || []).map((pr, i) => (
                  <div key={pr.id || i} style={{ padding: 8, border: '1px solid var(--cp-border)', borderRadius: 6, display: 'grid', gap: 6 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        placeholder="Project Title"
                        value={pr.title || ''}
                        onChange={(e) => {
                          const next = [...activeResume.data.projects];
                          next[i] = { ...next[i], title: e.target.value };
                          updateActiveResume({ data: { ...activeResume.data, projects: next } });
                        }}
                        style={{ flex: 1, padding: 6, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 12.5 }}
                      />
                      <button
                        type="button"
                        className="cp-btn cp-btn-secondary cp-btn-sm"
                        onClick={() => {
                          const next = activeResume.data.projects.filter((_, idx) => idx !== i);
                          updateActiveResume({ data: { ...activeResume.data, projects: next } });
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Project description..."
                      value={pr.description || ''}
                      onChange={(e) => {
                        const next = [...activeResume.data.projects];
                        next[i] = { ...next[i], description: e.target.value };
                        updateActiveResume({ data: { ...activeResume.data, projects: next } });
                      }}
                      style={{ padding: 6, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 12.5 }}
                    />
                  </div>
                ))}
              </div>

              {/* Education */}
              <div className="cp-card" style={{ padding: 12, display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13.5 }}>Education</strong>
                  <button
                    type="button"
                    className="cp-btn cp-btn-secondary cp-btn-sm"
                    onClick={() =>
                      updateActiveResume({
                        data: {
                          ...activeResume.data,
                          education: [
                            ...(activeResume.data?.education || []),
                            { id: `edu-${Date.now()}`, institution: '', degree: '', graduationYear: '', cgpa: '' },
                          ],
                        },
                      })
                    }
                  >
                    <Plus size={12} /> Add
                  </button>
                </div>
                {(activeResume.data?.education || []).map((ed, i) => (
                  <div key={ed.id || i} style={{ padding: 8, border: '1px solid var(--cp-border)', borderRadius: 6, display: 'grid', gap: 6 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        placeholder="Degree (e.g. B.Tech CSE)"
                        value={ed.degree || ''}
                        onChange={(e) => {
                          const next = [...activeResume.data.education];
                          next[i] = { ...next[i], degree: e.target.value };
                          updateActiveResume({ data: { ...activeResume.data, education: next } });
                        }}
                        style={{ flex: 1, padding: 6, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 12.5 }}
                      />
                      <input
                        placeholder="Institution"
                        value={ed.institution || ''}
                        onChange={(e) => {
                          const next = [...activeResume.data.education];
                          next[i] = { ...next[i], institution: e.target.value };
                          updateActiveResume({ data: { ...activeResume.data, education: next } });
                        }}
                        style={{ flex: 1, padding: 6, borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 12.5 }}
                      />
                      <button
                        type="button"
                        className="cp-btn cp-btn-secondary cp-btn-sm"
                        onClick={() => {
                          const next = activeResume.data.education.filter((_, idx) => idx !== i);
                          updateActiveResume({ data: { ...activeResume.data, education: next } });
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Section Order & Visibility */}
              <div className="cp-card" style={{ padding: 12, display: 'grid', gap: 6 }}>
                <strong style={{ fontSize: 13.5 }}>Section Order &amp; Visibility</strong>
                {(activeResume.sectionOrder || []).map((sec, idx) => {
                  const isHidden = (activeResume.hiddenSections || []).includes(sec);
                  return (
                    <div key={sec} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 8px', background: '#f8fafc', borderRadius: 6, fontSize: 12.5 }}>
                      <span style={{ textTransform: 'capitalize', opacity: isHidden ? 0.5 : 1 }}>{sec}</span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button type="button" onClick={() => moveSection(idx, -1)} className="cp-btn cp-btn-secondary cp-btn-sm"><ArrowUp size={12} /></button>
                        <button type="button" onClick={() => moveSection(idx, 1)} className="cp-btn cp-btn-secondary cp-btn-sm"><ArrowDown size={12} /></button>
                        <button type="button" onClick={() => toggleSectionVisibility(sec)} className="cp-btn cp-btn-secondary cp-btn-sm">
                          {isHidden ? <EyeOff size={12} /> : <Eye size={12} />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT PANEL: Live A4 Preview */}
            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <select
                  value={activeResume.templateId}
                  onChange={(e) => updateActiveResume({ templateId: e.target.value })}
                  style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 13 }}
                >
                  {RESUME_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="color"
                    value={activeResume.styleConfig?.accentColor || '#5B21B6'}
                    onChange={(e) => updateActiveResume({ styleConfig: { ...activeResume.styleConfig, accentColor: e.target.value } })}
                    title="Accent Color"
                  />
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))}>-</button>
                  <span style={{ fontSize: 12 }}>{Math.round(zoom * 100)}%</span>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setZoom((z) => Math.min(1.1, z + 0.1))}>+</button>
                  <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={handleExportPdf}>
                    <Printer size={13} /> Export PDF
                  </button>
                </div>
              </div>
              <div style={{ overflow: 'auto', padding: 12, background: '#e2e8f0', borderRadius: 10 }}>
                <div id="resume-print-zoom-wrapper" style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}>
                  <ResumeTemplateRenderer
                    templateId={activeResume.templateId}
                    data={activeResume.data}
                    styleConfig={activeResume.styleConfig}
                    sectionOrder={activeResume.sectionOrder}
                    hiddenSections={activeResume.hiddenSections}
                  />
                </div>
              </div>
            </div>
          </div>
        )
      )}

      {/* 4. RESUME TEMPLATES */}
      {tab === 'templates' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
          {RESUME_TEMPLATES.map((t) => (
            <div key={t.id} className="cp-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ height: 220, overflow: 'hidden', borderRadius: 8, border: '1px solid var(--cp-border)', background: '#f1f5f9', position: 'relative' }}>
                <div style={{ transform: 'scale(0.31)', transformOrigin: 'top left', width: 794, pointerEvents: 'none' }}>
                  <ResumeTemplateRenderer
                    templateId={t.id}
                    data={activeResume?.data?.personal?.fullName ? activeResume.data : SAMPLE_PREVIEW_DATA}
                    styleConfig={{ accentColor: t.accent || '#5B21B6', fontSize: 12.5, marginPx: 28 }}
                  />
                </div>
              </div>
              <div>
                <strong style={{ fontSize: 15 }}>{t.name}</strong>
                <p style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', marginTop: 2, marginBottom: 0 }}>{t.desc}</p>
              </div>
              <button
                type="button"
                className="cp-btn cp-btn-primary cp-btn-sm"
                onClick={() => {
                  if (activeResume) {
                    updateActiveResume({ templateId: t.id, styleConfig: { ...activeResume.styleConfig, accentColor: t.accent } });
                    setTab('builder');
                  } else {
                    handleCreateResume(true);
                  }
                }}
              >
                Use Template
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 5. UPLOAD & EXTRACT (OCR) */}
      {tab === 'extract' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <label className="cp-btn cp-btn-primary" style={{ width: 'fit-content', cursor: 'pointer' }}>
            <Upload size={16} /> {extracting ? 'Extracting...' : 'Upload Resume (PDF, DOCX, JPG, PNG)'}
            <input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={handleUploadExtract} />
          </label>
          {extractError && <div style={{ color: '#dc2626', fontSize: 13 }}>{extractError}</div>}
          {extractionResult && (
            <div className="cp-card" style={{ padding: 16, display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{extractionResult.originalFileName} ({extractionResult.docType})</strong>
                <span className="cp-badge cp-badge-primary">{extractionResult.status}</span>
              </div>
              <div style={{ fontSize: 13 }}>
                <div><strong>Email:</strong> {extractionResult.parsedData?.personal?.email || 'Not detected'}</div>
                <div><strong>Phone:</strong> {extractionResult.parsedData?.personal?.phone || 'Not detected'}</div>
                <div><strong>Skills:</strong> {(extractionResult.parsedData?.skills?.technical || []).join(', ') || 'None detected'}</div>
              </div>
              <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" style={{ width: 'fit-content' }} onClick={handleBuildFromExtraction}>
                <CheckCircle2 size={14} /> Build Resume From Extracted Data
              </button>
            </div>
          )}
        </div>
      )}

      {/* 6. ATS ANALYZER */}
      {tab === 'ats' && (
        <div style={{ display: 'grid', gap: 14 }}>
          {structuredResumes.length > 0 && (
            <select
              value={atsResumeId}
              onChange={(e) => setAtsResumeId(e.target.value)}
              style={{ padding: 8, borderRadius: 8, border: '1px solid var(--cp-border)', fontSize: 13 }}
            >
              <option value="">-- Or paste resume text below --</option>
              {structuredResumes.map((r) => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
          )}
          {!atsResumeId && (
            <textarea
              rows={5}
              placeholder="Paste your resume text here..."
              value={atsText}
              onChange={(e) => setAtsText(e.target.value)}
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid var(--cp-border)', fontSize: 13 }}
            />
          )}
          <textarea
            rows={5}
            placeholder="Paste target Job Description here..."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid var(--cp-border)', fontSize: 13 }}
          />
          <button type="button" className="cp-btn cp-btn-primary" style={{ width: 'fit-content' }} disabled={atsLoading} onClick={handleRunAts}>
            <Sparkles size={15} /> {atsLoading ? 'Analyzing...' : 'Run ATS Compatibility Analysis'}
          </button>

          {atsResult && (
            <div className="cp-card" style={{ padding: 16, display: 'grid', gap: 10 }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--cp-primary)' }}>
                Estimated ATS Compatibility: {atsResult.overallScore}% (Keyword Match: {atsResult.keywordMatchPct}%)
              </div>
              <div style={{ fontSize: 13 }}>
                <strong>Matched Keywords:</strong> {(atsResult.matchedKeywords || []).join(', ') || 'None'}
              </div>
              <div style={{ fontSize: 13, color: '#dc2626' }}>
                <strong>Missing Keywords:</strong> {(atsResult.missingKeywords || []).join(', ') || 'None'}
              </div>
              {atsResult.warnings?.length > 0 && (
                <div style={{ fontSize: 12.5, color: '#d97706', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={14} /> {atsResult.warnings.join(' ')}
                </div>
              )}
              <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)' }}>{atsResult.disclaimer}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
