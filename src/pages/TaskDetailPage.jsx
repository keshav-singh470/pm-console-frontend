import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  getTask, updateTask, getTaskActivity, listComments, addComment,
  listAttachments, uploadAttachments, deleteAttachment, listUsers,
} from '../api/endpoints';
import { errMsg, useToast } from '../context/ToastContext';
import { StatusPill, PriorityPill } from '../components/Pills';
import Icon from '../components/Icon';
import Modal, { ConfirmModal } from '../components/Modal';
import ActivityTimeline from '../components/ActivityTimeline';
import { fmtDate, fmtDateTime } from '../utils/format';
import { mediaUrl } from '../utils/media';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTIONS = ['Pending', 'In Progress', 'Completed'];

export default function TaskDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [task, setTask] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('comments');
  const [showAssign, setShowAssign] = useState(false);

  const load = useCallback(() => {
    getTask(id).then(setTask).catch((e) => setError(errMsg(e)));
  }, [id]);

  useEffect(load, [load]);

  const changeStatus = async (value) => {
    const prev = task.status?.name || task.status;
    setTask((t) => ({ ...t, status: value }));
    try {
      await updateTask(task.id, { status: value });
      toast('Status updated.');
    } catch (e) {
      toast(errMsg(e), 'bad');
      setTask((t) => ({ ...t, status: prev }));
    }
  };

  if (error) return <div className="err-box">{error}</div>;
  if (!task) return <div className="skeleton" style={{ width: 200 }} />;

  // Matches can_modify_task on the backend: full control for Admin/Super
  // Admin, or the Team Leader who created this particular task.
  const canManageAssignees = ['Super Admin', 'Admin'].includes(user.role)
    || (user.role === 'Team Leader' && task.created_by?.id === user.id);
  const assignees = task.assigned_to || [];

  return (
    <>
      <Link to={`/projects/${task.project.id}`} className="back-link"><Icon name="back" /> {task.project.title}</Link>
      <div className="view-head">
        <div>
          <div className="crumb">TASK #{task.id}</div>
          <h1>{task.title}</h1>
        </div>
        <div className="row"><StatusPill value={task.status} /><PriorityPill value={task.priority} /></div>
      </div>

      <div className="grid-tiles" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        <div className="tile">
          <div className="row-between">
            <div className="label">Assigned to</div>
            {canManageAssignees && <button className="btn btn-sm" onClick={() => setShowAssign(true)}>Manage</button>}
          </div>
          <div style={{ marginTop: 6 }}>
            {assignees.length ? assignees.map((a) => a.first_name ? `${a.first_name} ${a.last_name}` : a.name).join(', ') : 'Unassigned'}
          </div>
        </div>
        <div className="tile"><div className="label">Start date</div><div className="mono" style={{ marginTop: 6 }}>{fmtDate(task.start_date)}</div></div>
        <div className="tile"><div className="label">Deadline</div><div className="mono" style={{ marginTop: 6 }}>{fmtDate(task.deadline_date)}</div></div>
        <div className="tile">
          <div className="label">Change status</div>
          <select
            value={task.status?.name || task.status}
            onChange={(e) => changeStatus(e.target.value)}
            style={{ marginTop: 6, width: '100%', background: 'var(--surface-2)', color: 'var(--fg)', border: '1px solid var(--border)', borderRadius: 6, padding: 6 }}
          >
            {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'comments' ? 'active' : ''}`} onClick={() => setTab('comments')}>Comments</button>
        <button className={`tab ${tab === 'attachments' ? 'active' : ''}`} onClick={() => setTab('attachments')}>Attachments</button>
        <button className={`tab ${tab === 'activity' ? 'active' : ''}`} onClick={() => setTab('activity')}>Activity</button>
      </div>

      {tab === 'comments' && <CommentsTab taskId={task.id} />}
      {tab === 'attachments' && <AttachmentsTab taskId={task.id} />}
      {tab === 'activity' && <ActivityTab taskId={task.id} />}

      {showAssign && (
        <AssignDevsModal
          task={task}
          onClose={() => setShowAssign(false)}
          onSaved={() => { setShowAssign(false); toast('Assignees updated.'); load(); }}
        />
      )}
    </>
  );
}

function AssignDevsModal({ task, onClose, onSaved }) {
  const [devs, setDevs] = useState(null);
  const [picked, setPicked] = useState((task.assigned_to || []).map((a) => a.id));
  const [error, setError] = useState('');

  useEffect(() => {
    listUsers('?profile=Developer').then((d) => setDevs(d.results || d));
  }, []);

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const save = async () => {
    try {
      await updateTask(task.id, { assigned_to: picked });
      onSaved();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <Modal onClose={onClose}>
      <h3>Assign developers</h3>
      {!devs && <div className="skeleton" style={{ width: '100%', height: 80 }} />}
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
      {error && <div className="err-box">{error}</div>}
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={save}>Save</button>
      </div>
    </Modal>
  );
}

function CommentsTab({ taskId }) {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [text, setText] = useState('');
  const [hours, setHours] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    listComments(taskId).then((d) => setRows(d.results || d));
  }, [taskId]);

  useEffect(load, [load]);

  const post = async () => {
    if (!text.trim()) return;
    const body = { comment: text.trim() };
    if (hours) body.hours_spent = hours;
    try {
      await addComment(taskId, body);
      setText(''); setHours('');
      toast('Comment added.');
      load();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  if (!rows) return <div className="skeleton" style={{ width: '100%', height: 60 }} />;

  return (
    <>
      <div className="stack" style={{ marginBottom: 16 }}>
        {rows.length === 0 && <div className="empty">No comments yet.</div>}
        {rows.map((c) => (
          <div className="comment" key={c.id}>
            <div className="comment-head">
              <span>{c.user ? `${c.user.first_name} ${c.user.last_name}` : '—'}</span>
              <span>{fmtDateTime(c.created_at)}</span>
            </div>
            <div>{c.comment}</div>
            {c.hours_spent ? <div className="muted mono" style={{ fontSize: 11, marginTop: 4 }}>{c.hours_spent}h logged</div> : null}
          </div>
        ))}
      </div>
      <div className="card card-pad">
        <div className="field"><textarea rows={2} placeholder="Add a comment…" value={text} onChange={(e) => setText(e.target.value)} /></div>
        <div className="row-between">
          <input
            type="number" step="0.5" placeholder="hours (optional)" value={hours} onChange={(e) => setHours(e.target.value)}
            style={{ width: 140, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 6, padding: '6px 8px', color: 'var(--fg)' }}
          />
          <button className="btn btn-primary btn-sm" onClick={post}>Post</button>
        </div>
        {error && <div className="err-box">{error}</div>}
      </div>
    </>
  );
}

function AttachmentsTab({ taskId }) {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState(null);

  const load = useCallback(() => {
    listAttachments(taskId).then((d) => setRows(d.results || d));
  }, [taskId]);

  useEffect(load, [load]);

  const upload = async () => {
    if (!file || !file.length) return;
    const fd = new FormData();
    [...file].forEach((f) => fd.append('files', f));
    try {
      await uploadAttachments(taskId, fd);
      toast('File(s) uploaded.');
      setFile(null);
      load();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const remove = async (id) => {
    try {
      await deleteAttachment(id);
      toast('File deleted.');
      load();
    } catch (e) {
      toast(errMsg(e), 'bad');
    }
  };

  if (!rows) return <div className="skeleton" style={{ width: '100%', height: 60 }} />;

  return (
    <>
      <div className="card card-pad" style={{ marginBottom: 14 }}>
        {rows.length === 0 && <div className="empty">No files attached yet.</div>}
        {rows.map((a) => (
          <div className="attach-row" key={a.id}>
            <a href={mediaUrl(a.file)} target="_blank" rel="noopener noreferrer">{a.file_name}</a>
            <span className="row">
              <span className="muted mono" style={{ fontSize: 11 }}>{a.uploaded_by?.name || ''} · {fmtDateTime(a.uploaded_at)}</span>
              <button className="btn btn-sm btn-danger" onClick={() => setConfirmId(a.id)}>Remove</button>
            </span>
          </div>
        ))}
      </div>
      <div className="card card-pad">
        <input type="file" multiple onChange={(e) => setFile(e.target.files)} />
        <button className="btn btn-sm btn-primary" style={{ marginTop: 10 }} onClick={upload}>Upload</button>
        {error && <div className="err-box">{error}</div>}
      </div>
      {confirmId && (
        <ConfirmModal
          message="Delete this file permanently?"
          onCancel={() => setConfirmId(null)}
          onConfirm={() => { const id = confirmId; setConfirmId(null); remove(id); }}
        />
      )}
    </>
  );
}

function ActivityTab({ taskId }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    getTaskActivity(taskId).then((d) => setRows(d.results || d)).catch((e) => setError(errMsg(e)));
  }, [taskId]);
  if (error) return <div className="err-box">{error}</div>;
  if (!rows) return <div className="skeleton" style={{ width: '100%', height: 60 }} />;
  return <ActivityTimeline rows={rows} />;
}
