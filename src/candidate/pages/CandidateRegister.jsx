import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock, Eye, EyeOff, MapPin, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import '../candidate.css';

export default function CandidateRegister() {
  const navigate = useNavigate();
  const { apiFetch } = useCandidateAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    location: '',
    experienceLevel: '',
    careerInterest: '',
    agreeTerms: false,
    agreePrivacy: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null);

  const passwordChecks = {
    length: form.password.length >= 8,
    upper: /[A-Z]/.test(form.password),
    lower: /[a-z]/.test(form.password),
    number: /[0-9]/.test(form.password),
    special: /[^A-Za-z0-9]/.test(form.password),
  };
  const isPasswordStrong = Object.values(passwordChecks).every(Boolean);

  const validate = () => {
    const next = {};
    if (!form.fullName.trim()) next.fullName = 'Full name is required.';
    if (!form.email.trim()) next.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (!form.mobile.trim()) next.mobile = 'Mobile number is required.';
    else if (!/^[0-9+\-\s]{10,15}$/.test(form.mobile.trim())) next.mobile = 'Enter a valid mobile number (10-15 digits).';
    if (!isPasswordStrong) next.password = 'Password does not meet all security requirements.';
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.';
    if (!form.agreeTerms) next.agreeTerms = 'You must agree to the Terms and Conditions.';
    if (!form.agreePrivacy) next.agreePrivacy = 'You must agree to the Privacy Policy.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate() || submitting) return;

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/candidate/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          mobile: form.mobile.trim(),
          password: form.password,
          location: form.location.trim(),
          experienceLevel: form.experienceLevel,
          careerInterest: form.careerInterest.trim(),
        }),
      });
      setSuccessData(res);
    } catch (err) {
      setServerError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (successData) {
    return (
      <div className="cp-auth-shell">
        <div className="cp-auth-card" style={{ textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#DCFCE7', color: 'var(--cp-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <CheckCircle2 size={28} />
          </div>
          <h1 className="cp-auth-title">Account Created!</h1>
          <p className="cp-auth-subtitle" style={{ marginBottom: 20 }}>
            We&apos;ve registered <strong>{form.email}</strong>. Please verify your email address to activate your Candidate Portal.
          </p>
          <button
            type="button"
            className="cp-btn cp-btn-primary cp-btn-full"
            onClick={() =>
              navigate(
                `/candidate/verify-email?token=${encodeURIComponent(successData.verificationToken)}&email=${encodeURIComponent(form.email.trim())}`
              )
            }
          >
            Verify Email &amp; Continue
          </button>
          <div style={{ marginTop: 14 }}>
            <Link to="/candidate/login" style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cp-auth-shell">
      <div className="cp-auth-card cp-auth-wide">
        <Link to="/" className="cp-brand-row" style={{ textDecoration: 'none' }}>
          <div className="cp-brand-mark">J</div>
          <span className="cp-brand-name">JobNest</span>
        </Link>

        <h1 className="cp-auth-title">Create Candidate Account</h1>
        <p className="cp-auth-subtitle">
          Join thousands of professionals discovering verified opportunities on JobNest.
        </p>

        {serverError && (
          <div className="cp-alert cp-alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="cp-grid-2">
            <div className="cp-form-group">
              <label className="cp-label" htmlFor="reg-name">Full Name *</label>
              <div className="cp-input-wrap">
                <User size={16} className="cp-input-icon" />
                <input
                  id="reg-name"
                  type="text"
                  className="cp-input has-icon"
                  placeholder="Aarav Mehta"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>
              {errors.fullName && <div className="cp-field-error">{errors.fullName}</div>}
            </div>

            <div className="cp-form-group">
              <label className="cp-label" htmlFor="reg-mobile">Mobile Number *</label>
              <div className="cp-input-wrap">
                <Phone size={16} className="cp-input-icon" />
                <input
                  id="reg-mobile"
                  type="tel"
                  className="cp-input has-icon"
                  placeholder="+91 9876543210"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                />
              </div>
              {errors.mobile && <div className="cp-field-error">{errors.mobile}</div>}
            </div>
          </div>

          <div className="cp-form-group">
            <label className="cp-label" htmlFor="reg-email">Email Address *</label>
            <div className="cp-input-wrap">
              <Mail size={16} className="cp-input-icon" />
              <input
                id="reg-email"
                type="email"
                className="cp-input has-icon"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            {errors.email && <div className="cp-field-error">{errors.email}</div>}
          </div>

          <div className="cp-grid-2">
            <div className="cp-form-group">
              <label className="cp-label" htmlFor="reg-password">Password *</label>
              <div className="cp-input-wrap">
                <Lock size={16} className="cp-input-icon" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="cp-input has-icon has-right-btn"
                  placeholder="Min. 8 characters"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  className="cp-input-right-btn"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <div className="cp-field-error">{errors.password}</div>}
            </div>

            <div className="cp-form-group">
              <label className="cp-label" htmlFor="reg-confirm">Confirm Password *</label>
              <div className="cp-input-wrap">
                <Lock size={16} className="cp-input-icon" />
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  className="cp-input has-icon"
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                />
              </div>
              {errors.confirmPassword && <div className="cp-field-error">{errors.confirmPassword}</div>}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16, fontSize: 12 }}>
            {[
              ['8+ chars', passwordChecks.length],
              ['Uppercase', passwordChecks.upper],
              ['Lowercase', passwordChecks.lower],
              ['Number', passwordChecks.number],
              ['Special char', passwordChecks.special],
            ].map(([label, ok]) => (
              <span key={label} className={`cp-badge ${ok ? 'cp-badge-success' : 'cp-badge-neutral'}`}>
                {ok ? '✓' : '•'} {label}
              </span>
            ))}
          </div>

          <div className="cp-grid-2">
            <div className="cp-form-group">
              <label className="cp-label" htmlFor="reg-location">Current Location (Optional)</label>
              <div className="cp-input-wrap">
                <MapPin size={16} className="cp-input-icon" />
                <input
                  id="reg-location"
                  type="text"
                  className="cp-input has-icon"
                  placeholder="Bengaluru, India"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
            </div>

            <div className="cp-form-group">
              <label className="cp-label" htmlFor="reg-exp">Experience Level (Optional)</label>
              <select
                id="reg-exp"
                className="cp-select"
                value={form.experienceLevel}
                onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
              >
                <option value="">Select experience</option>
                <option value="Fresher">Fresher (0-1 years)</option>
                <option value="Junior">Junior (1-3 years)</option>
                <option value="Mid-Level">Mid-Level (3-6 years)</option>
                <option value="Senior">Senior (6+ years)</option>
              </select>
            </div>
          </div>

          <div className="cp-form-group">
            <label className="cp-label" htmlFor="reg-interest">Career Interest (Optional)</label>
            <input
              id="reg-interest"
              type="text"
              className="cp-input"
              placeholder="e.g., Frontend Engineering, Product Design, Data Analytics"
              value={form.careerInterest}
              onChange={(e) => setForm({ ...form, careerInterest: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.agreeTerms}
                onChange={(e) => setForm({ ...form, agreeTerms: e.target.checked })}
                style={{ accentColor: 'var(--cp-primary)' }}
              />
              I agree to the Terms and Conditions *
            </label>
            {errors.agreeTerms && <div className="cp-field-error">{errors.agreeTerms}</div>}

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.agreePrivacy}
                onChange={(e) => setForm({ ...form, agreePrivacy: e.target.checked })}
                style={{ accentColor: 'var(--cp-primary)' }}
              />
              I agree to the Privacy Policy *
            </label>
            {errors.agreePrivacy && <div className="cp-field-error">{errors.agreePrivacy}</div>}
          </div>

          <button type="submit" className="cp-btn cp-btn-primary cp-btn-full" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Creating Account...
              </>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--cp-border)', textAlign: 'center', fontSize: 14 }}>
          Already have an account?{' '}
          <Link to="/candidate/login" style={{ color: 'var(--cp-primary)', fontWeight: 600 }}>
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
