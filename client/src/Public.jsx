import { useState } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { api, useLoad } from './api';

const TYPES = ['General physician', 'Dermatologist', 'Gynecologist', 'Pediatrician', 'Neurologist', 'Gastroenterologist'];
const Face = ({ d }) => d.image ? <img className="face" src={d.image} alt="" /> : <span className="face">{d.name.replace('Dr. ', '')[0]}</span>;
const Chips = () => <div className="chips">{TYPES.map(t => <Link key={t} to={`/doctors?type=${t}`}>{t}</Link>)}</div>;

export const Home = () => <>
  <section className="hero">
    <h1>See the right doctor, at a time that suits you</h1>
    <p>Pick a speciality, choose an open slot and your visit is booked.</p>
    <Link to="/doctors" className="btn">Find a doctor</Link>
  </section>
  <h2>Browse by speciality</h2><Chips />
</>;

export function Doctors() {
  const { data, error } = useLoad('/doctors');
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const type = params.get('type');
  const list = data?.filter(d => (!type || d.speciality === type) && d.name.toLowerCase().includes(q.toLowerCase()));
  return <>
    <h1>{type || 'All doctors'}</h1>
    <input placeholder="Search by name" value={q} onChange={e => setQ(e.target.value)} />
    <Chips />{type && <Link to="/doctors">Show all</Link>}
    <p className="error">{error}</p>
    {!list ? !error && <p>Loading doctors…</p> : !list.length && <p>No doctors match. Try another speciality.</p>}
    <div className="grid">{list?.map(d => <Link className="card" key={d._id} to={`/doctors/${d._id}`}>
      <Face d={d} /><h3>{d.name}</h3><p>{d.speciality}</p>
      <p className={d.available ? 'ok' : 'error'}>{d.available ? 'Available' : 'Not available'}</p>
    </Link>)}</div>
  </>;
}

const day = n => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export function Book({ user }) {
  const { id } = useParams(), go = useNavigate();
  const { data } = useLoad('/doctors');
  const [date, setDate] = useState(day(1));
  const slots = useLoad(`/doctors/${id}/slots?date=${date}`);
  const [msg, setMsg] = useState('');
  const d = data?.find(x => x._id === id);
  if (!d) return <p>{data ? 'Doctor not found.' : 'Loading…'}</p>;
  const book = async time => {
    if (!user) return go('/login');
    if (user.role !== 'patient') return setMsg('Log in as a patient to book.');
    if (!confirm(`Book ${d.name} on ${date} at ${time}?`)) return;
    try { await api('/appointments', 'POST', { doctor: id, date, time }); go('/appointments'); }
    catch (e) { setMsg(e.message); slots.reload(); }
  };
  return <>
    <div className="card"><Face d={d} /><h1>{d.name}</h1>
      <p>{d.degree}, {d.speciality}, {d.experience} years</p><p>{d.about}</p><h3>Fee ₹{d.fee}</h3></div>
    <h2>Choose a slot</h2>
    <input type="date" min={day(0)} max={day(30)} value={date} onChange={e => setDate(e.target.value)} />
    <p className="error">{msg || slots.error}</p>
    <div className="chips">{d.available && slots.data?.map(t => <button key={t} onClick={() => book(t)}>{t}</button>)}</div>
    {(!d.available || slots.data?.length === 0) && <p>No open slots. Try another date or doctor.</p>}
  </>;
}

export function Login({ onLogin }) {
  const [isNew, setNew] = useState(false), [role, setRole] = useState('patient'), [error, setError] = useState('');
  const submit = async e => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    try { onLogin(await api(isNew ? '/register' : '/login', 'POST', { ...body, role })); }
    catch (err) { setError(err.message); }
  };
  return <form className="card" onSubmit={submit}>
    <h1>{isNew ? 'Create account' : 'Log in'}</h1>
    {!isNew && <select value={role} onChange={e => setRole(e.target.value)}><option value="patient">Patient</option><option value="doctor">Doctor</option><option value="admin">Admin</option></select>}
    {isNew && <input name="name" placeholder="Full name" required />}
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" placeholder="Password" minLength={isNew ? 8 : 1} required />
    <p className="error">{error}</p>
    <button className="btn">{isNew ? 'Create account' : 'Log in'}</button>
    <button type="button" onClick={() => { setNew(!isNew); setRole('patient'); }}>{isNew ? 'I have an account' : 'New patient? Register'}</button>
  </form>;
}

export const About = () => <>
  <h1>About DocEase</h1><p>DocEase helps patients book doctor visits online and helps clinics manage their day.</p>
  <h2>Contact</h2><p>Email support@docease.com</p>
</>;
