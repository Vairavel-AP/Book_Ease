import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function PublicBooking() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tenant, setTenant] = useState(null);
  const [services, setServices] = useState([]);
  const [selectedService, setSelectedService] = useState(null);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notes, setNotes] = useState('');
  const [step, setStep] = useState(1); // 1=service 2=date/slot 3=confirm
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios.get(`/api/public/${slug}/services`)
      .then(r => { setTenant(r.data.tenant); setServices(r.data.services); })
      .catch(() => toast.error('Business not found'));
  }, [slug]);

  useEffect(() => {
    if (!selectedService || !date) return;
    axios.get(`/api/public/${slug}/slots?serviceId=${selectedService.id}&date=${date}`)
      .then(r => setSlots(r.data))
      .catch(() => setSlots([]));
  }, [selectedService, date, slug]);

  const confirm = async () => {
    if (!user) { toast.error('Please log in to book'); navigate('/login'); return; }
    setLoading(true);
    try {
      await api.post('/bookings', {
        staffId: selectedSlot.staffId,
        serviceId: selectedService.id,
        startsAt: selectedSlot.startsAt,
        notes,
      });
      toast.success('🎉 Booking confirmed! Check your email.');
      navigate('/bookings');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 4 }}>{tenant?.name || 'Loading…'}</h1>
      <p className="text-muted mb-2">Book an appointment online</p>

      {/* Step indicator */}
      <div className="flex gap-1 mb-2" style={{ marginBottom: '1.5rem' }}>
        {['Service', 'Date & Time', 'Confirm'].map((s, i) => (
          <div key={s} style={{
            flex: 1, textAlign: 'center', padding: '0.5rem',
            borderRadius: 8, fontWeight: step === i+1 ? 700 : 400,
            background: step > i ? 'var(--primary)' : step === i+1 ? '#e0e7ff' : 'var(--bg)',
            color: step > i ? '#fff' : step === i+1 ? 'var(--primary)' : 'var(--muted)',
            fontSize: '0.85rem',
          }}>
            {i+1}. {s}
          </div>
        ))}
      </div>

      {/* Step 1: Choose service */}
      {step === 1 && (
        <div>
          <h3 style={{ marginBottom: '1rem' }}>Select a Service</h3>
          <div className="grid-2">
            {services.map(s => (
              <div
                key={s.id}
                className="card"
                style={{ cursor: 'pointer', border: selectedService?.id === s.id ? '2px solid var(--primary)' : '' }}
                onClick={() => setSelectedService(s)}
              >
                <div style={{ fontWeight: 600 }}>{s.name}</div>
                <div className="text-muted">{s.duration_mins} min · ₹{Number(s.price).toFixed(2)}</div>
              </div>
            ))}
          </div>
          <button className="btn btn-primary mt-3" disabled={!selectedService} onClick={() => setStep(2)}>
            Next →
          </button>
        </div>
      )}

      {/* Step 2: Choose date + slot */}
      {step === 2 && (
        <div>
          <h3 style={{ marginBottom: '1rem' }}>Pick a Date & Time</h3>
          <div className="card mb-2" style={{ marginBottom: '1rem' }}>
            <div style={{ fontWeight: 600 }}>{selectedService?.name}</div>
            <div className="text-muted">{selectedService?.duration_mins} min · ₹{Number(selectedService?.price).toFixed(2)}</div>
          </div>

          <div className="form-group">
            <label>Date</label>
            <input type="date" value={date} min={today} onChange={e => { setDate(e.target.value); setSelectedSlot(null); }} />
          </div>

          {date && (
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--muted)' }}>
                Available Slots
              </label>
              {slots.length === 0 ? (
                <p className="text-muted mt-1">No slots available for this date.</p>
              ) : (
                <div className="slots-grid">
                  {slots.map((slot, i) => (
                    <button
                      key={i}
                      className={`slot-btn ${selectedSlot === slot ? 'selected' : ''}`}
                      onClick={() => setSelectedSlot(slot)}
                    >
                      {new Date(slot.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      <br />
                      <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>{slot.staffName}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-1 mt-3">
            <button className="btn btn-outline" onClick={() => setStep(1)}>← Back</button>
            <button className="btn btn-primary" disabled={!selectedSlot} onClick={() => setStep(3)}>Next →</button>
          </div>
        </div>
      )}

      {/* Step 3: Confirm */}
      {step === 3 && (
        <div>
          <h3 style={{ marginBottom: '1rem' }}>Confirm Booking</h3>
          <div className="card mb-2" style={{ marginBottom: '1rem' }}>
            <table>
              <tbody>
                <tr><td style={{ color: 'var(--muted)', paddingRight: '2rem' }}>Service</td><td><b>{selectedService?.name}</b></td></tr>
                <tr><td style={{ color: 'var(--muted)' }}>Staff</td><td>{selectedSlot?.staffName}</td></tr>
                <tr><td style={{ color: 'var(--muted)' }}>Date</td><td>{new Date(selectedSlot?.startsAt).toLocaleDateString()}</td></tr>
                <tr><td style={{ color: 'var(--muted)' }}>Time</td><td>{new Date(selectedSlot?.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td></tr>
                <tr><td style={{ color: 'var(--muted)' }}>Duration</td><td>{selectedService?.duration_mins} min</td></tr>
                <tr><td style={{ color: 'var(--muted)' }}>Price</td><td><b>₹{Number(selectedService?.price).toFixed(2)}</b></td></tr>
              </tbody>
            </table>
          </div>

          <div className="form-group">
            <label>Notes (optional)</label>
            <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any special requests…" style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius)', border: '1px solid var(--border)', fontSize: '0.9rem' }} />
          </div>

          {!user && (
            <div style={{ background: '#fef9c3', border: '1px solid #fde047', borderRadius: 8, padding: '0.75rem', marginBottom: '1rem', fontSize: '0.9rem' }}>
              ⚠️ You need to <a href="/login" style={{ color: 'var(--primary)' }}>log in</a> to complete the booking.
            </div>
          )}

          <div className="flex gap-1">
            <button className="btn btn-outline" onClick={() => setStep(2)}>← Back</button>
            <button className="btn btn-primary" onClick={confirm} disabled={loading}>
              {loading ? 'Booking…' : '✓ Confirm Booking'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
