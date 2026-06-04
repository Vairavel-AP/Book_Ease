import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const STATUSES = ['all','pending','confirmed','completed','cancelled'];

export default function BookingsPage() {
  const { user }  = useAuth();
  const [bookings, setBookings] = useState([]);
  const [filter,   setFilter]   = useState('all');
  const [loading,  setLoading]  = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/bookings').then(r => setBookings(r.data)).catch(()=>{}).finally(()=>setLoading(false));
  };
  useEffect(()=>{ load(); },[]);

  const updateStatus = async (id, status) => {
    if (status==='cancelled' && !window.confirm('Cancel this booking?')) return;
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      toast.success(`Booking ${status}`);
      load();
    } catch (err) { toast.error(err.response?.data?.error||'Failed'); }
  };

  const filtered = filter==='all' ? bookings : bookings.filter(b=>b.status===filter);
  const isAdmin  = user?.role==='admin';
  const counts   = STATUSES.reduce((a,s)=>{ a[s]=s==='all'?bookings.length:bookings.filter(b=>b.status===s).length; return a; },{});

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Bookings</h1>
            <p className="page-subtitle">{isAdmin?'All appointments across your business':'Your appointment history'}</p>
          </div>
        </div>

        <div className="tabs">
          {STATUSES.map(s => (
            <button key={s} className={`tab-btn ${filter===s?'active':''}`} onClick={()=>setFilter(s)}>
              {s.charAt(0).toUpperCase()+s.slice(1)}
              <span style={{ marginLeft:'.4rem', background:'var(--bg2)', borderRadius:999, padding:'1px 7px', fontSize:'.75rem' }}>{counts[s]}</span>
            </button>
          ))}
        </div>

        <div className="card">
          {loading ? (
            <div style={{ padding:'4rem', textAlign:'center' }}>
              <div className="spinner spinner-brand" style={{ margin:'0 auto', width:36, height:36 }}/>
            </div>
          ) : filtered.length===0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No bookings found</h3>
              <p>No {filter!=='all'?filter:''} bookings yet.</p>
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
                    <th>Cost</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(b => (
                    <tr key={b.id}>
                      {isAdmin && (
                        <td>
                          <div style={{ fontWeight:600 }}>{b.customer_name}</div>
                          <div className="text-xs text-muted">{b.customer_email}</div>
                          {b.customer_phone && <div className="text-xs text-muted">{b.customer_phone}</div>}
                        </td>
                      )}
                      <td>
                        <div style={{ fontWeight:600 }}>{b.service_name}</div>
                        <div className="text-xs text-muted">{b.category} · {b.duration_mins}min</div>
                      </td>
                      <td>
                        <div>{b.staff_name}</div>
                        {b.staff_title && <div className="text-xs text-muted">{b.staff_title}</div>}
                      </td>
                      <td>
                        <div style={{ fontWeight:500 }}>
                          {new Date(b.starts_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
                        </div>
                        <div className="text-xs text-muted">
                          {new Date(b.starts_at).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight:800, color:'var(--brand)', fontFamily:'var(--font-display)' }}>₹{Number(b.price).toLocaleString('en-IN')}</div>
                        <div className="text-xs" style={{ color:'var(--warning)', fontWeight:500 }}>Pay at venue</div>
                      </td>
                      <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
                      <td>
                        <div className="flex gap-1">
                          {isAdmin && b.status==='pending'   && <button className="btn btn-sm btn-success" onClick={()=>updateStatus(b.id,'confirmed')}>✓ Confirm</button>}
                          {isAdmin && b.status==='confirmed' && <button className="btn btn-sm btn-primary"  onClick={()=>updateStatus(b.id,'completed')}>✓ Done</button>}
                          {(b.status==='pending'||b.status==='confirmed') && (
                            <button className="btn btn-sm btn-outline" style={{ color:'var(--danger)', borderColor:'var(--danger)' }} onClick={()=>updateStatus(b.id,'cancelled')}>✕</button>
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
