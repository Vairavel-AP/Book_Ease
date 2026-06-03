import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import api from '../api/axios';
import toast from 'react-hot-toast';

const CARD_STYLE = {
  style: {
    base: {
      fontSize: '16px',
      fontFamily: '"DM Sans", sans-serif',
      color: '#0f172a',
      '::placeholder': { color: '#94a3b8' },
    },
    invalid: { color: '#ef4444' },
  },
};

export default function PaymentPage() {
  const { bookingId } = useParams();
  const navigate      = useNavigate();
  const stripe        = useStripe();
  const elements      = useElements();

  const [booking,      setBooking]      = useState(null);
  const [clientSecret, setClientSecret] = useState('');
  const [loading,      setLoading]      = useState(true);
  const [paying,       setPaying]       = useState(false);
  const [cardError,    setCardError]    = useState('');
  const [success,      setSuccess]      = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const bRes = await api.get(`/bookings/${bookingId}`);
        setBooking(bRes.data);
        if (bRes.data.payment_status === 'paid') {
          toast.success('Already paid!');
          navigate('/bookings');
          return;
        }
        const pRes = await api.post('/payments/create-intent', { bookingId });
        setClientSecret(pRes.data.clientSecret);
      } catch (err) {
        toast.error(err.response?.data?.error || 'Failed to load payment');
        navigate('/bookings');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [bookingId, navigate]);

  const handlePay = async (e) => {
    e.preventDefault();
    if (!stripe || !elements || !clientSecret) return;
    setPaying(true);
    setCardError('');

    const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
      payment_method: { card: elements.getElement(CardElement) },
    });

    if (error) {
      setCardError(error.message);
      setPaying(false);
      return;
    }

    if (paymentIntent.status === 'succeeded') {
      try {
        await api.post('/payments/confirm', { paymentIntentId: paymentIntent.id });
        setSuccess(true);
        toast.success('Payment successful! Booking confirmed 🎉');
        setTimeout(() => navigate('/bookings'), 2500);
      } catch {
        toast.error('Payment confirmed but booking update failed. Contact support.');
      }
    }
    setPaying(false);
  };

  if (loading) return (
    <div style={{ minHeight:'70vh', display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:'1rem' }}>
      <div className="spinner spinner-brand" style={{ width:40, height:40, borderWidth:3 }} />
      <p className="text-muted">Setting up secure payment…</p>
    </div>
  );

  if (success) return (
    <div style={{ minHeight:'70vh', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ textAlign:'center', maxWidth:400 }}>
        <div style={{ fontSize:'5rem', marginBottom:'1rem' }}>🎉</div>
        <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.75rem', fontWeight:800, color:'var(--success)' }}>Payment Successful!</h2>
        <p style={{ color:'var(--text2)', marginTop:'0.75rem' }}>Your booking is confirmed. Check your email for details.</p>
        <p className="text-muted text-sm mt-2">Redirecting to your bookings…</p>
      </div>
    </div>
  );

  return (
    <div className="page">
      <div className="container-sm">
        <div style={{ marginBottom:'1.5rem' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>← Back</button>
        </div>

        <h1 className="page-title" style={{ marginBottom:'0.4rem' }}>Complete Payment</h1>
        <p className="text-muted" style={{ marginBottom:'2rem' }}>Secure checkout powered by Stripe</p>

        {/* Booking summary card */}
        {booking && (
          <div className="card card-body" style={{ marginBottom:'1.5rem', borderLeft:'4px solid var(--brand)' }}>
            <h3 style={{ fontFamily:'var(--font-display)', fontWeight:700, marginBottom:'1rem', fontSize:'1rem' }}>
              📋 Booking Summary
            </h3>
            <table style={{ width:'100%', fontSize:'0.9rem' }}>
              <tbody>
                {[
                  ['Service',  booking.service_name],
                  ['With',     booking.staff_name],
                  ['Date',     new Date(booking.starts_at).toLocaleDateString('en-IN',{ weekday:'short', day:'numeric', month:'long', year:'numeric' })],
                  ['Time',     new Date(booking.starts_at).toLocaleTimeString('en-IN',{ hour:'2-digit', minute:'2-digit' })],
                  ['Duration', `${booking.duration_mins} minutes`],
                ].map(([k,v]) => (
                  <tr key={k}>
                    <td style={{ padding:'0.5rem 0', color:'var(--text2)', width:'35%', borderBottom:'1px solid var(--border)' }}>{k}</td>
                    <td style={{ padding:'0.5rem 0', fontWeight:600, borderBottom:'1px solid var(--border)' }}>{v}</td>
                  </tr>
                ))}
                <tr>
                  <td style={{ padding:'0.85rem 0', fontWeight:700, fontSize:'1rem' }}>Total</td>
                  <td style={{ padding:'0.85rem 0', fontWeight:800, fontSize:'1.6rem', color:'var(--brand)', fontFamily:'var(--font-display)' }}>
                    ₹{Number(booking.price).toLocaleString('en-IN')}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Stripe payment form */}
        <div className="payment-box">
          <div className="payment-box-header">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <h3>🔒 Card Details</h3>
              <div style={{ display:'flex', gap:'0.6rem', fontSize:'0.8rem', opacity:.85, fontWeight:600 }}>
                <span>VISA</span><span>MC</span><span>AMEX</span>
              </div>
            </div>
            <p style={{ opacity:.8, fontSize:'0.82rem', marginTop:'0.25rem' }}>
              256-bit SSL encryption · PCI DSS Compliant
            </p>
          </div>

          <form onSubmit={handlePay} className="payment-box-body">
            <div className="form-group">
              <label className="form-label">Card Information</label>
              <div style={{
                padding:'0.75rem 1rem',
                border:'1.5px solid var(--border)',
                borderRadius:'var(--radius-sm)',
                background:'var(--card)',
              }}>
                <CardElement options={CARD_STYLE} onChange={e => setCardError(e.error?.message||'')} />
              </div>
              {cardError && <div className="form-error">{cardError}</div>}
              <div className="form-hint">
                Test card: <strong>4242 4242 4242 4242</strong> · Any future date · Any 3-digit CVC
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-full"
              disabled={!stripe || paying || !clientSecret}
              style={{ marginTop:'0.5rem' }}
            >
              {paying
                ? <><span className="spinner" /> Processing Payment…</>
                : <>🔒 Pay ₹{booking ? Number(booking.price).toLocaleString('en-IN') : '...'} Now</>
              }
            </button>

            <div style={{ display:'flex', gap:'1.5rem', justifyContent:'center', marginTop:'1rem', fontSize:'0.78rem', color:'var(--text3)' }}>
              <span>🔒 SSL Encrypted</span>
              <span>💳 Powered by Stripe</span>
              <span>↩️ Easy Refunds</span>
            </div>
          </form>
        </div>

        <p className="text-center text-xs text-muted" style={{ marginTop:'1rem' }}>
          Booking ref:{' '}
          <code style={{ background:'var(--bg2)', padding:'2px 8px', borderRadius:4, fontSize:'0.82rem' }}>
            #{bookingId?.slice(0,8).toUpperCase()}
          </code>
        </p>
      </div>
    </div>
  );
}
