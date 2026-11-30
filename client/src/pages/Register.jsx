import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split">
      <aside className="auth-aside">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 7,
                background: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-hidden="true"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <rect x="6.25" y="1.5" width="3.5" height="13" rx="1" fill="currentColor" />
                <rect x="1.5" y="6.25" width="13" height="3.5" rx="1" fill="currentColor" />
              </svg>
            </span>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, letterSpacing: '-0.02em' }}>
              MedAudit
            </span>
          </div>

          <h1 className="auth-aside-title">
            Transparent expense verification with an immutable audit trail.
          </h1>
          <p className="auth-aside-copy">
            Upload medical invoices, check every charge against configured reference ranges, and export printable reports for review.
          </p>
        </div>

        <p style={{ fontSize: 12, color: '#8ea8a3', lineHeight: 1.5 }}>
          Use synthetic demo data for academic evaluation. Never upload real patient records unless authorized.
        </p>
      </aside>

      <main className="auth-main">
        <div className="auth-form-box">
          <div className="auth-mobile-brand">
            <span className="brand-mark" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <rect x="6.25" y="1.5" width="3.5" height="13" rx="1" fill="currentColor" />
                <rect x="1.5" y="6.25" width="13" height="3.5" rx="1" fill="currentColor" />
              </svg>
            </span>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17 }}>
              MedAudit
            </span>
          </div>

          <div style={{ marginBottom: 26 }}>
            <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>Create an account</h2>
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
              Register to upload, verify, and audit your medical bills.
            </p>
          </div>

          {error && (
            <div className="alert alert-error">
              <AlertCircle size={16} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="stack" style={{ gap: 15 }}>
            <div className="field">
              <label htmlFor="reg-name">Full name</label>
              <input
                id="reg-name"
                className="input"
                name="name"
                placeholder="Your full name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-email">Email address</label>
              <input
                id="reg-email"
                className="input"
                type="email"
                name="email"
                placeholder="name@organization.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-pass">Password</label>
              <input
                id="reg-pass"
                className="input"
                type="password"
                name="password"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-confirm">Confirm password</label>
              <input
                id="reg-confirm"
                className="input"
                type="password"
                name="confirmPassword"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>

            <button
              className="btn btn-primary btn-lg"
              type="submit"
              disabled={loading}
              style={{ width: '100%', marginTop: 4 }}
            >
              <span>{loading ? 'Creating account...' : 'Create account'}</span>
              {!loading && <ArrowRight size={15} strokeWidth={2} />}
            </button>
          </form>

          <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 20 }}>
            Already have an account? <Link to="/login" style={{ fontWeight: 500 }}>Sign in</Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Register;
