import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import api from '../../api/axios';

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [tenants, setTenants] = useState([]);
  const [step, setStep]       = useState(1); // 1=find business, 2=credentials
  const [form, setForm]       = useState({ tenantSlug: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [selectedBiz, setSelectedBiz] = useState(null);
  const [slugInput, setSlugInput]     = useState('');

  const searchBusiness = async () => {
    setLoading(true);
    try {
      const r = await api.get('/auth/tenants');
      const filtered = r.data.filter(t =>
        t.name.toLowerCase().includes(slugInput.toLowerCase()) ||
        t.slug.toLowerCase().includes(slugInput.toLowerCase())
      );
      setTenants(filtered.length ? filtered : r.data);
      if (!slugInput) setTenants(r.data);
    } catch { toast.error('Failed to load businesses'); }
    finally { setLoading(false); }
  };

  useState(() => { api.get('/auth/tenants').then(r => setTenants(r.data)).catch(() => {}); }, []);

  const selectBiz = (biz) => {
    setSelectedBiz(biz); setForm(f => ({ ...f, tenantSlug: biz.slug })); setStep(2);
  };

  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      const data = await login(form.tenantSlug, form.email, form.password);
      toast.success(`Welcome back, ${data.user.fullName?.split(' ')[0] || 'there'}!`);
      navigate(data.user.role === 'admin' ? '/dashboard' : '/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid credentials');
    } finally { setLoading(false); }
  };

  const BIZ_ICONS = { salon: '💇', medical: '🏥', fitness: '💪', spa: '🧘', consulting: '💼' };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📅</div>
          <h1>Welcome<br />Back</h1>
          <p>Sign in to manage your appointments, staff, and bookings all in one place.</p>
          <div className="auth-hero-features">
            {['Real-time availability', 'Stripe-powered payments', 'Email confirmations', 'Role-based dashboards'].map(f => (
              <div className="auth-hero-feature" key={f}>
                <div className="check">✓</div>{f}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="auth-form-header">
            <div style={{ marginBottom: '0.75rem' }}>
              <Link to="/" style={{ fontSize: '0.85rem', color: 'var(--text2)', textDecoration: 'none' }}>← Back to home</Link>
            </div>
            <h2>{step === 1 ? 'Select Your Business' : 'Sign In'}</h2>
            <p>{step === 1 ? 'Choose the business you want to sign into.' : `Signing into ${selectedBiz?.name}`}</p>
          </div>

          {step === 1 ? (
            <div>
              <div className="form-group">
                <label className="form-label">Search Business</label>
                <div className="input-icon-wrap">
                  <span className="input-icon">🔍</span>
                  <input
                    className="form-input"
                    placeholder="Search by name or slug…"
                    value={slugInput}
                    onChange={e => setSlugInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && searchBusiness()}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: 320, overflowY: 'auto' }}>
                {tenants.map(t => (
                  <div
                    key={t.slug}
                    onClick={() => selectBiz(t)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '1rem',
                      padding: '0.9rem 1rem', border: '1.5px solid var(--border)',
                      borderRadius: 'var(--radius)', cursor: 'pointer', transition: 'all .15s',
                      background: 'var(--card)',
                    }}
                    onMouseOver={e => e.currentTarget.style.borderColor = 'var(--brand)'}
                    onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border)'}
                  >
                    <div style={{ fontSize: '1.75rem' }}>{BIZ_ICONS[t.business_type] || '🏢'}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700 }}>{t.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text2)' }}>{t.description}</div>
                    </div>
                    <span className={`badge badge-${t.business_type}`}>{t.business_type}</span>
                  </div>
                ))}
              </div>
              <div className="auth-switch mt-3">
                Don't have an account? <Link to="/register">Register here</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submit}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.75rem',
                padding: '0.85rem 1rem', background: 'var(--brand-bg)',
                borderRadius: 'var(--radius)', marginBottom: '1.5rem', border: '1px solid rgba(124,58,237,.2)',
              }}>
                <span style={{ fontSize: '1.5rem' }}>{BIZ_ICONS[selectedBiz?.business_type]}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{selectedBiz?.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text2)' }}>{selectedBiz?.slug}</div>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setStep(1)}>
                  Change
                </button>
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <div className="input-icon-wrap">
                  <span className="input-icon">✉️</span>
                  <input className="form-input" type="email" placeholder="you@email.com" value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <div className="input-icon-wrap">
                  <span className="input-icon">🔒</span>
                  <input className="form-input" type="password" placeholder="••••••••" value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
                </div>
              </div>
              <button className="btn btn-primary btn-lg btn-full mt-2" disabled={loading}>
                {loading ? <><span className="spinner" />Signing in…</> : 'Sign In →'}
              </button>

              <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'var(--bg2)', borderRadius: 'var(--radius)', fontSize: '0.82rem' }}>
                <div style={{ fontWeight: 700, marginBottom: '0.4rem' }}>🧪 Demo Credentials</div>
                <div>Admin: <code>admin@glamour.com</code> / <code>admin123</code></div>
                <div>Customer: <code>customer@example.com</code> / <code>customer123</code></div>
              </div>

              <div className="auth-switch mt-2">
                New here? <Link to="/register">Create an account</Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
