import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';

const BIZ_GRAD = {
  salon:   'linear-gradient(135deg,#9d174d,#db2777)',
  medical: 'linear-gradient(135deg,#1e40af,#3b82f6)',
  fitness: 'linear-gradient(135deg,#065f46,#10b981)',
};

export default function BookingSuccess() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    api.get(`/bookings/${id}`).then(r=>setBooking(r.data)).catch(()=>navigate('/bookings')).finally(()=>setLoading(false));
  },[id,navigate]);

  if (loading) return <div style={{minHeight:'70vh',display:'flex',alignItems:'center',justifyContent:'center'}}><div className="spinner spinner-brand" style={{width:40,height:40}}/></div>;
  if (!booking) return null;

  const date = new Date(booking.starts_at).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const time = new Date(booking.starts_at).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
  const grad = BIZ_GRAD[booking.business_type] || 'linear-gradient(135deg,#5b21b6,#7c3aed)';

  return (
    <div className="page">
      <div className="container-sm">

        {/* Success banner */}
        <div style={{ background:grad, borderRadius:'var(--radius-lg)', padding:'2.5rem', color:'#fff', textAlign:'center', marginBottom:'1.5rem' }}>
          <div style={{ fontSize:'4rem', marginBottom:'.75rem' }}>🎉</div>
          <h1 style={{ fontFamily:'var(--font-display)', fontSize:'1.75rem', fontWeight:800, margin:0 }}>Booking Confirmed!</h1>
          <p style={{ opacity:.85, marginTop:'.5rem', fontSize:'1rem' }}>A confirmation email has been sent to you.</p>
          <div style={{ display:'inline-block', marginTop:'1rem', background:'rgba(255,255,255,.15)', padding:'6px 18px', borderRadius:999, fontSize:'.85rem', fontWeight:600 }}>
            Ref #{booking.id.slice(0,8).toUpperCase()}
          </div>
        </div>

        {/* Details */}
        <div className="card card-body" style={{ marginBottom:'1.5rem' }}>
          <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.1rem', fontWeight:700, marginBottom:'1.25rem' }}>📋 Booking Details</h2>
          <table style={{ width:'100%', fontSize:'.92rem', borderCollapse:'collapse' }}>
            <tbody>
              {[
                ['🏢 Business',  booking.business_name],
                ['🛠 Service',   booking.service_name],
                ['👤 Provider',  booking.staff_name],
                ['📅 Date',      date],
                ['🕐 Time',      time],
                ['⏱ Duration',  `${booking.duration_mins} minutes`],
              ].map(([k,v])=>(
                <tr key={k}>
                  <td style={{ padding:'.65rem 0', color:'var(--text2)', width:'38%', borderBottom:'1px solid var(--border)' }}>{k}</td>
                  <td style={{ padding:'.65rem 0', fontWeight:600, borderBottom:'1px solid var(--border)' }}>{v}</td>
                </tr>
              ))}
              <tr>
                <td style={{ padding:'1rem 0 .25rem', color:'var(--text2)', fontWeight:700 }}>💰 Total Cost</td>
                <td style={{ padding:'1rem 0 .25rem', fontWeight:800, fontSize:'1.75rem', color:'var(--brand)', fontFamily:'var(--font-display)' }}>
                  ₹{Number(booking.price).toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Payment notice */}
        <div style={{ background:'#fffbeb', border:'1.5px solid #fcd34d', borderRadius:'var(--radius-lg)', padding:'1.25rem 1.5rem', marginBottom:'1rem', display:'flex', gap:'1rem', alignItems:'flex-start' }}>
          <div style={{ fontSize:'1.75rem', flexShrink:0 }}>💳</div>
          <div>
            <div style={{ fontWeight:700, fontSize:'.95rem', marginBottom:'.3rem' }}>Payment at Venue</div>
            <div style={{ color:'var(--text2)', fontSize:'.88rem', lineHeight:1.6 }}>
              Please bring <strong>₹{Number(booking.price).toLocaleString('en-IN')}</strong> on the day of your appointment.<br/>
              <strong>Cash</strong> and <strong>UPI</strong> (Google Pay, PhonePe, Paytm) accepted.
            </div>
          </div>
        </div>

        {/* Email notice */}
        <div style={{ background:'var(--brand-bg)', border:'1.5px solid rgba(124,58,237,.2)', borderRadius:'var(--radius-lg)', padding:'1.25rem 1.5rem', marginBottom:'2rem', display:'flex', gap:'1rem', alignItems:'flex-start' }}>
          <div style={{ fontSize:'1.75rem', flexShrink:0 }}>📧</div>
          <div>
            <div style={{ fontWeight:700, fontSize:'.95rem', color:'var(--brand)', marginBottom:'.3rem' }}>Confirmation Email Sent</div>
            <div style={{ color:'var(--text2)', fontSize:'.88rem', lineHeight:1.6 }}>
              We've sent booking details to <strong>{booking.customer_email}</strong>.<br/>
              Check your inbox (and spam folder just in case).
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          <Link to="/bookings"  className="btn btn-primary btn-lg flex-1" style={{justifyContent:'center'}}>📋 My Bookings</Link>
          <Link to="/dashboard" className="btn btn-outline btn-lg flex-1" style={{justifyContent:'center'}}>🏠 Dashboard</Link>
        </div>

      </div>
    </div>
  );
}
