import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import StudentProfile from './models/StudentProfile.js';
import Drive from './models/Drive.js';
import Application from './models/Application.js';

dotenv.config();

const ACCOUNTS = [
  {
    name: 'Asha Menon',
    email: 'admin@placemate.com',
    password: 'Admin@123',
    role: 'admin',
  },
  {
    name: 'Vikram Iyer',
    email: 'officer@placemate.com',
    password: 'Officer@123',
    role: 'placement_officer',
  },
  {
    name: 'Ananya Sharma',
    email: 'ananya.sharma@placemate.com',
    password: 'Student@123',
    role: 'student',
    profile: { cgpa: 8.6, branch: 'CSE', backlogs: 0 },
  },
  {
    name: 'Rahul Mehta',
    email: 'rahul.mehta@placemate.com',
    password: 'Student@123',
    role: 'student',
    profile: { cgpa: 7.1, branch: 'ECE', backlogs: 1 },
  },
];

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(23, 59, 59, 999);
  return date;
}

async function seed() {
  await connectDB();
  await Promise.all([
    Application.deleteMany({}),
    Drive.deleteMany({}),
    StudentProfile.deleteMany({}),
    User.deleteMany({}),
  ]);

  const users = [];
  for (const account of ACCOUNTS) {
    const password = await bcrypt.hash(account.password, 10);
    const user = await User.create({
      name: account.name,
      email: account.email,
      password,
      role: account.role,
    });
    users.push({ ...account, user });
    if (account.profile) {
      await StudentProfile.create({ userId: user._id, ...account.profile });
    }
  }

  const officer = users.find((item) => item.role === 'placement_officer').user;

  await Drive.create([
    {
      companyName: 'Google',
      role: 'Software Engineer',
      package: 24,
      minCgpa: 8,
      allowedBranches: ['CSE', 'IT'],
      maxBacklogs: 0,
      lastDate: daysFromNow(21),
      createdBy: officer._id,
    },
    {
      companyName: 'Infosys',
      role: 'Systems Engineer',
      package: 5.5,
      minCgpa: 6.5,
      allowedBranches: ['CSE', 'ECE', 'ME', 'CE', 'IT', 'EEE'],
      maxBacklogs: 2,
      lastDate: daysFromNow(14),
      createdBy: officer._id,
    },
    {
      companyName: 'Tata Motors',
      role: 'Graduate Engineer',
      package: 8,
      minCgpa: 7,
      allowedBranches: ['ME', 'ECE'],
      maxBacklogs: 1,
      lastDate: daysFromNow(10),
      createdBy: officer._id,
    },
  ]);

  console.log('\nPlaceMate seed complete\n');
  console.log('Login credentials');
  console.log('------------------');
  for (const account of ACCOUNTS) {
    const profile = account.profile
      ? ` | ${account.profile.branch}, CGPA ${account.profile.cgpa}, backlogs ${account.profile.backlogs}`
      : '';
    console.log(`${account.role.padEnd(18)} ${account.email.padEnd(32)} ${account.password}${profile}`);
  }
  console.log('');

  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error('Seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
