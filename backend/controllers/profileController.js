import StudentProfile from '../models/StudentProfile.js';
import { BRANCHES } from '../utils/eligibility.js';

function readProfile(body) {
  const cgpa = Number(body.cgpa);
  const backlogs = Number(body.backlogs);
  const branch = String(body.branch || '').trim().toUpperCase();

  if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) {
    return { error: 'CGPA must be between 0 and 10' };
  }
  if (!Number.isInteger(backlogs) || backlogs < 0) {
    return { error: 'Backlogs must be a whole number of 0 or more' };
  }
  if (!BRANCHES.includes(branch)) {
    return { error: `Branch must be one of ${BRANCHES.join(', ')}` };
  }
  return { value: { cgpa, backlogs, branch } };
}

function presentProfile(profile) {
  if (!profile) return null;
  return {
    id: profile._id,
    userId: profile.userId,
    cgpa: profile.cgpa,
    branch: profile.branch,
    backlogs: profile.backlogs,
    updatedAt: profile.updatedAt,
  };
}

export async function getMyProfile(req, res) {
  const profile = await StudentProfile.findOne({ userId: req.user._id });
  res.json({ profile: presentProfile(profile) });
}

export async function getProfileByUser(req, res) {
  const profile = await StudentProfile.findOne({ userId: req.params.userId });
  if (!profile) {
    return res.status(404).json({ message: 'Student profile not found' });
  }
  return res.json({ profile: presentProfile(profile) });
}

export async function createProfile(req, res) {
  const existing = await StudentProfile.findOne({ userId: req.user._id });
  if (existing) {
    return res.status(409).json({ message: 'Profile already exists. Update it instead.' });
  }
  const parsed = readProfile(req.body);
  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }
  const profile = await StudentProfile.create({ userId: req.user._id, ...parsed.value });
  return res.status(201).json({ profile: presentProfile(profile) });
}

export async function updateProfile(req, res) {
  const parsed = readProfile(req.body);
  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }
  const profile = await StudentProfile.findOneAndUpdate(
    { userId: req.user._id },
    parsed.value,
    { new: true, runValidators: true }
  );
  if (!profile) {
    return res.status(404).json({ message: 'Create a profile before updating it' });
  }
  return res.json({ profile: presentProfile(profile) });
}
