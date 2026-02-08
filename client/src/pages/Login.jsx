import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../context/AuthContext';

const DEMO_CREDS = [
  { value: '', label: 'Select login as...', email: '', password: '' },
  { value: 'admin', label: 'Regulatory Admin', email: 'admin@fda.gov', password: 'password123' },
  { value: 'manufacturer', label: 'Manufacturer', email: 'manufacturer@pharmacorp.com', password: 'password123' },
  { value: 'distributor', label: 'Distributor', email: 'distributor@medsupply.com', password: 'password123' },
  { value: 'retailer', label: 'Retailer', email: 'retailer@careplus.com', password: 'password123' },
];

export default function Login() {
  const [selectedRole, setSelectedRole] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  function handleRoleChange(e) {
    const value = e.target.value;
    setSelectedRole(value);
    const creds = DEMO_CREDS.find((c) => c.value === value);
    if (creds?.email) {
      setEmail(creds.email);
      setPassword(creds.password);
    } else {
      setEmail('');
      setPassword('');
    }
    setError('');
  }

  if (isAuthenticated) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      login(data.token, data.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-brand">
        <div className="login-brand-inner">
          <h1 className="login-brand-title">SupplyChain</h1>
          <button type="button" onClick={() => (window.location.href = '/')} className="login-back">
            Back to website
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
          </button>
        </div>
        <div className="login-brand-inner" style={{ paddingBottom: '1rem' }}>
          <div className="login-tags">
            <span className="login-tag">End-to-end traceability</span>
            <span className="login-tag">Batch validation</span>
            <span className="login-tag">QR / Barcode</span>
            <span className="login-tag">FDA / WHO ready</span>
          </div>
          <div className="login-flow-box">
            <p className="login-flow-label">Supply chain flow</p>
            <div className="login-flow-row">
              <span style={{ color: '#fbfafb', fontWeight: 500 }}>Manufacturer</span>
              <span className="login-flow-arrow">→</span>
              <span style={{ color: '#fbfafb', fontWeight: 500 }}>Distributor</span>
              <span className="login-flow-arrow">→</span>
              <span style={{ color: '#fbfafb', fontWeight: 500 }}>Retailer</span>
              <span className="login-flow-arrow">→</span>
              <span style={{ color: '#fbfafb', fontWeight: 500 }}>Patient</span>
            </div>
          </div>
          <div className="flex flex-items-center gap-4" style={{ justifyContent: 'center', marginTop: '1rem', fontSize: '0.75rem', color: '#86819e' }}>
            <span className="flex flex-items-center gap-2"><span className="login-dot emerald" /> Compliance</span>
            <span className="flex flex-items-center gap-2"><span className="login-dot purple" /> Secure</span>
          </div>
          <div className="flex flex-center gap-2" style={{ marginTop: '0.5rem' }}>
            <span className="login-strip purple" />
            <span className="login-strip muted" />
            <span className="login-strip muted" />
          </div>
        </div>
      </div>

      <div className="login-form-wrap">
        <div className="login-form-box">
          <h1 className="login-title-mobile">SupplyChain</h1>
          <h2 className="login-heading">Log in</h2>
          <p className="login-sub">Sign in to your account to continue.</p>

          <div className="form-group" style={{ marginTop: '1.5rem' }}>
            <label htmlFor="role-select" className="form-label">Quick login (demo)</label>
            <select id="role-select" value={selectedRole} onChange={handleRoleChange} className="login-select">
              {DEMO_CREDS.map((opt) => (
                <option key={opt.value || 'default'} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <form onSubmit={handleSubmit} style={{ marginTop: '1.5rem' }}>
            <div className="form-group">
              <label htmlFor="email" className="form-label">Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="login-input"
                placeholder="you@company.com"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="password" className="form-label">Password</label>
              <div className="login-input-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="login-input login-input-with-toggle"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="login-password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.066 5.72M21 21l-6-6m-2-5v2m-4 4H7" /></svg>
                  ) : (
                    <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                  )}
                </button>
              </div>
            </div>
            {error && <p className="text-muted-sm text-error" style={{ marginTop: '0.5rem' }}>{error}</p>}
            <button type="submit" disabled={loading} className="login-submit" style={{ marginTop: '1.25rem' }}>
              {loading ? 'Signing in...' : 'Log in'}
            </button>
          </form>

          <div className="login-footer">
            <p>Select a role above to auto-fill credentials, then click Log in.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
