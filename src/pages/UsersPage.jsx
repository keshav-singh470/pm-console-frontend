import { useEffect, useState } from 'react';
import { listUsers, createUser, updateUser, activateUser, deactivateUser, restoreUser } from '../api/endpoints';
import { errMsg, useToast } from '../context/ToastContext';
import { RolePill } from '../components/Pills';
import UserForm from '../components/UserForm';
import { ConfirmModal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { canManageUsers } from '../utils/roles';
import Avatar from '../components/Avatar';

export default function UsersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { kind, row }

  const canWrite = canManageUsers(user.role);

  const load = () => {
    setError('');
    listUsers(showInactive ? '?status=all' : '')
      .then((d) => setRows(d.results || d))
      .catch((e) => setError(errMsg(e)));
  };

  useEffect(load, [showInactive]);

  const doCreate = async (formData) => {
    await createUser(formData);
    setShowNew(false);
    toast('User created.');
    load();
  };

  const doEdit = async (formData) => {
    await updateUser(editing.id, formData);
    setEditing(null);
    toast('User updated.');
    load();
  };

  const runAction = async (kind, row) => {
    try {
      if (kind === 'activate') await activateUser(row.id);
      if (kind === 'deactivate') await deactivateUser(row.id);
      if (kind === 'restore') await restoreUser(row.id);
      toast('Done.');
      load();
    } catch (e) {
      toast(errMsg(e), 'bad');
    }
  };

  return (
    <>
      <div className="view-head">
        <h1>Users</h1>
        <div className="row">
          <label className="row" style={{ fontSize: 12.5, gap: 6 }}>
            <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
            Show inactive too
          </label>
          {canWrite && <button className="btn btn-primary" onClick={() => setShowNew(true)}>+ New user</button>}
        </div>
      </div>
      {error && <div className="err-box">{error}</div>}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th></th><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Status</th>{canWrite && <th>Actions</th>}</tr></thead>
            <tbody>
              {rows === null && <tr><td colSpan={7}><div className="skeleton" style={{ width: '100%', height: 60 }} /></td></tr>}
              {rows && rows.map((u) => (
                <tr key={u.id} style={{ cursor: 'default' }}>
                  <td><Avatar src={u.image} name={u.first_name} size={28} /></td>
                  <td className="id-cell">#{u.id}</td>
                  <td>{u.first_name} {u.last_name}</td>
                  <td>{u.email}</td>
                  <td><RolePill value={u.profiles?.name || u.profiles} /></td>
                  <td>{u.status === 'Active' ? <span className="pill pill-good">Active</span> : <span className="pill pill-bad">Inactive</span>}</td>
                  {canWrite && (
                    <td>
                      <div className="row" style={{ flexWrap: 'wrap' }}>
                        <button className="btn btn-sm" onClick={() => setEditing(u)}>Edit</button>
                        {u.status === 'Active' ? (
                          <button className="btn btn-sm btn-danger" onClick={() => setConfirmAction({ kind: 'deactivate', row: u })}>Deactivate</button>
                        ) : (
                          <>
                            <button className="btn btn-sm" onClick={() => runAction('activate', u)}>Activate</button>
                            <button className="btn btn-sm" onClick={() => runAction('restore', u)}>Restore</button>
                          </>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showNew && <UserForm mode="create" myRole={user.role} onClose={() => setShowNew(false)} onSubmit={doCreate} />}
      {editing && <UserForm mode="edit" myRole={user.role} initial={editing} onClose={() => setEditing(null)} onSubmit={doEdit} />}
      {confirmAction && (
        <ConfirmModal
          message={`${confirmAction.kind === 'deactivate' ? 'Deactivate' : 'Confirm'} ${confirmAction.row.first_name || confirmAction.row.email}?`}
          onCancel={() => setConfirmAction(null)}
          onConfirm={() => { const a = confirmAction; setConfirmAction(null); runAction(a.kind, a.row); }}
        />
      )}
    </>
  );
}
