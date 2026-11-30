import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const BrandMarkLight = () => (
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
);

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      if (!err.response || err.response.status >= 500) {
        setError('Cannot connect to the backend server (http://localhost:5000). Please make sure the backend is running.');
      } else {
        setError(err.response?.data?.error || 'Sign in failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="auth-split">
      <aside className="auth-aside">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandMarkLight />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, letterSpacing: '-0.02em' }}>
              MedAudit
            </span>
          </div>

          <h1 className="auth-aside-title">
            Deterministic medical bill verification, line by line.
          </h1>
          <p className="auth-aside-copy">
            Audit itemized hospital charges in exact integer paise against versioned rules, reference ceilings, and duplicate checks — with every exception explained in plain English.
          </p>

          <div className="auth-rule-preview">
            <div className="auth-rule-row">
              <span><span className="mono" style={{ color: '#8ad4c7' }}>AR-001</span> &nbsp;Total arithmetic reconciliation</span>
              <span className="mono" style={{ fontSize: 11, color: '#9bbab4' }}>±₹1.00</span>
            </div>
            <div className="auth-rule-row">
              <span><span className="mono" style={{ color: '#8ad4c7' }}>AR-004</span> &nbsp;Category reference-range bounds</span>
              <span className="mono" style={{ fontSize: 11, color: '#9bbab4' }}>INR</span>
            </div>
            <div className="auth-rule-row">
              <span><span className="mono" style={{ color: '#8ad4c7' }}>AR-003 / 006</span> &nbsp;Duplicate bill &amp; line detection</span>
              <span className="mono" style={{ fontSize: 11, color: '#9bbab4' }}>Review</span>
            </div>
          </div>
        </div>

        <p style={{ fontSize: 12, color: '#8ea8a3', lineHeight: 1.5 }}>
          Flagged means an exception under configured rules, not a legal, clinical, or fraud determination.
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

          <div style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>Sign in to MedAudit</h2>
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
              Enter your credentials to access your audit workspace.
            </p>
          </div>

          {error && (
            <div className="alert alert-error">
              <AlertCircle size={16} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="stack" style={{ gap: 16 }}>
            <div className="field">
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                className="input"
                type="email"
                placeholder="name@organization.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                className="input"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              className="btn btn-primary btn-lg"
              type="submit"
              disabled={loading}
              style={{ width: '100%', marginTop: 4 }}
            >
              <span>{loading ? 'Signing in...' : 'Sign in'}</span>
              {!loading && <ArrowRight size={15} strokeWidth={2} />}
            </button>
          </form>

          <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 20 }}>
            New to MedAudit? <Link to="/register" style={{ fontWeight: 500 }}>Create an account</Link>
          </p>

          <div
            style={{
              marginTop: 28,
              paddingTop: 20,
              borderTop: '1px solid var(--border)',
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-muted)', marginBottom: 10 }}>
              Synthetic Demo Accounts
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('user@medaudit.local', 'User@123')}
              >
                User
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('reviewer@medaudit.local', 'Reviewer@123')}
              >
                Reviewer
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('admin@medaudit.local', 'Admin@123')}
              >
                Admin
              </button>
            </div>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--ink-faint)', marginTop: 10, lineHeight: 1.7 }}>
              <div>user@medaudit.local / User@123</div>
              <div>reviewer@medaudit.local / Reviewer@123</div>
              <div>admin@medaudit.local / Admin@123</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
