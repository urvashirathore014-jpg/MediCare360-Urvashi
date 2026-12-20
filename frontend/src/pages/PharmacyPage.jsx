import React, { useEffect, useState } from 'react';
import { Check, Download, Pill, Plus, Search, Store, Trash2, Upload } from 'lucide-react';
import { apiRequest, downloadProtectedFile } from '../api/client';
import DisclaimerBanner from '../components/DisclaimerBanner';
import EmptyState from '../components/EmptyState';

export default function PharmacyPage() {
  const [tab, setTab] = useState('schedule');
  const [medicines, setMedicines] = useState([]);
  const [logs, setLogs] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [reference, setReference] = useState([]);
  const [refQuery, setRefQuery] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [medForm, setMedForm] = useState({
    name: '',
    dosage: '',
    frequency: 'once_daily',
    schedule_times: '08:00',
    start_date: new Date().toISOString().slice(0, 10),
    refill_date: '',
    remaining_quantity: '',
    prescribed_by: '',
    instructions: '',
    is_elderly_priority: false,
  });

  const [rxForm, setRxForm] = useState({ title: '', provider: '', record_date: new Date().toISOString().slice(0, 10), notes: '' });
  const [rxFile, setRxFile] = useState(null);

  const [pharmForm, setPharmForm] = useState({
    name: '',
    pharmacy_type: 'Jan Aushadhi',
    address: '',
    district: '',
    phone: '',
    timings: '',
    is_open_24x7: false,
  });

  const loadAll = async () => {
    try {
      const [mRes, lRes, rRes, pRes, refRes] = await Promise.all([
        apiRequest('/api/pharmacy/medicines'),
        apiRequest('/api/pharmacy/logs'),
        apiRequest('/api/records?category=prescription'),
        apiRequest('/api/pharmacy/pharmacies'),
        apiRequest('/api/pharmacy/reference'),
      ]);
      setMedicines(mRes.medicines || []);
      setLogs(lRes.logs || []);
      setPrescriptions(rRes.records || []);
      setPharmacies(pRes.pharmacies || []);
      setReference(refRes.medicines || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const searchRef = async (q) => {
    setRefQuery(q);
    try {
      const data = await apiRequest(`/api/pharmacy/reference?q=${encodeURIComponent(q)}`);
      setReference(data.medicines || []);
    } catch {
      // ignore
    }
  };

  const handleAddMed = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/pharmacy/medicines', { method: 'POST', body: medForm });
      setMedForm({
        name: '', dosage: '', frequency: 'once_daily', schedule_times: '08:00',
        start_date: new Date().toISOString().slice(0, 10), refill_date: '',
        remaining_quantity: '', prescribed_by: '', instructions: '', is_elderly_priority: false,
      });
      setNotice('Medicine reminder added to your schedule.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogDose = async (medId, status = 'taken') => {
    setError('');
    try {
      await apiRequest(`/api/pharmacy/medicines/${medId}/log`, { method: 'POST', body: { status } });
      setNotice(`Dose marked as ${status}.`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteMed = async (id) => {
    try {
      await apiRequest(`/api/pharmacy/medicines/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUploadRx = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!rxForm.title.trim()) {
      setError('Please enter a prescription title.');
      return;
    }
    try {
      const fd = new FormData();
      fd.append('title', rxForm.title.trim());
      fd.append('category', 'prescription');
      fd.append('record_date', rxForm.record_date);
      fd.append('provider', rxForm.provider);
      fd.append('notes', rxForm.notes);
      if (rxFile) fd.append('file', rxFile);
      await apiRequest('/api/records', { method: 'POST', body: fd });
      setRxForm({ title: '', provider: '', record_date: new Date().toISOString().slice(0, 10), notes: '' });
      setRxFile(null);
      setNotice('Prescription saved securely.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddPharmacy = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/pharmacy/pharmacies', { method: 'POST', body: pharmForm });
      setPharmForm({ name: '', pharmacy_type: 'Jan Aushadhi', address: '', district: '', phone: '', timings: '', is_open_24x7: false });
      setNotice('Pharmacy saved to directory.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Medicine &amp; Pharmacy</h1>
          <p>Medicine information search, schedules, refill reminders, prescriptions, and pharmacy directory.</p>
        </div>
      </div>

      <DisclaimerBanner tone="warning" title="Medication Safety Notice">
        MediCare360 does not independently recommend prescription medicines or alter prescribed dosages. Always follow instructions from your prescribing doctor and pharmacist.
      </DisclaimerBanner>

      {error && <div className="banner banner-danger">{error}</div>}
      {notice && <div className="banner banner-success">{notice}</div>}

      <div className="tabs">
        <button type="button" className={`tab-btn${tab === 'schedule' ? ' active' : ''}`} onClick={() => setTab('schedule')}>
          Schedule & Reminders ({medicines.length})
        </button>
        <button type="button" className={`tab-btn${tab === 'search' ? ' active' : ''}`} onClick={() => setTab('search')}>
          Medicine Info & Safety
        </button>
        <button type="button" className={`tab-btn${tab === 'prescriptions' ? ' active' : ''}`} onClick={() => setTab('prescriptions')}>
          Prescriptions ({prescriptions.length})
        </button>
        <button type="button" className={`tab-btn${tab === 'history' ? ' active' : ''}`} onClick={() => setTab('history')}>
          Intake History ({logs.length})
        </button>
        <button type="button" className={`tab-btn${tab === 'directory' ? ' active' : ''}`} onClick={() => setTab('directory')}>
          Pharmacy Directory ({pharmacies.length})
        </button>
      </div>

      {tab === 'schedule' && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-header">
              <h3>Add Prescribed Medicine</h3>
            </div>
            <form onSubmit={handleAddMed} className="form-grid">
              <div className="field full">
                <label>Medicine Name *</label>
                <input type="text" required value={medForm.name} onChange={(e) => setMedForm((f) => ({ ...f, name: e.target.value }))} placeholder="Enter name from prescription" />
              </div>
              <div className="field">
                <label>Dosage (as prescribed)</label>
                <input type="text" value={medForm.dosage} onChange={(e) => setMedForm((f) => ({ ...f, dosage: e.target.value }))} placeholder="e.g., 1 tablet" />
              </div>
              <div className="field">
                <label>Frequency</label>
                <select value={medForm.frequency} onChange={(e) => setMedForm((f) => ({ ...f, frequency: e.target.value }))}>
                  <option value="once_daily">Once daily</option>
                  <option value="twice_daily">Twice daily</option>
                  <option value="thrice_daily">Three times daily</option>
                  <option value="as_needed">As directed / needed</option>
                </select>
              </div>
              <div className="field">
                <label>Reminder Time(s)</label>
                <input type="text" value={medForm.schedule_times} onChange={(e) => setMedForm((f) => ({ ...f, schedule_times: e.target.value }))} placeholder="e.g., 08:00, 20:00" />
              </div>
              <div className="field">
                <label>Start Date</label>
                <input type="date" value={medForm.start_date} onChange={(e) => setMedForm((f) => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="field">
                <label>Refill Reminder Date</label>
                <input type="date" value={medForm.refill_date} onChange={(e) => setMedForm((f) => ({ ...f, refill_date: e.target.value }))} />
              </div>
              <div className="field">
                <label>Remaining Quantity</label>
                <input type="number" min="0" value={medForm.remaining_quantity} onChange={(e) => setMedForm((f) => ({ ...f, remaining_quantity: e.target.value }))} placeholder="Optional count" />
              </div>
              <div className="field full">
                <label>Prescribing Doctor</label>
                <input type="text" value={medForm.prescribed_by} onChange={(e) => setMedForm((f) => ({ ...f, prescribed_by: e.target.value }))} />
              </div>
              <div className="field full">
                <label>Instructions</label>
                <input type="text" value={medForm.instructions} onChange={(e) => setMedForm((f) => ({ ...f, instructions: e.target.value }))} placeholder="e.g., After meals" />
              </div>
              <div className="field full">
                <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8, display: 'flex' }}>
                  <input type="checkbox" checked={medForm.is_elderly_priority} onChange={(e) => setMedForm((f) => ({ ...f, is_elderly_priority: e.target.checked }))} />
                  Highlight in Elderly Care reminders
                </label>
              </div>
              <div className="full">
                <button type="submit" className="btn btn-primary"><Plus size={15} /> Save Reminder</button>
              </div>
            </form>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Your Medicine Schedule</h3>
            </div>
            {medicines.length === 0 ? (
              <EmptyState
                icon={Pill}
                title="No medicines added yet"
                description="Enter your prescribed medicines to track daily reminders, remaining quantities, and refill dates."
              />
            ) : (
              <div className="list-stack">
                {medicines.map((m) => (
                  <div className="list-item" key={m.id} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                      <div>
                        <strong>{m.name}</strong> {m.dosage && <span className="text-muted">({m.dosage})</span>}
                        <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                          Times: {m.schedule_times} • {m.frequency.replace('_', ' ')}
                          {m.prescribed_by ? ` • Dr. ${m.prescribed_by}` : ''}
                        </div>
                        {m.instructions && <div className="text-secondary mt-2" style={{ fontSize: '0.84rem' }}>{m.instructions}</div>}
                      </div>
                      <div className="utility-row" style={{ alignItems: 'flex-start' }}>
                        {m.refill_date && <span className="badge badge-info">Refill {m.refill_date}</span>}
                        {typeof m.remaining_quantity === 'number' && (
                          <span className={`badge ${m.remaining_quantity <= 5 ? 'badge-warning' : 'badge-neutral'}`}>
                            {m.remaining_quantity} left
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="utility-row mt-2">
                      <button type="button" className="btn btn-soft btn-sm" onClick={() => handleLogDose(m.id, 'taken')}>
                        <Check size={14} /> Mark Taken
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleLogDose(m.id, 'skipped')}>
                        Skipped
                      </button>
                      <button type="button" className="btn btn-danger-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={() => handleDeleteMed(m.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'search' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Medicine Information &amp; General Safety Reference</h3>
              <div className="card-subtitle">Educational overview — never a substitute for physician or pharmacist advice</div>
            </div>
          </div>
          <div className="utility-row mb-3">
            <Search size={16} className="text-muted" />
            <input
              type="search"
              placeholder="Search medicine name or use (e.g., paracetamol, ORS, metformin)..."
              value={refQuery}
              onChange={(e) => searchRef(e.target.value)}
              style={{ flex: 1, padding: '9px 12px', borderRadius: 8, border: '1px solid var(--color-border-strong)' }}
            />
          </div>
          <div className="grid grid-2">
            {reference.map((item) => (
              <div key={item.name} style={{ padding: 15, borderRadius: 10, border: '1px solid var(--color-border)', background: '#fafcfc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                  <h4 style={{ fontSize: '0.98rem' }}>{item.name}</h4>
                  <span className="badge badge-teal">{item.category}</span>
                </div>
                <p className="text-secondary mt-2" style={{ fontSize: '0.86rem' }}><strong>Common uses:</strong> {item.uses}</p>
                <p className="text-secondary mt-2" style={{ fontSize: '0.86rem' }}><strong>Safety:</strong> {item.safety}</p>
                <p className="text-muted mt-2" style={{ fontSize: '0.82rem' }}><strong>Interactions / notes:</strong> {item.interactions}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'prescriptions' && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-header"><h3>Upload Prescription</h3></div>
            <form onSubmit={handleUploadRx} className="form-grid">
              <div className="field full">
                <label>Prescription Title *</label>
                <input type="text" required value={rxForm.title} onChange={(e) => setRxForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g., General Physician Prescription" />
              </div>
              <div className="field">
                <label>Date</label>
                <input type="date" value={rxForm.record_date} onChange={(e) => setRxForm((f) => ({ ...f, record_date: e.target.value }))} />
              </div>
              <div className="field">
                <label>Doctor / Hospital</label>
                <input type="text" value={rxForm.provider} onChange={(e) => setRxForm((f) => ({ ...f, provider: e.target.value }))} />
              </div>
              <div className="field full">
                <label>File (PDF, JPG, PNG)</label>
                <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setRxFile(e.target.files?.[0] || null)} />
              </div>
              <div className="field full">
                <label>Notes</label>
                <textarea value={rxForm.notes} onChange={(e) => setRxForm((f) => ({ ...f, notes: e.target.value }))} />
              </div>
              <div className="full">
                <button type="submit" className="btn btn-primary"><Upload size={15} /> Save Prescription</button>
              </div>
            </form>
          </div>
          <div className="card">
            <div className="card-header"><h3>Saved Prescriptions</h3></div>
            {prescriptions.length === 0 ? (
              <EmptyState icon={Upload} title="No prescriptions uploaded" description="Keep scanned copies of prescriptions organized for pharmacy visits." />
            ) : (
              <div className="list-stack">
                {prescriptions.map((r) => (
                  <div className="list-item" key={r.id}>
                    <div>
                      <strong>{r.title}</strong>
                      <div className="text-muted" style={{ fontSize: '0.82rem' }}>{r.record_date} {r.provider ? `• ${r.provider}` : ''}</div>
                    </div>
                    {r.file_name && (
                      <button type="button" className="btn btn-soft btn-sm" onClick={() => downloadProtectedFile(`/api/records/${r.id}/file`, r.file_name)}>
                        <Download size={14} /> Download
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="card">
          <div className="card-header"><h3>Medicine Intake History</h3></div>
          {logs.length === 0 ? (
            <EmptyState icon={Pill} title="No intake logs recorded yet" description="Use 'Mark Taken' or 'Skipped' on your medicine schedule to build a reliable adherence history." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Status</th>
                    <th>Recorded At</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td><strong>{l.medicine_name}</strong></td>
                      <td>
                        <span className={`badge ${l.status === 'taken' ? 'badge-success' : 'badge-warning'}`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="text-muted">{new Date(l.taken_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'directory' && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-header"><h3>Add Local Pharmacy</h3></div>
            <form onSubmit={handleAddPharmacy} className="form-grid">
              <div className="field full">
                <label>Pharmacy Name *</label>
                <input type="text" required value={pharmForm.name} onChange={(e) => setPharmForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="field">
                <label>Type</label>
                <select value={pharmForm.pharmacy_type} onChange={(e) => setPharmForm((f) => ({ ...f, pharmacy_type: e.target.value }))}>
                  <option value="Jan Aushadhi">Jan Aushadhi Kendra</option>
                  <option value="Hospital Pharmacy">Hospital Pharmacy</option>
                  <option value="Retail Pharmacy">Retail Pharmacy</option>
                  <option value="24x7 Pharmacy">24×7 Pharmacy</option>
                </select>
              </div>
              <div className="field">
                <label>Phone</label>
                <input type="text" value={pharmForm.phone} onChange={(e) => setPharmForm((f) => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="field">
                <label>District / Area</label>
                <input type="text" value={pharmForm.district} onChange={(e) => setPharmForm((f) => ({ ...f, district: e.target.value }))} />
              </div>
              <div className="field">
                <label>Timings</label>
                <input type="text" placeholder="e.g., 8 AM - 10 PM" value={pharmForm.timings} onChange={(e) => setPharmForm((f) => ({ ...f, timings: e.target.value }))} />
              </div>
              <div className="field full">
                <label>Address</label>
                <input type="text" value={pharmForm.address} onChange={(e) => setPharmForm((f) => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="full">
                <button type="submit" className="btn btn-primary"><Store size={15} /> Save Pharmacy</button>
              </div>
            </form>
          </div>
          <div className="card">
            <div className="card-header"><h3>Saved Pharmacies</h3></div>
            {pharmacies.length === 0 ? (
              <EmptyState icon={Store} title="No pharmacies saved yet" description="Save trusted local pharmacies or Jan Aushadhi Kendras for quick access during refills." />
            ) : (
              <div className="list-stack">
                {pharmacies.map((p) => (
                  <div className="list-item" key={p.id}>
                    <div>
                      <strong>{p.name}</strong> <span className="badge badge-teal">{p.pharmacy_type}</span>
                      <div className="text-muted" style={{ fontSize: '0.82rem' }}>{[p.address, p.district].filter(Boolean).join(', ')}</div>
                      {p.phone && <div className="text-secondary" style={{ fontSize: '0.82rem' }}>Phone: <a href={`tel:${p.phone}`}>{p.phone}</a></div>}
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      onClick={async () => {
                        await apiRequest(`/api/pharmacy/pharmacies/${p.id}`, { method: 'DELETE' });
                        loadAll();
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
