import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Doctor } from './models.js';

await mongoose.connect(process.env.MONGO_URI);
const password = await bcrypt.hash('doctor123', 10);
const list = [['Ananya Sharma', 'General physician', 500, 8], ['Rohan Verma', 'Dermatologist', 700, 6],
  ['Meera Iyer', 'Gynecologist', 800, 12], ['Arjun Khan', 'Pediatrician', 600, 9],
  ['Kavya Nair', 'Neurologist', 1000, 11], ['Vikram Singh', 'Gastroenterologist', 900, 10]];
for (const [name, speciality, fee, experience] of list) {
  const email = name.split(' ')[0].toLowerCase() + '@docease.com';
  await Doctor.updateOne({ email }, { $setOnInsert: { name: 'Dr. ' + name, email, password, speciality, fee, experience, degree: 'MBBS, MD', about: `${speciality} focused on clear advice and careful follow-up.` } }, { upsert: true });
}
console.log('Sample doctors added');
await mongoose.disconnect();
