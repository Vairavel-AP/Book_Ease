import { useNavigate } from 'react-router-dom';

const BIZ_TYPES = [
  { type: 'salon',      icon: '💇', label: 'Salon & Beauty',   desc: 'Hair, nails, makeup' },
  { type: 'medical',    icon: '🏥', label: 'Medical & Health',  desc: 'Clinics, doctors' },
  { type: 'fitness',    icon: '💪', label: 'Fitness & Sports',  desc: 'Gyms, trainers' },
  { type: 'spa',        icon: '🧘', label: 'Spa & Wellness',    desc: 'Massage, relaxation' },
  { type: 'consulting', icon: '💼', label: 'Consulting',        desc: 'Business, legal' },
];

export default function Landing() {
  const navigate = useNavigate();
  return (
    <div>
      {/* Hero */}
      <div style={{
        background: 'linear-gradient(135deg, #1e1b4b 0%, var(--brand-dark) 40%, var(--brand) 70%, var(--accent) 100%)',
        color: '#fff', padding: '6rem 0 5rem', textAlign: 'center', position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 60% 40%, rgba(6,182,212,.2) 0%, transparent 60%)' }} />
        <div className="container" style={{ position: 'relative' }}>
          <span style={{ background: 'rgba(255,255,255,.15)', padding: '6px 18px', borderRadius: 999, fontSize: '0.82rem', fontWeight: 600, letterSpacing: '.05em' }}>
            ✨ SMART BOOKING PLATFORM
          </span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.5rem,6vw,4rem)', fontWeight: 800, marginTop: '1.25rem', lineHeight: 1.1 }}>
            Book Any Service,<br />
            <span style={{ color: '#a5f3fc' }}>Anywhere, Anytime</span>
          </h1>
          <p style={{ maxWidth: 540, margin: '1.25rem auto 0', opacity: .85, fontSize: '1.1rem', lineHeight: 1.7 }}>
            From salons to clinics, gyms to consultants — manage appointments, staff, and payments in one place.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '2rem', flexWrap: 'wrap' }}>
            <button className="btn btn-lg" style={{ background: '#fff', color: 'var(--brand)', fontWeight: 700 }} onClick={() => navigate('/register')}>
              Start for Free →
            </button>
            <button className="btn btn-lg btn-outline" style={{ borderColor: 'rgba(255,255,255,.4)', color: '#fff' }} onClick={() => navigate('/login')}>
              Sign In
            </button>
          </div>
        </div>
      </div>

      {/* Business types */}
      <div style={{ padding: '5rem 0', background: 'var(--bg)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700 }}>
              Built for Every Business
            </h2>
            <p style={{ color: 'var(--text2)', marginTop: '.5rem', fontSize: '1.05rem' }}>
              One platform, five industries. Choose your business type and get started instantly.
            </p>
          </div>
          <div className="biz-types" style={{ gridTemplateColumns: 'repeat(5,1fr)' }}>
            {BIZ_TYPES.map(b => (
              <div key={b.type} className="biz-type-card" onClick={() => navigate('/register')}>
                <div className="biz-icon">{b.icon}</div>
                <div className="biz-name">{b.label}</div>
                <div className="biz-count">{b.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Features */}
      <div style={{ padding: '5rem 0', background: 'var(--card)', borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700 }}>Everything You Need</h2>
          </div>
          <div className="grid-3">
            {[
              { icon: '🔐', title: 'Role-based Access', desc: 'Separate dashboards for admins and customers. Full control over who sees what.' },
              { icon: '💳', title: 'Stripe Payments', desc: 'Accept payments securely at booking. Instant confirmations with email receipts.' },
              { icon: '📧', title: 'Email Notifications', desc: 'Automatic confirmation and reminder emails sent to customers.' },
              { icon: '📅', title: 'Smart Scheduling', desc: 'Real-time slot availability. No double bookings, ever.' },
              { icon: '👥', title: 'Staff Management', desc: 'Manage staff schedules, assign services, track performance.' },
              { icon: '📊', title: 'Analytics Dashboard', desc: 'Track bookings, revenue, and customer trends at a glance.' },
            ].map(f => (
              <div key={f.title} className="card card-body" style={{ padding: '1.75rem' }}>
                <div style={{ fontSize: '2rem', marginBottom: '.75rem' }}>{f.icon}</div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '.4rem' }}>{f.title}</h3>
                <p style={{ color: 'var(--text2)', fontSize: '.9rem', lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA */}
      <div style={{ padding: '5rem 0', background: 'linear-gradient(135deg, var(--brand-dark), var(--brand))', color: '#fff', textAlign: 'center' }}>
        <div className="container">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2.25rem', fontWeight: 800 }}>Ready to Get Started?</h2>
          <p style={{ opacity: .85, marginTop: '.75rem', fontSize: '1.05rem' }}>Join businesses already using BookEase.</p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '2rem' }}>
            <button className="btn btn-lg" style={{ background: '#fff', color: 'var(--brand)', fontWeight: 700 }} onClick={() => navigate('/register')}>
              Create Free Account
            </button>
            <button className="btn btn-lg btn-outline" style={{ borderColor: 'rgba(255,255,255,.4)', color: '#fff' }} onClick={() => navigate('/book/glamour-salon')}>
              Try Demo Booking
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
