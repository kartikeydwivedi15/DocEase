import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const email = { type: String, required: true, unique: true, lowercase: true, trim: true };

export const User = model('User', new Schema({
  name: { type: String, required: true }, email,
  password: { type: String, required: true, select: false },
  phone: String, age: Number, gender: String
}));

export const Doctor = model('Doctor', new Schema({
  name: { type: String, required: true }, email,
  password: { type: String, required: true, select: false },
  speciality: { type: String, required: true },
  degree: String, experience: Number, about: String, image: String,
  fee: { type: Number, required: true, min: 0 },
  available: { type: Boolean, default: true }
}));

const appt = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
  date: String, time: String, fee: Number,
  status: { type: String, enum: ['booked', 'completed', 'cancelled'], default: 'booked' },
  active: { type: Boolean, default: true },
  paid: { type: Boolean, default: false }
}, { timestamps: true });
// one active booking per doctor per slot
appt.index({ doctor: 1, date: 1, time: 1 }, { unique: true, partialFilterExpression: { active: true } });
export const Appointment = model('Appointment', appt);
