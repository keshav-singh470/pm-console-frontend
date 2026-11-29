import { useEffect, useMemo, useState } from 'react';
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
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const canWrite = canManageUsers(user.role);

  const load = () => {
    setError('');
    listUsers(showInactive ? '?status=all' : '')
      .then((d) => setRows(d.results || d))
      .catch((e) => setError(errMsg(e)));
  };

  useEffect(load, [showInactive]);

  // Roles actually present in the loaded list, for the filter dropdown.
  const roleOptions = useMemo(() => {
    if (!rows) return [];
    return Array.from(new Set(rows.map((u) => u.profiles?.name || u.profiles).filter(Boolean))).sort();
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (!rows) return rows;
    const q = search.trim().toLowerCase();
    return rows.filter((u) => {
      const matchesSearch = !q || `${u.first_name} ${u.last_name} ${u.email}`.toLowerCase().includes(q);
      const role = u.profiles?.name || u.profiles;
      const matchesRole = !roleFilter || role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [rows, search, roleFilter]);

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
      <div className="filter-bar">
        <input placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All roles</option>
          {roleOptions.map((r) => <option key={r}>{r}</option>)}
        </select>
      </div>
      {error && <div className="err-box">{error}</div>}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th></th><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Status</th>{canWrite && <th>Actions</th>}</tr></thead>
            <tbody>
              {rows === null && <tr><td colSpan={7}><div className="skeleton" style={{ width: '100%', height: 60 }} /></td></tr>}
              {rows && filteredRows.length === 0 && (
                <tr><td colSpan={7}><div className="empty">No users match your search.</div></td></tr>
              )}
              {rows && filteredRows.map((u) => (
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