import { useState } from 'react';
import { api, useLoad } from './api';

export function Appointments({ role }) {
  const { data, error, reload } = useLoad('/appointments');
  const [msg, setMsg] = useState('');
  const act = async (id, action) => {
    if (!confirm(action === 'pay' ? 'Demo payment: no money is charged. Continue?' : `Mark as ${action}?`)) return;
    try { await api(`/appointments/${id}`, 'PATCH', { action }); setMsg(''); } catch (e) { setMsg(e.message); }
    reload();
  };
  const earned = data?.filter(a => a.status === 'completed' || (a.paid && a.status !== 'cancelled')).reduce((s, a) => s + a.fee, 0);
  return <>
    <h1>Appointments</h1>
    {role === 'doctor' && <h3>Earnings ₹{earned || 0}</h3>}
    <p className="error">{error || msg}</p>
    {data?.length === 0 && <p>No appointments yet.</p>}
    {data?.map(a => <div className="row" key={a._id}>
      <time>{a.date}<br />{a.time}</time>
      <div><b>{role === 'patient' ? a.doctor?.name : a.user?.name}</b>
        <div>{role === 'patient' ? a.doctor?.speciality : role === 'admin' ? `with ${a.doctor?.name}` : a.user?.phone}</div>
        <small>₹{a.fee}, {a.status}{a.paid && ', paid (demo)'}</small></div>
      {a.status === 'booked' && <div className="chips">
        {role === 'patient' && !a.paid && <button onClick={() => act(a._id, 'pay')}>Pay online</button>}
        {role === 'doctor' && <button onClick={() => act(a._id, 'complete')}>Complete</button>}
        <button onClick={() => act(a._id, 'cancel')}>Cancel</button>
      </div>}
    </div>)}
  </>;
}

export function Profile({ role }) {
  const { data, error } = useLoad('/me');
  const [msg, setMsg] = useState('');
  if (!data) return <p>{error || 'Loading…'}</p>;
  const fields = role === 'doctor' ? ['fee', 'about'] : ['name', 'phone', 'age', 'gender'];
  const save = async e => {
    e.preventDefault();
    const form = new FormData(e.target), body = Object.fromEntries(form);
    if (role === 'doctor') body.available = form.has('available');
    try { await api('/me', 'PUT', body); setMsg('Profile saved'); } catch (err) { setMsg(err.message); }
  };
  return <form className="card" onSubmit={save}>
    <h1>Profile</h1><p>{data.email}</p>
    {fields.map(f => <label key={f}>{f[0].toUpperCase() + f.slice(1)}<input name={f} type={['fee', 'age'].includes(f) ? 'number' : 'text'} min="0" defaultValue={data[f]} /></label>)}
    {role === 'doctor' && <label><input type="checkbox" name="available" defaultChecked={data.available} /> Taking appointments</label>}
    <p>{msg}</p><button className="btn">Save profile</button>
  </form>;
}

export function Admin() {
  const stats = useLoad('/admin/stats'), docs = useLoad('/doctors');
  const [msg, setMsg] = useState('');
  const add = async e => {
    e.preventDefault();
    const form = e.target;
    try { await api('/admin/doctors', 'POST', Object.fromEntries(new FormData(form))); form.reset(); setMsg('Doctor added'); docs.reload(); stats.reload(); }
    catch (err) { setMsg(err.message); }
  };
  const toggle = async d => {
    try { await api(`/admin/doctors/${d._id}`, 'PATCH', { available: !d.available }); docs.reload(); }
    catch (err) { setMsg(err.message); }
  };
  return <>
    <h1>Dashboard</h1>
    <div className="chips">{Object.entries(stats.data || {}).map(([k, v]) => <h3 key={k}>{v} {k}</h3>)}</div>
    <form className="card" onSubmit={add}>
      <h2>Add doctor</h2>
      {['name', 'email', 'password', 'speciality', 'degree', 'experience', 'fee', 'image', 'about'].map(f =>
        <input key={f} name={f} placeholder={f === 'image' ? 'Photo URL (optional)' : f} type={f === 'password' || f === 'email' ? f : ['fee', 'experience'].includes(f) ? 'number' : 'text'} required={!['image', 'about', 'degree', 'experience'].includes(f)} />)}
      <p>{msg || stats.error}</p><button className="btn">Add doctor</button>
    </form>
    {docs.data?.map(d => <div className="row" key={d._id}><b>{d.name}</b><span>{d.speciality}</span>
      <label><input type="checkbox" checked={d.available} onChange={() => toggle(d)} /> Available</label></div>)}
  </>;
}
