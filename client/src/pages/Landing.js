import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const BIZ_ICONS  = { salon:'💇', medical:'🏥', fitness:'💪' };
const BIZ_COLOR  = { salon:'#9d174d', medical:'#1e40af', fitness:'#065f46' };
const BIZ_GRAD   = {
  salon:   'linear-gradient(135deg,#9d174d,#db2777)',
  medical: 'linear-gradient(135deg,#1e40af,#3b82f6)',
  fitness: 'linear-gradient(135deg,#065f46,#10b981)',
};

export default function Landing() {
  const navigate = useNavigate();
  const [businesses, setBusinesses] = useState([]);

  useEffect(() => {
    axios.get('/api/public/businesses').then(r => setBusinesses(r.data)).catch(()=>{});
  }, []);

  return (
    <div>
      {/* Hero */}
      <div style={{background:'linear-gradient(135deg,#1e1b4b,#5b21b6,#7c3aed,#06b6d4)',color:'#fff',padding:'6rem 0 5rem',textAlign:'center',position:'relative',overflow:'hidden'}}>
        <div style={{position:'absolute',inset:0,background:'radial-gradient(ellipse at 60% 40%,rgba(6,182,212,.2),transparent 60%)'}}/>
        <div className="container" style={{position:'relative'}}>
          <div style={{display:'inline-block',background:'rgba(255,255,255,.15)',padding:'6px 20px',borderRadius:999,fontSize:'.82rem',fontWeight:700,letterSpacing:'.06em',marginBottom:'1.5rem'}}>
            ✨ SMART BOOKING PLATFORM
          </div>
          <h1 style={{fontFamily:'var(--font-display)',fontSize:'clamp(2.5rem,6vw,4rem)',fontWeight:800,lineHeight:1.1}}>
            Book Any Service,<br/><span style={{color:'#a5f3fc'}}>Anywhere, Anytime</span>
          </h1>
          <p style={{maxWidth:520,margin:'1.25rem auto 0',opacity:.85,fontSize:'1.1rem',lineHeight:1.7}}>
            From salons to clinics to gyms — book appointments, manage staff and services, all in one place.
          </p>
          <div style={{display:'flex',gap:'1rem',justifyContent:'center',marginTop:'2rem',flexWrap:'wrap'}}>
            <button className="btn btn-lg" style={{background:'#fff',color:'var(--brand)',fontWeight:700}} onClick={()=>navigate('/register')}>Start Booking →</button>
            <button className="btn btn-lg btn-outline" style={{borderColor:'rgba(255,255,255,.4)',color:'#fff'}} onClick={()=>navigate('/login')}>Sign In</button>
          </div>
        </div>
      </div>

      {/* 3 Business Cards */}
      <div style={{padding:'5rem 0',background:'var(--bg)'}}>
        <div className="container">
          <div style={{textAlign:'center',marginBottom:'3rem'}}>
            <h2 style={{fontFamily:'var(--font-display)',fontSize:'2rem',fontWeight:700}}>Choose Your Business</h2>
            <p style={{color:'var(--text2)',marginTop:'.5rem',fontSize:'1.05rem'}}>Three fully-equipped businesses, each with services, staff, and booking management.</p>
          </div>

          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))',gap:'1.5rem'}}>
            {businesses.map(b => (
              <div key={b.slug} className="card" style={{overflow:'hidden',transition:'transform .2s,box-shadow .2s'}}
                onMouseOver={e=>e.currentTarget.style.transform='translateY(-4px)'}
                onMouseOut={e=>e.currentTarget.style.transform='translateY(0)'}
              >
                {/* Colored header */}
                <div style={{background:BIZ_GRAD[b.business_type]||'var(--brand)',padding:'1.75rem',color:'#fff'}}>
                  <div style={{fontSize:'2.5rem',marginBottom:'.5rem'}}>{BIZ_ICONS[b.business_type]}</div>
                  <h3 style={{fontFamily:'var(--font-display)',fontSize:'1.3rem',fontWeight:800,margin:0}}>{b.name}</h3>
                  <p style={{opacity:.85,fontSize:'.88rem',marginTop:'.35rem'}}>{b.tagline}</p>
                </div>
                <div className="card-body">
                  <p style={{color:'var(--text2)',fontSize:'.9rem',lineHeight:1.6,marginBottom:'1rem'}}>{b.description}</p>
                  {b.phone   && <div style={{fontSize:'.85rem',color:'var(--text2)',marginBottom:'.3rem'}}>📞 {b.phone}</div>}
                  {b.address && <div style={{fontSize:'.85rem',color:'var(--text2)',marginBottom:'1rem'}}>📍 {b.address}</div>}
                  <div style={{display:'flex',gap:'.75rem',marginTop:'1rem'}}>
                    <Link to={`/book/${b.slug}`} className="btn btn-primary flex-1" style={{justifyContent:'center'}}>
                      Book Now
                    </Link>
                    <button className="btn btn-outline btn-sm" onClick={()=>navigate('/login')}>Admin Login</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Features */}
      <div style={{padding:'5rem 0',background:'var(--card)',borderTop:'1px solid var(--border)'}}>
        <div className="container">
          <div style={{textAlign:'center',marginBottom:'3rem'}}>
            <h2 style={{fontFamily:'var(--font-display)',fontSize:'2rem',fontWeight:700}}>Everything You Need</h2>
          </div>
          <div className="grid-3">
            {[
              {icon:'👔',title:'Role-based Access',    desc:'Separate Admin & Customer dashboards. Full control.'},
              {icon:'📅',title:'Smart Scheduling',     desc:'Real-time slots. No double bookings ever.'},
              {icon:'📧',title:'Email Confirmations',  desc:'Instant booking confirmation & cancellation emails.'},
              {icon:'👥',title:'Staff Management',     desc:'Manage staff profiles, assign services and schedules.'},
              {icon:'🛠️',title:'Service Management',   desc:'Add, edit, categorise and price your services.'},
              {icon:'📊',title:'Analytics Dashboard',  desc:'Track bookings, revenue and customer trends.'},
            ].map(f => (
              <div key={f.title} className="card card-body">
                <div style={{fontSize:'2rem',marginBottom:'.75rem'}}>{f.icon}</div>
                <h3 style={{fontFamily:'var(--font-display)',fontWeight:700,marginBottom:'.4rem'}}>{f.title}</h3>
                <p style={{color:'var(--text2)',fontSize:'.9rem',lineHeight:1.6}}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Demo Credentials */}
      <div style={{padding:'4rem 0',background:'var(--bg2)',borderTop:'1px solid var(--border)'}}>
        <div className="container">
          <h2 style={{fontFamily:'var(--font-display)',fontSize:'1.75rem',fontWeight:700,textAlign:'center',marginBottom:'2rem'}}>🧪 Demo Credentials</h2>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:'1rem'}}>
            {[
              { biz:'💇 Glamour Salon',    color:'#9d174d', admin:['admin@glamoursalon.com','admin123'], cust:['customer@glamoursalon.com','customer123'], slug:'glamour-salon' },
              { biz:'🏥 CityMed Clinic',   color:'#1e40af', admin:['admin@citymed.com','admin123'],       cust:['customer@citymed.com','customer123'],       slug:'citymed-clinic' },
              { biz:'💪 FitZone Gym',      color:'#065f46', admin:['admin@fitzone.com','admin123'],        cust:['customer@fitzone.com','customer123'],        slug:'fitzone-gym' },
            ].map(b => (
              <div key={b.slug} className="card card-body" style={{borderTop:`4px solid ${b.color}`}}>
                <div style={{fontFamily:'var(--font-display)',fontWeight:700,fontSize:'1rem',marginBottom:'.75rem'}}>{b.biz}</div>
                <div style={{fontSize:'.82rem',marginBottom:'.5rem'}}>
                  <div style={{color:'var(--text2)',fontWeight:600,marginBottom:'.25rem'}}>👔 Admin</div>
                  <code style={{background:'var(--bg2)',padding:'2px 6px',borderRadius:4}}>{b.admin[0]}</code><br/>
                  <code style={{background:'var(--bg2)',padding:'2px 6px',borderRadius:4,marginTop:2,display:'inline-block'}}>Password: {b.admin[1]}</code>
                </div>
                <div style={{fontSize:'.82rem',marginBottom:'.75rem'}}>
                  <div style={{color:'var(--text2)',fontWeight:600,marginBottom:'.25rem'}}>👤 Customer</div>
                  <code style={{background:'var(--bg2)',padding:'2px 6px',borderRadius:4}}>{b.cust[0]}</code><br/>
                  <code style={{background:'var(--bg2)',padding:'2px 6px',borderRadius:4,marginTop:2,display:'inline-block'}}>Password: {b.cust[1]}</code>
                </div>
                <div style={{fontSize:'.8rem',color:'var(--text3)'}}>Slug: <code>{b.slug}</code></div>
                <Link to={`/book/${b.slug}`} className="btn btn-outline btn-sm" style={{marginTop:'.75rem',display:'block',textAlign:'center'}}>Try Booking →</Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
