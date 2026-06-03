import { useEffect, useState } from 'react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const EMPTY = { fullName: '', email: '', phone: '', title: '', bio: '', serviceIds: [] };

export default function StaffPage() {
  const [staff, setStaff]       = useState([]);
  const [services, setServices] = useState([]);
  const [form, setForm]         = useState(EMPTY);
  const [editing, setEditing]   = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading]   = useState(false);

  const load = () => {
    api.get('/staff').then(r => setStaff(r.data)).catch(() => {});
    api.get('/services').then(r => setServices(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const toggleSvc = id => setForm(f => ({
    ...f, serviceIds: f.serviceIds.includes(id) ? f.serviceIds.filter(s => s !== id) : [...f.serviceIds, id],
  }));

  const openCreate = () => { setForm(EMPTY); setEditing(null); setShowModal(true); };
  const openEdit   = s => {
    setForm({ fullName: s.full_name, email: s.email || '', phone: s.phone || '', title: s.title || '', bio: s.bio || '', serviceIds: s.service_ids || [] });
    setEditing(s.id); setShowModal(true);
  };

  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      if (editing) { await api.put(`/staff/${editing}`, form); toast.success('Staff updated'); }
      else          { await api.post('/staff', form); toast.success('Staff added'); }
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setLoading(false); }
  };

  const del = async id => {
    if (!window.confirm('Remove this staff member?')) return;
    await api.delete(`/staff/${id}`); toast.success('Removed'); load();
  };

  const initials = name => name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Staff</h1>
            <p className="page-subtitle">{staff.length} active staff members</p>
          </div>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Staff</button>
        </div>

        {staff.length === 0 ? (
          <div className="empty-state card card-body">
            <div className="empty-icon">👥</div>
            <h3>No staff yet</h3>
            <p>Add staff members and assign them services.</p>
            <button className="btn btn-primary mt-2" onClick={openCreate}>+ Add Staff</button>
          </div>
        ) : (
          <div className="grid-2">
            {staff.map(s => (
              <div key={s.id} className="card card-body">
                <div className="flex gap-2 items-start">
                  <div style={{
                    width: 52, height: 52, borderRadius: 14, flexShrink: 0,
                    background: 'linear-gradient(135deg, var(--brand), var(--accent))',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontWeight: 800, fontSize: '1.1rem', fontFamily: 'var(--font-display)',
                  }}>
                    {initials(s.full_name)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem' }}>{s.full_name}</div>
                    <div className="text-sm" style={{ color: 'var(--brand)', fontWeight: 500 }}>{s.title}</div>
                    {s.email && <div className="text-xs text-muted mt-1">✉ {s.email}</div>}
                    {s.phone && <div className="text-xs text-muted">📞 {s.phone}</div>}
                    {s.bio && <div className="text-xs text-muted mt-1" style={{ lineHeight: 1.5 }}>{s.bio}</div>}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.75rem' }}>
                      {(s.service_ids || []).map(sid => {
                        const svc = services.find(sv => sv.id === sid);
                        return svc ? (
                          <span key={sid} style={{ background: 'var(--brand-bg)', color: 'var(--brand)', fontSize: '0.75rem', padding: '2px 8px', borderRadius: 999, fontWeight: 600 }}>
                            {svc.name}
                          </span>
                        ) : null;
                      })}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <button className="btn btn-outline btn-sm btn-icon" onClick={() => openEdit(s)} title="Edit">✏️</button>
                    <button className="btn btn-sm btn-icon" style={{ color: 'var(--danger)', border: '1px solid var(--danger)' }} onClick={() => del(s.id)} title="Remove">🗑</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
            <div className="modal">
              <div className="modal-header">
                <h3>{editing ? 'Edit Staff Member' : 'New Staff Member'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={submit}>
                <div className="modal-body">
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label">Full Name *</label>
                      <input className="form-input" name="fullName" value={form.fullName} onChange={handle} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Job Title</label>
                      <input className="form-input" name="title" value={form.title} onChange={handle} placeholder="e.g. Senior Stylist" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input className="form-input" name="email" type="email" value={form.email} onChange={handle} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" name="phone" value={form.phone} onChange={handle} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bio</label>
                    <textarea className="form-input" name="bio" value={form.bio} onChange={handle} rows={2} placeholder="Short bio…" style={{ resize: 'vertical' }} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assigned Services</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.4rem' }}>
                      {services.map(s => (
                        <label key={s.id} style={{
                          display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer',
                          padding: '0.35rem 0.75rem', borderRadius: 999,
                          border: `1.5px solid ${form.serviceIds.includes(s.id) ? 'var(--brand)' : 'var(--border)'}`,
                          background: form.serviceIds.includes(s.id) ? 'var(--brand-bg)' : 'var(--card)',
                          fontSize: '0.82rem', fontWeight: 500, transition: 'all .15s',
                        }}>
                          <input type="checkbox" style={{ display: 'none' }} checked={form.serviceIds.includes(s.id)} onChange={() => toggleSvc(s.id)} />
                          {form.serviceIds.includes(s.id) ? '✓ ' : ''}{s.name}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? <span className="spinner" /> : (editing ? 'Update' : 'Add Staff')}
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
