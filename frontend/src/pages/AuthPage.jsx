import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'register') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
    }
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(fullName.trim(), email.trim(), password);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const highlights = [
    "Women's health & private cycle tracking",
    'Rural healthcare directories & multilingual awareness',
    'Medicine reminders, safety info & pharmacy directory',
    'Simplified elderly care with daily wellness check-ins',
    'OCR lab report scanner & symptom trend tracking',
  ];

  return (
    <div className="auth-screen">
      <div className="auth-hero">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'rgba(255,255,255,0.18)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ShieldPlus size={24} />
            </div>
            <div>
              <strong style={{ fontSize: '1.35rem', display: 'block', letterSpacing: '-0.02em' }}>
                MediCare360
              </strong>
              <span style={{ fontSize: '0.82rem', opacity: 0.85 }}>
                AI-Powered Smart Healthcare Platform
              </span>
            </div>
          </div>

          <h1 style={{ color: '#fff', fontSize: '2.15rem', lineHeight: 1.2, marginTop: 44, maxWidth: 460 }}>
            Thoughtful, centralized care for every stage of life.
          </h1>
          <p style={{ marginTop: 14, opacity: 0.88, maxWidth: 460, fontSize: '0.98rem' }}>
            Manage personal health records, lab reports, medicines, appointments, and trustworthy health education from one calm, private workspace.
          </p>

          <div style={{ marginTop: 30, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {highlights.map((item) => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.93rem' }}>
                <CheckCircle2 size={18} style={{ opacity: 0.9, flexShrink: 0 }} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', opacity: 0.78, display: 'flex', alignItems: 'center', gap: 8, marginTop: 32 }}>
          <Lock size={14} />
          <span>Your health data stays private to your account. No demo or fabricated patient records.</span>
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <h2>{mode === 'login' ? 'Sign in to MediCare360' : 'Create your account'}</h2>
          <p className="text-muted mt-2">
            {mode === 'login'
              ? 'Access your personal healthcare dashboard securely.'
              : 'Start fresh with a private, encrypted personal health profile.'}
          </p>

          <div className="tabs mt-4">
            <button
              type="button"
              className={`tab-btn${mode === 'login' ? ' active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`tab-btn${mode === 'register' ? ' active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          {error && <div className="banner banner-danger">{error}</div>}

          <form onSubmit={handleSubmit} className="list-stack" style={{ gap: 14 }}>
            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg mt-2" disabled={submitting}>
              {submitting ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <p className="text-muted mt-4" style={{ fontSize: '0.8rem', lineHeight: 1.5 }}>
            Educational notice: MediCare360 does not diagnose medical conditions or prescribe treatments. Always consult a qualified healthcare professional for medical advice.
          </p>
        </div>
      </div>
    </div>
  );
}
