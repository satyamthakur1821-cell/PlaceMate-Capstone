import Drive from '../models/Drive.js';
import Application from '../models/Application.js';
import { BRANCHES, parseLastDate, presentDrive } from '../utils/eligibility.js';

function readDriveBody(body) {
  const companyName = String(body.companyName || '').trim();
  const role = String(body.role || '').trim();
  const packageLpa = Number(body.package);
  const minCgpa = Number(body.minCgpa);
  const maxBacklogs = Number(body.maxBacklogs);
  const allowedBranches = Array.isArray(body.allowedBranches)
    ? [...new Set(body.allowedBranches.map((branch) => String(branch).trim().toUpperCase()))]
    : [];
  const lastDate = parseLastDate(body.lastDate);

  if (!companyName || !role) {
    return { error: 'Company name and role are required' };
  }
  if (!Number.isFinite(packageLpa) || packageLpa < 0) {
    return { error: 'Package must be a valid number' };
  }
  if (!Number.isFinite(minCgpa) || minCgpa < 0 || minCgpa > 10) {
    return { error: 'Minimum CGPA must be between 0 and 10' };
  }
  if (!Number.isInteger(maxBacklogs) || maxBacklogs < 0) {
    return { error: 'Maximum backlogs must be a whole number of 0 or more' };
  }
  if (!allowedBranches.length || allowedBranches.some((branch) => !BRANCHES.includes(branch))) {
    return { error: `Allowed branches must be chosen from ${BRANCHES.join(', ')}` };
  }
  if (!lastDate) {
    return { error: 'A valid last date is required' };
  }

  return {
    value: {
      companyName,
      role,
      package: packageLpa,
      minCgpa,
      maxBacklogs,
      allowedBranches,
      lastDate,
    },
  };
}

export async function listDrives(_req, res) {
  const drives = await Drive.find().populate('createdBy', 'name email').sort({ lastDate: 1, companyName: 1 });
  const counts = await Application.aggregate([
    { $group: { _id: '$driveId', applicantCount: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((row) => [String(row._id), row.applicantCount]));

  res.json({
    drives: drives.map((drive) =>
      presentDrive(drive, { applicantCount: countMap.get(String(drive._id)) || 0 })
    ),
  });
}

export async function getDrive(req, res) {
  const drive = await Drive.findById(req.params.id).populate('createdBy', 'name email');
  if (!drive) {
    return res.status(404).json({ message: 'Drive not found' });
  }
  const applicantCount = await Application.countDocuments({ driveId: drive._id });
  return res.json({ drive: presentDrive(drive, { applicantCount }) });
}

export async function createDrive(req, res) {
  const parsed = readDriveBody(req.body);
  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }
  const drive = await Drive.create({ ...parsed.value, createdBy: req.user._id });
  const populated = await drive.populate('createdBy', 'name email');
  return res.status(201).json({ drive: presentDrive(populated, { applicantCount: 0 }) });
}

export async function updateDrive(req, res) {
  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    return res.status(404).json({ message: 'Drive not found' });
  }
  const parsed = readDriveBody(req.body);
  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }
  Object.assign(drive, parsed.value);
  await drive.save();
  await drive.populate('createdBy', 'name email');
  const applicantCount = await Application.countDocuments({ driveId: drive._id });
  return res.json({ drive: presentDrive(drive, { applicantCount }) });
}

export async function deleteDrive(req, res) {
  const drive = await Drive.findById(req.params.id);
  if (!drive) {
    return res.status(404).json({ message: 'Drive not found' });
  }
  await Application.deleteMany({ driveId: drive._id });
  await drive.deleteOne();
  return res.json({ message: 'Drive deleted' });
}
