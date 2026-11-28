export const BRANCHES = ['CSE', 'ECE', 'ME', 'CE', 'IT', 'EEE'];

export const APPLICATION_STATUSES = ['applied', 'test', 'interview', 'selected', 'rejected'];

export function parseLastDate(value) {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return endOfLocalDay(value);
  }
  const text = String(value).slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 23, 59, 59, 999);
  return Number.isNaN(date.getTime()) ? null : date;
}

function endOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

export function eligibilityFilter(profile) {
  return {
    minCgpa: { $lte: profile.cgpa },
    allowedBranches: profile.branch,
    maxBacklogs: { $gte: profile.backlogs },
    lastDate: { $gte: new Date() },
  };
}

export function presentDrive(drive, extras = {}) {
  return {
    id: drive._id,
    companyName: drive.companyName,
    role: drive.role,
    package: drive.package,
    minCgpa: drive.minCgpa,
    allowedBranches: drive.allowedBranches,
    maxBacklogs: drive.maxBacklogs,
    lastDate: drive.lastDate,
    createdBy: drive.createdBy
      ? {
          id: drive.createdBy._id || drive.createdBy,
          name: drive.createdBy.name || undefined,
          email: drive.createdBy.email || undefined,
        }
      : null,
    createdAt: drive.createdAt,
    ...extras,
  };
}
