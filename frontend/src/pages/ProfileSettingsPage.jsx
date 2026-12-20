import React, { useEffect, useState } from 'react';
import { LogOut, Save, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { LANGUAGES } from '../data/i18n';

export default function ProfileSettingsPage() {
  const { user, databaseMode, refreshUser, logout } = useAuth();
  const { language, setLanguage, fontScale, setFontScale, lowBandwidth, setLowBandwidth } = usePreferences();

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    date_of_birth: '',
    gender: '',
    blood_group: '',
    location: '',
    allergies: '',
    chronic_conditions: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    preferred_language: language,
    font_scale: fontScale,
    low_bandwidth_mode: lowBandwidth,
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || '',
        phone: user.phone || '',
        date_of_birth: user.date_of_birth || '',
        gender: user.gender || '',
        blood_group: user.blood_group || '',
        location: user.location || '',
        allergies: user.allergies || '',
        chronic_conditions: user.chronic_conditions || '',
        emergency_contact_name: user.emergency_contact_name || '',
        emergency_contact_phone: user.emergency_contact_phone || '',
        preferred_language: user.preferred_language || language,
        font_scale: user.font_scale || fontScale,
        low_bandwidth_mode: Boolean(user.low_bandwidth_mode),
      });
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const data = await apiRequest('/api/profile', { method: 'PUT', body: form });
      refreshUser(data.profile);
      setLanguage(form.preferred_language);
      setFontScale(form.font_scale);
      setLowBandwidth(form.low_bandwidth_mode);
      setNotice('Profile and accessibility preferences saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Profile &amp; Settings</h1>
          <p>Manage your personal health details, accessibility options, emergency contacts, and session security.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={logout}>
          <LogOut size={16} /> Sign Out
        </button>
      </div>

      {error && <div className="banner banner-danger">{error}</div>}
      {notice && <div className="banner banner-success">{notice}</div>}

      <div className="grid grid-2" style={{ gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 0.65fr)' }}>
        <form onSubmit={handleSave} className="card">
          <div className="card-header">
            <h3>Personal Health Profile</h3>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Full Name</label>
              <input type="text" value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} />
            </div>
            <div className="field">
              <label>Email (read-only)</label>
              <input type="email" value={user?.email || ''} disabled style={{ background: 'var(--color-surface-alt)' }} />
            </div>
            <div className="field">
              <label>Phone Number</label>
              <input type="text" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="field">
              <label>Date of Birth</label>
              <input type="date" value={form.date_of_birth} onChange={(e) => setForm((f) => ({ ...f, date_of_birth: e.target.value }))} />
            </div>
            <div className="field">
              <label>Gender</label>
              <select value={form.gender} onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}>
                <option value="">Prefer not to say</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="field">
              <label>Blood Group</label>
              <select value={form.blood_group} onChange={(e) => setForm((f) => ({ ...f, blood_group: e.target.value }))}>
                <option value="">Unknown / Not set</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div className="field full">
              <label>City / District / Location</label>
              <input type="text" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} />
            </div>
            <div className="field full">
              <label>Known Allergies</label>
              <input type="text" placeholder="e.g., penicillin, peanuts (or None)" value={form.allergies} onChange={(e) => setForm((f) => ({ ...f, allergies: e.target.value }))} />
            </div>
            <div className="field full">
              <label>Ongoing Conditions</label>
              <input type="text" placeholder="Optional medical conditions to remember" value={form.chronic_conditions} onChange={(e) => setForm((f) => ({ ...f, chronic_conditions: e.target.value }))} />
            </div>
            <div className="field">
              <label>Emergency Contact Name</label>
              <input type="text" value={form.emergency_contact_name} onChange={(e) => setForm((f) => ({ ...f, emergency_contact_name: e.target.value }))} />
            </div>
            <div className="field">
              <label>Emergency Contact Phone</label>
              <input type="text" value={form.emergency_contact_phone} onChange={(e) => setForm((f) => ({ ...f, emergency_contact_phone: e.target.value }))} />
            </div>

            <div className="full divider" />

            <div className="field">
              <label>Preferred Language</label>
              <select
                value={form.preferred_language}
                onChange={(e) => setForm((f) => ({ ...f, preferred_language: e.target.value }))}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Accessible Text Size</label>
              <select
                value={form.font_scale}
                onChange={(e) => setForm((f) => ({ ...f, font_scale: e.target.value }))}
              >
                <option value="normal">Standard (15px)</option>
                <option value="large">Large (17px)</option>
                <option value="xlarge">Extra Large — Elderly Friendly (19px)</option>
              </select>
            </div>
            <div className="field full">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={form.low_bandwidth_mode}
                  onChange={(e) => setForm((f) => ({ ...f, low_bandwidth_mode: e.target.checked }))}
                />
                Enable low-bandwidth friendly mode (disables decorative shadows &amp; transitions)
              </label>
            </div>

            <div className="full mt-2">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} /> {saving ? 'Saving…' : 'Save Profile & Preferences'}
              </button>
            </div>
          </div>
        </form>

        <div className="list-stack">
          <div className="card">
            <div className="card-header">
              <h3><ShieldCheck size={18} style={{ verticalAlign: -3, marginRight: 6 }} />Privacy &amp; Storage</h3>
            </div>
            <div style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <strong>Database Backend:</strong>{' '}
                <span className="badge badge-teal">
                  {databaseMode === 'supabase' ? 'Supabase PostgreSQL (RLS)' : 'Local SQLite'}
                </span>
              </div>
              <p>
                Every record, lab report, symptom log, and cycle entry is strictly scoped to your authenticated account ID.
              </p>
              <p className="text-muted">
                To connect Supabase Cloud, add your <code>SUPABASE_URL</code> and <code>SUPABASE_ANON_KEY</code> to <code>backend/.env</code> and run <code>supabase/schema.sql</code> in your Supabase SQL Editor.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
