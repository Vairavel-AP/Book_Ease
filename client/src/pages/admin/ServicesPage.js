import { useEffect, useState } from 'react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const EMPTY = { name: '', description: '', durationMins: 60, price: 0, category: '' };

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [form, setForm]         = useState(EMPTY);
  const [editing, setEditing]   = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading]   = useState(false);

  const load = () => api.get('/services').then(r => setServices(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const openCreate = () => { setForm(EMPTY); setEditing(null); setShowModal(true); };
  const openEdit   = s => { setForm({ name: s.name, description: s.description || '', durationMins: s.duration_mins, price: s.price, category: s.category || '' }); setEditing(s.id); setShowModal(true); };

  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      if (editing) { await api.put(`/services/${editing}`, { ...form, isActive: true }); toast.success('Service updated'); }
      else          { await api.post('/services', form); toast.success('Service created'); }
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setLoading(false); }
  };

  const del = async id => {
    if (!window.confirm('Delete this service?')) return;
    await api.delete(`/services/${id}`); toast.success('Deleted'); load();
  };

  // Group by category
  const grouped = services.reduce((acc, s) => {
    const cat = s.category || 'General';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(s); return acc;
  }, {});

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Services</h1>
            <p className="page-subtitle">{services.length} active services</p>
          </div>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Service</button>
        </div>

        {services.length === 0 ? (
          <div className="empty-state card card-body">
            <div className="empty-icon">🛠️</div>
            <h3>No services yet</h3>
            <p>Add your first service to let customers start booking.</p>
            <button className="btn btn-primary mt-2" onClick={openCreate}>+ Add Service</button>
          </div>
        ) : (
          Object.entries(grouped).map(([cat, svcs]) => (
            <div key={cat} style={{ marginBottom: '2rem' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: 'var(--text2)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '.06em' }}>
                {cat}
              </h3>
              <div className="grid-2">
                {svcs.map(s => (
                  <div key={s.id} className="card card-body" style={{ position: 'relative' }}>
                    <div className="flex justify-between items-start">
                      <div style={{ flex: 1 }}>
                        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem' }}>{s.name}</div>
                        <div className="text-sm text-muted mt-1">{s.description}</div>
                        <div className="flex gap-2 mt-2" style={{ fontSize: '0.85rem' }}>
                          <span>⏱ {s.duration_mins} min</span>
                          <span style={{ fontWeight: 800, color: 'var(--brand)', fontSize: '1.05rem' }}>₹{Number(s.price).toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button className="btn btn-outline btn-sm btn-icon" onClick={() => openEdit(s)} title="Edit">✏️</button>
                        <button className="btn btn-sm btn-icon" style={{ color: 'var(--danger)', border: '1px solid var(--danger)' }} onClick={() => del(s.id)} title="Delete">🗑</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}

        {/* Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
            <div className="modal">
              <div className="modal-header">
                <h3>{editing ? 'Edit Service' : 'New Service'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={submit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label">Service Name *</label>
                    <input className="form-input" name="name" value={form.name} onChange={handle} placeholder="e.g. Haircut & Styling" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="form-input" name="description" value={form.description} onChange={handle} rows={2} placeholder="Short description…" style={{ resize: 'vertical' }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Duration (minutes) *</label>
                      <input className="form-input" name="durationMins" type="number" value={form.durationMins} onChange={handle} min={15} step={15} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Price (₹) *</label>
                      <input className="form-input" name="price" type="number" value={form.price} onChange={handle} min={0} step={50} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <input className="form-input" name="category" value={form.category} onChange={handle} placeholder="e.g. Hair, Skin, Nails…" />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? <span className="spinner" /> : (editing ? 'Update Service' : 'Create Service')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
