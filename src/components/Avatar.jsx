import { useState } from 'react';
import { mediaUrl } from '../utils/media';

// Shows the user's photo, but falls back to an initials circle the moment
// the image fails to load (e.g. Render's free-tier disk wiped the file on
// a redeploy) instead of the browser's broken-image icon.
export default function Avatar({ src, name, size = 32 }) {
  const [failed, setFailed] = useState(false);
  const url = src ? mediaUrl(src) : null;

  if (!url || failed) {
    return (
      <div
        style={{
          width: size, height: size, borderRadius: '50%', background: 'var(--surface-2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--display)', fontSize: Math.max(11, size * 0.35), color: 'var(--fg-dim)',
          border: '1px solid var(--border)', flex: 'none',
        }}
      >
        {(name || '?')[0]?.toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt=""
      onError={() => setFailed(true)}
      style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border)', flex: 'none' }}
    />
  );
}
