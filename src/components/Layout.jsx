import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import { RolePill } from './Pills';
import { navItemsFor } from '../utils/roles';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const items = navItemsFor(user.role);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="shell">
      <aside className="rail">
        <div className="rail-top">
          <div className="auth-mark"><span className="dot" /><span>Ops Console</span></div>
        </div>
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}
          >
            <Icon name={item.icon} />
            {item.label}
          </NavLink>
        ))}
        <div className="rail-foot">
          <a className="nav-item" href="#" onClick={(e) => { e.preventDefault(); handleLogout(); }}>
            <Icon name="logout" />
            Log out
          </a>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <div />
          <div className="who">
            <RolePill value={user.role} />
            <span className="name">{user.first_name} {user.last_name}</span>
          </div>
        </div>
        {/* key=pathname forces this div to remount on every route change,
            so the .view fade-in-up animation replays on each page instead
            of only once on first load. */}
        <div className="view" key={location.pathname}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
