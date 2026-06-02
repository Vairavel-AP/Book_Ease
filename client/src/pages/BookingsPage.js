import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function BookingsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('all');

  const load = () =>
    api.get('/bookings').then(res => setBookings(res.data)).catch(() => {});

  useEffect(() => { load(); }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      toast.success(`Booking ${status}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter);

  return (
    <div>
      <div className="page-header">
        <h1>Bookings</h1>
        <div className="flex gap-1">
          {['all','pending','confirmed','cancelled','completed'].map(f => (
            <button
              key={f}
              className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <p className="text-muted text-center" style={{ padding: '2rem' }}>No bookings found.</p>
        ) : (
          <table>
            <thead>
              <tr>
                {user?.role === 'admin' && <th>Customer</th>}
                <th>Service</th>
                <th>Staff</th>
                <th>Date & Time</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => (
                <tr key={b.id}>
                  {user?.role === 'admin' && <td>{b.customer_name}<br /><span className="text-muted">{b.customer_email}</span></td>}
                  <td>{b.service_name}<br /><span className="text-muted">{b.duration_mins} min</span></td>
                  <td>{b.staff_name}</td>
                  <td>{new Date(b.starts_at).toLocaleString()}</td>
                  <td>₹{Number(b.price).toFixed(2)}</td>
                  <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
                  <td>
                    <div className="flex gap-1">
                      {user?.role === 'admin' && b.status === 'pending' && (
                        <button className="btn btn-sm btn-success" onClick={() => updateStatus(b.id, 'confirmed')}>✓ Confirm</button>
                      )}
                      {user?.role === 'admin' && b.status === 'confirmed' && (
                        <button className="btn btn-sm btn-primary" onClick={() => updateStatus(b.id, 'completed')}>Complete</button>
                      )}
                      {(b.status === 'pending' || (user?.role === 'admin' && b.status === 'confirmed')) && (
                        <button className="btn btn-sm btn-danger" onClick={() => updateStatus(b.id, 'cancelled')}>✕ Cancel</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
