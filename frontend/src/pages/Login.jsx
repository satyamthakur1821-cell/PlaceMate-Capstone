import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { homeFor } from '../api';
import { useAuth } from '../context/AuthContext';

const DEMOS = [
  { role: 'Student · CSE', email: 'ananya.sharma@placemate.com', password: 'Student@123', note: 'CGPA 8.6 · 0 backlogs' },
  { role: 'Student · ECE', email: 'rahul.mehta@placemate.com', password: 'Student@123', note: 'CGPA 7.1 · 1 backlog' },
  { role: 'Placement officer', email: 'officer@placemate.com', password: 'Officer@123', note: 'Create drives and update rounds' },
  { role: 'Admin', email: 'admin@placemate.com', password: 'Admin@123', note: 'Branch-wise placement stats' },
];

export default function Login() {
  const { user, ready, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(DEMOS[0].email);
  const [password, setPassword] = useState(DEMOS[0].password);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (ready && user) return <Navigate to={homeFor(user.role)} replace />;

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const next = await login(email, password);
      navigate(homeFor(next.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <section className="auth-hero">
        <div className="brand light">
          <span className="mark">P</span>
          <div>
            <strong>PlaceMate</strong>
            <small>Campus Placement Tracker</small>
          </div>
        </div>
        <h2>See which drives fit, apply once, and follow every round.</h2>
        <p>
          Students check eligibility from CGPA, branch, and backlogs. Officers publish drives and move
          applicants through test, interview, and selection. Admins read branch-wise outcomes.
        </p>
      </section>
      <section className="auth-panel">
        <h1>Sign in</h1>
        <p className="muted">Use a demo account or a student registration.</p>
        <form onSubmit={onSubmit} className="stack">
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {error ? <p className="banner error">{error}</p> : null}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="switch">
          New student? <Link to="/register">Create an account</Link>
        </p>
        <div className="demo-grid">
          {DEMOS.map((demo) => (
            <button
              key={demo.email}
              type="button"
              className={`demo-card ${email === demo.email ? 'selected' : ''}`}
              onClick={() => {
                setEmail(demo.email);
                setPassword(demo.password);
                setError('');
              }}
            >
              <strong>{demo.role}</strong>
              <span>{demo.email}</span>
              <span>{demo.password}</span>
              <small>{demo.note}</small>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
