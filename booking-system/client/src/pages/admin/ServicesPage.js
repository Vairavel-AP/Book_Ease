import { useEffect, useState } from 'react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const EMPTY = { name:'', description:'', durationMins:60, price:0, category:'' };

export default function ServicesPage() {
  const [services,  setServices]  = useState([]);
  const [form,      setForm]      = useState(EMPTY);
  const [editing,   setEditing]   = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading,   setLoading]   = useState(false);

  const load = ()=>api.get('/services').then(r=>setServices(r.data)).catch(()=>{});
  useEffect(()=>{load();},[]);

  const handle = e => setForm(f=>({...f,[e.target.name]:e.target.value}));

  const openCreate = () => { setForm(EMPTY); setEditing(null); setShowModal(true); };
  const openEdit   = s  => { setForm({name:s.name,description:s.description||'',durationMins:s.duration_mins,price:s.price,category:s.category||''}); setEditing(s.id); setShowModal(true); };

  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      if (editing) { await api.put(`/services/${editing}`,{...form,isActive:true}); toast.success('Updated!'); }
      else         { await api.post('/services',form); toast.success('Created!'); }
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error||'Failed'); }
    finally { setLoading(false); }
  };

  const del = async id => {
    if (!window.confirm('Delete this service?')) return;
    await api.delete(`/services/${id}`); toast.success('Deleted'); load();
  };

  const grouped = services.reduce((acc,s)=>{ const c=s.category||'General'; if(!acc[c])acc[c]=[]; acc[c].push(s); return acc; },{});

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

        {services.length===0 ? (
          <div className="empty-state card card-body">
            <div className="empty-icon">🛠️</div>
            <h3>No services yet</h3>
            <p>Add your first service to get started.</p>
            <button className="btn btn-primary mt-2" onClick={openCreate}>+ Add Service</button>
          </div>
        ) : (
          Object.entries(grouped).map(([cat,svcs])=>(
            <div key={cat} style={{ marginBottom:'2rem' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'.75rem', marginBottom:'.75rem' }}>
                <h3 style={{ fontFamily:'var(--font-display)', fontSize:'1rem', fontWeight:700, color:'var(--text2)', textTransform:'uppercase', letterSpacing:'.06em' }}>{cat}</h3>
                <div style={{ flex:1, height:1, background:'var(--border)' }}/>
                <span style={{ fontSize:'.8rem', color:'var(--text3)' }}>{svcs.length} service{svcs.length!==1?'s':''}</span>
              </div>
              <div className="grid-2">
                {svcs.map(s=>(
                  <div key={s.id} className="card card-body">
                    <div className="flex justify-between items-start">
                      <div style={{ flex:1 }}>
                        <div style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:'1rem' }}>{s.name}</div>
                        {s.description && <div className="text-sm text-muted mt-1" style={{ lineHeight:1.5 }}>{s.description}</div>}
                        <div className="flex gap-2 mt-2" style={{ alignItems:'center' }}>
                          <span className="text-sm text-muted">⏱ {s.duration_mins} min</span>
                          <span style={{ fontWeight:800, color:'var(--brand)', fontSize:'1.1rem', fontFamily:'var(--font-display)' }}>₹{Number(s.price).toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button className="btn btn-outline btn-sm" onClick={()=>openEdit(s)}>✏️</button>
                        <button className="btn btn-sm" style={{ color:'var(--danger)', border:'1px solid var(--danger)' }} onClick={()=>del(s.id)}>🗑</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}

        {showModal && (
          <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setShowModal(false)}>
            <div className="modal">
              <div className="modal-header">
                <h3>{editing?'Edit Service':'New Service'}</h3>
                <button className="modal-close" onClick={()=>setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={submit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label">Service Name *</label>
                    <input className="form-input" name="name" value={form.name} onChange={handle} placeholder="e.g. Haircut & Styling" required/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="form-input" name="description" value={form.description} onChange={handle} rows={2} placeholder="Short description…" style={{resize:'vertical'}}/>
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Duration (minutes) *</label>
                      <input className="form-input" name="durationMins" type="number" value={form.durationMins} onChange={handle} min={15} step={15} required/>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Price (₹) *</label>
                      <input className="form-input" name="price" type="number" value={form.price} onChange={handle} min={0} step={50} required/>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <input className="form-input" name="category" value={form.category} onChange={handle} placeholder="e.g. Hair, Skin, General…"/>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={()=>setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading?<span className="spinner"/>:(editing?'Update':'Create')}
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
