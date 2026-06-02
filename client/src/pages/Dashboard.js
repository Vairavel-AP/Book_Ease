import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({ total: 0, confirmed: 0, pending: 0 });

  useEffect(() => {
    api.get('/bookings').then(res => {
      setBookings(res.data.slice(0, 5));
      const all = res.data;
      setStats({
        total: all.length,
        confirmed: all.filter(b => b.status === 'confirmed').length,
        pending: all.filter(b => b.status === 'pending').length,
      });
    }).catch(() => {});
  }, []);

  const statCards = [
    { label: 'Total Bookings', value: stats.total, color: '#6366f1' },
    { label: 'Confirmed',      value: stats.confirmed, color: '#10b981' },
    { label: 'Pending',        value: stats.pending, color: '#f59e0b' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Welcome, {user?.full_name || 'User'} 👋</h1>
        {user?.role === 'admin' && (
          <Link to="/book/demo-salon" target="_blank" className="btn btn-outline btn-sm">
            🔗 Public Booking Page
          </Link>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid-2 mb-2" style={{ gridTemplateColumns: 'repeat(3,1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {statCards.map(s => (
          <div key={s.label} className="card" style={{ borderTop: `4px solid ${s.color}` }}>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: s.color }}>{s.value}</div>
            <div className="text-muted">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Recent bookings */}
      <div className="card">
        <div className="flex justify-between items-center mb-2">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Recent Bookings</h2>
          <Link to="/bookings" className="btn btn-outline btn-sm">View All</Link>
        </div>
        {bookings.length === 0 ? (
          <p className="text-muted text-center" style={{ padding: '2rem' }}>No bookings yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Staff</th>
                <th>Date & Time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map(b => (
                <tr key={b.id}>
                  <td>{b.service_name}</td>
                  <td>{b.staff_name}</td>
                  <td>{new Date(b.starts_at).toLocaleString()}</td>
                  <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Quick links */}
      <div className="grid-2 mt-3">
        <Link to="/bookings" className="card" style={{ textDecoration: 'none', display: 'block' }}>
          <div style={{ fontSize: '1.5rem' }}>📋</div>
          <div style={{ fontWeight: 600, marginTop: '0.5rem' }}>My Bookings</div>
          <div className="text-muted">View and manage your appointments</div>
        </Link>
        <Link to="/book/demo-salon" target="_blank" className="card" style={{ textDecoration: 'none', display: 'block' }}>
          <div style={{ fontSize: '1.5rem' }}>🗓️</div>
          <div style={{ fontWeight: 600, marginTop: '0.5rem' }}>Book Appointment</div>
          <div className="text-muted">Schedule a new service</div>
        </Link>
      </div>
    </div>
  );
}
