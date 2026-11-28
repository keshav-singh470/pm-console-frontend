import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getProject, listProjectTasks, createTask, getProjectActivity,
  assignTeamLeaders, removeTeamLeader, listUsers, deleteProject,
  uploadProjectFiles, removeProjectFiles,
} from '../api/endpoints';
import { errMsg, useToast } from '../context/ToastContext';
import { StatusPill, PriorityPill } from '../components/Pills';
import Icon from '../components/Icon';
import Modal, { ConfirmModal } from '../components/Modal';
import ActivityTimeline from '../components/ActivityTimeline';
import { useAuth } from '../context/AuthContext';
import { canManageProjects, canManageTeamLeaders, canCreateTask } from '../utils/roles';
import { fmtDate } from '../utils/format';
import { mediaUrl } from '../utils/media';

// A task's assigned_to is a list now (a task can go to several Developers),
// so this is the one place that turns it into readable text.
function formatAssignees(assignees) {
  if (!assignees || !assignees.length) return '—';
  return assignees.map((a) => a.name || `${a.first_name} ${a.last_name}`).join(', ');
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('team');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showAssign, setShowAssign] = useState(false);

  const load = useCallback(() => {
    setError('');
    getProject(id).then(setProject).catch((e) => setError(errMsg(e)));
  }, [id]);

  useEffect(load, [load]);

  if (error) return <div className="err-box">{error}</div>;
  if (!project) return <div className="skeleton" style={{ width: 200 }} />;

  const canDelete = canManageProjects(user.role);
  const canAssignLeaders = canManageTeamLeaders(user.role);
  // Project-level file read/write mirrors project write access: only
  // Super Admin/Admin can add or remove files (ProjectWritePermission).
  const canManageFiles = canManageProjects(user.role);

  const doDelete = async () => {
    try {
      await deleteProject(project.id);
      toast('Project deleted.');
      navigate('/projects');
    } catch (e) {
      toast(errMsg(e), 'bad');
    }
  };

  return (
    <>
      <Link to="/projects" className="back-link"><Icon name="back" /> All projects</Link>
      <div className="view-head">
        <div>
          <div className="crumb">PROJECT #{project.id}</div>
          <h1>{project.title}</h1>
        </div>
        <div className="row">
          <StatusPill value={project.status} />
          {canDelete && <button className="btn btn-danger btn-sm" onClick={() => setConfirmDelete(true)}>Delete</button>}
        </div>
      </div>

      <div className="grid-tiles" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="tile"><div className="label">Type</div><div style={{ marginTop: 6 }}>{project.type?.name || project.type || '—'}</div></div>
        <div className="tile"><div className="label">Manager</div><div style={{ marginTop: 6 }}>{project.assigned_manager?.name || '—'}</div></div>
        <div className="tile"><div className="label">Client</div><div style={{ marginTop: 6 }}>{project.client?.name || '—'}</div></div>
        <div className="tile"><div className="label">Completion date</div><div className="mono" style={{ marginTop: 6 }}>{fmtDate(project.date_of_completion)}</div></div>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'team' ? 'active' : ''}`} onClick={() => setTab('team')}>Team</button>
        <button className={`tab ${tab === 'tasks' ? 'active' : ''}`} onClick={() => setTab('tasks')}>Tasks</button>
        <button className={`tab ${tab === 'files' ? 'active' : ''}`} onClick={() => setTab('files')}>Files</button>
        <button className={`tab ${tab === 'activity' ? 'active' : ''}`} onClick={() => setTab('activity')}>Activity</button>
      </div>

      {tab === 'team' && (
        <TeamTab project={project} canAssign={canAssignLeaders} onAssign={() => setShowAssign(true)} onChanged={load} />
      )}
      {tab === 'tasks' && <TasksTab projectId={project.id} canCreate={canCreateTask(user.role)} />}
      {tab === 'files' && <FilesTab project={project} canManage={canManageFiles} onChanged={load} />}
      {tab === 'activity' && <ActivityTab projectId={project.id} />}

      {confirmDelete && (
        <ConfirmModal
          message={`Delete project "${project.title}"? It can be restored later.`}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => { setConfirmDelete(false); doDelete(); }}
        />
      )}
      {showAssign && (
        <AssignLeadersModal
          projectId={project.id}
          onClose={() => setShowAssign(false)}
          onAssigned={() => { setShowAssign(false); toast('Team Leader(s) assigned.'); load(); }}
        />
      )}
    </>
  );
}

function TeamTab({ project, canAssign, onAssign, onChanged }) {
  const toast = useToast();
  const leaders = project.team_leaders || [];

  const remove = async (userId) => {
    try {
      await removeTeamLeader(project.id, userId);
      toast('Removed.');
      onChanged();
    } catch (e) {
      toast(errMsg(e), 'bad');
    }
  };

  return (
    <div className="card card-pad">
      <div className="row-between" style={{ marginBottom: 12 }}>
        <strong>Team Leaders</strong>
        {canAssign && <button className="btn btn-sm" onClick={onAssign}>+ Assign</button>}
      </div>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {leaders.length === 0 && <span className="muted">No Team Leader assigned yet.</span>}
        {leaders.map((l) => (
          <span className="pill pill-role" key={l.id}>
            {l.name}
            {canAssign && (
              <button
                onClick={() => {
                  if (window.confirm(`Remove ${l.name} from this project?`)) remove(l.id);
                }}
                style={{ all: 'unset', cursor: 'pointer', color: 'var(--bad)', marginLeft: 4 }}
              >×</button>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

function TasksTab({ projectId, canCreate }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState(null);
  const [error, setError] = useState('');
  const [showNew, setShowNew] = useState(false);

  const load = useCallback(() => {
    listProjectTasks(projectId).then((d) => setTasks(d.results || d)).catch((e) => setError(errMsg(e)));
  }, [projectId]);

  useEffect(load, [load]);

  if (error) return <div className="err-box">{error}</div>;
  if (!tasks) return <div className="skeleton" style={{ width: '100%', height: 80 }} />;

  return (
    <>
      <div className="row-between" style={{ marginBottom: 10 }}>
        <span className="muted" style={{ fontSize: 12.5 }}>{tasks.length} task(s)</span>
        {canCreate && <button className="btn btn-sm btn-primary" onClick={() => setShowNew(true)}>+ New task</button>}
      </div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Title</th><th>Assigned to</th><th>Status</th><th>Priority</th><th>Deadline</th></tr></thead>
            <tbody>
              {tasks.length === 0 && <tr><td colSpan={6}><div className="empty">No tasks yet.</div></td></tr>}
              {tasks.map((t) => (
                <tr key={t.id} onClick={() => navigate(`/tasks/${t.id}`)}>
                  <td className="id-cell">#{t.id}</td>
                  <td><strong>{t.title}</strong></td>
                  <td>{formatAssignees(t.assigned_to)}</td>
                  <td><StatusPill value={t.status} /></td>
                  <td><PriorityPill value={t.priority} /></td>
                  <td className="mono">{fmtDate(t.deadline_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {showNew && (
        <NewTaskModal
          projectId={projectId}
          onClose={() => setShowNew(false)}
          onCreated={() => { setShowNew(false); toast('Task created.'); load(); }}
        />
      )}
    </>
  );
}

function ActivityTab({ projectId }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    getProjectActivity(projectId).then((d) => setRows(d.results || d)).catch((e) => setError(errMsg(e)));
  }, [projectId]);
  if (error) return <div className="err-box">{error}</div>;
  if (!rows) return <div className="skeleton" style={{ width: '100%', height: 80 }} />;
  return <ActivityTimeline rows={rows} />;
}

function FilesTab({ project, canManage, onChanged }) {
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState(null);
  const files = project.attachments || [];

  const upload = async () => {
    if (!file || !file.length) return;
    const fd = new FormData();
    [...file].forEach((f) => fd.append('uploaded_files', f));
    setBusy(true);
    try {
      await uploadProjectFiles(project.id, fd);
      toast('File(s) uploaded.');
      setFile(null);
      onChanged();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    try {
      await removeProjectFiles(project.id, [id]);
      toast('File removed.');
      onChanged();
    } catch (e) {
      toast(errMsg(e), 'bad');
    }
  };

  return (
    <>
      <div className="card card-pad" style={{ marginBottom: 14 }}>
        {files.length === 0 && <div className="empty">No files attached to this project yet.</div>}
        {files.map((a) => (
          <div className="attach-row" key={a.id}>
            <a href={mediaUrl(a.file)} target="_blank" rel="noopener noreferrer">{a.file_name}</a>
            <span className="row">
              <span className="muted mono" style={{ fontSize: 11 }}>{fmtDate(a.uploaded_at)}</span>
              {canManage && <button className="btn btn-sm btn-danger" onClick={() => setConfirmId(a.id)}>Remove</button>}
            </span>
          </div>
        ))}
      </div>
      {canManage ? (
        <div className="card card-pad">
          <input type="file" multiple onChange={(e) => setFile(e.target.files)} />
          <button className="btn btn-sm btn-primary" style={{ marginTop: 10 }} disabled={busy} onClick={upload}>
            {busy ? 'Uploading…' : 'Upload'}
          </button>
          <div className="hint">PDF, Word, Excel, image or text files, up to 10MB each.</div>
          {error && <div className="err-box">{error}</div>}
        </div>
      ) : (
        <p className="muted" style={{ fontSize: 12 }}>Only a Super Admin or Admin can add or remove project files.</p>
      )}
      {confirmId && (
        <ConfirmModal
          message="Remove this file permanently?"
          onCancel={() => setConfirmId(null)}
          onConfirm={() => { const id = confirmId; setConfirmId(null); remove(id); }}
        />
      )}
    </>
  );
}

function AssignLeadersModal({ projectId, onClose, onAssigned }) {
  const [leaders, setLeaders] = useState(null);
  const [picked, setPicked] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    listUsers('?profile=Team Leader').then((d) => setLeaders(d.results || d));
  }, []);

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const save = async () => {
    if (!picked.length) { setError('Pick at least one.'); return; }
    try {
      await assignTeamLeaders(projectId, picked);
      onAssigned();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <Modal onClose={onClose}>
      <h3>Assign Team Leaders</h3>
      {!leaders && <div className="skeleton" style={{ width: '100%', height: 80 }} />}
      {leaders && (
        <div className="chip-pick">
          {leaders.length === 0 && <span className="muted">No Team Leaders exist yet.</span>}
          {leaders.map((u) => (
            <label className="chip-opt" key={u.id}>
              <input type="checkbox" checked={picked.includes(u.id)} onChange={() => toggle(u.id)} />
              {u.first_name} {u.last_name}
            </label>
          ))}
        </div>
      )}
      {error && <div className="err-box">{error}</div>}
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={save}>Assign</button>
      </div>
    </Modal>
  );
}

function NewTaskModal({ projectId, onClose, onCreated }) {
  const [devs, setDevs] = useState(null);
  const [title, setTitle] = useState('');
  const [picked, setPicked] = useState([]);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [error, setError] = useState('');

  useEffect(() => {
    listUsers('?profile=Developer').then((d) => setDevs(d.results || d));
  }, []);

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const save = async () => {
    if (!title.trim()) { setError('Title is required.'); return; }
    if (!start || !end) { setError('Start date and deadline are required.'); return; }
    const body = { title: title.trim(), start_date: start, deadline_date: end, priority, assigned_to: picked };
    try {
      await createTask(projectId, body);
      onCreated();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <Modal onClose={onClose}>
      <h3>New task</h3>
      <div className="field"><label>Title<span className="req">*</span></label><input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      <div className="field">
        <label>Assigned to (Developers — pick any number)</label>
        {!devs && <div className="skeleton" style={{ width: '100%', height: 40 }} />}
        {devs && (
          <div className="chip-pick">
            {devs.length === 0 && <span className="muted">No Developers exist yet.</span>}
            {devs.map((d) => (
              <label className="chip-opt" key={d.id}>
                <input type="checkbox" checked={picked.includes(d.id)} onChange={() => toggle(d.id)} />
                {d.first_name} {d.last_name}
              </label>
            ))}
          </div>
        )}
      </div>
      <div className="row">
        <div className="field" style={{ flex: 1 }}><label>Start date<span className="req">*</span></label><input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></div>
        <div className="field" style={{ flex: 1 }}><label>Deadline<span className="req">*</span></label><input type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
      </div>
      <div className="field">
        <label>Priority</label>
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option>Low</option><option>Medium</option><option>High</option>
        </select>
      </div>
      {error && <div className="err-box">{error}</div>}
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={save}>Create</button>
      </div>
    </Modal>
  );
}
