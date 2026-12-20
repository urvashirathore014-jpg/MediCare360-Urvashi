import React, { useEffect, useState } from 'react';
import { CalendarDays, Check, Heart, PhoneCall, Pill, Plus, Trash2, UsersRound } from 'lucide-react';
import { apiRequest } from '../api/client';
import { usePreferences } from '../context/PreferencesContext';
import EmptyState from '../components/EmptyState';

export default function ElderlyCarePage() {
  const { fontScale, setFontScale } = usePreferences();
  const [medicines, setMedicines] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [caregivers, setCaregivers] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [checkinForm, setCheckinForm] = useState({
    checkin_date: new Date().toISOString().slice(0, 10),
    mood: 'good',
    energy_level: 3,
    sleep_hours: '',
    water_glasses: '',
    systolic_bp: '',
    diastolic_bp: '',
    blood_sugar: '',
    pain_level: 0,
    notes: '',
  });

  const [caregiverForm, setCaregiverForm] = useState({
    name: '',
    relationship: '',
    phone: '',
    email: '',
    is_emergency_primary: false,
  });

  const [apptForm, setApptForm] = useState({
    doctor_name: '',
    specialty: '',
    facility: '',
    appointment_date: new Date().toISOString().slice(0, 10),
    appointment_time: '10:00',
  });

  const loadAll = async () => {
    try {
      const [mRes, aRes, cRes, cgRes] = await Promise.all([
        apiRequest('/api/pharmacy/medicines?status=active'),
        apiRequest('/api/appointments'),
        apiRequest('/api/elderly/checkins'),
        apiRequest('/api/elderly/caregivers'),
      ]);
      setMedicines(mRes.medicines || []);
      setAppointments(aRes.appointments || []);
      setCheckins(cRes.checkins || []);
      setCaregivers(cgRes.caregivers || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCheckin = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/elderly/checkins', { method: 'POST', body: checkinForm });
      setNotice('Daily wellness check-in saved.');
      setCheckinForm((f) => ({ ...f, notes: '', systolic_bp: '', diastolic_bp: '', blood_sugar: '' }));
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddCaregiver = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/elderly/caregivers', { method: 'POST', body: caregiverForm });
      setCaregiverForm({ name: '', relationship: '', phone: '', email: '', is_emergency_primary: false });
      setNotice('Family/caregiver contact saved.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddAppt = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/appointments', { method: 'POST', body: { ...apptForm, module_source: 'elderly' } });
      setApptForm({ doctor_name: '', specialty: '', facility: '', appointment_date: new Date().toISOString().slice(0, 10), appointment_time: '10:00' });
      setNotice('Doctor appointment reminder saved.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const markMedTaken = async (id) => {
    try {
      await apiRequest(`/api/pharmacy/medicines/${id}/log`, { method: 'POST', body: { status: 'taken' } });
      setNotice('Medicine marked as taken.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="elderly-mode" style={{ fontSize: '1.08rem' }}>
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '1.85rem' }}>Elderly Care</h1>
          <p>Simple, easy-to-read view for daily medicines, appointments, wellness check-ins, and emergency contacts.</p>
        </div>
        <div className="utility-row">
          <button
            type="button"
            className={`btn ${fontScale === 'xlarge' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFontScale(fontScale === 'xlarge' ? 'normal' : 'xlarge')}
          >
            {fontScale === 'xlarge' ? 'Standard Text Size' : 'Larger Text Mode'}
          </button>
          <a href="tel:108" className="btn btn-primary btn-lg" style={{ background: '#9e3a3a' }}>
            <PhoneCall size={18} /> Emergency 108
          </a>
        </div>
      </div>

      {error && <div className="banner banner-danger">{error}</div>}
      {notice && <div className="banner banner-success">{notice}</div>}

      {/* Top Row: Emergency & Today's Medicines */}
      <div className="grid grid-2 mb-4">
        <div className="card">
          <div className="card-header">
            <h2><Pill size={20} style={{ verticalAlign: -3, marginRight: 8 }} />Daily Medicine Reminders</h2>
          </div>
          {medicines.length === 0 ? (
            <EmptyState
              icon={Pill}
              title="No daily medicines listed"
              description="Add prescribed medicines in the Medicine & Pharmacy module so they appear clearly here."
            />
          ) : (
            <div className="list-stack">
              {medicines.map((m) => (
                <div className="list-item" key={m.id} style={{ padding: 16 }}>
                  <div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{m.name}</div>
                    <div className="text-secondary">{m.dosage} • Time: {m.schedule_times}</div>
                    {m.instructions && <div className="text-muted">{m.instructions}</div>}
                  </div>
                  <button type="button" className="btn btn-primary btn-lg" onClick={() => markMedTaken(m.id)}>
                    <Check size={18} /> Taken
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2><PhoneCall size={20} style={{ verticalAlign: -3, marginRight: 8 }} />Quick Emergency &amp; Family Contacts</h2>
          </div>
          <div className="grid grid-2 mb-3">
            <a href="tel:112" className="elderly-action-btn" style={{ justifyContent: 'space-between' }}>
              <span>National Emergency</span>
              <span className="badge badge-danger" style={{ fontSize: '1rem' }}>112</span>
            </a>
            <a href="tel:108" className="elderly-action-btn" style={{ justifyContent: 'space-between' }}>
              <span>Ambulance</span>
              <span className="badge badge-danger" style={{ fontSize: '1rem' }}>108</span>
            </a>
          </div>
          {caregivers.length === 0 ? (
            <div className="text-muted">Add family or caregiver phone numbers below for one-tap calling.</div>
          ) : (
            <div className="list-stack">
              {caregivers.map((cg) => (
                <div className="list-item" key={cg.id} style={{ padding: 14 }}>
                  <div>
                    <strong style={{ fontSize: '1.04rem' }}>{cg.name}</strong>{' '}
                    {cg.is_emergency_primary && <span className="badge badge-danger">Primary</span>}
                    <div className="text-muted">{cg.relationship || 'Caregiver'}</div>
                  </div>
                  <div className="utility-row">
                    <a href={`tel:${cg.phone}`} className="btn btn-soft">Call {cg.phone}</a>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      onClick={async () => {
                        await apiRequest(`/api/elderly/caregivers/${cg.id}`, { method: 'DELETE' });
                        loadAll();
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Daily Wellness Check-in & History */}
      <div className="grid grid-2 mb-4">
        <div className="card">
          <div className="card-header">
            <h2><Heart size={20} style={{ verticalAlign: -3, marginRight: 8 }} />Daily Wellness Check-in</h2>
          </div>
          <form onSubmit={handleCheckin} className="form-grid">
            <div className="field">
              <label>Date</label>
              <input type="date" value={checkinForm.checkin_date} onChange={(e) => setCheckinForm((f) => ({ ...f, checkin_date: e.target.value }))} />
            </div>
            <div className="field">
              <label>How do you feel today?</label>
              <select value={checkinForm.mood} onChange={(e) => setCheckinForm((f) => ({ ...f, mood: e.target.value }))}>
                <option value="good">Good & comfortable</option>
                <option value="okay">Okay / Tired</option>
                <option value="unwell">Unwell (notify caregiver if needed)</option>
              </select>
            </div>
            <div className="field">
              <label>Energy (1–5)</label>
              <input type="number" min="1" max="5" value={checkinForm.energy_level} onChange={(e) => setCheckinForm((f) => ({ ...f, energy_level: e.target.value }))} />
            </div>
            <div className="field">
              <label>Sleep (hours)</label>
              <input type="number" step="0.5" min="0" max="24" value={checkinForm.sleep_hours} onChange={(e) => setCheckinForm((f) => ({ ...f, sleep_hours: e.target.value }))} placeholder="e.g., 7" />
            </div>
            <div className="field">
              <label>Blood Pressure (Systolic / Diastolic)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="number" placeholder="Top" value={checkinForm.systolic_bp} onChange={(e) => setCheckinForm((f) => ({ ...f, systolic_bp: e.target.value }))} style={{ width: '50%' }} />
                <input type="number" placeholder="Bottom" value={checkinForm.diastolic_bp} onChange={(e) => setCheckinForm((f) => ({ ...f, diastolic_bp: e.target.value }))} style={{ width: '50%' }} />
              </div>
            </div>
            <div className="field">
              <label>Blood Sugar (optional)</label>
              <input type="number" step="0.1" placeholder="mg/dL" value={checkinForm.blood_sugar} onChange={(e) => setCheckinForm((f) => ({ ...f, blood_sugar: e.target.value }))} />
            </div>
            <div className="field full">
              <label>Notes for yourself or your doctor</label>
              <textarea value={checkinForm.notes} onChange={(e) => setCheckinForm((f) => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="full">
              <button type="submit" className="btn btn-primary btn-lg"><Plus size={18} /> Save Today&apos;s Check-in</button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2>Recent Check-in History</h2>
          </div>
          {checkins.length === 0 ? (
            <EmptyState icon={Heart} title="No check-ins recorded yet" description="Record simple daily readings to share with caregivers and doctors." />
          ) : (
            <div className="list-stack">
              {checkins.slice(0, 6).map((c) => (
                <div className="list-item" key={c.id}>
                  <div>
                    <strong>{c.checkin_date}</strong>{' '}
                    <span className={`badge ${c.mood === 'good' ? 'badge-success' : c.mood === 'unwell' ? 'badge-danger' : 'badge-warning'}`}>
                      {c.mood}
                    </span>
                    <div className="text-secondary" style={{ fontSize: '0.88rem', marginTop: 4 }}>
                      Energy: {c.energy_level}/5
                      {c.sleep_hours ? ` • Sleep: ${c.sleep_hours}h` : ''}
                      {c.systolic_bp && c.diastolic_bp ? ` • BP: ${c.systolic_bp}/${c.diastolic_bp}` : ''}
                      {c.blood_sugar ? ` • Sugar: ${c.blood_sugar}` : ''}
                    </div>
                    {c.notes && <div className="text-muted">{c.notes}</div>}
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    onClick={async () => {
                      await apiRequest(`/api/elderly/checkins/${c.id}`, { method: 'DELETE' });
                      loadAll();
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Appointments & Add Caregiver */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h2><CalendarDays size={20} style={{ verticalAlign: -3, marginRight: 8 }} />Doctor Appointment Reminders</h2>
          </div>
          <form onSubmit={handleAddAppt} className="form-grid mb-3">
            <div className="field">
              <label>Doctor Name *</label>
              <input type="text" required value={apptForm.doctor_name} onChange={(e) => setApptForm((f) => ({ ...f, doctor_name: e.target.value }))} />
            </div>
            <div className="field">
              <label>Hospital / Clinic</label>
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
              <button type="submit" className="btn btn-primary"><Plus size={16} /> Add Appointment</button>
            </div>
          </form>
          {appointments.length === 0 ? (
            <div className="text-muted">No appointments scheduled.</div>
          ) : (
            <div className="list-stack">
              {appointments.map((a) => (
                <div className="list-item" key={a.id}>
                  <div>
                    <strong>{a.doctor_name}</strong>
                    <div className="text-muted">{a.appointment_date} at {a.appointment_time} {a.facility ? `• ${a.facility}` : ''}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    onClick={async () => {
                      await apiRequest(`/api/appointments/${a.id}`, { method: 'DELETE' });
                      loadAll();
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2><UsersRound size={20} style={{ verticalAlign: -3, marginRight: 8 }} />Add Family / Caregiver Contact</h2>
          </div>
          <form onSubmit={handleAddCaregiver} className="form-grid">
            <div className="field">
              <label>Full Name *</label>
              <input type="text" required value={caregiverForm.name} onChange={(e) => setCaregiverForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="field">
              <label>Relationship</label>
              <input type="text" placeholder="e.g., Daughter, Son, Nurse" value={caregiverForm.relationship} onChange={(e) => setCaregiverForm((f) => ({ ...f, relationship: e.target.value }))} />
            </div>
            <div className="field">
              <label>Phone Number *</label>
              <input type="text" required value={caregiverForm.phone} onChange={(e) => setCaregiverForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="field">
              <label>Email (optional)</label>
              <input type="email" value={caregiverForm.email} onChange={(e) => setCaregiverForm((f) => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="field full">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={caregiverForm.is_emergency_primary} onChange={(e) => setCaregiverForm((f) => ({ ...f, is_emergency_primary: e.target.checked }))} />
                Mark as primary emergency contact
              </label>
            </div>
            <div className="full">
              <button type="submit" className="btn btn-primary"><Plus size={16} /> Save Contact</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
