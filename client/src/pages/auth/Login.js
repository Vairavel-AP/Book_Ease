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

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [step,     setStep]     = useState(1);
  const [bizList,  setBizList]  = useState([]);
  const [selBiz,   setSelBiz]   = useState(null);
  const [form,     setForm]     = useState({ email:'', password:'' });
  const [loading,  setLoading]  = useState(false);

  useEffect(() => {
    axios.get('/api/public/businesses').then(r => setBizList(r.data)).catch(()=>{});
  }, []);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await login(selBiz.slug, form.email, form.password);
      toast.success(`Welcome back, ${data.user.fullName?.split(' ')[0]}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid credentials');
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      {/* Left hero */}
      <div className="auth-hero">
        <div style={{ position:'relative' }}>
          <div style={{ fontSize:'3.5rem', marginBottom:'1rem' }}>📅</div>
          <h1>Welcome<br/>Back!</h1>
          <p>Sign in to manage your appointments, staff, and services — all in one place.</p>
          <div className="auth-hero-features">
            {['3 business types ready','Admin & Customer roles','Real-time slot booking','Email confirmations'].map(f => (
              <div className="auth-hero-feature" key={f}>
                <div className="check">✓</div>{f}
              </div>
            ))}
          </div>
          {/* Demo credentials hint */}
          <div style={{ marginTop:'2.5rem', background:'rgba(255,255,255,.12)', borderRadius:12, padding:'1rem 1.25rem', position:'relative' }}>
            <div style={{ fontWeight:700, fontSize:'.85rem', marginBottom:'.5rem' }}>🧪 Demo Logins</div>
            <div style={{ fontSize:'.78rem', opacity:.9, lineHeight:1.9 }}>
              💇 admin@glamoursalon.com / admin123<br/>
              🏥 admin@citymed.com / admin123<br/>
              💪 admin@fitzone.com / admin123
            </div>
          </div>
        </div>
      </div>

      {/* Right form */}
      <div className="auth-form-side">
        <div className="auth-form-wrap">
          <div style={{ marginBottom:'1rem' }}>
            <Link to="/" style={{ fontSize:'.85rem', color:'var(--text2)', textDecoration:'none' }}>← Back to home</Link>
          </div>

          {/* Step 1 — Pick Business */}
          {step === 1 && (
            <>
              <div style={{ marginBottom:'2rem' }}>
                <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.75rem', fontWeight:700 }}>Select Business</h2>
                <p style={{ color:'var(--text2)', marginTop:'.4rem' }}>Choose the business you want to sign into.</p>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:'.75rem' }}>
                {bizList.map(b => (
                  <div
                    key={b.slug}
                    className={`biz-card ${selBiz?.slug===b.slug?'selected':''}`}
                    onClick={() => setSelBiz(b)}
                  >
                    <div style={{ width:48, height:48, borderRadius:12, background:BIZ_GRAD[b.business_type]||'var(--brand)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.5rem', flexShrink:0 }}>
                      {BIZ_ICONS[b.business_type]}
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700, fontSize:'.95rem' }}>{b.name}</div>
                      <div style={{ fontSize:'.8rem', color:'var(--text2)', marginTop:2 }}>{b.tagline}</div>
                    </div>
                    {selBiz?.slug===b.slug && <span style={{ color:'var(--brand)', fontSize:'1.1rem', fontWeight:700 }}>✓</span>}
                  </div>
                ))}
              </div>
              <button className="btn btn-primary btn-lg btn-full" style={{ marginTop:'1.5rem' }} disabled={!selBiz} onClick={() => setStep(2)}>
                Continue →
              </button>
              <div style={{ textAlign:'center', marginTop:'1rem', fontSize:'.9rem', color:'var(--text2)' }}>
                New here? <Link to="/register" style={{ color:'var(--brand)', fontWeight:600, textDecoration:'none' }}>Create account</Link>
              </div>
            </>
          )}

          {/* Step 2 — Credentials */}
          {step === 2 && (
            <>
              <div style={{ marginBottom:'2rem' }}>
                <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.75rem', fontWeight:700 }}>Sign In</h2>
                <p style={{ color:'var(--text2)', marginTop:'.4rem' }}>Enter your credentials for {selBiz?.name}</p>
              </div>

              {/* Selected biz chip */}
              <div style={{ display:'flex', alignItems:'center', gap:'.75rem', padding:'.85rem 1rem', background:'var(--brand-bg)', borderRadius:'var(--radius)', border:'1px solid rgba(124,58,237,.2)', marginBottom:'1.5rem' }}>
                <div style={{ fontSize:'1.4rem' }}>{BIZ_ICONS[selBiz?.business_type]}</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:'.9rem' }}>{selBiz?.name}</div>
                  <div style={{ fontSize:'.78rem', color:'var(--text2)' }}>{selBiz?.slug}</div>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setStep(1)}>Change</button>
              </div>

              <form onSubmit={submit}>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input className="form-input" name="email" type="email" placeholder="you@email.com" value={form.email} onChange={handle} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input className="form-input" name="password" type="password" placeholder="••••••••" value={form.password} onChange={handle} required />
                </div>
                <button className="btn btn-primary btn-lg btn-full" style={{ marginTop:'.5rem' }} disabled={loading}>
                  {loading ? <><span className="spinner"/> Signing in…</> : 'Sign In →'}
                </button>
              </form>
              <div style={{ textAlign:'center', marginTop:'1rem', fontSize:'.9rem', color:'var(--text2)' }}>
                New here? <Link to="/register" style={{ color:'var(--brand)', fontWeight:600, textDecoration:'none' }}>Create account</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
