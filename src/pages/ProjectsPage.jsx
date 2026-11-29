import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listProjects, createProject, listLookups, listUsers } from '../api/endpoints';
import { errMsg, useToast } from '../context/ToastContext';
import { StatusPill } from '../components/Pills';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { canManageProjects } from '../utils/roles';

export default function ProjectsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const load = () => {
    setError('');
    listProjects()
      .then((d) => setRows(d.results || d))
      .catch((e) => setError(errMsg(e)));
  };

  useEffect(load, []);

  const canCreate = canManageProjects(user.role);

  const statusOptions = useMemo(() => {
    if (!rows) return [];
    const names = rows.map((p) => p.status?.name || p.status).filter(Boolean);
    return Array.from(new Set(names)).sort();
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (!rows) return rows;
    const q = search.trim().toLowerCase();
    return rows.filter((p) => {
      const matchesSearch = !q || (p.title || '').toLowerCase().includes(q);
      const status = p.status?.name || p.status;
      const matchesStatus = !statusFilter || status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [rows, search, statusFilter]);

  return (
    <>
      <div className="view-head">
        <h1>Projects</h1>
        {canCreate && <button className="btn btn-primary" onClick={() => setShowNew(true)}>+ New project</button>}
      </div>
      <div className="filter-bar">
        <input placeholder="Search by project title…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {statusOptions.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="err-box">{error}</div>}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Title</th><th>Type</th><th>Status</th><th>Manager</th><th>Client</th><th>Tasks</th></tr>
            </thead>
            <tbody>
              {rows === null && (
                <tr><td colSpan={7}><div className="skeleton" style={{ width: '100%', height: 60 }} /></td></tr>
              )}
              {rows && filteredRows.length === 0 && (
                <tr><td colSpan={7}><div className="empty">No projects match your search.</div></td></tr>
              )}
              {rows && filteredRows.map((p) => (
                <tr key={p.id} onClick={() => navigate(`/projects/${p.id}`)}>
                  <td className="id-cell">#{p.id}</td>
                  <td><strong>{p.title}</strong></td>
                  <td>{p.type?.name || p.type || '—'}</td>
                  <td><StatusPill value={p.status} /></td>
                  <td>{p.assigned_manager?.name || '—'}</td>
                  <td>{p.client?.name || '—'}</td>
                  <td className="mono">{p.tasks_count ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {showNew && <NewProjectModal onClose={() => setShowNew(false)} onCreated={() => { setShowNew(false); toast('Project created.'); load(); }} />}
    </>
  );
}

function NewProjectModal({ onClose, onCreated }) {
  const [options, setOptions] = useState(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('');
  const [manager, setManager] = useState('');
  const [client, setClient] = useState('');
  const [date, setDate] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([listLookups('project_type'), listUsers('?profile=Manager'), listUsers('?profile=Client')]).then(
      ([types, managers, clients]) => {
        setOptions({ types, managers: managers.results || managers, clients: clients.results || clients });
        if (types[0]) setType(types[0].name);
      }
    );
  }, []);

  const save = async () => {
    const body = { title: title.trim(), type };
    if (manager) body.assigned_manager = manager;
    if (client) body.client = client;
    if (date) body.date_of_completion = date;
    try {
      await createProject(body);
      onCreated();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  if (!options) return <Modal onClose={onClose}><div className="skeleton" style={{ width: '100%', height: 120 }} /></Modal>;

  return (
    <Modal onClose={onClose}>
      <h3>New project</h3>
      <div className="field"><label>Title</label><input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      <div className="field">
        <label>Type</label>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          {options.types.map((t) => <option key={t.name}>{t.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label>Manager</label>
        <select value={manager} onChange={(e) => setManager(e.target.value)}>
          <option value="">—</option>
          {options.managers.map((m) => <option key={m.id} value={m.id}>{m.first_name} {m.last_name} ({m.email})</option>)}
        </select>
      </div>
      <div className="field">
        <label>Client</label>
        <select value={client} onChange={(e) => setClient(e.target.value)}>
          <option value="">—</option>
          {options.clients.map((c) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name} ({c.email})</option>)}
        </select>
      </div>
      <div className="field"><label>Completion date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      {error && <div className="err-box">{error}</div>}
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={save}>Create</button>
      </div>
    </Modal>
  );
}