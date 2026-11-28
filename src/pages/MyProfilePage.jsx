import { useEffect, useState } from 'react';
import { getMe } from '../api/endpoints';
import { errMsg } from '../context/ToastContext';
import { RolePill } from '../components/Pills';
import Avatar from '../components/Avatar';
import { fmtDate } from '../utils/format';

// Read-only: the backend only allows Super Admin/Admin/Human Resource to
// PATCH /api/users/<id>/ (UserWritePermission), so a regular user cannot
// self-edit their profile today — this page just shows what's on file.
// Ask an Admin/HR to update anything here.

// Joins the structured <prefix>_address/_city/_state/_country/_zip_code
// fields into one readable line; skips parts that are empty.
function formatAddress(me, prefix) {
  const parts = [
    me[`${prefix}_address`], me[`${prefix}_address_2`], me[`${prefix}_city`],
    me[`${prefix}_state`], me[`${prefix}_country`], me[`${prefix}_zip_code`],
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

export default function MyProfilePage() {
  const [me, setMe] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getMe().then(setMe).catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <div className="err-box">{error}</div>;
  if (!me) return <div className="skeleton" style={{ width: 200 }} />;

  const rows = [
    ['Email', me.email],
    ['Username', me.username],
    ['Phone', me.phone],
    ['Date of birth', me.date_of_birth ? fmtDate(me.date_of_birth) : '—'],
    ['Gender', me.gender],
    ['Nationality', me.nationality],
    ['Blood group', me.blood_group],
    ['Company', me.company_name],
    ['Status', me.status],
    ['Permanent address', formatAddress(me, 'permanent')],
    ['Current address', formatAddress(me, 'current')],
    ['Emergency contact', me.emergency_contact_name],
    ['Emergency phone', me.emergency_contact_number],
    ['Emergency relation', me.emergency_contact_relationship],
  ].filter(([, v]) => v);

  return (
    <>
      <div className="view-head"><h1>My Profile</h1></div>
      <div className="card card-pad" style={{ maxWidth: 560 }}>
        <div className="row" style={{ marginBottom: 18, gap: 16 }}>
          <Avatar src={me.image} name={me.first_name} size={64} />
          <div>
            <div style={{ fontFamily: 'var(--display)', fontSize: 18, fontWeight: 600 }}>{me.first_name} {me.last_name}</div>
            <RolePill value={me.profiles} />
          </div>
        </div>
        <div className="stack" style={{ gap: 8 }}>
          {rows.map(([label, value]) => (
            <div className="row-between" key={label} style={{ fontSize: 13 }}>
              <span className="muted">{label}</span>
              <span>{value}</span>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 11.5, marginTop: 16 }}>
          To change any of this, ask an Admin or HR to edit your record from the Users page.
        </p>
      </div>
    </>
  );
}
