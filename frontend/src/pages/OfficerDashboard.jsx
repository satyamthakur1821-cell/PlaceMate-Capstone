import { useEffect, useState } from 'react';
import { BRANCHES, STATUS_LABELS, api, formatDate, formatLpa, toDateInput } from '../api';
import DashboardShell from '../components/DashboardShell';

const STATUSES = ['applied', 'test', 'interview', 'selected', 'rejected'];

const blankDrive = {
  companyName: '',
  role: '',
  package: '',
  minCgpa: '',
  maxBacklogs: 0,
  allowedBranches: ['CSE'],
  lastDate: '',
};

export default function OfficerDashboard() {
  const [drives, setDrives] = useState([]);
  const [form, setForm] = useState(blankDrive);
  const [editingId, setEditingId] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusDrafts, setStatusDrafts] = useState({});

  async function loadDrives() {
    const data = await api('/drives');
    setDrives(data.drives);
    return data.drives;
  }

  async function loadApplicants(driveId) {
    const data = await api(`/applications/drive/${driveId}`);
    setApplicants(data.applications);
    setStatusDrafts(Object.fromEntries(data.applications.map((item) => [item.id, item.status])));
  }

  useEffect(() => {
    loadDrives()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function toggleBranch(branch) {
    setForm((current) => {
      const has = current.allowedBranches.includes(branch);
      const allowedBranches = has
        ? current.allowedBranches.filter((item) => item !== branch)
        : [...current.allowedBranches, branch];
      return { ...current, allowedBranches };
    });
  }

  function startEdit(drive) {
    setEditingId(drive.id);
    setForm({
      companyName: drive.companyName,
      role: drive.role,
      package: drive.package,
      minCgpa: drive.minCgpa,
      maxBacklogs: drive.maxBacklogs,
      allowedBranches: drive.allowedBranches,
      lastDate: toDateInput(drive.lastDate),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setEditingId('');
    setForm(blankDrive);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const payload = {
      ...form,
      package: Number(form.package),
      minCgpa: Number(form.minCgpa),
      maxBacklogs: Number(form.maxBacklogs),
    };
    try {
      if (editingId) {
        await api(`/drives/${editingId}`, { method: 'PUT', body: payload });
        setNotice('Drive updated.');
      } else {
        await api('/drives', { method: 'POST', body: payload });
        setNotice('Drive published.');
      }
      resetForm();
      await loadDrives();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeDrive(drive) {
    if (!window.confirm(`Delete the ${drive.companyName} drive and its applications?`)) return;
    setError('');
    try {
      await api(`/drives/${drive.id}`, { method: 'DELETE' });
      if (selectedId === drive.id) {
        setSelectedId('');
        setApplicants([]);
      }
      if (editingId === drive.id) resetForm();
      setNotice('Drive deleted.');
      await loadDrives();
    } catch (err) {
      setError(err.message);
    }
  }

  async function openApplicants(driveId) {
    setSelectedId(driveId);
    setError('');
    try {
      await loadApplicants(driveId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveStatus(applicationId) {
    setError('');
    try {
      await api(`/applications/${applicationId}/status`, {
        method: 'PATCH',
        body: { status: statusDrafts[applicationId] },
      });
      await loadApplicants(selectedId);
      setNotice('Round status updated.');
    } catch (err) {
      setError(err.message);
    }
  }

  const selected = drives.find((drive) => drive.id === selectedId);

  return (
    <DashboardShell
      title="Placement cell"
      subtitle="Publish company drives, then move each applicant through the rounds."
    >
      {error ? <p className="banner error">{error}</p> : null}
      {notice ? <p className="banner ok">{notice}</p> : null}

      <section className="panel">
        <h2>{editingId ? 'Edit drive' : 'Create drive'}</h2>
        <form className="form-grid" onSubmit={onSubmit}>
          <label>
            Company
            <input
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              required
            />
          </label>
          <label>
            Role
            <input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} required />
          </label>
          <label>
            Package (LPA)
            <input
              type="number"
              min="0"
              step="0.1"
              value={form.package}
              onChange={(e) => setForm({ ...form, package: e.target.value })}
              required
            />
          </label>
          <label>
            Minimum CGPA
            <input
              type="number"
              min="0"
              max="10"
              step="0.01"
              value={form.minCgpa}
              onChange={(e) => setForm({ ...form, minCgpa: e.target.value })}
              required
            />
          </label>
          <label>
            Max backlogs
            <input
              type="number"
              min="0"
              step="1"
              value={form.maxBacklogs}
              onChange={(e) => setForm({ ...form, maxBacklogs: e.target.value })}
              required
            />
          </label>
          <label>
            Last date
            <input
              type="date"
              value={form.lastDate}
              onChange={(e) => setForm({ ...form, lastDate: e.target.value })}
              required
            />
          </label>
          <fieldset className="branches">
            <legend>Allowed branches</legend>
            <div className="checks">
              {BRANCHES.map((branch) => (
                <label key={branch} className="check">
                  <input
                    type="checkbox"
                    checked={form.allowedBranches.includes(branch)}
                    onChange={() => toggleBranch(branch)}
                  />
                  {branch}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="form-actions">
            <button className="btn" type="submit" disabled={saving || form.allowedBranches.length === 0}>
              {saving ? 'Saving…' : editingId ? 'Update drive' : 'Publish drive'}
            </button>
            {editingId ? (
              <button className="btn ghost" type="button" onClick={resetForm}>
                Cancel edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="panel">
        <h2>Manage drives</h2>
        {loading ? <p className="muted">Loading drives…</p> : null}
        {!loading && drives.length === 0 ? <p className="muted">No drives yet.</p> : null}
        {drives.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Package</th>
                  <th>Criteria</th>
                  <th>Last date</th>
                  <th>Applicants</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {drives.map((drive) => (
                  <tr key={drive.id} className={selectedId === drive.id ? 'selected-row' : ''}>
                    <td>{drive.companyName}</td>
                    <td>{drive.role}</td>
                    <td>{formatLpa(drive.package)}</td>
                    <td>
                      CGPA {drive.minCgpa} · BL ≤ {drive.maxBacklogs}
                      <br />
                      <span className="muted">{drive.allowedBranches.join(', ')}</span>
                    </td>
                    <td>{formatDate(drive.lastDate)}</td>
                    <td>{drive.applicantCount}</td>
                    <td className="row-actions">
                      <button className="btn tiny" type="button" onClick={() => openApplicants(drive.id)}>
                        Applicants
                      </button>
                      <button className="btn tiny ghost" type="button" onClick={() => startEdit(drive)}>
                        Edit
                      </button>
                      <button className="btn tiny danger" type="button" onClick={() => removeDrive(drive)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      {selected ? (
        <section className="panel">
          <h2>
            Applicants · {selected.companyName} {selected.role}
          </h2>
          {applicants.length === 0 ? <p className="muted">No one has applied yet.</p> : null}
          {applicants.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Branch</th>
                    <th>CGPA</th>
                    <th>Backlogs</th>
                    <th>Round</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {applicants.map((application) => (
                    <tr key={application.id}>
                      <td>
                        {application.student.name}
                        <br />
                        <span className="muted">{application.student.email}</span>
                      </td>
                      <td>{application.student.branch || '—'}</td>
                      <td>{application.student.cgpa ?? '—'}</td>
                      <td>{application.student.backlogs ?? '—'}</td>
                      <td>
                        <select
                          value={statusDrafts[application.id] || application.status}
                          onChange={(e) =>
                            setStatusDrafts((current) => ({ ...current, [application.id]: e.target.value }))
                          }
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {STATUS_LABELS[status]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button className="btn tiny" type="button" onClick={() => saveStatus(application.id)}>
                          Update
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}
    </DashboardShell>
  );
}
