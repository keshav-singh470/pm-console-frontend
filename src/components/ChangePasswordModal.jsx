import { useState } from 'react';
import Modal from './Modal';
import { changePassword } from '../api/endpoints';
import { errMsg } from '../context/ToastContext';

export default function ChangePasswordModal({ onClose, onDone }) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Live checklist — same rules the backend enforces.
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasDigit = /\d/.test(newPassword);
  const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
  const longEnough = newPassword.length >= 8;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!oldPassword || !newPassword) { setError('Both fields are required.'); return; }
    setBusy(true);
    try {
      await changePassword(oldPassword, newPassword);
      onDone();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <h3>Change password</h3>
      <form onSubmit={submit}>
        <div className="field">
          <label>Current password<span className="req">*</span></label>
          <input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} autoFocus />
        </div>
        <div className="field">
          <label>New password<span className="req">*</span></label>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <div className="pw-checklist">
            <span className={longEnough ? 'ok' : ''}><i className="dot" /> 8+ characters</span>
            <span className={hasUpper ? 'ok' : ''}><i className="dot" /> Uppercase letter</span>
            <span className={hasDigit ? 'ok' : ''}><i className="dot" /> Number</span>
            <span className={hasSpecial ? 'ok' : ''}><i className="dot" /> Special character (@, #, !...)</span>
          </div>
        </div>
        {error && <div className="err-box">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
        </div>
      </form>
    </Modal>
  );
}