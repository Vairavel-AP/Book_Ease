import { useEffect, useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

const EMPTY = { name: '', durationMins: 60, price: 0 };

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const load = () => api.get('/services').then(r => setServices(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/services/${editing}`, { ...form, isActive: true });
        toast.success('Service updated');
      } else {
        await api.post('/services', form);
        toast.success('Service created');
      }
      setForm(EMPTY); setEditing(null); setShowForm(false); load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const startEdit = s => {
    setForm({ name: s.name, durationMins: s.duration_mins, price: s.price });
    setEditing(s.id); setShowForm(true);
  };

  const del = async id => {
    if (!window.confirm('Delete this service?')) return;
    await api.delete(`/services/${id}`);
    toast.success('Deleted'); load();
  };

  return (
    <div>
      <div className="page-header">
        <h1>Services</h1>
        <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditing(null); setForm(EMPTY); }}>
          {showForm ? 'Cancel' : '+ Add Service'}
        </button>
      </div>

      {showForm && (
        <div className="card mb-2" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>{editing ? 'Edit Service' : 'New Service'}</h3>
          <form onSubmit={submit}>
            <div className="form-group">
              <label>Service Name</label>
              <input name="name" value={form.name} onChange={handle} required />
            </div>
            <div className="form-group">
              <label>Duration (minutes)</label>
              <input name="durationMins" type="number" value={form.durationMins} onChange={handle} min={15} required />
            </div>
            <div className="form-group">
              <label>Price (₹)</label>
              <input name="price" type="number" value={form.price} onChange={handle} min={0} step="0.01" />
            </div>
            <button className="btn btn-primary">{editing ? 'Update' : 'Create'}</button>
          </form>
        </div>
      )}

      <div className="card">
        {services.length === 0 ? (
          <p className="text-muted text-center" style={{ padding: '2rem' }}>No services yet. Add one above.</p>
        ) : (
          <table>
            <thead><tr><th>Name</th><th>Duration</th><th>Price</th><th>Actions</th></tr></thead>
            <tbody>
              {services.map(s => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.duration_mins} min</td>
                  <td>₹{Number(s.price).toFixed(2)}</td>
                  <td>
                    <div className="flex gap-1">
                      <button className="btn btn-sm btn-outline" onClick={() => startEdit(s)}>Edit</button>
                      <button className="btn btn-sm btn-danger" onClick={() => del(s.id)}>Delete</button>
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
