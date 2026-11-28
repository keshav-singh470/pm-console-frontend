import { fmtDateTime } from '../utils/format';

export default function ActivityTimeline({ rows }) {
  if (!rows || !rows.length) return <div className="empty">Nothing logged yet.</div>;
  return (
    <div className="card card-pad">
      <div className="timeline">
        {rows.map((a, i) => (
          <div className="timeline-row" key={i}>
            <div className="timeline-dot" />
            <div style={{ flex: 1 }}>
              <div>{a.description}</div>
              <div className="muted" style={{ fontSize: 11.5 }}>{a.by ? a.by.name : 'System'}</div>
            </div>
            <div className="timeline-time">{fmtDateTime(a.at)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
