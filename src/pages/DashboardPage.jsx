import { useEffect, useState } from 'react';
import { getDashboard } from '../api/endpoints';
import { errMsg } from '../context/ToastContext';
import { StatusPill } from '../components/Pills';
import { fmtDate } from '../utils/format';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getDashboard().then(setData).catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <div className="err-box">{error}</div>;
  if (!data) {
    return (
      <>
        <div className="skeleton" style={{ width: 160, marginBottom: 16 }} />
        <div className="grid-tiles">
          {[1, 2, 3, 4].map((i) => <div className="tile" key={i}><div className="skeleton" style={{ width: '60%' }} /></div>)}
        </div>
      </>
    );
  }

  const projBd = Object.entries(data.projects.by_status || {});
  const taskBd = Object.entries(data.tasks.by_status || {});

  return (
    <>
      <div className="view-head">
        <div>
          <div className="crumb">as of {fmtDate(data.as_of)}</div>
          <h1>Dashboard</h1>
        </div>
      </div>
      <div className="grid-tiles">
        <div className="tile">
          <div className="num">{data.projects.total}</div>
          <div className="label">Projects</div>
          <div className="breakdown">
            {projBd.map(([k, v]) => (
              <span key={k} className="row" style={{ gap: 4 }}>
                <StatusPill value={k} /><span className="muted mono" style={{ fontSize: 11 }}>{v}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="tile">
          <div className="num">{data.tasks.total}</div>
          <div className="label">Tasks</div>
          <div className="breakdown">
            {taskBd.map(([k, v]) => (
              <span key={k} className="row" style={{ gap: 4 }}>
                <StatusPill value={k} /><span className="muted mono" style={{ fontSize: 11 }}>{v}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="tile">
          <div className="num" style={{ color: 'var(--good)' }}>{data.tasks.completed_this_month}</div>
          <div className="label">Completed this month</div>
        </div>
        <div className="tile">
          <div className="num" style={{ color: data.tasks.overdue > 0 ? 'var(--bad)' : 'var(--fg)' }}>{data.tasks.overdue}</div>
          <div className="label">Overdue tasks</div>
        </div>
      </div>
      <p className="muted" style={{ fontSize: 12.5 }}>
        Scoped to what your role can see — this is not the whole system unless you are an Admin.
      </p>
    </>
  );
}
