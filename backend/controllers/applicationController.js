import Application from '../models/Application.js';
import Drive from '../models/Drive.js';
import StudentProfile from '../models/StudentProfile.js';
import User from '../models/User.js';
import { APPLICATION_STATUSES, eligibilityFilter, presentDrive } from '../utils/eligibility.js';

async function loadProfile(userId) {
  return StudentProfile.findOne({ userId });
}

export async function eligibleDrives(req, res) {
  const profile = await loadProfile(req.user._id);
  if (!profile) {
    return res.json({ drives: [], needsProfile: true });
  }

  const drives = await Drive.find(eligibilityFilter(profile)).sort({ lastDate: 1, companyName: 1 });
  const applications = await Application.find({
    studentId: req.user._id,
    driveId: { $in: drives.map((drive) => drive._id) },
  }).select('driveId status');
  const applied = new Map(applications.map((item) => [String(item.driveId), item.status]));

  return res.json({
    needsProfile: false,
    drives: drives.map((drive) =>
      presentDrive(drive, {
        applied: applied.has(String(drive._id)),
        applicationStatus: applied.get(String(drive._id)) || null,
      })
    ),
  });
}

export async function reminders(req, res) {
  const profile = await loadProfile(req.user._id);
  if (!profile) {
    return res.json({ drives: [], needsProfile: true });
  }

  const applied = await Application.find({ studentId: req.user._id }).select('driveId');
  const drives = await Drive.find({
    ...eligibilityFilter(profile),
    _id: { $nin: applied.map((item) => item.driveId) },
  }).sort({ lastDate: 1 });

  return res.json({
    needsProfile: false,
    drives: drives.map((drive) => presentDrive(drive)),
  });
}

export async function applyToDrive(req, res) {
  const profile = await loadProfile(req.user._id);
  if (!profile) {
    return res.status(400).json({ message: 'Complete your profile before applying' });
  }

  const drive = await Drive.findById(req.body.driveId);
  if (!drive) {
    return res.status(404).json({ message: 'Drive not found' });
  }

  const eligible = await Drive.exists({ _id: drive._id, ...eligibilityFilter(profile) });
  if (!eligible) {
    return res.status(403).json({ message: 'You are not eligible for this drive' });
  }

  const duplicate = await Application.findOne({ studentId: req.user._id, driveId: drive._id });
  if (duplicate) {
    return res.status(409).json({ message: 'You have already applied to this drive' });
  }

  try {
    const application = await Application.create({
      studentId: req.user._id,
      driveId: drive._id,
      status: 'applied',
    });
    return res.status(201).json({
      application: {
        id: application._id,
        status: application.status,
        driveId: application.driveId,
        studentId: application.studentId,
        createdAt: application.createdAt,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'You have already applied to this drive' });
    }
    throw error;
  }
}

export async function myApplications(req, res) {
  const applications = await Application.find({ studentId: req.user._id })
    .populate('driveId')
    .sort({ createdAt: -1 });

  res.json({
    applications: applications.map((application) => ({
      id: application._id,
      status: application.status,
      createdAt: application.createdAt,
      updatedAt: application.updatedAt,
      drive: application.driveId ? presentDrive(application.driveId) : null,
    })),
  });
}

export async function driveApplicants(req, res) {
  const drive = await Drive.findById(req.params.driveId);
  if (!drive) {
    return res.status(404).json({ message: 'Drive not found' });
  }

  const applications = await Application.find({ driveId: drive._id }).sort({ createdAt: -1 });
  const studentIds = applications.map((item) => item.studentId);
  const [users, profiles] = await Promise.all([
    User.find({ _id: { $in: studentIds } }).select('name email'),
    StudentProfile.find({ userId: { $in: studentIds } }),
  ]);
  const userMap = new Map(users.map((user) => [String(user._id), user]));
  const profileMap = new Map(profiles.map((profile) => [String(profile.userId), profile]));

  return res.json({
    drive: presentDrive(drive),
    applications: applications.map((application) => {
      const user = userMap.get(String(application.studentId));
      const profile = profileMap.get(String(application.studentId));
      return {
        id: application._id,
        status: application.status,
        createdAt: application.createdAt,
        student: {
          id: application.studentId,
          name: user?.name || 'Unknown',
          email: user?.email || '',
          cgpa: profile?.cgpa ?? null,
          branch: profile?.branch || '',
          backlogs: profile?.backlogs ?? null,
        },
      };
    }),
  });
}

export async function updateStatus(req, res) {
  const status = String(req.body.status || '');
  if (!APPLICATION_STATUSES.includes(status)) {
    return res.status(400).json({ message: `Status must be one of ${APPLICATION_STATUSES.join(', ')}` });
  }

  const application = await Application.findById(req.params.id);
  if (!application) {
    return res.status(404).json({ message: 'Application not found' });
  }

  application.status = status;
  await application.save();
  return res.json({
    application: {
      id: application._id,
      status: application.status,
      driveId: application.driveId,
      studentId: application.studentId,
      updatedAt: application.updatedAt,
    },
  });
}
