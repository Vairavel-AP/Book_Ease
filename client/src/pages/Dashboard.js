import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const BIZ_ICONS = { salon: '💇', medical: '🏥', fitness: '💪', spa: '🧘', consulting: '💼' };

export default function Dashboard() {
  const { user, tenant } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading]  = useState(true);

  useEffect(() => {
    api.get('/bookings').then(r => setBookings(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const stats = {
    total:    bookings.length,
    pending:  bookings.filter(b => b.status === 'pending').length,
    confirmed:bookings.filter(b => b.status === 'confirmed').length,
    revenue:  bookings.filter(b => b.payment_status === 'paid').reduce((s, b) => s + Number(b.payment_amount || 0), 0),
  };

  const recentBookings = bookings.slice(0, 6);
  const isAdmin = user?.role === 'admin';

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {BIZ_ICONS[tenant?.type]} Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {user?.fullName?.split(' ')[0]}!
            </h1>
            <p className="page-subtitle">{tenant?.name} · {isAdmin ? 'Admin Dashboard' : 'My Bookings'}</p>
          </div>
          <div className="flex gap-2">
            {tenant && (
              <Link to={`/book/${tenant.slug}`} target="_blank" className="btn btn-outline">
                🔗 Public Booking Page
              </Link>
            )}
            {tenant && (
              <Link to={`/book/${tenant.slug}`} className="btn btn-primary">
                + New Booking
              </Link>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          {[
            { icon: '📋', value: stats.total, label: 'Total Bookings', color: '#7c3aed' },
            { icon: '⏳', value: stats.pending, label: 'Pending', color: '#f59e0b' },
            { icon: '✅', value: stats.confirmed, label: 'Confirmed', color: '#10b981' },
            { icon: '💰', value: `₹${stats.revenue.toLocaleString('en-IN')}`, label: 'Revenue Collected', color: '#06b6d4' },
          ].map(s => (
            <div key={s.label} className="card stat-card" style={{ borderTop: `4px solid ${s.color}` }}>
              <div className="stat-icon">{s.icon}</div>
              <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isAdmin ? '1fr 300px' : '1fr', gap: '1.5rem' }}>
          {/* Recent bookings */}
          <div className="card">
            <div className="card-body" style={{ paddingBottom: 0 }}>
              <div className="flex justify-between items-center mb-2">
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700 }}>Recent Bookings</h2>
                <Link to="/bookings" className="btn btn-ghost btn-sm">View All →</Link>
              </div>
            </div>
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center' }}>
                <div className="spinner spinner-brand" style={{ margin: '0 auto', width: 32, height: 32 }} />
              </div>
            ) : recentBookings.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📭</div>
                <h3>No bookings yet</h3>
                <p>Bookings will appear here once customers start scheduling.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {isAdmin && <th>Customer</th>}
                      <th>Service</th>
                      <th>Staff</th>
                      <th>Date & Time</th>
                      <th>Payment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentBookings.map(b => (
                      <tr key={b.id} style={{ cursor: 'pointer' }} onClick={() => navigate('/bookings')}>
                        {isAdmin && (
                          <td>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{b.customer_name}</div>
                            <div className="text-xs text-muted">{b.customer_email}</div>
                          </td>
                        )}
                        <td>
                          <div style={{ fontWeight: 600 }}>{b.service_name}</div>
                          <div className="text-xs text-muted">{b.duration_mins} min</div>
                        </td>
                        <td>{b.staff_name}</td>
                        <td>
                          <div>{new Date(b.starts_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
                          <div className="text-xs text-muted">{new Date(b.starts_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
                        </td>
                        <td>
                          {b.payment_status ? (
                            <span className={`badge badge-${b.payment_status}`}>₹{Number(b.payment_amount).toFixed(0)}</span>
                          ) : (
                            <span className="text-muted text-xs">—</span>
                          )}
                        </td>
                        <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Quick actions (admin only) */}
          {isAdmin && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>Quick Actions</h3>
              {[
                { icon: '🛠️', label: 'Manage Services', sub: 'Add, edit, or remove services', to: '/services', color: 'var(--brand)' },
                { icon: '👥', label: 'Manage Staff',    sub: 'Staff members & schedules',    to: '/staff',    color: 'var(--accent)' },
                { icon: '📋', label: 'All Bookings',    sub: 'View and update all bookings',  to: '/bookings', color: 'var(--success)' },
              ].map(a => (
                <Link key={a.to} to={a.to} style={{ textDecoration: 'none' }}>
                  <div className="card card-body" style={{ display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }}>
                    <div style={{ fontSize: '1.75rem', width: 44, height: 44, background: `${a.color}18`, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{a.icon}</div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{a.label}</div>
                      <div className="text-xs text-muted">{a.sub}</div>
                    </div>
                    <span style={{ marginLeft: 'auto', color: 'var(--text3)' }}>→</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
