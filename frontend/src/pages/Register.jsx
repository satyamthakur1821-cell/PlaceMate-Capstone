import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { homeFor } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { user, ready, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (ready && user) return <Navigate to={homeFor(user.role)} replace />;

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const next = await register(form);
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
        <h2>Open a student account, then add CGPA, branch, and backlogs.</h2>
        <p>Eligibility is calculated from that profile. Officer and admin accounts are issued by the placement cell.</p>
      </section>
      <section className="auth-panel">
        <h1>Create student account</h1>
        <form onSubmit={onSubmit} className="stack">
          <label>
            Full name
            <input value={form.name} onChange={(e) => setField('name', e.target.value)} required />
          </label>
          <label>
            Email
            <input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} required />
          </label>
          <label>
            Password
            <input
              type="password"
              minLength={6}
              value={form.password}
              onChange={(e) => setField('password', e.target.value)}
              required
            />
          </label>
          {error ? <p className="banner error">{error}</p> : null}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Creating account…' : 'Register'}
          </button>
        </form>
        <p className="switch">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </div>
  );
}
