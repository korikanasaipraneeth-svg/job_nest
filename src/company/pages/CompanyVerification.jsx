import { useState } from 'react';
import { ShieldCheck, Upload, CheckCircle2 } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import '../../candidate/candidate.css';

export default function CompanyVerification() {
  const { company, setCompany, apiFetch } = useCompanyAuth();
  const [regNum, setRegNum] = useState(company?.registrationNumber || '');
  const [docType, setDocType] = useState('Certificate of Incorporation');
  const [docName, setDocName] = useState('');
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!docName) return;
    const res = await apiFetch('/api/company/verification', {
      method: 'POST',
      body: JSON.stringify({ documentName: docName, documentType: docType, registrationNumber: regNum }),
    });
    setCompany(res.company);
    setMsg('Verification documents submitted for review.');
  };

  return (
    <div className="cp-auth-shell">
      <div className="cp-auth-card cp-auth-wide">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h1 className="cp-auth-title" style={{ marginBottom: 0 }}>Company Verification</h1>
          <span className="cp-badge cp-badge-warning">{company?.verificationStatus}</span>
        </div>
        <p className="cp-auth-subtitle">Submit official business registration documents to unlock full job publishing.</p>

        {msg && <div className="cp-alert cp-alert-success"><CheckCircle2 size={16} /><span>{msg}</span></div>}

        <form onSubmit={handleSubmit}>
          <div className="cp-form-group">
            <label className="cp-label">Registration / CIN / GST Number</label>
            <input className="cp-input" value={regNum} onChange={(e) => setRegNum(e.target.value)} placeholder="e.g., U72900KA2020PTC123456" />
          </div>
          <div className="cp-form-group">
            <label className="cp-label">Document Type</label>
            <select className="cp-select" value={docType} onChange={(e) => setDocType(e.target.value)}>
              <option value="Certificate of Incorporation">Certificate of Incorporation</option>
              <option value="GST Registration">GST Registration</option>
              <option value="Business PAN">Business PAN</option>
            </select>
          </div>
          <div className="cp-form-group">
            <label className="cp-label">Upload Document</label>
            <label className="cp-btn cp-btn-secondary" style={{ cursor: 'pointer' }}>
              <Upload size={16} /> {docName || 'Choose PDF / Image'}
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" style={{ display: 'none' }} onChange={(e) => setDocName(e.target.files?.[0]?.name || '')} />
            </label>
          </div>
          <button type="submit" className="cp-btn cp-btn-primary cp-btn-full" disabled={!docName}>
            <ShieldCheck size={16} /> Submit for Verification
          </button>
        </form>
      </div>
    </div>
  );
}
