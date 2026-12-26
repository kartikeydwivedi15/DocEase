import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Doctor, Appointment } from './models.js';

const { JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, MONGO_URI, CLIENT_URL, PORT = 5000 } = process.env;
if (!JWT_SECRET || !MONGO_URI) throw new Error('Set JWT_SECRET and MONGO_URI in .env');
const SLOTS = ['10:00', '10:30', '11:00', '11:30', '12:00', '16:00', '16:30', '17:00', '17:30'];

const app = express();
app.use(cors({ origin: CLIENT_URL || 'http://localhost:5173' }), express.json());

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const str = v => (typeof v === 'string' ? v.trim() : '');
const sign = (id, role, name) => ({ token: jwt.sign({ id, role }, JWT_SECRET, { expiresIn: '7d' }), role, name });
const auth = (...roles) => (req, res, next) => {
  try { req.me = jwt.verify((req.headers.authorization || '').slice(7), JWT_SECRET); }
  catch { fail(401, 'Please log in again'); }
  if (!roles.includes(req.me.role)) fail(403, 'Not allowed');
  next();
};

app.post('/api/register', async (req, res) => {
  const b = req.body || {}, name = str(b.name), email = str(b.email).toLowerCase(), password = str(b.password);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) fail(400, 'Enter a name, a valid email and a password of 8+ characters');
  const u = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.json(sign(u.id, 'patient', u.name));
});

app.post('/api/login', async (req, res) => {
  const b = req.body || {}, email = str(b.email).toLowerCase(), password = str(b.password);
  if (b.role === 'admin') {
    if (!ADMIN_PASSWORD || email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) fail(401, 'Wrong email or password');
    return res.json(sign('admin', 'admin', 'Admin'));
  }
  const role = b.role === 'doctor' ? 'doctor' : 'patient';
  const u = await (role === 'doctor' ? Doctor : User).findOne({ email }).select('+password');
  if (!u || !(await bcrypt.compare(password, u.password))) fail(401, 'Wrong email or password');
  res.json(sign(u.id, role, u.name));
});

app.get('/api/doctors', async (req, res) => res.json(await Doctor.find().select('-email')));
app.get('/api/doctors/:id/slots', async (req, res) => {
  const taken = await Appointment.find({ doctor: req.params.id, date: str(req.query.date), active: true });
  const used = taken.map(a => a.time);
  res.json(SLOTS.filter(t => !used.includes(t) && new Date(`${str(req.query.date)}T${t}:00+05:30`) > new Date()));
});

app.get('/api/me', auth('patient', 'doctor'), async (req, res) =>
  res.json(await (req.me.role === 'doctor' ? Doctor : User).findById(req.me.id)));
app.put('/api/me', auth('patient', 'doctor'), async (req, res) => {
  const isDoc = req.me.role === 'doctor';
  const keys = isDoc ? ['fee', 'about', 'available'] : ['name', 'phone', 'age', 'gender'];
  const data = Object.fromEntries(keys.filter(k => req.body?.[k] !== undefined).map(k => [k, req.body[k]]));
  res.json(await (isDoc ? Doctor : User).findByIdAndUpdate(req.me.id, data, { new: true, runValidators: true }));
});

app.post('/api/appointments', auth('patient'), async (req, res) => {
  const date = str(req.body?.date), time = str(req.body?.time);
  const when = new Date(`${date}T${time}:00+05:30`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !SLOTS.includes(time) || !(when > new Date()) || when - Date.now() > 31 * 864e5) fail(400, 'Choose a slot within the next 30 days');
  const d = await Doctor.findById(str(req.body.doctor));
  if (!d?.available) fail(400, 'This doctor is not available');
  res.json(await Appointment.create({ user: req.me.id, doctor: d.id, date, time, fee: d.fee }));
});

const scope = me => me.role === 'admin' ? {} : me.role === 'doctor' ? { doctor: me.id } : { user: me.id };
app.get('/api/appointments', auth('patient', 'doctor', 'admin'), async (req, res) =>
  res.json(await Appointment.find(scope(req.me)).sort({ date: -1, time: -1 })
    .populate('doctor', 'name speciality').populate('user', 'name phone age')));

app.patch('/api/appointments/:id', auth('patient', 'doctor', 'admin'), async (req, res) => {
  const action = req.body?.action, role = req.me.role;
  const change = action === 'cancel' ? { status: 'cancelled', active: false }
    : action === 'complete' && role === 'doctor' ? { status: 'completed' }
    : action === 'pay' && role === 'patient' ? { paid: true } : fail(403, 'Not allowed');
  const a = await Appointment.findOneAndUpdate({ _id: req.params.id, status: 'booked', ...scope(req.me) }, change, { new: true });
  if (!a) fail(404, 'This appointment can no longer be changed');
  res.json(a);
});

app.post('/api/admin/doctors', auth('admin'), async (req, res) => {
  const b = req.body || {};
  if (str(b.password).length < 8) fail(400, 'Password needs 8+ characters');
  const d = await Doctor.create({ ...b, password: await bcrypt.hash(str(b.password), 10) });
  res.json({ id: d.id });
});
app.patch('/api/admin/doctors/:id', auth('admin'), async (req, res) =>
  res.json(await Doctor.findByIdAndUpdate(req.params.id, { available: !!req.body?.available }, { new: true })));
app.get('/api/admin/stats', auth('admin'), async (req, res) => res.json({
  doctors: await Doctor.countDocuments(), patients: await User.countDocuments(), appointments: await Appointment.countDocuments()
}));

app.use((err, req, res, next) => {
  const status = err.code === 11000 ? 409 : ['ValidationError', 'CastError'].includes(err.name) ? 400 : err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: err.code === 11000 ? 'That email or time slot is already taken' : status === 500 ? 'Server error' : err.message });
});

await mongoose.connect(MONGO_URI);
app.listen(PORT, () => console.log(`DocEase API on ${PORT}`));
