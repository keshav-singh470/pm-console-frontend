import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../context/ToastContext';
import { getApiBase } from '../api/client';
import authBg from '../luke-chesser-JKUTrJ4vK00-unsplash.jpg';
import ForgotPasswordModal from '../components/ForgotPasswordModal';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    // The backend URL is baked in at build time (VITE_DEFAULT_API_BASE),
    // not typed by the person signing in — see .env.example.
    if (!getApiBase()) {
      setError('Backend is not configured for this build. Set VITE_DEFAULT_API_BASE and rebuild.');
      return;
    }
    if (!email || !password) { setError('Email and password are both required.'); return; }
    setBusy(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-bg-wrap pad-x" style={{ backgroundImage: `url(${authBg})` }}>
      <div className="auth-card">
        <div className="auth-mark"><span className="dot" /><span>Ops Console</span></div>
        <h2 style={{ marginBottom: 4 }}>Sign in</h2>
        <p className="muted" style={{ fontSize: 12.5, margin: '4px 0 20px' }}>Project &amp; task control room</p>
        {error && <div className="err-box">{error}</div>}
        <form onSubmit={submit}>
          <div className="field">
            <label>Email<span className="req">*</span></label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" placeholder="you@company.com" autoFocus />
          </div>
          <div className="field">
            <div className="row-between" style={{ marginBottom: 4 }}>
              <label style={{ margin: 0 }}>Password<span className="req">*</span></label>
              <a href="#" className="link-sm" onClick={(e) => { e.preventDefault(); setShowForgot(true); }}>
                Forgot password?
              </a>
            </div>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="••••••••" />
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <p className="muted" style={{ textAlign: 'center', fontSize: 12, marginTop: 18 }}>
          Don't have an account? Ask your Admin or HR to create one for you.
        </p>
      </div>
      {showForgot && <ForgotPasswordModal onClose={() => setShowForgot(false)} />}
    </div>
  );
}