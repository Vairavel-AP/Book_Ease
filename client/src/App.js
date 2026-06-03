import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/layout/Navbar';

// Pages
import Landing       from './pages/Landing';
import Login         from './pages/auth/Login';
import Register      from './pages/auth/Register';
import Dashboard     from './pages/Dashboard';
import BookingsPage  from './pages/BookingsPage';
import ServicesPage  from './pages/admin/ServicesPage';
import StaffPage     from './pages/admin/StaffPage';
import PublicBooking from './pages/public/PublicBooking';
import PaymentPage   from './pages/PaymentPage';

const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder');

const Guard = ({ children, adminOnly }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner spinner-brand" style={{ width: 36, height: 36, borderWidth: 3 }} />
    </div>
  );
  if (!user) return <Navigate to="/login" />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" />;
  return children;
};

const AppInner = () => (
  <>
    <Navbar />
    <Routes>
      <Route path="/"            element={<Landing />} />
      <Route path="/login"       element={<Login />} />
      <Route path="/register"    element={<Register />} />
      <Route path="/book/:slug"  element={<PublicBooking />} />
      <Route path="/pay/:bookingId" element={<Guard><PaymentPage /></Guard>} />
      <Route path="/dashboard"   element={<Guard><Dashboard /></Guard>} />
      <Route path="/bookings"    element={<Guard><BookingsPage /></Guard>} />
      <Route path="/services"    element={<Guard adminOnly><ServicesPage /></Guard>} />
      <Route path="/staff"       element={<Guard adminOnly><StaffPage /></Guard>} />
      <Route path="*"            element={<Navigate to="/" />} />
    </Routes>
  </>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Elements stripe={stripePromise}>
          <Toaster position="top-right" toastOptions={{ style: { fontFamily: 'DM Sans, sans-serif', borderRadius: 10 } }} />
          <AppInner />
        </Elements>
      </AuthProvider>
    </BrowserRouter>
  );
}
