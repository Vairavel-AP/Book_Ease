import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const BIZ_ICONS = { salon: '💇', medical: '🏥', fitness: '💪', spa: '🧘', consulting: '💼' };

export default function Navbar() {
  const { user, tenant, logout } = useAuth();
  const navigate = useNavigate();

  const initials = user?.fullName
    ? user.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        <NavLink to={user ? '/dashboard' : '/'} className="navbar-brand">
          <div className="logo-icon">📅</div>
          BookEase
          {tenant && (
            <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text2)', fontFamily: 'var(--font)', marginLeft: 4 }}>
              {BIZ_ICONS[tenant.type]} {tenant.name}
            </span>
          )}
        </NavLink>

        <div className="navbar-links">
          {user ? (
            <>
              <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>
                <span>Dashboard</span>
              </NavLink>
              <NavLink to="/bookings" className={({ isActive }) => isActive ? 'active' : ''}>
                <span>Bookings</span>
              </NavLink>
              {user.role === 'admin' && <>
                <NavLink to="/services" className={({ isActive }) => isActive ? 'active' : ''}>
                  <span>Services</span>
                </NavLink>
                <NavLink to="/staff" className={({ isActive }) => isActive ? 'active' : ''}>
                  <span>Staff</span>
                </NavLink>
              </>}
              {tenant && (
                <NavLink
                  to={`/book/${tenant.slug}`}
                  target="_blank"
                  style={{ color: 'var(--brand)', fontWeight: 600 }}
                >
                  🔗 Book Now
                </NavLink>
              )}
              <div className="navbar-user">
                <div className="avatar">{initials}</div>
                <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>{user.fullName?.split(' ')[0]}</span>
                <span style={{ fontSize: '0.75rem', padding: '2px 8px', background: 'var(--brand-bg)', color: 'var(--brand)', borderRadius: 999, fontWeight: 600 }}>
                  {user.role}
                </span>
                <button
                  className="btn btn-ghost btn-sm btn-icon"
                  onClick={() => { logout(); navigate('/login'); }}
                  title="Logout"
                >⏻</button>
              </div>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink to="/register" className="btn btn-primary btn-sm" style={{ marginLeft: '0.5rem' }}>
                Get Started
              </NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
