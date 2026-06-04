import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import api  from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const BIZ_ICONS = { salon:'💇', medical:'🏥', fitness:'💪' };
const BIZ_GRAD  = {
  salon:   'linear-gradient(135deg,#9d174d,#db2777)',
  medical: 'linear-gradient(135deg,#1e40af,#3b82f6)',
  fitness: 'linear-gradient(135deg,#065f46,#10b981)',
};
const STEPS = ['Service','Date & Time','Confirm'];

export default function PublicBooking() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [biz,          setBiz]          = useState(null);
  const [services,     setServices]     = useState([]);
  const [step,         setStep]         = useState(0);
  const [selSvc,       setSelSvc]       = useState(null);
  const [catFilter,    setCatFilter]    = useState('');
  const [date,         setDate]         = useState('');
  const [slots,        setSlots]        = useState([]);
  const [selSlot,      setSelSlot]      = useState(null);
  const [notes,        setNotes]        = useState('');
  const [submitting,   setSubmitting]   = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);

  useEffect(()=>{
    axios.get(`/api/public/${slug}`).then(r=>setBiz(r.data)).catch(()=>{});
    axios.get(`/api/public/${slug}/services`).then(r=>setServices(r.data)).catch(()=>{});
  },[slug]);

  useEffect(()=>{
    if(!selSvc||!date) return;
    setSlotsLoading(true);
    axios.get(`/api/public/${slug}/slots?serviceId=${selSvc.id}&date=${date}`)
      .then(r=>setSlots(r.data)).catch(()=>setSlots([])).finally(()=>setSlotsLoading(false));
  },[selSvc,date,slug]);

  const today   = new Date().toISOString().split('T')[0];
  const maxDate = new Date(Date.now()+30*24*60*60*1000).toISOString().split('T')[0];
  const cats    = [...new Set(services.map(s=>s.category).filter(Boolean))];
  const filtered= catFilter?services.filter(s=>s.category===catFilter):services;

  const confirm = async () => {
    if (!user) { toast.error('Please log in to book'); navigate('/login'); return; }
    setSubmitting(true);
    try {
      const r = await api.post('/bookings',{ staffId:selSlot.staffId, serviceId:selSvc.id, startsAt:selSlot.startsAt, notes });
      toast.success('Booking confirmed! Check your email 📧');
      navigate(`/booking-success/${r.data.id}`);
    } catch (err) { toast.error(err.response?.data?.error||'Booking failed'); }
    finally { setSubmitting(false); }
  };

  if (!biz) return <div style={{minHeight:'60vh',display:'flex',alignItems:'center',justifyContent:'center'}}><div className="spinner spinner-brand" style={{width:40,height:40}}/></div>;

  return (
    <div style={{ background:'var(--bg)', minHeight:'100vh' }}>

      {/* Hero banner */}
      <div style={{ background:BIZ_GRAD[biz.business_type]||'var(--brand)', color:'#fff', padding:'2.5rem 0' }}>
        <div className="container">
          <div className="flex items-center gap-2" style={{ flexWrap:'wrap' }}>
            <div style={{ fontSize:'3rem' }}>{BIZ_ICONS[biz.business_type]}</div>
            <div style={{ flex:1 }}>
              <h1 style={{ fontFamily:'var(--font-display)', fontSize:'2rem', fontWeight:800, margin:0 }}>{biz.name}</h1>
              {biz.tagline  && <p style={{ opacity:.85, marginTop:4, fontSize:'.95rem' }}>{biz.tagline}</p>}
              {biz.phone    && <p style={{ opacity:.75, marginTop:4, fontSize:'.85rem' }}>📞 {biz.phone}</p>}
              {biz.address  && <p style={{ opacity:.75, marginTop:2, fontSize:'.85rem' }}>📍 {biz.address}</p>}
            </div>
            {!user && (
              <div className="flex gap-2">
                <Link to="/login"    style={{ background:'rgba(255,255,255,.2)', color:'#fff', padding:'.5rem 1.2rem', borderRadius:'var(--radius-sm)', textDecoration:'none', fontWeight:600, fontSize:'.9rem', border:'1px solid rgba(255,255,255,.35)' }}>Sign In</Link>
                <Link to="/register" style={{ background:'#fff', color:'#333',   padding:'.5rem 1.2rem', borderRadius:'var(--radius-sm)', textDecoration:'none', fontWeight:700, fontSize:'.9rem' }}>Register</Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="container" style={{ padding:'2rem 1.5rem 4rem' }}>
        <div style={{ maxWidth:700, margin:'0 auto' }}>

          {/* Steps bar */}
          <div className="steps-bar">
            {STEPS.map((s,i)=>(
              <div className="step-item" key={s}>
                <div className={`step-circle ${step===i?'active':step>i?'done':''}`}>{step>i?'✓':i+1}</div>
                <span className={`step-label ${step===i?'active':step>i?'done':''}`}>{s}</span>
                {i<STEPS.length-1 && <div className={`step-line ${step>i?'done':''}`}/>}
              </div>
            ))}
          </div>

          {/* ── Step 0: Service ── */}
          {step===0 && (
            <div>
              <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, marginBottom:'.4rem' }}>Choose a Service</h2>
              <p className="text-muted mb-2">{services.length} services available</p>

              {cats.length>0 && (
                <div style={{ display:'flex', gap:'.5rem', flexWrap:'wrap', marginBottom:'1.25rem' }}>
                  <button className={`btn btn-sm ${catFilter===''?'btn-primary':'btn-outline'}`} onClick={()=>setCatFilter('')}>All</button>
                  {cats.map(c=><button key={c} className={`btn btn-sm ${catFilter===c?'btn-primary':'btn-outline'}`} onClick={()=>setCatFilter(c)}>{c}</button>)}
                </div>
              )}

              <div className="grid-2">
                {filtered.map(s=>(
                  <div key={s.id} className={`service-card ${selSvc?.id===s.id?'selected':''}`} onClick={()=>setSelSvc(s)}>
                    {selSvc?.id===s.id && <div style={{ position:'absolute', top:12, right:12, background:'var(--brand)', color:'#fff', borderRadius:'50%', width:22, height:22, display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700 }}>✓</div>}
                    <div className="svc-name">{s.name}</div>
                    {s.description && <div className="svc-desc">{s.description}</div>}
                    <div className="svc-meta">
                      <span>⏱ {s.duration_mins} min</span>
                      {s.category && <span style={{ background:'var(--bg2)', padding:'1px 8px', borderRadius:999, fontSize:'.75rem' }}>{s.category}</span>}
                    </div>
                    <div className="svc-price">₹{Number(s.price).toLocaleString('en-IN')}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:'1.5rem' }}>
                <button className="btn btn-primary btn-lg" disabled={!selSvc} onClick={()=>setStep(1)}>
                  Continue with {selSvc?.name||'...'} →
                </button>
              </div>
            </div>
          )}

          {/* ── Step 1: Date & Time ── */}
          {step===1 && (
            <div>
              <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, marginBottom:'1rem' }}>Pick Date & Time</h2>

              <div style={{ display:'flex', alignItems:'center', gap:'1rem', padding:'1rem', background:'var(--brand-bg)', borderRadius:'var(--radius)', border:'1px solid rgba(124,58,237,.2)', marginBottom:'1.5rem' }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700 }}>{selSvc?.name}</div>
                  <div className="text-sm text-muted">⏱ {selSvc?.duration_mins} min</div>
                </div>
                <div style={{ fontWeight:800, color:'var(--brand)', fontFamily:'var(--font-display)', fontSize:'1.15rem' }}>₹{Number(selSvc?.price).toLocaleString('en-IN')}</div>
                <button className="btn btn-ghost btn-sm" onClick={()=>{setStep(0);setSelSlot(null);setDate('');}}>Change</button>
              </div>

              <div className="form-group">
                <label className="form-label">Select Date</label>
                <input className="form-input" type="date" value={date} min={today} max={maxDate} onChange={e=>{setDate(e.target.value);setSelSlot(null);}} style={{maxWidth:260}}/>
              </div>

              {date && (
                <div>
                  <label className="form-label" style={{ marginBottom:'.75rem', display:'block' }}>Available Slots</label>
                  {slotsLoading ? (
                    <div style={{padding:'1.5rem'}}><div className="spinner spinner-brand"/></div>
                  ) : slots.length===0 ? (
                    <div style={{ padding:'1.25rem', background:'var(--bg2)', borderRadius:'var(--radius)', color:'var(--text2)', fontSize:'.9rem' }}>
                      😔 No available slots on this date. Please try another day.
                    </div>
                  ) : (
                    [...new Set(slots.map(s=>s.staffId))].map(staffId=>{
                      const staffSlots=slots.filter(s=>s.staffId===staffId);
                      return (
                        <div key={staffId} style={{ marginBottom:'1.25rem' }}>
                          <div style={{ fontSize:'.82rem', fontWeight:600, color:'var(--text2)', marginBottom:'.5rem' }}>
                            👤 {staffSlots[0].staffName}{staffSlots[0].staffTitle?` · ${staffSlots[0].staffTitle}`:''}
                          </div>
                          <div className="slots-grid">
                            {staffSlots.map((slot,i)=>(
                              <button key={i} className={`slot-btn ${selSlot===slot?'selected':''}`} onClick={()=>setSelSlot(slot)}>
                                {new Date(slot.startsAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              <div className="flex gap-2 mt-3">
                <button className="btn btn-outline" onClick={()=>setStep(0)}>← Back</button>
                <button className="btn btn-primary" disabled={!selSlot} onClick={()=>setStep(2)}>Continue →</button>
              </div>
            </div>
          )}

          {/* ── Step 2: Confirm ── */}
          {step===2 && (
            <div>
              <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, marginBottom:'1.5rem' }}>Confirm Booking</h2>

              <div className="card card-body" style={{ marginBottom:'1.25rem' }}>
                <table style={{ width:'100%', fontSize:'.92rem', borderCollapse:'collapse' }}>
                  <tbody>
                    {[
                      ['🛠 Service',  selSvc?.name],
                      ['👤 Provider', selSlot?.staffName],
                      ['📅 Date',     new Date(selSlot?.startsAt).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})],
                      ['🕐 Time',     new Date(selSlot?.startsAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})],
                      ['⏱ Duration', `${selSvc?.duration_mins} minutes`],
                    ].map(([k,v])=>(
                      <tr key={k}>
                        <td style={{ padding:'.65rem 0', color:'var(--text2)', width:'38%', borderBottom:'1px solid var(--border)' }}>{k}</td>
                        <td style={{ padding:'.65rem 0', fontWeight:600, borderBottom:'1px solid var(--border)' }}>{v}</td>
                      </tr>
                    ))}
                    <tr>
                      <td style={{ padding:'1rem 0 .25rem', fontWeight:700 }}>💰 Total Cost</td>
                      <td style={{ padding:'1rem 0 .25rem', fontWeight:800, fontSize:'1.75rem', color:'var(--brand)', fontFamily:'var(--font-display)' }}>
                        ₹{Number(selSvc?.price).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Pay at venue */}
              <div style={{ background:'#fffbeb', border:'1.5px solid #fcd34d', borderRadius:'var(--radius-lg)', padding:'1rem 1.25rem', marginBottom:'1rem', display:'flex', gap:'.75rem', alignItems:'flex-start' }}>
                <span style={{fontSize:'1.5rem'}}>💳</span>
                <div>
                  <div style={{fontWeight:700,fontSize:'.9rem'}}>Pay at the Venue</div>
                  <div style={{color:'var(--text2)',fontSize:'.85rem',marginTop:'.2rem'}}>
                    Bring <strong>₹{Number(selSvc?.price).toLocaleString('en-IN')}</strong> on the day. Cash & UPI accepted.
                  </div>
                </div>
              </div>

              {/* Email notice */}
              <div style={{ background:'var(--brand-bg)', border:'1px solid rgba(124,58,237,.2)', borderRadius:'var(--radius-lg)', padding:'1rem 1.25rem', marginBottom:'1.5rem', display:'flex', gap:'.75rem', alignItems:'flex-start' }}>
                <span style={{fontSize:'1.5rem'}}>📧</span>
                <div>
                  <div style={{fontWeight:700,fontSize:'.9rem',color:'var(--brand)'}}>Confirmation Email</div>
                  <div style={{color:'var(--text2)',fontSize:'.85rem',marginTop:'.2rem'}}>A confirmation email with booking details will be sent instantly.</div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Notes for provider (optional)</label>
                <textarea className="form-input" rows={3} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Any special requests or info…" style={{resize:'vertical'}}/>
              </div>

              {!user && (
                <div style={{ background:'#fef2f2', border:'1.5px solid #fca5a5', borderRadius:'var(--radius)', padding:'1rem', marginBottom:'1rem', fontSize:'.9rem' }}>
                  ⚠️ Please <Link to="/login" style={{color:'var(--brand)',fontWeight:700}}>log in</Link> or <Link to="/register" style={{color:'var(--brand)',fontWeight:700}}>register</Link> to confirm your booking.
                </div>
              )}

              <div className="flex gap-2">
                <button className="btn btn-outline btn-lg" onClick={()=>setStep(1)}>← Back</button>
                <button className="btn btn-primary btn-lg flex-1" onClick={confirm} disabled={submitting||!user}>
                  {submitting?<><span className="spinner"/> Confirming…</>:'✅ Confirm Booking'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
