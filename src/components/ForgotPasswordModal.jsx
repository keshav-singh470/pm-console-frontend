import { useState } from 'react';
import Modal from './Modal';
import { forgotPassword, resetPassword } from '../api/endpoints';
import { errMsg } from '../context/ToastContext';

// Matches the backend exactly: ForgotPasswordView sends an OTP (always
// returns a generic message so it doesn't leak which emails exist),
// ResetPasswordView checks the OTP itself and sets the new password.
export default function ForgotPasswordModal({ onClose }) {
  const [step, setStep] = useState('email'); // email -> otp -> done
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const sendOtp = async () => {
    setError(''); setBusy(true);
    try {
      const res = await forgotPassword(email.trim());
      setInfo(res.message || 'If the email exists, a reset OTP has been sent.');
      setStep('otp');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    setError(''); setBusy(true);
    try {
      await resetPassword(email.trim(), otp.trim(), password);
      setStep('done');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <h3>Reset password</h3>

      {step === 'email' && (
        <>
          <div className="field">
            <label>Account email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {error && <div className="err-box">{error}</div>}
          <div className="modal-actions">
            <button className="btn" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={busy || !email} onClick={sendOtp}>
              {busy ? 'Sending…' : 'Send OTP'}
            </button>
          </div>
        </>
      )}

      {step === 'otp' && (
        <>
          <p className="muted" style={{ fontSize: 12.5 }}>{info}</p>
          <div className="field"><label>OTP (sent to {email})</label><input value={otp} onChange={(e) => setOtp(e.target.value)} maxLength={6} /></div>
          <div className="field"><label>New password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          <div className="hint" style={{ marginBottom: 12 }}>OTP is valid for 5 minutes and works only once.</div>
          {error && <div className="err-box">{error}</div>}
          <div className="modal-actions">
            <button className="btn" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={busy || !otp || !password} onClick={reset}>
              {busy ? 'Resetting…' : 'Reset password'}
            </button>
          </div>
        </>
      )}

      {step === 'done' && (
        <>
          <p>Password reset successful. You can log in with your new password now.</p>
          <div className="modal-actions">
            <button className="btn btn-primary" onClick={onClose}>Close</button>
          </div>
        </>
      )}
    </Modal>
  );
}
