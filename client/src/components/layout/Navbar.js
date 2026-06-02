import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <nav>
      <div className="container nav-inner">
        <Link to="/dashboard" className="brand">📅 BookEase</Link>
        <div className="nav-links">
          {user ? (
            <>
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/bookings">My Bookings</Link>
              {user.role === 'admin' && <>
                <Link to="/services">Services</Link>
                <Link to="/staff">Staff</Link>
              </>}
              <span className="text-muted">Hi, {user.full_name || user.email}</span>
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
