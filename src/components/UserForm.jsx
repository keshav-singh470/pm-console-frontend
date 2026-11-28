import { useEffect, useState } from 'react';
import Modal from './Modal';
import { errMsg } from '../context/ToastContext';
import { assignableRoles } from '../utils/roles';
import Avatar from './Avatar';

const GENDERS = ['Male', 'Female', 'Other'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Shared by "New user" and "Edit user" — mirrors every field the backend's
// User model actually has, so this is the one form for both.
export default function UserForm({ mode, myRole, initial, onClose, onSubmit }) {
  const isEdit = mode === 'edit';
  const roles = assignableRoles(myRole);

  const [fields, setFields] = useState(() => ({
    first_name: initial?.first_name || '',
    last_name: initial?.last_name || '',
    email: initial?.email || '',
    username: initial?.username || '',
    profiles: initial?.profiles?.name || initial?.profiles || roles[0] || '',
    password: '',
    date_of_birth: initial?.date_of_birth || '',
    gender: initial?.gender || '',
    nationality: initial?.nationality || '',
    blood_group: initial?.blood_group || '',
    phone: initial?.phone || '',
    permanent_address: initial?.permanent_address || '',
    permanent_address_2: initial?.permanent_address_2 || '',
    permanent_city: initial?.permanent_city || '',
    permanent_state: initial?.permanent_state || '',
    permanent_country: initial?.permanent_country || '',
    permanent_zip_code: initial?.permanent_zip_code || '',
    current_address: initial?.current_address || '',
    current_address_2: initial?.current_address_2 || '',
    current_city: initial?.current_city || '',
    current_state: initial?.current_state || '',
    current_country: initial?.current_country || '',
    current_zip_code: initial?.current_zip_code || '',
    emergency_contact_name: initial?.emergency_contact_name || '',
    emergency_contact_number: initial?.emergency_contact_number || '',
    emergency_contact_relationship: initial?.emergency_contact_relationship || '',
    company_name: initial?.company_name || '',
  }));
  const [imageFile, setImageFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));

  const save = async () => {
    setError('');
    if (!fields.email.trim()) { setError('Email is required.'); return; }
    if (!isEdit && !fields.profiles) { setError('Role is required.'); return; }
    if (fields.profiles === 'Client' && !fields.company_name.trim()) { setError('Company name is required for a Client.'); return; }

    const fd = new FormData();
    Object.entries(fields).forEach(([key, value]) => {
      if (key === 'password' && !value) return; // let the backend auto-generate one
      if (value !== '' && value !== null && value !== undefined) fd.append(key, value);
    });
    if (imageFile) fd.append('image', imageFile);

    setBusy(true);
    try {
      await onSubmit(fd);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <h3>{isEdit ? `Edit ${initial.first_name || 'user'}` : 'New user'}</h3>

      <div className="row" style={{ alignItems: 'flex-start', marginBottom: 14 }}>
        {initial?.image && !imageFile && <Avatar src={initial.image} name={initial.first_name} size={48} />}
        <div className="field" style={{ flex: 1, margin: 0 }}>
          <label>Profile picture (optional)</label>
          <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0] || null)} />
        </div>
      </div>

      <div className="row">
        <div className="field" style={{ flex: 1 }}><label>First name</label><input value={fields.first_name} onChange={set('first_name')} /></div>
        <div className="field" style={{ flex: 1 }}><label>Last name</label><input value={fields.last_name} onChange={set('last_name')} /></div>
      </div>
      <div className="field"><label>Email<span className="req">*</span></label><input type="email" value={fields.email} onChange={set('email')} /></div>
      <div className="field"><label>Username (optional)</label><input value={fields.username} onChange={set('username')} /></div>

      <div className="field">
        <label>Role{!isEdit && <span className="req">*</span>}</label>
        <select value={fields.profiles} onChange={set('profiles')}>
          {roles.map((r) => <option key={r}>{r}</option>)}
        </select>
      </div>

      {fields.profiles === 'Client' && (
        <div className="field"><label>Company name<span className="req">*</span></label><input value={fields.company_name} onChange={set('company_name')} /></div>
      )}

      {!isEdit && (
        <div className="field">
          <label>Password (optional)</label>
          <input type="password" value={fields.password} onChange={set('password')} />
          <div className="hint">Leave blank to auto-generate one from the email.</div>
        </div>
      )}

      <div className="row">
        <div className="field" style={{ flex: 1 }}><label>Date of birth</label><input type="date" value={fields.date_of_birth || ''} onChange={set('date_of_birth')} /></div>
        <div className="field" style={{ flex: 1 }}>
          <label>Gender</label>
          <select value={fields.gender} onChange={set('gender')}>
            <option value="">—</option>
            {GENDERS.map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>
      </div>
      <div className="row">
        <div className="field" style={{ flex: 1 }}><label>Nationality</label><input value={fields.nationality} onChange={set('nationality')} /></div>
        <div className="field" style={{ flex: 1 }}>
          <label>Blood group</label>
          <select value={fields.blood_group} onChange={set('blood_group')}>
            <option value="">—</option>
            {BLOOD_GROUPS.map((b) => <option key={b}>{b}</option>)}
          </select>
        </div>
      </div>
      <div className="field"><label>Phone</label><input value={fields.phone} onChange={set('phone')} /></div>

      <AddressBlock title="Permanent address" prefix="permanent" fields={fields} set={set} />
      <AddressBlock title="Current address" prefix="current" fields={fields} set={set} />

      <div className="row">
        <div className="field" style={{ flex: 1 }}><label>Emergency contact name</label><input value={fields.emergency_contact_name} onChange={set('emergency_contact_name')} /></div>
        <div className="field" style={{ flex: 1 }}><label>Emergency contact phone</label><input value={fields.emergency_contact_number} onChange={set('emergency_contact_number')} /></div>
      </div>
      <div className="field"><label>Relationship</label><input value={fields.emergency_contact_relationship} onChange={set('emergency_contact_relationship')} /></div>

      {error && <div className="err-box">{error}</div>}
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create'}</button>
      </div>
    </Modal>
  );
}

// Matches the backend's <prefix>_address / _address_2 / _city / _state /
// _country / _zip_code fields — one block, used twice (permanent/current).
function AddressBlock({ title, prefix, fields, set }) {
  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12, marginBottom: 14 }}>
      <div className="muted" style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>{title}</div>
      <div className="field"><label>Address line 1</label><input value={fields[`${prefix}_address`]} onChange={set(`${prefix}_address`)} /></div>
      <div className="field"><label>Address line 2</label><input value={fields[`${prefix}_address_2`]} onChange={set(`${prefix}_address_2`)} /></div>
      <div className="row">
        <div className="field" style={{ flex: 1 }}><label>City</label><input value={fields[`${prefix}_city`]} onChange={set(`${prefix}_city`)} /></div>
        <div className="field" style={{ flex: 1 }}><label>State</label><input value={fields[`${prefix}_state`]} onChange={set(`${prefix}_state`)} /></div>
      </div>
      <div className="row">
        <div className="field" style={{ flex: 1 }}><label>Country</label><input value={fields[`${prefix}_country`]} onChange={set(`${prefix}_country`)} /></div>
        <div className="field" style={{ flex: 1 }}><label>Zip / Postal code</label><input value={fields[`${prefix}_zip_code`]} onChange={set(`${prefix}_zip_code`)} /></div>
      </div>
    </div>
  );
}
