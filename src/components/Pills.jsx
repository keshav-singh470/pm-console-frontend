const STATUS_CLASS = { Pending: 'pill-warn', 'In Progress': 'pill-info', Completed: 'pill-good' };
const PRIORITY_CLASS = { Low: 'pill-role', Medium: 'pill-warn', High: 'pill-bad' };

function name(v) {
  if (!v) return '—';
  return typeof v === 'object' ? v.name : v;
}

export function StatusPill({ value }) {
  const n = name(value);
  return <span className={`pill ${STATUS_CLASS[n] || 'pill-role'}`}>{n}</span>;
}

export function PriorityPill({ value }) {
  return <span className={`pill ${PRIORITY_CLASS[value] || 'pill-role'}`}>{value || '—'}</span>;
}

export function RolePill({ value }) {
  return <span className="pill pill-role">{name(value) || '—'}</span>;
}
