import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_LABEL = {
  student: 'Student',
  placement_officer: 'Placement officer',
  admin: 'Admin',
};

export default function DashboardShell({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = [];
  if (user.role === 'student') {
    links.push({ to: '/student', label: 'My placement desk' });
  }
  if (user.role === 'placement_officer' || user.role === 'admin') {
    links.push({ to: '/officer', label: 'Drives & applicants' });
  }
  if (user.role === 'admin') {
    links.push({ to: '/admin', label: 'Branch statistics' });
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="shell">
      <aside className="rail">
        <div className="brand">
          <span className="mark">P</span>
          <div>
            <strong>PlaceMate</strong>
            <small>Campus placements</small>
          </div>
        </div>
        <nav>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => (isActive ? 'active' : '')}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="rail-foot">
          <p>{user.name}</p>
          <span>{ROLE_LABEL[user.role]}</span>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">{ROLE_LABEL[user.role]}</p>
            <h1>{title}</h1>
            {subtitle ? <p className="lede">{subtitle}</p> : null}
          </div>
          <button className="btn ghost" type="button" onClick={handleLogout}>
            Sign out
          </button>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
