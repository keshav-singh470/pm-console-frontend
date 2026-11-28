import { getApiBase } from '../api/client';

// The backend serializers don't attach request context to image/file
// fields, so they come back as relative paths like "/media/users/x.jpg".
// This turns them into a full URL against whichever API base is active.
export function mediaUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const base = getApiBase();
  return base + (path.startsWith('/') ? path : '/' + path);
}
