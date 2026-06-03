import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const STATUSES = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];

export default function BookingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter]     = useState('all');
  const [loading, setLoading]   = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/bookings').then(r => setBookings(r.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      toast.success(`Booking ${status}`);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter);
  const isAdmin  = user?.role === 'admin';

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Bookings</h1>
            <p className="page-subtitle">{isAdmin ? 'All appointments across your business' : 'Your appointment history'}</p>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="tabs">
          {STATUSES.map(s => (
            <button key={s} className={`tab-btn ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
              <span style={{ marginLeft: '0.4rem', background: 'var(--bg2)', borderRadius: 999, padding: '1px 7px', fontSize: '0.75rem' }}>
                {s === 'all' ? bookings.length : bookings.filter(b => b.status === s).length}
              </span>
            </button>
          ))}
        </div>

        <div className="card">
          {loading ? (
            <div style={{ padding: '4rem', textAlign: 'center' }}>
              <div className="spinner spinner-brand" style={{ margin: '0 auto', width: 36, height: 36 }} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No bookings found</h3>
              <p>No {filter !== 'all' ? filter : ''} bookings yet.</p>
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
                    <th>Price</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(b => (
                    <tr key={b.id}>
                      {isAdmin && (
                        <td>
                          <div style={{ fontWeight: 600 }}>{b.customer_name}</div>
                          <div className="text-xs text-muted">{b.customer_phone}</div>
                        </td>
                      )}
                      <td>
                        <div style={{ fontWeight: 600 }}>{b.service_name}</div>
                        <div className="text-xs text-muted">{b.category} · {b.duration_mins}min</div>
                      </td>
                      <td>
                        <div>{b.staff_name}</div>
                        <div className="text-xs text-muted">{b.staff_title}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{new Date(b.starts_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                        <div className="text-xs text-muted">{new Date(b.starts_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
                      </td>
                      <td style={{ fontWeight: 700 }}>₹{Number(b.price).toFixed(0)}</td>
                      <td>
                        <span className={`badge badge-${b.payment_status || 'pending'}`}>
                          {b.payment_status || 'unpaid'}
                        </span>
                      </td>
                      <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
                      <td>
                        <div className="flex gap-1" style={{ flexWrap: 'nowrap' }}>
                          {/* Pay button for pending unpaid bookings */}
                          {b.status === 'pending' && b.payment_status !== 'paid' && !isAdmin && (
                            <button className="btn btn-sm btn-primary" onClick={() => navigate(`/pay/${b.id}`)}>
                              💳 Pay
                            </button>
                          )}
                          {isAdmin && b.status === 'pending' && (
                            <button className="btn btn-sm btn-success" onClick={() => updateStatus(b.id, 'confirmed')}>✓</button>
                          )}
                          {isAdmin && b.status === 'confirmed' && (
                            <button className="btn btn-sm btn-accent" onClick={() => updateStatus(b.id, 'completed')}>Done</button>
                          )}
                          {(b.status === 'pending' || b.status === 'confirmed') && (
                            <button className="btn btn-sm btn-outline" onClick={() => updateStatus(b.id, 'cancelled')} style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}>✕</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
