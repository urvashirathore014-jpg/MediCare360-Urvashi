import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Download, HeartPulse, Lock, Plus, Trash2 } from 'lucide-react';
import { apiRequest, downloadProtectedFile } from '../api/client';
import DisclaimerBanner from '../components/DisclaimerBanner';
import EmptyState from '../components/EmptyState';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function buildMonthCells(year, month) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push({ day: d, iso: `${year}-${mm}-${dd}` });
  }
  return cells;
}

export default function WomensHealthPage() {
  const [tab, setTab] = useState('calendar');
  const [cycles, setCycles] = useState([]);
  const [stats, setStats] = useState({ average_cycle_days: null, next_estimated_start: null, total_logged: 0 });
  const [articles, setArticles] = useState([]);
  const [records, setRecords] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const [cycleForm, setCycleForm] = useState({
    start_date: today.toISOString().slice(0, 10),
    end_date: '',
    flow_intensity: 'medium',
    symptoms: '',
    notes: '',
  });

  const [recForm, setRecForm] = useState({
    title: '',
    record_date: today.toISOString().slice(0, 10),
    provider: '',
    notes: '',
  });
  const [recFile, setRecFile] = useState(null);

  const loadAll = async () => {
    try {
      const [cRes, aRes, rRes] = await Promise.all([
        apiRequest('/api/womens-health/cycles'),
        apiRequest('/api/womens-health/articles'),
        apiRequest('/api/records?category=womens_health'),
      ]);
      setCycles(cRes.cycles || []);
      setStats(cRes.stats || {});
      setArticles(aRes.articles || []);
      setRecords(rRes.records || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const periodDays = useMemo(() => {
    const set = new Set();
    cycles.forEach((c) => {
      const start = new Date(`${c.start_date}T00:00:00`);
      const end = c.end_date
        ? new Date(`${c.end_date}T00:00:00`)
        : new Date(start.getTime() + 4 * 86400000);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        set.add(d.toISOString().slice(0, 10));
      }
    });
    return set;
  }, [cycles]);

  const predictedDays = useMemo(() => {
    const set = new Set();
    if (!stats.next_estimated_start) return set;
    const start = new Date(`${stats.next_estimated_start}T00:00:00`);
    for (let i = 0; i < 5; i++) {
      const d = new Date(start.getTime() + i * 86400000);
      set.add(d.toISOString().slice(0, 10));
    }
    return set;
  }, [stats.next_estimated_start]);

  const handleAddCycle = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/womens-health/cycles', { method: 'POST', body: cycleForm });
      setCycleForm({ start_date: today.toISOString().slice(0, 10), end_date: '', flow_intensity: 'medium', symptoms: '', notes: '' });
      setNotice('Cycle entry saved privately to your account.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCycle = async (id) => {
    try {
      await apiRequest(`/api/womens-health/cycles/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddPrivateRecord = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!recForm.title.trim()) {
      setError('Please enter a title for your private health record.');
      return;
    }
    try {
      const fd = new FormData();
      fd.append('title', recForm.title.trim());
      fd.append('category', 'womens_health');
      fd.append('record_date', recForm.record_date);
      fd.append('provider', recForm.provider);
      fd.append('notes', recForm.notes);
      fd.append('is_private', 'true');
      if (recFile) fd.append('file', recFile);
      await apiRequest('/api/records', { method: 'POST', body: fd });
      setRecForm({ title: '', record_date: today.toISOString().slice(0, 10), provider: '', notes: '' });
      setRecFile(null);
      setNotice('Private record saved securely.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteRecord = async (id) => {
    try {
      await apiRequest(`/api/records/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const cells = buildMonthCells(viewYear, viewMonth);
  const todayIso = today.toISOString().slice(0, 10);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else setViewMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else setViewMonth((m) => m + 1);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Women&apos;s Healthcare</h1>
          <p>Private menstrual cycle tracking, period calendar, reproductive health education, and secure records.</p>
        </div>
        <span className="badge badge-teal"><Lock size={13} /> Private to your account</span>
      </div>

      <DisclaimerBanner tone="info" title="Educational & Tracking Support">
        Cycle estimates are calculated strictly from your own logged entries and are for awareness only — not for medical diagnosis or contraception.
      </DisclaimerBanner>

      {error && <div className="banner banner-danger">{error}</div>}
      {notice && <div className="banner banner-success">{notice}</div>}

      <div className="tabs">
        <button type="button" className={`tab-btn${tab === 'calendar' ? ' active' : ''}`} onClick={() => setTab('calendar')}>
          Cycle Tracker & Calendar
        </button>
        <button type="button" className={`tab-btn${tab === 'education' ? ' active' : ''}`} onClick={() => setTab('education')}>
          PCOS, Pregnancy & Health Guides
        </button>
        <button type="button" className={`tab-btn${tab === 'records' ? ' active' : ''}`} onClick={() => setTab('records')}>
          Private Health Records ({records.length})
        </button>
      </div>

      {tab === 'calendar' && (
        <>
          <div className="grid grid-3 mb-4">
            <div className="stat-card">
              <div>
                <div className="stat-value">{stats.total_logged || 0}</div>
                <div className="stat-label">Cycles Logged</div>
              </div>
              <div className="module-icon"><CalendarDays size={20} /></div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-value">{stats.average_cycle_days ? `${stats.average_cycle_days} days` : '—'}</div>
                <div className="stat-label">Average Cycle Length</div>
              </div>
              <div className="module-icon sage"><HeartPulse size={20} /></div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-value" style={{ fontSize: '1.15rem' }}>
                  {stats.next_estimated_start || 'Log 2+ cycles'}
                </div>
                <div className="stat-label">Estimated Next Start</div>
              </div>
              <div className="module-icon sky"><CalendarDays size={20} /></div>
            </div>
          </div>

          <div className="grid grid-2 mb-4">
            <div className="card">
              <div className="card-header">
                <h3>Period Calendar</h3>
                <div className="utility-row">
                  <button type="button" className="icon-btn" onClick={prevMonth} aria-label="Previous month">
                    <ChevronLeft size={16} />
                  </button>
                  <strong style={{ minWidth: 132, textAlign: 'center', fontSize: '0.92rem' }}>{monthLabel}</strong>
                  <button type="button" className="icon-btn" onClick={nextMonth} aria-label="Next month">
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
              <div className="calendar-grid">
                {DOW.map((d) => (
                  <div key={d} className="calendar-dow">{d}</div>
                ))}
                {cells.map((cell, idx) => {
                  if (!cell) return <div key={`empty-${idx}`} className="calendar-day muted" />;
                  const isPeriod = periodDays.has(cell.iso);
                  const isPred = !isPeriod && predictedDays.has(cell.iso);
                  const isToday = cell.iso === todayIso;
                  return (
                    <div
                      key={cell.iso}
                      className={`calendar-day${isPeriod ? ' period' : ''}${isPred ? ' predicted' : ''}${isToday ? ' today' : ''}`}
                    >
                      {cell.day}
                    </div>
                  );
                })}
              </div>
              <div className="utility-row mt-3 text-muted" style={{ fontSize: '0.8rem' }}>
                <span className="badge" style={{ background: '#f6e6e8', color: '#7a2d37' }}>Logged period</span>
                <span className="badge badge-teal">Estimated upcoming</span>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3>Log Menstrual Cycle</h3>
              </div>
              <form onSubmit={handleAddCycle} className="form-grid">
                <div className="field">
                  <label>Start Date *</label>
                  <input
                    type="date"
                    value={cycleForm.start_date}
                    onChange={(e) => setCycleForm((f) => ({ ...f, start_date: e.target.value }))}
                    required
                  />
                </div>
                <div className="field">
                  <label>End Date</label>
                  <input
                    type="date"
                    value={cycleForm.end_date}
                    onChange={(e) => setCycleForm((f) => ({ ...f, end_date: e.target.value }))}
                  />
                </div>
                <div className="field full">
                  <label>Flow Intensity</label>
                  <select
                    value={cycleForm.flow_intensity}
                    onChange={(e) => setCycleForm((f) => ({ ...f, flow_intensity: e.target.value }))}
                  >
                    <option value="spotting">Spotting</option>
                    <option value="light">Light</option>
                    <option value="medium">Medium</option>
                    <option value="heavy">Heavy</option>
                  </select>
                </div>
                <div className="field full">
                  <label>Symptoms (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g., cramps, fatigue, headache"
                    value={cycleForm.symptoms}
                    onChange={(e) => setCycleForm((f) => ({ ...f, symptoms: e.target.value }))}
                  />
                </div>
                <div className="field full">
                  <label>Private Notes</label>
                  <textarea
                    placeholder="Optional personal notes"
                    value={cycleForm.notes}
                    onChange={(e) => setCycleForm((f) => ({ ...f, notes: e.target.value }))}
                  />
                </div>
                <div className="full">
                  <button type="submit" className="btn btn-primary">
                    <Plus size={16} /> Save Cycle Entry
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Cycle History</h3>
            </div>
            {cycles.length === 0 ? (
              <EmptyState
                icon={HeartPulse}
                title="No menstrual cycle entries yet"
                description="Log at least two cycle start dates to see your average cycle length and an estimated next start date."
              />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Start Date</th>
                      <th>End Date</th>
                      <th>Flow</th>
                      <th>Symptoms / Notes</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cycles.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.start_date}</strong></td>
                        <td>{c.end_date || '—'}</td>
                        <td><span className="badge badge-neutral">{c.flow_intensity}</span></td>
                        <td>
                          {c.symptoms && <div>{c.symptoms}</div>}
                          {c.notes && <div className="text-muted">{c.notes}</div>}
                          {!c.symptoms && !c.notes && '—'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => handleDeleteCycle(c.id)}>
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {tab === 'education' && (
        <div className="grid grid-2">
          {articles.map((art) => (
            <div className="card" key={art.id}>
              <span className="badge badge-teal">{art.category}</span>
              <h3 className="mt-2">{art.title}</h3>
              <p className="text-secondary mt-2" style={{ fontSize: '0.9rem' }}>{art.summary}</p>
              <ul style={{ margin: '12px 0 0', paddingLeft: 18, color: 'var(--color-text-secondary)', fontSize: '0.88rem' }}>
                {art.points.map((pt, i) => (
                  <li key={i} style={{ marginBottom: 6 }}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {tab === 'records' && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-header">
              <h3>Add Private Women&apos;s Health Record</h3>
            </div>
            <form onSubmit={handleAddPrivateRecord} className="form-grid">
              <div className="field full">
                <label>Title *</label>
                <input
                  type="text"
                  placeholder="e.g., Ultrasound report, Gynecology visit"
                  value={recForm.title}
                  onChange={(e) => setRecForm((f) => ({ ...f, title: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label>Date</label>
                <input
                  type="date"
                  value={recForm.record_date}
                  onChange={(e) => setRecForm((f) => ({ ...f, record_date: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Doctor / Clinic</label>
                <input
                  type="text"
                  value={recForm.provider}
                  onChange={(e) => setRecForm((f) => ({ ...f, provider: e.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="field full">
                <label>Attach File (PDF, JPG, PNG — max 10 MB)</label>
                <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setRecFile(e.target.files?.[0] || null)} />
              </div>
              <div className="field full">
                <label>Private Notes</label>
                <textarea value={recForm.notes} onChange={(e) => setRecForm((f) => ({ ...f, notes: e.target.value }))} />
              </div>
              <div className="full">
                <button type="submit" className="btn btn-primary">
                  <Lock size={15} /> Save Privately
                </button>
              </div>
            </form>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Saved Private Records</h3>
            </div>
            {records.length === 0 ? (
              <EmptyState
                icon={Lock}
                title="No private records uploaded"
                description="Store gynecology prescriptions, ultrasound summaries, or prenatal notes securely here."
              />
            ) : (
              <div className="list-stack">
                {records.map((r) => (
                  <div className="list-item" key={r.id}>
                    <div>
                      <strong>{r.title}</strong>
                      <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                        {r.record_date} {r.provider ? `• ${r.provider}` : ''}
                      </div>
                      {r.notes && <div className="text-secondary mt-2" style={{ fontSize: '0.86rem' }}>{r.notes}</div>}
                    </div>
                    <div className="utility-row">
                      {r.file_name && (
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => downloadProtectedFile(`/api/records/${r.id}/file`, r.file_name)}
                        >
                          <Download size={14} /> File
                        </button>
                      )}
                      <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => handleDeleteRecord(r.id)}>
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
    </div>
  );
}
