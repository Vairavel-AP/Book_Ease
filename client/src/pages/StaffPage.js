import { useEffect, useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

const EMPTY = { fullName: '', email: '', serviceIds: [] };

export default function StaffPage() {
  const [staff, setStaff] = useState([]);
  const [services, setServices] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const load = () => {
    api.get('/staff').then(r => setStaff(r.data)).catch(() => {});
    api.get('/services').then(r => setServices(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const toggleService = id => {
    setForm(f => ({
      ...f,
      serviceIds: f.serviceIds.includes(id)
        ? f.serviceIds.filter(s => s !== id)
        : [...f.serviceIds, id],
    }));
  };

  const submit = async e => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/staff/${editing}`, form);
        toast.success('Staff updated');
      } else {
        await api.post('/staff', form);
        toast.success('Staff added');
      }
      setForm(EMPTY); setEditing(null); setShowForm(false); load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const startEdit = s => {
    setForm({ fullName: s.full_name, email: s.email || '', serviceIds: s.service_ids || [] });
    setEditing(s.id); setShowForm(true);
  };

  const del = async id => {
    if (!window.confirm('Remove this staff member?')) return;
    await api.delete(`/staff/${id}`);
    toast.success('Removed'); load();
  };

  return (
    <div>
      <div className="page-header">
        <h1>Staff</h1>
        <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditing(null); setForm(EMPTY); }}>
          {showForm ? 'Cancel' : '+ Add Staff'}
        </button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>{editing ? 'Edit Staff' : 'New Staff Member'}</h3>
          <form onSubmit={submit}>
            <div className="form-group">
              <label>Full Name</label>
              <input name="fullName" value={form.fullName} onChange={handle} required />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input name="email" type="email" value={form.email} onChange={handle} />
            </div>
            <div className="form-group">
              <label>Services they can perform</label>
              <div className="flex" style={{ flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.4rem' }}>
                {services.map(s => (
                  <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={form.serviceIds.includes(s.id)}
                      onChange={() => toggleService(s.id)}
                    />
                    {s.name}
                  </label>
                ))}
              </div>
            </div>
            <button className="btn btn-primary">{editing ? 'Update' : 'Add Staff'}</button>
          </form>
        </div>
      )}

      <div className="card">
        {staff.length === 0 ? (
          <p className="text-muted text-center" style={{ padding: '2rem' }}>No staff yet.</p>
        ) : (
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Services</th><th>Actions</th></tr></thead>
            <tbody>
              {staff.map(s => (
                <tr key={s.id}>
                  <td>{s.full_name}</td>
                  <td>{s.email || '—'}</td>
                  <td>
                    {(s.service_ids || []).map(sid => {
                      const svc = services.find(sv => sv.id === sid);
                      return svc ? <span key={sid} className="badge" style={{ background: '#e0e7ff', color: '#3730a3', marginRight: '4px' }}>{svc.name}</span> : null;
                    })}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <button className="btn btn-sm btn-outline" onClick={() => startEdit(s)}>Edit</button>
                      <button className="btn btn-sm btn-danger" onClick={() => del(s.id)}>Remove</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
