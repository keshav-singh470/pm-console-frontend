import { useEffect, useState } from 'react';
import { listProfiles, createProfile, deleteProfile, listLookups, createLookup, deleteLookup } from '../api/endpoints';
import { errMsg, useToast } from '../context/ToastContext';
import { ConfirmModal } from '../components/Modal';

const LOOKUP_CATEGORIES = [
  { key: 'project_type', label: 'Project Type' },
  { key: 'project_status', label: 'Project Status' },
  { key: 'task_status', label: 'Task Status' },
];

// Matches ProfileWritePermission: only Super Admin/Admin manage roles and
// the dropdown values used across project/task forms.
export default function CatalogPage() {
  const [tab, setTab] = useState('profiles');
  return (
    <>
      <div className="view-head"><h1>Catalog</h1></div>
      <div className="tabs">
        <button className={`tab ${tab === 'profiles' ? 'active' : ''}`} onClick={() => setTab('profiles')}>Roles</button>
        {LOOKUP_CATEGORIES.map((c) => (
          <button key={c.key} className={`tab ${tab === c.key ? 'active' : ''}`} onClick={() => setTab(c.key)}>{c.label}</button>
        ))}
      </div>
      {tab === 'profiles' ? <ProfilesTab /> : <LookupsTab category={tab} />}
    </>
  );
}

function ProfilesTab() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState(null);

  const load = () => listProfiles().then(setRows).catch((e) => setError(errMsg(e)));
  useEffect(load, []);

  const add = async () => {
    if (!name.trim()) return;
    try {
      await createProfile(name.trim());
      setName('');
      toast('Role added.');
      load();
    } catch (e) {
      setError(errMsg(e));
    }
  };
  const remove = async (id) => {
    try {
      await deleteProfile(id);
      toast('Role deleted.');
      load();
    } catch (e) {
      toast(errMsg(e), 'bad');
    }
  };

  if (!rows) return <div className="skeleton" style={{ width: '100%', height: 80 }} />;

  return (
    <div className="card card-pad" style={{ maxWidth: 480 }}>
      {error && <div className="err-box">{error}</div>}
      <div className="row" style={{ flexWrap: 'wrap', marginBottom: 14 }}>
        {rows.map((p) => (
          <span className="pill pill-role" key={p.id}>
            {p.name}
            {!p.is_default && (
              <button onClick={() => setConfirmId(p)} style={{ all: 'unset', cursor: 'pointer', color: 'var(--bad)', marginLeft: 4 }}>×</button>
            )}
          </span>
        ))}
      </div>
      <div className="row">
        <input placeholder="New role name" value={name} onChange={(e) => setName(e.target.value)} style={{ flex: 1, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 12px', color: 'var(--fg)' }} />
        <button className="btn btn-primary btn-sm" onClick={add}>Add</button>
      </div>
      {confirmId && (
        <ConfirmModal
          message={`Delete role "${confirmId.name}"? Users using it will have no role.`}
          onCancel={() => setConfirmId(null)}
          onConfirm={() => { const id = confirmId.id; setConfirmId(null); remove(id); }}
        />
      )}
    </div>
  );
}

function LookupsTab({ category }) {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState(null);

  const load = () => listLookups(category).then(setRows).catch((e) => setError(errMsg(e)));
  useEffect(load, [category]);

  const add = async () => {
    if (!name.trim()) return;
    try {
      await createLookup(category, name.trim());
      setName('');
      toast('Value added.');
      load();
    } catch (e) {
      setError(errMsg(e));
    }
  };
  const remove = async (id) => {
    try {
      await deleteLookup(id);
      toast('Value deleted.');
      load();
    } catch (e) {
      toast(errMsg(e), 'bad');
    }
  };

  if (!rows) return <div className="skeleton" style={{ width: '100%', height: 80 }} />;

  return (
    <div className="card card-pad" style={{ maxWidth: 480 }}>
      {error && <div className="err-box">{error}</div>}
      <div className="row" style={{ flexWrap: 'wrap', marginBottom: 14 }}>
        {rows.map((v) => (
          <span className="pill pill-role" key={v.id}>
            {v.name}
            {!v.is_default && (
              <button onClick={() => setConfirmId(v)} style={{ all: 'unset', cursor: 'pointer', color: 'var(--bad)', marginLeft: 4 }}>×</button>
            )}
          </span>
        ))}
      </div>
      <div className="row">
        <input placeholder="New value" value={name} onChange={(e) => setName(e.target.value)} style={{ flex: 1, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 12px', color: 'var(--fg)' }} />
        <button className="btn btn-primary btn-sm" onClick={add}>Add</button>
      </div>
      {confirmId && (
        <ConfirmModal
          message={`Delete value "${confirmId.name}"?`}
          onCancel={() => setConfirmId(null)}
          onConfirm={() => { const id = confirmId.id; setConfirmId(null); remove(id); }}
        />
      )}
    </div>
  );
}
