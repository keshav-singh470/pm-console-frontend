// Client-side role gates only decide what the UI offers — the Django
// backend is the real source of truth and re-checks every permission.
export const canManageProjects = (role) => ['Super Admin', 'Admin'].includes(role);
export const canManageTeamLeaders = (role) => ['Super Admin', 'Admin', 'Manager'].includes(role);
export const canCreateTask = (role) => ['Super Admin', 'Admin', 'Team Leader'].includes(role);
export const canSeeMyWork = (role) => ['Team Leader', 'Developer'].includes(role);
export const canManageUsers = (role) => ['Super Admin', 'Admin', 'Human Resource'].includes(role);
// Matches ProfileWritePermission on the backend (profiles + lookups).
export const canManageCatalog = (role) => ['Super Admin', 'Admin'].includes(role);

// Matches PROTECTED_PROFILES in views.py: only Super Admin/Admin may grant
// the Super Admin, Admin or Client profile. Human Resource can grant the rest.
export function assignableRoles(myRole) {
  const base = ['Human Resource', 'Manager', 'Team Leader', 'Developer'];
  if (['Super Admin', 'Admin'].includes(myRole)) return ['Super Admin', 'Admin', ...base, 'Client'];
  return base;
}

export function navItemsFor(role) {
  const items = [
    { to: '/dashboard', label: 'Dashboard', icon: 'grid' },
    { to: '/projects', label: 'Projects', icon: 'folder' },
  ];
  if (canSeeMyWork(role)) items.push({ to: '/my-work', label: 'My Work', icon: 'work' });
  if (canManageUsers(role)) items.push({ to: '/users', label: 'Users', icon: 'users' });
  if (canManageCatalog(role)) items.push({ to: '/catalog', label: 'Catalog', icon: 'catalog' });
  items.push({ to: '/profile', label: 'My Profile', icon: 'profile' });
  return items;
}
