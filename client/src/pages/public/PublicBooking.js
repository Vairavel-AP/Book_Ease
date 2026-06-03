import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useStripe, useElements, CardElement } from '@stripe/react-stripe-js';
import axios from 'axios';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const BIZ_ICONS  = { salon:'💇', medical:'🏥', fitness:'💪', spa:'🧘', consulting:'💼' };
const BIZ_COLORS = { salon:'#9d174d', medical:'#1e40af', fitness:'#14532d', spa:'#92400e', consulting:'#5b21b6' };

const STEPS = ['Service','Date & Time','Review','Payment'];

const CARD_STYLE = {
  style: {
    base: { fontSize:'16px', fontFamily:'"DM Sans",sans-serif', color:'#0f172a', '::placeholder':{ color:'#94a3b8' } },
    invalid: { color:'#ef4444' },
  },
};

// ─── Payment sub-component ────────────────────────────────────────────────────
function PaymentStep({ bookingId, service, slot }) {
  const stripe   = useStripe();
  const elements = useElements();
  const navigate = useNavigate();

  const [clientSecret, setClientSecret] = useState('');
  const [loading,  setLoading]  = useState(true);
  const [paying,   setPaying]   = useState(false);
  const [cardErr,  setCardErr]  = useState('');
  const [success,  setSuccess]  = useState(false);

  useEffect(() => {
    api.post('/payments/create-intent', { bookingId })
      .then(r => setClientSecret(r.data.clientSecret))
      .catch(err => toast.error(err.response?.data?.error || 'Payment setup failed'))
      .finally(() => setLoading(false));
  }, [bookingId]);

  const handlePay = async (e) => {
    e.preventDefault();
    if (!stripe || !elements || !clientSecret) return;
    setPaying(true); setCardErr('');

    const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
      payment_method: { card: elements.getElement(CardElement) },
    });

    if (error) { setCardErr(error.message); setPaying(false); return; }

    if (paymentIntent.status === 'succeeded') {
      try {
        await api.post('/payments/confirm', { paymentIntentId: paymentIntent.id });
        setSuccess(true);
        toast.success('Payment successful! Booking confirmed 🎉');
        setTimeout(() => navigate('/bookings'), 2500);
      } catch { toast.error('Payment confirmed but update failed. Contact support.'); }
    }
    setPaying(false);
  };

  if (loading) return (
    <div style={{ textAlign:'center', padding:'3rem' }}>
      <div className="spinner spinner-brand" style={{ margin:'0 auto', width:36, height:36 }} />
      <p className="text-muted mt-2">Setting up secure payment…</p>
    </div>
  );

  if (success) return (
    <div style={{ textAlign:'center', padding:'3rem' }}>
      <div style={{ fontSize:'4rem', marginBottom:'1rem' }}>🎉</div>
      <h2 style={{ fontFamily:'var(--font-display)', color:'var(--success)', fontWeight:800 }}>Payment Successful!</h2>
      <p className="text-muted mt-2">Redirecting to your bookings…</p>
    </div>
  );

  return (
    <div>
      <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, marginBottom:'1.5rem' }}>💳 Complete Payment</h2>

      {/* Amount summary */}
      <div style={{ display:'flex', alignItems:'center', gap:'1rem', padding:'1rem', background:'var(--brand-bg)', borderRadius:'var(--radius)', border:'1px solid rgba(124,58,237,.2)', marginBottom:'1.5rem' }}>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:700 }}>{service?.name}</div>
          <div className="text-sm text-muted">{new Date(slot?.startsAt).toLocaleString('en-IN',{ dateStyle:'medium', timeStyle:'short' })}</div>
        </div>
        <div style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:'1.5rem', color:'var(--brand)' }}>
          ₹{Number(service?.price).toLocaleString('en-IN')}
        </div>
      </div>

      <div className="payment-box">
        <div className="payment-box-header">
          <h3>🔒 Secure Card Payment</h3>
          <p style={{ opacity:.8, fontSize:'0.82rem', marginTop:'0.25rem' }}>256-bit SSL · PCI DSS Compliant · Powered by Stripe</p>
        </div>
        <form onSubmit={handlePay} className="payment-box-body">
          <div className="form-group">
            <label className="form-label">Card Details</label>
            <div style={{ padding:'0.75rem 1rem', border:'1.5px solid var(--border)', borderRadius:'var(--radius-sm)', background:'var(--card)' }}>
              <CardElement options={CARD_STYLE} onChange={e => setCardErr(e.error?.message||'')} />
            </div>
            {cardErr && <div className="form-error">{cardErr}</div>}
            <div className="form-hint">Test: 4242 4242 4242 4242 · Any future date · Any CVC</div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={!stripe||paying||!clientSecret}>
            {paying ? <><span className="spinner" /> Processing…</> : `Pay ₹${Number(service?.price).toLocaleString('en-IN')} Now`}
          </button>

          <div style={{ display:'flex', gap:'1.5rem', justifyContent:'center', marginTop:'1rem', fontSize:'0.78rem', color:'var(--text3)' }}>
            <span>🔒 Encrypted</span><span>💳 Stripe</span><span>↩️ Refundable</span>
          </div>
        </form>
      </div>

      <p className="text-center text-xs text-muted" style={{ marginTop:'1rem' }}>
        Booking ref: <code style={{ background:'var(--bg2)', padding:'2px 6px', borderRadius:4 }}>
          #{bookingId?.slice(0,8).toUpperCase()}
        </code>
      </p>
    </div>
  );
}

// ─── Main PublicBooking component ─────────────────────────────────────────────
export default function PublicBooking() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [business,      setBusiness]      = useState(null);
  const [services,      setServices]      = useState([]);
  const [step,          setStep]          = useState(0);
  const [selectedSvc,   setSelectedSvc]   = useState(null);
  const [catFilter,     setCatFilter]     = useState('');
  const [date,          setDate]          = useState('');
  const [slots,         setSlots]         = useState([]);
  const [selectedSlot,  setSelectedSlot]  = useState(null);
  const [notes,         setNotes]         = useState('');
  const [bookingId,     setBookingId]     = useState(null);
  const [slotsLoading,  setSlotsLoading]  = useState(false);
  const [submitting,    setSubmitting]    = useState(false);

  useEffect(() => {
    axios.get(`/api/public/${slug}`).then(r => setBusiness(r.data)).catch(()=>{});
    axios.get(`/api/public/${slug}/services`).then(r => setServices(r.data)).catch(()=>{});
  }, [slug]);

  useEffect(() => {
    if (!selectedSvc || !date) return;
    setSlotsLoading(true);
    axios.get(`/api/public/${slug}/slots?serviceId=${selectedSvc.id}&date=${date}`)
      .then(r => setSlots(r.data)).catch(()=>setSlots([])).finally(()=>setSlotsLoading(false));
  }, [selectedSvc, date, slug]);

  const today   = new Date().toISOString().split('T')[0];
  const maxDate = new Date(Date.now()+30*24*60*60*1000).toISOString().split('T')[0];
  const categories = [...new Set(services.map(s=>s.category).filter(Boolean))];
  const filteredSvcs = catFilter ? services.filter(s=>s.category===catFilter) : services;
  const accentColor  = BIZ_COLORS[business?.business_type] || 'var(--brand)';

  const createBooking = async () => {
    if (!user) { toast.error('Please log in to book'); navigate('/login'); return; }
    setSubmitting(true);
    try {
      const r = await api.post('/bookings', {
        staffId:   selectedSlot.staffId,
        serviceId: selectedSvc.id,
        startsAt:  selectedSlot.startsAt,
        notes,
      });
      setBookingId(r.data.id);
      setStep(3);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create booking');
    } finally { setSubmitting(false); }
  };

  if (!business) return (
    <div style={{ minHeight:'60vh', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div className="spinner spinner-brand" style={{ width:40, height:40 }} />
    </div>
  );

  return (
    <div style={{ background:'var(--bg)', minHeight:'100vh' }}>
      {/* Business hero banner */}
      <div style={{ background:`linear-gradient(135deg, ${accentColor}dd, ${accentColor}99)`, color:'#fff', padding:'2.5rem 0' }}>
        <div className="container">
          <div style={{ display:'flex', alignItems:'center', gap:'1rem' }}>
            <div style={{ fontSize:'3rem' }}>{BIZ_ICONS[business.business_type]}</div>
            <div>
              <h1 style={{ fontFamily:'var(--font-display)', fontSize:'2rem', fontWeight:800, lineHeight:1.2 }}>{business.name}</h1>
              <p style={{ opacity:.85, marginTop:4 }}>{business.description}</p>
              {business.phone && <p style={{ opacity:.75, fontSize:'0.85rem', marginTop:4 }}>📞 {business.phone}</p>}
            </div>
            <div style={{ marginLeft:'auto', display:'flex', gap:'0.75rem' }}>
              {!user && (
                <Link to="/login" style={{ background:'rgba(255,255,255,.2)', color:'#fff', padding:'0.5rem 1.2rem', borderRadius:'var(--radius-sm)', textDecoration:'none', fontWeight:600, fontSize:'0.9rem', border:'1px solid rgba(255,255,255,.3)' }}>
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container" style={{ padding:'2rem 1.5rem 4rem' }}>
        <div style={{ maxWidth:680, margin:'0 auto' }}>

          {/* Steps bar */}
          <div className="steps-bar">
            {STEPS.map((s,i) => (
              <div className="step-item" key={s}>
                <div className={`step-circle ${step===i?'active':step>i?'done':''}`}>{step>i?'✓':i+1}</div>
                <span className={`step-label ${step===i?'active':step>i?'done':''}`}>{s}</span>
                {i < STEPS.length-1 && <div className={`step-line ${step>i?'done':''}`} />}
              </div>
            ))}
          </div>

          {/* ── Step 0: Choose service ── */}
          {step === 0 && (
            <div>
              <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, marginBottom:'0.5rem' }}>Choose a Service</h2>
              <p className="text-muted mb-2">Select from {services.length} available services</p>

              {categories.length > 0 && (
                <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap', marginBottom:'1.25rem' }}>
                  <button className={`btn btn-sm ${catFilter===''?'btn-primary':'btn-outline'}`} onClick={()=>setCatFilter('')}>All</button>
                  {categories.map(c=>(
                    <button key={c} className={`btn btn-sm ${catFilter===c?'btn-primary':'btn-outline'}`} onClick={()=>setCatFilter(c)}>{c}</button>
                  ))}
                </div>
              )}

              <div className="grid-2">
                {filteredSvcs.map(s=>(
                  <div key={s.id} className={`service-card ${selectedSvc?.id===s.id?'selected':''}`} onClick={()=>setSelectedSvc(s)}>
                    <div className="svc-name">{s.name}</div>
                    {s.description && <div className="svc-desc">{s.description}</div>}
                    <div className="svc-meta">
                      <span>⏱ {s.duration_mins} min</span>
                      {s.category && <span style={{ background:'var(--bg2)', padding:'1px 8px', borderRadius:999, fontSize:'0.75rem' }}>{s.category}</span>}
                    </div>
                    <div className="svc-price">₹{Number(s.price).toLocaleString('en-IN')}</div>
                    {selectedSvc?.id===s.id && (
                      <div style={{ position:'absolute', top:12, right:12, background:'var(--brand)', color:'#fff', borderRadius:'50%', width:22, height:22, display:'flex', alignItems:'center', justifyContent:'center', fontSize:12 }}>✓</div>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ marginTop:'1.5rem' }}>
                <button className="btn btn-primary btn-lg" disabled={!selectedSvc} onClick={()=>setStep(1)}>
                  Continue with {selectedSvc?.name||'...'} →
                </button>
              </div>
            </div>
          )}

          {/* ── Step 1: Date & Time ── */}
          {step === 1 && (
            <div>
              <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, marginBottom:'1rem' }}>Pick Date & Time</h2>

              <div style={{ display:'flex', alignItems:'center', gap:'1rem', padding:'1rem', background:'var(--brand-bg)', borderRadius:'var(--radius)', border:'1px solid rgba(124,58,237,.2)', marginBottom:'1.5rem' }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700 }}>{selectedSvc?.name}</div>
                  <div className="text-sm text-muted">⏱ {selectedSvc?.duration_mins} min</div>
                </div>
                <div style={{ fontWeight:800, color:'var(--brand)', fontFamily:'var(--font-display)', fontSize:'1.1rem' }}>
                  ₹{Number(selectedSvc?.price).toLocaleString('en-IN')}
                </div>
                <button className="btn btn-ghost btn-sm" onClick={()=>{ setStep(0); setSelectedSlot(null); }}>Change</button>
              </div>

              <div className="form-group">
                <label className="form-label">Select Date</label>
                <input className="form-input" type="date" value={date} min={today} max={maxDate}
                  onChange={e=>{ setDate(e.target.value); setSelectedSlot(null); }} style={{ maxWidth:260 }} />
              </div>

              {date && (
                <div>
                  <label className="form-label">Available Slots</label>
                  {slotsLoading ? (
                    <div style={{ padding:'1.5rem' }}><div className="spinner spinner-brand" /></div>
                  ) : slots.length === 0 ? (
                    <div style={{ padding:'1.25rem', background:'var(--bg2)', borderRadius:'var(--radius)', color:'var(--text2)', fontSize:'0.9rem' }}>
                      😔 No slots available on this date. Please try another day.
                    </div>
                  ) : (
                    [...new Set(slots.map(s=>s.staffId))].map(staffId => {
                      const staffSlots = slots.filter(s=>s.staffId===staffId);
                      return (
                        <div key={staffId} style={{ marginBottom:'1.25rem' }}>
                          <div style={{ fontSize:'0.82rem', fontWeight:600, color:'var(--text2)', marginBottom:'0.5rem' }}>
                            👤 {staffSlots[0].staffName}{staffSlots[0].staffTitle ? ` · ${staffSlots[0].staffTitle}` : ''}
                          </div>
                          <div className="slots-grid">
                            {staffSlots.map((slot,i)=>(
                              <button key={i} className={`slot-btn ${selectedSlot===slot?'selected':''}`} onClick={()=>setSelectedSlot(slot)}>
                                {new Date(slot.startsAt).toLocaleTimeString('en-IN',{ hour:'2-digit', minute:'2-digit' })}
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
                <button className="btn btn-primary" disabled={!selectedSlot} onClick={()=>setStep(2)}>Continue →</button>
              </div>
            </div>
          )}

          {/* ── Step 2: Review ── */}
          {step === 2 && (
            <div>
              <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, marginBottom:'1.5rem' }}>Review Booking</h2>

              <div className="card card-body" style={{ marginBottom:'1.25rem' }}>
                <table>
                  <tbody>
                    {[
                      ['Service',  selectedSvc?.name],
                      ['Provider', selectedSlot?.staffName],
                      ['Date',     new Date(selectedSlot?.startsAt).toLocaleDateString('en-IN',{ weekday:'long', day:'numeric', month:'long', year:'numeric' })],
                      ['Time',     new Date(selectedSlot?.startsAt).toLocaleTimeString('en-IN',{ hour:'2-digit', minute:'2-digit' })],
                      ['Duration', `${selectedSvc?.duration_mins} minutes`],
                    ].map(([k,v])=>(
                      <tr key={k}>
                        <td style={{ padding:'0.65rem 0', color:'var(--text2)', width:'35%', borderBottom:'1px solid var(--border)' }}>{k}</td>
                        <td style={{ padding:'0.65rem 0', fontWeight:600, borderBottom:'1px solid var(--border)' }}>{v}</td>
                      </tr>
                    ))}
                    <tr>
                      <td style={{ padding:'0.9rem 0', fontWeight:700 }}>Total</td>
                      <td style={{ padding:'0.9rem 0', fontWeight:800, fontSize:'1.5rem', color:'var(--brand)', fontFamily:'var(--font-display)' }}>
                        ₹{Number(selectedSvc?.price).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="form-group">
                <label className="form-label">Notes for provider (optional)</label>
                <textarea className="form-input" rows={3} value={notes} onChange={e=>setNotes(e.target.value)}
                  placeholder="Any special requests or info…" style={{ resize:'vertical' }} />
              </div>

              {!user && (
                <div style={{ background:'#fefce8', border:'1px solid #fde047', borderRadius:'var(--radius)', padding:'1rem', marginBottom:'1rem', fontSize:'0.9rem' }}>
                  ⚠️ Please <Link to="/login" style={{ color:'var(--brand)', fontWeight:700 }}>log in</Link> or{' '}
                  <Link to="/register" style={{ color:'var(--brand)', fontWeight:700 }}>register</Link> to complete your booking.
                </div>
              )}

              <div className="flex gap-2">
                <button className="btn btn-outline" onClick={()=>setStep(1)}>← Back</button>
                <button className="btn btn-primary btn-lg flex-1" onClick={createBooking} disabled={submitting||!user}>
                  {submitting ? <><span className="spinner" /> Creating booking…</> : '🔒 Proceed to Payment →'}
                </button>
              </div>
            </div>
          )}

          {/* ── Step 3: Payment ── */}
          {step === 3 && bookingId && (
            <PaymentStep bookingId={bookingId} service={selectedSvc} slot={selectedSlot} />
          )}

        </div>
      </div>
    </div>
  );
}
