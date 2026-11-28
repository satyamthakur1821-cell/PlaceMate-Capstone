import { useEffect, useState } from 'react';
import { BRANCHES, STATUS_LABELS, api, formatDate, formatLpa } from '../api';
import DashboardShell from '../components/DashboardShell';

const TABS = [
  { id: 'drives', label: 'Eligible drives' },
  { id: 'reminders', label: 'Reminders' },
  { id: 'applications', label: 'My applications' },
  { id: 'profile', label: 'My profile' },
];

const ROUND_FLOW = ['applied', 'test', 'interview', 'selected'];

const emptyProfile = { cgpa: '', branch: 'CSE', backlogs: 0 };

export default function StudentDashboard() {
  const [tab, setTab] = useState('drives');
  const [drives, setDrives] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [applications, setApplications] = useState([]);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyProfile);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [applyingId, setApplyingId] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [driveRes, reminderRes, appRes, profileRes] = await Promise.all([
        api('/drives/eligible'),
        api('/applications/reminders'),
        api('/applications/mine'),
        api('/profile/me'),
      ]);
      setDrives(driveRes.drives);
      setReminders(reminderRes.drives);
      setApplications(appRes.applications);
      setNeedsProfile(Boolean(driveRes.needsProfile));
      setProfile(profileRes.profile);
      if (profileRes.profile) {
        setForm({
          cgpa: profileRes.profile.cgpa,
          branch: profileRes.profile.branch,
          backlogs: profileRes.profile.backlogs,
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function apply(driveId) {
    setApplyingId(driveId);
    setNotice('');
    setError('');
    try {
      await api('/applications', { method: 'POST', body: { driveId } });
      setNotice('Application submitted. Track it under My applications.');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setApplyingId('');
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSavingProfile(true);
    setNotice('');
    setError('');
    try {
      const payload = {
        cgpa: Number(form.cgpa),
        branch: form.branch,
        backlogs: Number(form.backlogs),
      };
      const data = await api('/profile', { method: profile ? 'PUT' : 'POST', body: payload });
      setProfile(data.profile);
      setNotice('Profile saved. Eligible drives have been refreshed.');
      await load();
      setTab('drives');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <DashboardShell
      title="Student desk"
      subtitle="Drives you qualify for, applications still waiting, and the round you are in."
    >
      <div className="tabs">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'tab active' : 'tab'}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            {item.id === 'reminders' ? <em>{reminders.length}</em> : null}
          </button>
        ))}
      </div>

      {error ? <p className="banner error">{error}</p> : null}
      {notice ? <p className="banner ok">{notice}</p> : null}
      {needsProfile && tab !== 'profile' ? (
        <p className="banner warn">
          Add your CGPA, branch, and backlogs in My profile before drives can be matched.
        </p>
      ) : null}
      {loading ? <p className="muted">Loading your desk…</p> : null}

      {!loading && tab === 'drives' ? (
        <div className="card-grid">
          {drives.length === 0 ? (
            <Empty
              title="No eligible drives right now"
              text="A drive appears here when your CGPA, branch, and backlogs fit, and the last date is still open."
            />
          ) : (
            drives.map((drive) => (
              <article key={drive.id} className="drive-card">
                <header>
                  <div>
                    <p className="company">{drive.companyName}</p>
                    <h3>{drive.role}</h3>
                  </div>
                  <strong>{formatLpa(drive.package)}</strong>
                </header>
                <ul className="meta">
                  <li>Min CGPA {drive.minCgpa}</li>
                  <li>Backlogs ≤ {drive.maxBacklogs}</li>
                  <li>{drive.allowedBranches.join(', ')}</li>
                  <li>Apply by {formatDate(drive.lastDate)}</li>
                </ul>
                {drive.applied ? (
                  <span className={`pill status-${drive.applicationStatus}`}>
                    {STATUS_LABELS[drive.applicationStatus]}
                  </span>
                ) : (
                  <button
                    className="btn"
                    type="button"
                    disabled={applyingId === drive.id}
                    onClick={() => apply(drive.id)}
                  >
                    {applyingId === drive.id ? 'Applying…' : 'Apply'}
                  </button>
                )}
              </article>
            ))
          )}
        </div>
      ) : null}

      {!loading && tab === 'reminders' ? (
        <section className="panel">
          <h2>Eligible but not applied</h2>
          {reminders.length === 0 ? (
            <Empty title="You are caught up" text="Every open drive you qualify for already has an application." />
          ) : (
            <ul className="reminder-list">
              {reminders.map((drive) => (
                <li key={drive.id}>
                  <div>
                    <strong>
                      {drive.companyName} · {drive.role}
                    </strong>
                    <p>
                      {formatLpa(drive.package)} · closes {formatDate(drive.lastDate)}
                    </p>
                  </div>
                  <button className="btn" type="button" disabled={applyingId === drive.id} onClick={() => apply(drive.id)}>
                    {applyingId === drive.id ? 'Applying…' : 'Apply now'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {!loading && tab === 'applications' ? (
        <section className="panel">
          <h2>Round status</h2>
          {applications.length === 0 ? (
            <Empty title="No applications yet" text="Apply from Eligible drives. Officers move each application through the rounds." />
          ) : (
            <div className="stack-lg">
              {applications.map((application) => (
                <article key={application.id} className="app-row">
                  <div>
                    <h3>
                      {application.drive?.companyName} · {application.drive?.role}
                    </h3>
                    <p className="muted">
                      Applied {formatDate(application.createdAt)}
                      {application.drive ? ` · ${formatLpa(application.drive.package)}` : ''}
                    </p>
                  </div>
                  <RoundTrack status={application.status} />
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {tab === 'profile' ? (
        <section className="panel narrow">
          <h2>{profile ? 'Update profile' : 'Create profile'}</h2>
          <form className="stack" onSubmit={saveProfile}>
            <label>
              CGPA
              <input
                type="number"
                min="0"
                max="10"
                step="0.01"
                value={form.cgpa}
                onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                required
              />
            </label>
            <label>
              Branch
              <select value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}>
                {BRANCHES.map((branch) => (
                  <option key={branch}>{branch}</option>
                ))}
              </select>
            </label>
            <label>
              Active backlogs
              <input
                type="number"
                min="0"
                step="1"
                value={form.backlogs}
                onChange={(e) => setForm({ ...form, backlogs: e.target.value })}
                required
              />
            </label>
            <button className="btn" type="submit" disabled={savingProfile}>
              {savingProfile ? 'Saving…' : profile ? 'Save changes' : 'Create profile'}
            </button>
          </form>
        </section>
      ) : null}
    </DashboardShell>
  );
}

function RoundTrack({ status }) {
  if (status === 'rejected') {
    return <span className="pill status-rejected">Rejected</span>;
  }
  const index = ROUND_FLOW.indexOf(status);
  return (
    <ol className="rounds">
      {ROUND_FLOW.map((step, stepIndex) => (
        <li key={step} className={stepIndex <= index ? 'done' : ''}>
          {STATUS_LABELS[step]}
        </li>
      ))}
    </ol>
  );
}

function Empty({ title, text }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
