import React, { useEffect, useState } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { Activity, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import DisclaimerBanner from '../components/DisclaimerBanner';
import EmptyState from '../components/EmptyState';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

export default function SymptomTrackerPage() {
  const [catalog, setCatalog] = useState([]);
  const [searchQ, setSearchQ] = useState('');
  const [logs, setLogs] = useState([]);
  const [trends, setTrends] = useState({ timeline: [], frequency: [] });
  const [selectedRef, setSelectedRef] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState({
    symptom_name: '',
    severity: 4,
    duration_days: 1,
    observed_date: new Date().toISOString().slice(0, 10),
    triggers: '',
    notes: '',
  });

  const loadAll = async () => {
    try {
      const [cRes, lRes, tRes] = await Promise.all([
        apiRequest('/api/symptoms/catalog'),
        apiRequest('/api/symptoms/logs'),
        apiRequest('/api/symptoms/trends'),
      ]);
      setCatalog(cRes.symptoms || []);
      setLogs(lRes.logs || []);
      setTrends(tRes);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredCatalog = catalog.filter(
    (s) =>
      !searchQ.trim() ||
      s.name.toLowerCase().includes(searchQ.toLowerCase()) ||
      s.body_area.toLowerCase().includes(searchQ.toLowerCase())
  );

  const pickSymptom = (item) => {
    setForm((f) => ({ ...f, symptom_name: item.name }));
    setSelectedRef(item);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!form.symptom_name.trim()) {
      setError('Please select or enter a symptom name.');
      return;
    }
    try {
      const res = await apiRequest('/api/symptoms/logs', { method: 'POST', body: form });
      if (res.reference) setSelectedRef(res.reference);
      setForm({
        symptom_name: '',
        severity: 4,
        duration_days: 1,
        observed_date: new Date().toISOString().slice(0, 10),
        triggers: '',
        notes: '',
      });
      setNotice('Symptom observation recorded.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/api/symptoms/logs/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const lineData = {
    labels: trends.timeline.map((d) => d.date),
    datasets: [
      {
        label: 'Average Severity (1–10)',
        data: trends.timeline.map((d) => d.avg_severity),
        borderColor: '#2e6f73',
        backgroundColor: 'rgba(46, 111, 115, 0.14)',
        tension: 0.25,
        fill: true,
      },
    ],
  };

  const barData = {
    labels: trends.frequency.slice(0, 7).map((d) => d.symptom),
    datasets: [
      {
        label: 'Entries Logged',
        data: trends.frequency.slice(0, 7).map((d) => d.count),
        backgroundColor: '#5c8a7b',
        borderRadius: 6,
      },
    ],
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Disease &amp; Symptom Tracker</h1>
          <p>Record daily symptoms, duration, and severity, visualize trends, and review when to seek medical advice.</p>
        </div>
      </div>

      <DisclaimerBanner tone="warning" title="Non-Diagnostic Guidance">
        Symptom information and possible causes listed here are strictly educational. They are <strong>not</strong> a confirmed diagnosis. Always consult a qualified physician for evaluation.
      </DisclaimerBanner>

      {error && <div className="banner banner-danger">{error}</div>}
      {notice && <div className="banner banner-success">{notice}</div>}

      <div className="grid grid-2 mb-4">
        {/* Searchable Symptom Picker */}
        <div className="card">
          <div className="card-header">
            <h3>Select Symptom from List</h3>
          </div>
          <div className="utility-row mb-3">
            <Search size={16} className="text-muted" />
            <input
              type="search"
              placeholder="Search symptoms (e.g., fever, cough, headache, respiratory)..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid var(--color-border-strong)' }}
            />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
            {filteredCatalog.map((item) => (
              <button
                key={item.name}
                type="button"
                className={`btn btn-sm ${form.symptom_name === item.name ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => pickSymptom(item)}
              >
                {item.name}
              </button>
            ))}
          </div>

          {selectedRef && (
            <div style={{ marginTop: 16, padding: 14, borderRadius: 10, background: '#fafcfc', border: '1px solid var(--color-border)' }}>
              <div className="utility-row">
                <strong>{selectedRef.name}</strong>
                <span className="badge badge-teal">{selectedRef.body_area}</span>
              </div>
              <p className="text-secondary mt-2" style={{ fontSize: '0.85rem' }}>
                <strong>Possible general causes (not a diagnosis):</strong> {selectedRef.possible_causes.join(', ')}
              </p>
              <p className="text-muted mt-2" style={{ fontSize: '0.83rem' }}>
                <strong>When to consult a doctor:</strong> {selectedRef.when_to_see_doctor}
              </p>
            </div>
          )}
        </div>

        {/* Log Form */}
        <div className="card">
          <div className="card-header">
            <h3>Log Daily Observation</h3>
          </div>
          <form onSubmit={handleSubmit} className="form-grid">
            <div className="field full">
              <label>Symptom Name *</label>
              <input
                type="text"
                required
                value={form.symptom_name}
                onChange={(e) => setForm((f) => ({ ...f, symptom_name: e.target.value }))}
                placeholder="Select from list or type custom symptom"
              />
            </div>
            <div className="field">
              <label>Severity (1 = mild, 10 = severe): <strong>{form.severity}</strong></label>
              <input
                type="range"
                min="1"
                max="10"
                value={form.severity}
                onChange={(e) => setForm((f) => ({ ...f, severity: Number(e.target.value) }))}
              />
            </div>
            <div className="field">
              <label>Duration (days)</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={form.duration_days}
                onChange={(e) => setForm((f) => ({ ...f, duration_days: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Date Observed *</label>
              <input
                type="date"
                required
                value={form.observed_date}
                onChange={(e) => setForm((f) => ({ ...f, observed_date: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Possible Trigger (optional)</label>
              <input
                type="text"
                placeholder="e.g., dust, poor sleep, meal"
                value={form.triggers}
                onChange={(e) => setForm((f) => ({ ...f, triggers: e.target.value }))}
              />
            </div>
            <div className="field full">
              <label>Daily Health Notes</label>
              <textarea
                placeholder="Describe how you felt or what helped"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>
            <div className="full">
              <button type="submit" className="btn btn-primary"><Plus size={16} /> Record Symptom</button>
            </div>
          </form>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-2 mb-4">
        <div className="card">
          <div className="card-header">
            <h3>Severity Trend Over Time</h3>
          </div>
          {trends.timeline.length === 0 ? (
            <EmptyState icon={Activity} title="No trend data yet" description="Log symptoms over multiple days to track severity patterns." />
          ) : (
            <div style={{ height: 240 }}>
              <Line
                data={lineData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: { y: { min: 0, max: 10 } },
                }}
              />
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Most Frequently Logged Symptoms</h3>
          </div>
          {trends.frequency.length === 0 ? (
            <EmptyState icon={Activity} title="No symptom counts yet" description="Frequent entries will be summarized here automatically." />
          ) : (
            <div style={{ height: 240 }}>
              <Bar
                data={barData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* History Table */}
      <div className="card">
        <div className="card-header">
          <h3>Symptom History ({logs.length})</h3>
        </div>
        {logs.length === 0 ? (
          <EmptyState icon={Activity} title="No symptom entries yet" description="Your recorded observations and educational doctor-consultation guidance will appear here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Symptom</th>
                  <th>Severity</th>
                  <th>Duration</th>
                  <th>Notes &amp; Educational Guidance</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td>{l.observed_date}</td>
                    <td>
                      <strong>{l.symptom_name}</strong>
                      <div className="text-muted" style={{ fontSize: '0.78rem' }}>{l.body_area}</div>
                    </td>
                    <td>
                      <span className={`badge ${l.severity >= 7 ? 'badge-danger' : l.severity >= 4 ? 'badge-warning' : 'badge-success'}`}>
                        {l.severity}/10
                      </span>
                    </td>
                    <td>{l.duration_days} day(s)</td>
                    <td style={{ maxWidth: 380, fontSize: '0.84rem' }}>
                      {l.notes && <div style={{ marginBottom: 4 }}>{l.notes}</div>}
                      {l.triggers && <div className="text-muted" style={{ marginBottom: 4 }}>Trigger: {l.triggers}</div>}
                      <div className="text-secondary">{l.possible_guidance}</div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => handleDelete(l.id)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
