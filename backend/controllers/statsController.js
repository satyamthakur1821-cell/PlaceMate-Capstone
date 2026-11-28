import User from '../models/User.js';
import Drive from '../models/Drive.js';
import Application from '../models/Application.js';
import StudentProfile from '../models/StudentProfile.js';

export async function branchStats(_req, res) {
  const branches = await StudentProfile.aggregate([
    {
      $lookup: {
        from: 'applications',
        localField: 'userId',
        foreignField: 'studentId',
        as: 'applications',
      },
    },
    {
      $group: {
        _id: '$branch',
        students: { $sum: 1 },
        totalApplications: { $sum: { $size: '$applications' } },
        selectedCount: {
          $sum: {
            $size: {
              $filter: {
                input: '$applications',
                as: 'application',
                cond: { $eq: ['$$application.status', 'selected'] },
              },
            },
          },
        },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        branch: '$_id',
        students: 1,
        totalApplications: 1,
        selectedCount: 1,
      },
    },
  ]);

  res.json({ branches });
}

export async function overview(_req, res) {
  const [students, officers, admins, drives, applications, selected, openDrives] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'placement_officer' }),
    User.countDocuments({ role: 'admin' }),
    Drive.countDocuments(),
    Application.countDocuments(),
    Application.countDocuments({ status: 'selected' }),
    Drive.countDocuments({ lastDate: { $gte: new Date() } }),
  ]);

  res.json({
    students,
    officers,
    admins,
    drives,
    openDrives,
    applications,
    selected,
  });
}
