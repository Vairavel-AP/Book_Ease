import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ tenantSlug: 'demo-salon', email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.tenantSlug, form.email, form.password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-box card">
        <h2>Sign In</h2>
        <p>Enter your business slug and credentials</p>
        <form onSubmit={submit}>
          <div className="form-group">
            <label>Business Slug</label>
            <input name="tenantSlug" value={form.tenantSlug} onChange={handle} placeholder="demo-salon" required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input name="email" type="email" value={form.email} onChange={handle} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input name="password" type="password" value={form.password} onChange={handle} required />
          </div>
          <button className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
        <div className="auth-switch mt-2">
          <b>Demo:</b> admin@demosalon.com / admin123 &nbsp;|&nbsp; customer@example.com / customer123
        </div>
        <div className="auth-switch">
          No account? <Link to="/register">Register</Link>
        </div>
      </div>
    </div>
  );
}
