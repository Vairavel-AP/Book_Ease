import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';

const BIZ_ICONS = { salon:'💇', medical:'🏥', fitness:'💪' };
const BIZ_GRAD  = {
  salon:   'linear-gradient(135deg,#9d174d,#db2777)',
  medical: 'linear-gradient(135deg,#1e40af,#3b82f6)',
  fitness: 'linear-gradient(135deg,#065f46,#10b981)',
};

const STEPS = ['Your Role', 'Business', 'Details'];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [step,    setStep]    = useState(0);
  const [role,    setRole]    = useState('');
  const [bizList, setBizList] = useState([]);
  const [selBiz,  setSelBiz]  = useState(null);
  const [form,    setForm]    = useState({ fullName:'', email:'', phone:'', password:'' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios.get('/api/public/businesses').then(r => setBizList(r.data)).catch(()=>{});
  }, []);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (!selBiz) return toast.error('Please select a business');
    setLoading(true);
    try {
      await register({ ...form, tenantSlug: selBiz.slug, role });
      toast.success('Account created! Welcome 🎉');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div style={{ position:'relative' }}>
          <div style={{ fontSize:'3.5rem', marginBottom:'1rem' }}>🚀</div>
          <h1>Create Your<br/>Account</h1>
          <p>Join BookEase and streamline your appointment workflow in minutes.</p>
          <div className="auth-hero-features">
            {['Choose Admin or Customer role','Pick your business','5 services per business','2 staff per business'].map(f => (
              <div className="auth-hero-feature" key={f}><div className="check">✓</div>{f}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-form-wrap">
          <div style={{ marginBottom:'1rem' }}>
            <Link to="/" style={{ fontSize:'.85rem', color:'var(--text2)', textDecoration:'none' }}>← Back to home</Link>
          </div>

          {/* Steps bar */}
          <div className="steps-bar" style={{ marginBottom:'2rem' }}>
            {STEPS.map((s,i) => (
              <div className="step-item" key={s}>
                <div className={`step-circle ${step===i?'active':step>i?'done':''}`}>{step>i?'✓':i+1}</div>
                <span className={`step-label ${step===i?'active':step>i?'done':''}`}>{s}</span>
                {i < STEPS.length-1 && <div className={`step-line ${step>i?'done':''}`}/>}
              </div>
            ))}
          </div>

          {/* Step 0 — Role */}
          {step === 0 && (
            <>
              <div style={{ marginBottom:'1.5rem' }}>
                <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.6rem', fontWeight:700 }}>Who are you?</h2>
                <p style={{ color:'var(--text2)', marginTop:'.4rem' }}>Choose your role to get the right experience.</p>
              </div>
              <div className="role-cards">
                <div className={`role-card ${role==='admin'?'selected':''}`} onClick={() => setRole('admin')}>
                  <div className="role-icon">👔</div>
                  <div className="role-name">Business Admin</div>
                  <div className="role-desc">Manage staff, services & all bookings</div>
                </div>
                <div className={`role-card ${role==='customer'?'selected':''}`} onClick={() => setRole('customer')}>
                  <div className="role-icon">👤</div>
                  <div className="role-name">Customer</div>
                  <div className="role-desc">Book appointments & track history</div>
                </div>
              </div>
              <button className="btn btn-primary btn-lg btn-full" disabled={!role} onClick={() => setStep(1)}>Continue →</button>
              <div style={{ textAlign:'center', marginTop:'1rem', fontSize:'.9rem', color:'var(--text2)' }}>
                Already registered? <Link to="/login" style={{ color:'var(--brand)', fontWeight:600, textDecoration:'none' }}>Sign in</Link>
              </div>
            </>
          )}

          {/* Step 1 — Business */}
          {step === 1 && (
            <>
              <div style={{ marginBottom:'1.5rem' }}>
                <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.6rem', fontWeight:700 }}>Select Business</h2>
                <p style={{ color:'var(--text2)', marginTop:'.4rem' }}>
                  {role==='admin' ? 'Select the business you admin.' : 'Select the business you want to book with.'}
                </p>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:'.75rem' }}>
                {bizList.map(b => (
                  <div key={b.slug} className={`biz-card ${selBiz?.slug===b.slug?'selected':''}`} onClick={() => setSelBiz(b)}>
                    <div style={{ width:48, height:48, borderRadius:12, background:BIZ_GRAD[b.business_type]||'var(--brand)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.5rem', flexShrink:0 }}>
                      {BIZ_ICONS[b.business_type]}
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700 }}>{b.name}</div>
                      <div style={{ fontSize:'.8rem', color:'var(--text2)', marginTop:2 }}>{b.tagline}</div>
                      {b.address && <div style={{ fontSize:'.78rem', color:'var(--text3)', marginTop:2 }}>📍 {b.address}</div>}
                    </div>
                    {selBiz?.slug===b.slug && <span style={{ color:'var(--brand)', fontSize:'1.1rem', fontWeight:700 }}>✓</span>}
                  </div>
                ))}
              </div>
              <div className="flex gap-2" style={{ marginTop:'1.5rem' }}>
                <button className="btn btn-outline flex-1" onClick={() => setStep(0)}>← Back</button>
                <button className="btn btn-primary flex-1" disabled={!selBiz} onClick={() => setStep(2)}>Continue →</button>
              </div>
            </>
          )}

          {/* Step 2 — Details */}
          {step === 2 && (
            <>
              <div style={{ marginBottom:'1.25rem' }}>
                <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.6rem', fontWeight:700 }}>Your Details</h2>
                {/* Summary chip */}
                <div style={{ display:'flex', alignItems:'center', gap:'.75rem', marginTop:'.75rem', padding:'.75rem 1rem', background:'var(--brand-bg)', borderRadius:'var(--radius)', border:'1px solid rgba(124,58,237,.2)' }}>
                  <span style={{ fontSize:'1.2rem' }}>{BIZ_ICONS[selBiz?.business_type]}</span>
                  <div style={{ flex:1, fontSize:'.88rem' }}>
                    <span style={{ fontWeight:700 }}>{selBiz?.name}</span>
                    <span style={{ background: role==='admin'?'#ede9fe':'#e0f2fe', color:role==='admin'?'#5b21b6':'#0369a1', fontSize:'.72rem', padding:'1px 8px', borderRadius:999, fontWeight:700, marginLeft:'.5rem' }}>
                      {role==='admin'?'👔 Admin':'👤 Customer'}
                    </span>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep(0)}>Change</button>
                </div>
              </div>

              <form onSubmit={submit}>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-input" name="fullName" placeholder="Vairavel A" value={form.fullName} onChange={handle} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <input className="form-input" name="email" type="email" placeholder="you@email.com" value={form.email} onChange={handle} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input className="form-input" name="phone" type="tel" placeholder="+91 98765 43210" value={form.phone} onChange={handle} />
                </div>
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input className="form-input" name="password" type="password" placeholder="Min. 6 characters" value={form.password} onChange={handle} minLength={6} required />
                </div>
                <div className="flex gap-2" style={{ marginTop:'.5rem' }}>
                  <button type="button" className="btn btn-outline flex-1" onClick={() => setStep(1)}>← Back</button>
                  <button type="submit" className="btn btn-primary flex-1" disabled={loading}>
                    {loading ? <><span className="spinner"/> Creating…</> : 'Create Account 🎉'}
                  </button>
                </div>
              </form>
              <div style={{ textAlign:'center', marginTop:'1rem', fontSize:'.9rem', color:'var(--text2)' }}>
                Already registered? <Link to="/login" style={{ color:'var(--brand)', fontWeight:600, textDecoration:'none' }}>Sign in</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
