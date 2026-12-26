import { useState } from 'react';
import { Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import { session } from './api';
import { Home, Doctors, Book, Login, About } from './Public';
import { Appointments, Profile, Admin } from './Panels';

export default function App() {
  const [user, setUser] = useState(session());
  const go = useNavigate();
  const login = u => { localStorage.setItem('docease', JSON.stringify(u)); setUser(u); go(u.role === 'patient' ? '/doctors' : u.role === 'admin' ? '/admin' : '/appointments'); };
  const logout = () => { localStorage.removeItem('docease'); setUser(null); go('/'); };
  const only = (roles, el) => (user && roles.includes(user.role) ? el : <Navigate to="/login" />);
  return <>
    <nav>
      <Link to="/" className="logo">DocEase</Link>
      <Link to="/doctors">Doctors</Link>
      <Link to="/about">About and contact</Link>
      {user?.role === 'admin' && <Link to="/admin">Dashboard</Link>}
      {user && <Link to="/appointments">Appointments</Link>}
      {user && user.role !== 'admin' && <Link to="/profile">Profile</Link>}
      {user ? <button onClick={logout}>Log out</button> : <Link to="/login" className="btn">Log in</Link>}
    </nav>
    <main>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/doctors" element={<Doctors />} />
        <Route path="/doctors/:id" element={<Book user={user} />} />
        <Route path="/about" element={<About />} />
        <Route path="/login" element={<Login onLogin={login} />} />
        <Route path="/appointments" element={only(['patient', 'doctor', 'admin'], <Appointments role={user?.role} />)} />
        <Route path="/profile" element={only(['patient', 'doctor'], <Profile role={user?.role} />)} />
        <Route path="/admin" element={only(['admin'], <Admin />)} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </main>
    <footer>DocEase. In a medical emergency, call 112.</footer>
  </>;
}
