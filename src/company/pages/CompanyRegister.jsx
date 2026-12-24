import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import AuthLayout from '../../components/AuthLayout';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import '../../candidate/candidate.css';

export default function CompanyRegister() {
  const navigate = useNavigate();
  const { apiFetch, googleLogin } = useCompanyAuth();

  const [form, setForm] = useState({
    companyName: '',
    officialEmail: '',
    companyPhone: '',
    website: '',
    industry: 'IT Services & Consulting',
    companySize: '51-200 employees',
    country: 'India',
    state: '',
    city: '',
    registeredAddress: '',
    ownerName: '',
    ownerEmail: '',
    ownerMobile: '',
    password: '',
    confirmPassword: '',
    registrationNumber: '',
    description: '',
    agreeTerms: false,
    agreePrivacy: false,
  });

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.companyName || !form.officialEmail || !form.ownerName || !form.ownerEmail || !form.password) {
      setError('Please fill in all mandatory company and owner fields.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!form.agreeTerms || !form.agreePrivacy) {
      setError('Please agree to the Terms and Conditions and Privacy Policy.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/company/register', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSuccessData(res);
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (successData) {
    return (
      <div className="cp-auth-shell">
        <div className="cp-auth-card" style={{ textAlign: 'center' }}>
          <CheckCircle2 size={44} style={{ margin: '0 auto 16px', color: 'var(--cp-success)' }} />
          <h1 className="cp-auth-title">Company Registered!</h1>
          <p className="cp-auth-subtitle">
            <strong>{form.companyName}</strong> has been registered. Verify your email to continue to company setup.
          </p>
          <button
            type="button"
            className="cp-btn cp-btn-primary cp-btn-full"
            onClick={() => {
              const target = successData?.verificationToken
                ? `/company/verify-email?token=${encodeURIComponent(successData.verificationToken)}&email=${encodeURIComponent(form.ownerEmail.trim())}`
                : `/company/verify-email?email=${encodeURIComponent(form.ownerEmail.trim())}`;
              navigate(target);
            }}
          >
            Verify Email &amp; Continue
          </button>
        </div>
      </div>
    );
  }

  const handleGoogleCredential = async (credential) => {
    const data = await googleLogin(credential);
    if (!data.company?.setupCompleted) {
      navigate('/company/setup', { replace: true });
    } else {
      navigate('/company/dashboard', { replace: true });
    }
  };

  return (
    <AuthLayout
      role="employer"
      mode="register"
      title="Register Company ✨"
      subtitle="Create an employer account to post jobs, manage your hiring team, and screen candidates."
    >

        <GoogleSignInButton onCredential={handleGoogleCredential} label="Sign up with Google" />

        {error && (
          <div className="cp-alert cp-alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, color: 'var(--cp-primary)' }}>Company Information</h3>
          <div className="cp-grid-2">
            <div className="cp-form-group">
              <label className="cp-label">Company Name *</label>
              <input className="cp-input" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Official Company Email *</label>
              <input type="email" className="cp-input" value={form.officialEmail} onChange={(e) => setForm({ ...form, officialEmail: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Company Contact Number</label>
              <input className="cp-input" value={form.companyPhone} onChange={(e) => setForm({ ...form, companyPhone: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Company Website</label>
              <input className="cp-input" placeholder="https://company.com" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Industry</label>
              <input className="cp-input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Company Size</label>
              <select className="cp-select" value={form.companySize} onChange={(e) => setForm({ ...form, companySize: e.target.value })}>
                <option value="1-10 employees">1-10 employees</option>
                <option value="11-50 employees">11-50 employees</option>
                <option value="51-200 employees">51-200 employees</option>
                <option value="201-1000 employees">201-1000 employees</option>
                <option value="1000+ employees">1000+ employees</option>
              </select>
            </div>
            <div className="cp-form-group">
              <label className="cp-label">City</label>
              <input className="cp-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">State</label>
              <input className="cp-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
          </div>

          <h3 style={{ fontSize: 14, fontWeight: 700, margin: '14px 0 10px', color: 'var(--cp-primary)' }}>Account Owner Information</h3>
          <div className="cp-grid-2">
            <div className="cp-form-group">
              <label className="cp-label">Owner Full Name *</label>
              <input className="cp-input" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Owner Email *</label>
              <input type="email" className="cp-input" value={form.ownerEmail} onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Password *</label>
              <input type="password" className="cp-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Confirm Password *</label>
              <input type="password" className="cp-input" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '12px 0 20px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={form.agreeTerms} onChange={(e) => setForm({ ...form, agreeTerms: e.target.checked })} />
              I agree to the Terms and Conditions *
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={form.agreePrivacy} onChange={(e) => setForm({ ...form, agreePrivacy: e.target.checked })} />
              I agree to the Privacy Policy *
            </label>
          </div>

          <button type="submit" className="cp-btn cp-btn-primary cp-btn-full" disabled={submitting}>
            {submitting ? <><Loader2 size={16} /> Registering...</> : 'Create Company Account'}
          </button>
        </form>

        <div className="jn-auth-footer">
          Already registered?{' '}
          <Link to="/company/login">Sign In →</Link>
        </div>
    </AuthLayout>
  );
}
