import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const BIZ_ICONS = { salon:'💇', medical:'🏥', fitness:'💪' };
const BIZ_GRAD  = {
  salon:   'linear-gradient(135deg,#9d174d,#db2777)',
  medical: 'linear-gradient(135deg,#1e40af,#3b82f6)',
  fitness: 'linear-gradient(135deg,#065f46,#10b981)',
};

export default function Dashboard() {
  const { user, tenant } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    api.get('/bookings').then(r => setBookings(r.data)).catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  const stats = {
    total:     bookings.length,
    pending:   bookings.filter(b=>b.status==='pending').length,
    confirmed: bookings.filter(b=>b.status==='confirmed').length,
    completed: bookings.filter(b=>b.status==='completed').length,
  };

  const isAdmin = user?.role === 'admin';
  const greeting = new Date().getHours() < 12 ? 'Good Morning' : new Date().getHours() < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div className="page">
      <div className="container">

        {/* Header */}
        <div className="page-header">
          <div>
            <h1 className="page-title">{BIZ_ICONS[tenant?.type]} {greeting}, {user?.fullName?.split(' ')[0]}!</h1>
            <p className="page-subtitle">{tenant?.name} · {isAdmin ? 'Admin Dashboard' : 'Customer Dashboard'}</p>
          </div>
          <div className="flex gap-2">
            {tenant && <Link to={`/book/${tenant.slug}`} className="btn btn-primary">+ New Booking</Link>}
            {tenant && <Link to={`/book/${tenant.slug}`} target="_blank" className="btn btn-outline">🔗 Booking Page</Link>}
          </div>
        </div>

        {/* Business banner */}
        {tenant && (
          <div style={{ background:BIZ_GRAD[tenant.type], borderRadius:'var(--radius-lg)', padding:'1.5rem 2rem', color:'#fff', marginBottom:'2rem', display:'flex', alignItems:'center', gap:'1.5rem', flexWrap:'wrap' }}>
            <div style={{ fontSize:'3rem' }}>{BIZ_ICONS[tenant.type]}</div>
            <div style={{ flex:1 }}>
              <div style={{ fontFamily:'var(--font-display)', fontSize:'1.3rem', fontWeight:800 }}>{tenant.name}</div>
              <div style={{ opacity:.85, fontSize:'.9rem', marginTop:'.25rem' }}>{tenant.tagline}</div>
            </div>
            {tenant.phone   && <div style={{ fontSize:'.85rem', opacity:.85 }}>📞 {tenant.phone}</div>}
            {tenant.address && <div style={{ fontSize:'.85rem', opacity:.85 }}>📍 {tenant.address}</div>}
          </div>
        )}

        {/* Stats */}
        <div className="stats-grid">
          {[
            { icon:'📋', value:stats.total,     label:'Total Bookings', color:'#7c3aed' },
            { icon:'⏳', value:stats.pending,   label:'Pending',        color:'#f59e0b' },
            { icon:'✅', value:stats.confirmed, label:'Confirmed',      color:'#10b981' },
            { icon:'🏁', value:stats.completed, label:'Completed',      color:'#06b6d4' },
          ].map(s => (
            <div key={s.label} className="card stat-card" style={{ borderTop:`4px solid ${s.color}` }}>
              <div className="stat-icon">{s.icon}</div>
              <div className="stat-value" style={{ color:s.color }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display:'grid', gridTemplateColumns:isAdmin?'1fr 300px':'1fr', gap:'1.5rem' }}>
          {/* Recent bookings */}
          <div className="card">
            <div className="card-body" style={{ paddingBottom:0 }}>
              <div className="flex justify-between items-center mb-2">
                <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.1rem', fontWeight:700 }}>Recent Bookings</h2>
                <Link to="/bookings" className="btn btn-ghost btn-sm">View All →</Link>
              </div>
            </div>
            {loading ? (
              <div style={{ padding:'3rem', textAlign:'center' }}>
                <div className="spinner spinner-brand" style={{ margin:'0 auto', width:32, height:32 }}/>
              </div>
            ) : bookings.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📭</div>
                <h3>No bookings yet</h3>
                <p>Bookings will appear here once customers schedule appointments.</p>
                <Link to={tenant?`/book/${tenant.slug}`:'/dashboard'} className="btn btn-primary" style={{ marginTop:'1rem' }}>Book Now</Link>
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
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.slice(0,6).map(b => (
                      <tr key={b.id} style={{ cursor:'pointer' }} onClick={()=>navigate('/bookings')}>
                        {isAdmin && (
                          <td>
                            <div style={{ fontWeight:600, fontSize:'.9rem' }}>{b.customer_name}</div>
                            <div className="text-xs text-muted">{b.customer_email}</div>
                          </td>
                        )}
                        <td>
                          <div style={{ fontWeight:600 }}>{b.service_name}</div>
                          <div className="text-xs text-muted">{b.category} · {b.duration_mins}min</div>
                        </td>
                        <td>
                          <div>{b.staff_name}</div>
                          <div className="text-xs text-muted">{b.staff_title}</div>
                        </td>
                        <td>
                          <div>{new Date(b.starts_at).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</div>
                          <div className="text-xs text-muted">{new Date(b.starts_at).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</div>
                        </td>
                        <td style={{ fontWeight:800, color:'var(--brand)' }}>₹{Number(b.price).toLocaleString('en-IN')}</td>
                        <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Admin quick actions */}
          {isAdmin && (
            <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              <h3 style={{ fontFamily:'var(--font-display)', fontWeight:700 }}>Quick Actions</h3>
              {[
                { icon:'🛠️', label:'Manage Services', sub:'Add, edit, price services',    to:'/services', color:'var(--brand)' },
                { icon:'👥', label:'Manage Staff',    sub:'Staff profiles & schedules',    to:'/staff',    color:'var(--accent)' },
                { icon:'📋', label:'All Bookings',    sub:'View, confirm, cancel',          to:'/bookings', color:'var(--success)' },
                { icon:'🔗', label:'Booking Page',    sub:'Share with customers',           to:`/book/${tenant?.slug}`, color:'var(--warning)', target:'_blank' },
              ].map(a => (
                <Link key={a.to} to={a.to} target={a.target} style={{ textDecoration:'none' }}>
                  <div className="card card-body" style={{ display:'flex', alignItems:'center', gap:'1rem', cursor:'pointer', padding:'1rem' }}>
                    <div style={{ fontSize:'1.5rem', width:42, height:42, background:`${a.color}18`, borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>{a.icon}</div>
                    <div>
                      <div style={{ fontWeight:700, fontSize:'.9rem' }}>{a.label}</div>
                      <div className="text-xs text-muted">{a.sub}</div>
                    </div>
                    <span style={{ marginLeft:'auto', color:'var(--text3)' }}>→</span>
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
