import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const BIZ_TYPES = [
  { type: 'salon',      icon: '💇', label: 'Salon & Beauty' },
  { type: 'medical',    icon: '🏥', label: 'Medical' },
  { type: 'fitness',    icon: '💪', label: 'Fitness' },
  { type: 'spa',        icon: '🧘', label: 'Spa & Wellness' },
  { type: 'consulting', icon: '💼', label: 'Consulting' },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [step, setStep]       = useState(1); // 1=role 2=business 3=details
  const [role, setRole]       = useState('');
  const [businesses, setBusinesses] = useState([]);
  const [selectedBiz, setSelectedBiz] = useState(null);
  const [bizTypeFilter, setBizTypeFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ tenantSlug: '', email: '', password: '', fullName: '', phone: '' });

  useEffect(() => {
    api.get('/auth/tenants').then(r => setBusinesses(r.data)).catch(() => {});
  }, []);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const filteredBiz = bizTypeFilter
    ? businesses.filter(b => b.business_type === bizTypeFilter)
    : businesses;

  const submit = async e => {
    e.preventDefault();
    if (!selectedBiz) return toast.error('Please select a business');
    setLoading(true);
    try {
      await register({ ...form, tenantSlug: selectedBiz.slug, role });
      toast.success('Account created! Welcome aboard 🎉');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally { setLoading(false); }
  };

  const BIZ_ICONS = { salon: '💇', medical: '🏥', fitness: '💪', spa: '🧘', consulting: '💼' };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🚀</div>
          <h1>Create Your<br />Account</h1>
          <p>Join BookEase and streamline your appointment workflow in minutes.</p>
          <div className="auth-hero-features">
            {['Choose your business type','Set your role (Admin or Customer)','Start booking instantly','Payments handled securely'].map(f => (
              <div className="auth-hero-feature" key={f}><div className="check">✓</div>{f}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-form-wrap">
          <div style={{ marginBottom: '0.75rem' }}>
            <Link to="/" style={{ fontSize: '0.85rem', color: 'var(--text2)', textDecoration: 'none' }}>← Back to home</Link>
          </div>

          {/* Step indicator */}
          <div className="steps-bar" style={{ marginBottom: '2rem' }}>
            {['Role', 'Business', 'Details'].map((s, i) => (
              <div className="step-item" key={s}>
                <div className={`step-circle ${step === i+1 ? 'active' : step > i+1 ? 'done' : ''}`}>
                  {step > i+1 ? '✓' : i+1}
                </div>
                <span className={`step-label ${step === i+1 ? 'active' : step > i+1 ? 'done' : ''}`}>{s}</span>
                {i < 2 && <div className={`step-line ${step > i+1 ? 'done' : ''}`} />}
              </div>
            ))}
          </div>

          {/* Step 1: Choose Role */}
          {step === 1 && (
            <div>
              <div className="auth-form-header">
                <h2>Who are you?</h2>
                <p>Select your role to get the right experience.</p>
              </div>
              <div className="role-cards">
                <div className={`role-card ${role === 'admin' ? 'selected' : ''}`} onClick={() => setRole('admin')}>
                  <div className="role-icon">👔</div>
                  <div className="role-name">Business Admin</div>
                  <div className="role-desc">Manage staff, services & bookings</div>
                </div>
                <div className={`role-card ${role === 'customer' ? 'selected' : ''}`} onClick={() => setRole('customer')}>
                  <div className="role-icon">👤</div>
                  <div className="role-name">Customer</div>
                  <div className="role-desc">Book appointments & track history</div>
                </div>
              </div>
              <button className="btn btn-primary btn-lg btn-full" disabled={!role} onClick={() => setStep(2)}>
                Continue →
              </button>
              <div className="auth-switch mt-2">Already have an account? <Link to="/login">Sign in</Link></div>
            </div>
          )}

          {/* Step 2: Choose Business */}
          {step === 2 && (
            <div>
              <div className="auth-form-header">
                <h2>Select Business Type</h2>
                <p>Filter by category, then choose your business.</p>
              </div>

              {/* Business type filter pills */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
                <button
                  className={`btn btn-sm ${bizTypeFilter === '' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setBizTypeFilter('')}>All</button>
                {BIZ_TYPES.map(b => (
                  <button
                    key={b.type}
                    className={`btn btn-sm ${bizTypeFilter === b.type ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setBizTypeFilter(b.type)}
                  >{b.icon} {b.label}</button>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: 280, overflowY: 'auto' }}>
                {filteredBiz.map(b => (
                  <div
                    key={b.slug}
                    onClick={() => setSelectedBiz(b)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.9rem',
                      padding: '0.85rem 1rem', border: `2px solid ${selectedBiz?.slug === b.slug ? 'var(--brand)' : 'var(--border)'}`,
                      background: selectedBiz?.slug === b.slug ? 'var(--brand-bg)' : 'var(--card)',
                      borderRadius: 'var(--radius)', cursor: 'pointer', transition: 'all .15s',
                    }}
                  >
                    <span style={{ fontSize: '1.6rem' }}>{BIZ_ICONS[b.business_type]}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{b.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text2)' }}>{b.description}</div>
                    </div>
                    {selectedBiz?.slug === b.slug && <span style={{ color: 'var(--brand)', fontSize: '1.1rem' }}>✓</span>}
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem' }}>
                <button className="btn btn-outline btn-lg flex-1" onClick={() => setStep(1)}>← Back</button>
                <button className="btn btn-primary btn-lg flex-1" disabled={!selectedBiz} onClick={() => setStep(3)}>
                  Continue →
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Account Details */}
          {step === 3 && (
            <form onSubmit={submit}>
              <div className="auth-form-header">
                <h2>Account Details</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.5rem' }}>
                  <span style={{ fontSize: '1.2rem' }}>{BIZ_ICONS[selectedBiz?.business_type]}</span>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{selectedBiz?.name}</span>
                  <span className={`badge badge-${role}`} style={{ background: role === 'admin' ? '#ede9fe' : '#e0f2fe', color: role === 'admin' ? '#5b21b6' : '#0369a1' }}>
                    {role === 'admin' ? '👔 Admin' : '👤 Customer'}
                  </span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep(1)}>Change</button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" name="fullName" placeholder="John Doe" value={form.fullName} onChange={handle} required />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-input" name="email" type="email" placeholder="you@email.com" value={form.email} onChange={handle} required />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" name="phone" type="tel" placeholder="+91 98765 43210" value={form.phone} onChange={handle} />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-input" name="password" type="password" placeholder="Min. 6 characters" value={form.password} onChange={handle} minLength={6} required />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-outline btn-lg flex-1" onClick={() => setStep(2)}>← Back</button>
                <button type="submit" className="btn btn-primary btn-lg flex-1" disabled={loading}>
                  {loading ? <><span className="spinner" />Creating…</> : 'Create Account 🎉'}
                </button>
              </div>
              <div className="auth-switch mt-2">Already registered? <Link to="/login">Sign in</Link></div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
