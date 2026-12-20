import React, { useEffect, useState } from 'react';
import { CalendarDays, MapPinHouse, PhoneCall, Plus, Search, Trash2, WifiOff } from 'lucide-react';
import { apiRequest } from '../api/client';
import { usePreferences } from '../context/PreferencesContext';
import { LANGUAGES, t } from '../data/i18n';
import EmptyState from '../components/EmptyState';

export default function RuralHealthPage() {
  const { language, setLanguage, lowBandwidth, setLowBandwidth } = usePreferences();
  const [reference, setReference] = useState({ helplines: [], awareness_guides: [], public_schemes: [] });
  const [centres, setCentres] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [searchQ, setSearchQ] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [centreForm, setCentreForm] = useState({
    name: '',
    centre_type: 'PHC',
    district: '',
    state: '',
    address: '',
    phone: '',
    services: '',
    timings: '',
  });

  const [apptForm, setApptForm] = useState({
    doctor_name: '',
    specialty: '',
    facility: '',
    appointment_date: new Date().toISOString().slice(0, 10),
    appointment_time: '10:00',
    notes: '',
  });

  const loadAll = async (q = '') => {
    try {
      const [refData, cData, aData] = await Promise.all([
        apiRequest('/api/rural/reference'),
        apiRequest(`/api/rural/centres${q ? `?q=${encodeURIComponent(q)}` : ''}`),
        apiRequest('/api/appointments'),
      ]);
      setReference(refData);
      setCentres(cData.centres || []);
      setAppointments(aData.appointments || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddCentre = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/rural/centres', { method: 'POST', body: centreForm });
      setCentreForm({ name: '', centre_type: 'PHC', district: '', state: '', address: '', phone: '', services: '', timings: '' });
      setNotice('Healthcare centre saved to your directory.');
      loadAll(searchQ);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCentre = async (id) => {
    try {
      await apiRequest(`/api/rural/centres/${id}`, { method: 'DELETE' });
      loadAll(searchQ);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddAppt = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/appointments', { method: 'POST', body: { ...apptForm, module_source: 'rural' } });
      setApptForm({ doctor_name: '', specialty: '', facility: '', appointment_date: new Date().toISOString().slice(0, 10), appointment_time: '10:00', notes: '' });
      setNotice('Appointment saved.');
      loadAll(searchQ);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteAppt = async (id) => {
    try {
      await apiRequest(`/api/appointments/${id}`, { method: 'DELETE' });
      loadAll(searchQ);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{t(language, 'ruralTitle')}</h1>
          <p>{t(language, 'ruralSubtitle')}</p>
        </div>
        <div className="utility-row">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Guide language"
            style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--color-border-strong)', background: '#fff' }}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
          <button
            type="button"
            className={`btn btn-sm ${lowBandwidth ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setLowBandwidth(!lowBandwidth)}
          >
            <WifiOff size={15} /> {t(language, 'lowBandwidth')}: {lowBandwidth ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {error && <div className="banner banner-danger">{error}</div>}
      {notice && <div className="banner banner-success">{notice}</div>}

      {/* Emergency Helplines */}
      <div className="card mb-4">
        <div className="card-header">
          <div>
            <h3><PhoneCall size={17} style={{ verticalAlign: -3, marginRight: 6 }} />{t(language, 'emergencyTitle')} & Public Helplines</h3>
            <div className="card-subtitle">Verified national toll-free support numbers (India)</div>
          </div>
        </div>
        <div className="grid grid-3">
          {reference.helplines.map((h) => (
            <div
              key={h.number}
              style={{
                padding: 14,
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-border)',
                background: '#fafcfc',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.92rem' }}>{h.name}</strong>
                <a href={`tel:${h.number}`} className="badge badge-danger" style={{ fontSize: '0.88rem' }}>
                  {h.number}
                </a>
              </div>
              <p className="text-muted mt-2" style={{ fontSize: '0.82rem' }}>{h.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Multilingual Health Awareness */}
      <div className="card mb-4">
        <div className="card-header">
          <div>
            <h3>Simple-Language Health Awareness</h3>
            <div className="card-subtitle">Displayed in your selected language ({LANGUAGES.find((l) => l.code === language)?.label})</div>
          </div>
        </div>
        <div className="grid grid-2">
          {reference.awareness_guides.map((guide) => (
            <div key={guide.id} style={{ padding: 14, borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
              <h4 style={{ fontSize: '0.98rem' }}>{guide.title}</h4>
              <p className="text-secondary mt-2" style={{ fontSize: '0.92rem' }}>
                {guide[language] || guide.en}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Directory + Add Form */}
      <div className="grid grid-2 mb-4">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Healthcare Centre Directory</h3>
              <div className="card-subtitle">Save nearby registered hospitals, PHCs, CHCs & clinics</div>
            </div>
          </div>
          <div className="utility-row mb-3">
            <input
              type="search"
              placeholder="Filter saved centres by name or district..."
              value={searchQ}
              onChange={(e) => {
                setSearchQ(e.target.value);
                loadAll(e.target.value);
              }}
              style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid var(--color-border-strong)' }}
            />
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadAll(searchQ)}>
              <Search size={14} /> Search
            </button>
          </div>
          {centres.length === 0 ? (
            <EmptyState
              icon={MapPinHouse}
              title="No local centres saved yet"
              description="We do not display fabricated hospital listings. Add your verified nearby PHC, CHC, clinic, or district hospital using the form."
            />
          ) : (
            <div className="list-stack">
              {centres.map((c) => (
                <div className="list-item" key={c.id}>
                  <div>
                    <div className="utility-row">
                      <strong>{c.name}</strong>
                      <span className="badge badge-teal">{c.centre_type}</span>
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                      {[c.address, c.district, c.state].filter(Boolean).join(', ') || 'Location not specified'}
                    </div>
                    <div className="text-secondary mt-2" style={{ fontSize: '0.82rem' }}>
                      {c.phone && <span>Phone: <a href={`tel:${c.phone}`}>{c.phone}</a> • </span>}
                      {c.timings && <span>Timings: {c.timings}</span>}
                    </div>
                    {c.services && <div className="text-muted" style={{ fontSize: '0.8rem' }}>Services: {c.services}</div>}
                  </div>
                  <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => handleDeleteCentre(c.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Add Hospital / Clinic</h3>
          </div>
          <form onSubmit={handleAddCentre} className="form-grid">
            <div className="field full">
              <label>Hospital / Centre Name *</label>
              <input type="text" required value={centreForm.name} onChange={(e) => setCentreForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="field">
              <label>Centre Type</label>
              <select value={centreForm.centre_type} onChange={(e) => setCentreForm((f) => ({ ...f, centre_type: e.target.value }))}>
                <option value="PHC">PHC (Primary Health Centre)</option>
                <option value="CHC">CHC (Community Health Centre)</option>
                <option value="District Hospital">District Hospital</option>
                <option value="Clinic">Local Clinic</option>
                <option value="Maternity Centre">Maternity Centre</option>
              </select>
            </div>
            <div className="field">
              <label>Phone Number</label>
              <input type="text" value={centreForm.phone} onChange={(e) => setCentreForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="field">
              <label>District / Town</label>
              <input type="text" value={centreForm.district} onChange={(e) => setCentreForm((f) => ({ ...f, district: e.target.value }))} />
            </div>
            <div className="field">
              <label>State</label>
              <input type="text" value={centreForm.state} onChange={(e) => setCentreForm((f) => ({ ...f, state: e.target.value }))} />
            </div>
            <div className="field full">
              <label>Address</label>
              <input type="text" value={centreForm.address} onChange={(e) => setCentreForm((f) => ({ ...f, address: e.target.value }))} />
            </div>
            <div className="field">
              <label>Timings</label>
              <input type="text" placeholder="e.g., 9 AM - 4 PM" value={centreForm.timings} onChange={(e) => setCentreForm((f) => ({ ...f, timings: e.target.value }))} />
            </div>
            <div className="field">
              <label>Key Services</label>
              <input type="text" placeholder="e.g., OPD, Immunization" value={centreForm.services} onChange={(e) => setCentreForm((f) => ({ ...f, services: e.target.value }))} />
            </div>
            <div className="full">
              <button type="submit" className="btn btn-primary"><Plus size={15} /> Add to Directory</button>
            </div>
          </form>
        </div>
      </div>

      {/* Appointments & Public Schemes */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Doctor Appointment Info</h3>
          </div>
          <form onSubmit={handleAddAppt} className="form-grid mb-3">
            <div className="field">
              <label>Doctor Name *</label>
              <input type="text" required value={apptForm.doctor_name} onChange={(e) => setApptForm((f) => ({ ...f, doctor_name: e.target.value }))} />
            </div>
            <div className="field">
              <label>Facility / Hospital</label>
              <input type="text" value={apptForm.facility} onChange={(e) => setApptForm((f) => ({ ...f, facility: e.target.value }))} />
            </div>
            <div className="field">
              <label>Date *</label>
              <input type="date" required value={apptForm.appointment_date} onChange={(e) => setApptForm((f) => ({ ...f, appointment_date: e.target.value }))} />
            </div>
            <div className="field">
              <label>Time</label>
              <input type="time" value={apptForm.appointment_time} onChange={(e) => setApptForm((f) => ({ ...f, appointment_time: e.target.value }))} />
            </div>
            <div className="full">
              <button type="submit" className="btn btn-soft btn-sm"><CalendarDays size={15} /> Save Appointment</button>
            </div>
          </form>
          {appointments.length === 0 ? (
            <div className="text-muted">No appointments recorded yet.</div>
          ) : (
            <div className="list-stack">
              {appointments.slice(0, 5).map((a) => (
                <div className="list-item" key={a.id}>
                  <div>
                    <strong>{a.doctor_name}</strong>
                    <div className="text-muted" style={{ fontSize: '0.8rem' }}>{a.appointment_date} • {a.appointment_time} {a.facility ? `• ${a.facility}` : ''}</div>
                  </div>
                  <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => handleDeleteAppt(a.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Public Health Initiatives</h3>
          </div>
          <div className="list-stack">
            {reference.public_schemes.map((s) => (
              <div key={s.name} style={{ padding: 12, borderRadius: 8, border: '1px solid var(--color-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ fontSize: '0.92rem' }}>{s.name}</strong>
                  <span className="badge badge-info">{s.tag}</span>
                </div>
                <p className="text-muted mt-2" style={{ fontSize: '0.83rem' }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
