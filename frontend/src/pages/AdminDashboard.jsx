import { useEffect, useState } from 'react';
import { api } from '../api';
import DashboardShell from '../components/DashboardShell';

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [branches, setBranches] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api('/stats/overview'), api('/stats/branches')])
      .then(([overviewRes, branchRes]) => {
        setOverview(overviewRes);
        setBranches(branchRes.branches);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const cards = overview
    ? [
        { label: 'Students', value: overview.students },
        { label: 'Officers', value: overview.officers },
        { label: 'Open drives', value: overview.openDrives },
        { label: 'Applications', value: overview.applications },
        { label: 'Selected', value: overview.selected },
      ]
    : [];

  return (
    <DashboardShell
      title="Placement statistics"
      subtitle="Branch totals come from a MongoDB aggregation over student profiles and applications."
    >
      {error ? <p className="banner error">{error}</p> : null}
      {loading ? <p className="muted">Loading statistics…</p> : null}

      {overview ? (
        <div className="stat-grid">
          {cards.map((card) => (
            <article key={card.label} className="stat-card">
              <span>{card.label}</span>
              <strong>{card.value}</strong>
            </article>
          ))}
        </div>
      ) : null}

      <section className="panel">
        <h2>By branch</h2>
        {branches.length === 0 && !loading ? (
          <p className="muted">No student profiles yet, so there is nothing to group.</p>
        ) : null}
        {branches.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Branch</th>
                  <th>Students</th>
                  <th>Total applications</th>
                  <th>Selected</th>
                  <th>Selection rate</th>
                </tr>
              </thead>
              <tbody>
                {branches.map((row) => {
                  const rate = row.totalApplications
                    ? Math.round((row.selectedCount / row.totalApplications) * 100)
                    : 0;
                  return (
                    <tr key={row.branch}>
                      <td>{row.branch}</td>
                      <td>{row.students}</td>
                      <td>{row.totalApplications}</td>
                      <td>{row.selectedCount}</td>
                      <td>
                        <div className="rate">
                          <span style={{ width: `${rate}%` }} />
                          <em>{rate}%</em>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </DashboardShell>
  );
}
