import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyWork } from '../api/endpoints';
import { errMsg } from '../context/ToastContext';
import { StatusPill, PriorityPill } from '../components/Pills';
import { fmtDate } from '../utils/format';

export default function MyWorkPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyWork().then(setData).catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <div className="err-box">{error}</div>;
  if (!data) return <div className="skeleton" style={{ width: 160 }} />;

  return (
    <>
      <div className="view-head"><h1>My Work</h1></div>
      <div className="stack">
        {data.projects.length === 0 && <div className="empty">No active work right now.</div>}
        {data.projects.map((row, i) => (
          <div className="card card-pad" key={i}>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <strong>{row.project.title}</strong>
              <StatusPill value={row.project.status} />
            </div>
            <div className="muted" style={{ fontSize: 12.5, marginBottom: 10 }}>
              {row.summary.completed}/{row.summary.tasks} tasks completed ({row.summary.progress_percent}%)
            </div>
            {row.developers ? (
              <div className="stack">
                {row.developers.map((dev, j) => (
                  <div className="row-between" key={j}>
                    <span>{dev.name}</span>
                    <span className="mono muted" style={{ fontSize: 11.5 }}>{dev.tasks} task(s)</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Task</th><th>Status</th><th>Priority</th><th>Deadline</th></tr></thead>
                  <tbody>
                    {(row.tasks || []).map((t) => (
                      <tr key={t.id} onClick={() => navigate(`/tasks/${t.id}`)}>
                        <td>{t.title}</td>
                        <td><StatusPill value={t.status} /></td>
                        <td><PriorityPill value={t.priority} /></td>
                        <td className="mono">{fmtDate(t.deadline_date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
