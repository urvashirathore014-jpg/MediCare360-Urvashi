import React, { useEffect, useState } from 'react';
import { Download, FolderHeart, Lock, Plus, Trash2 } from 'lucide-react';
import { apiRequest, downloadProtectedFile } from '../api/client';
import EmptyState from '../components/EmptyState';

const CATEGORIES = [
  { value: 'all', label: 'All Records' },
  { value: 'general', label: 'General' },
  { value: 'prescription', label: 'Prescriptions' },
  { value: 'lab_report', label: 'Lab Reports' },
  { value: 'womens_health', label: "Women's Health" },
  { value: 'elderly_care', label: 'Elderly Care' },
  { value: 'vaccination', label: 'Vaccinations' },
];

export default function HealthRecordsPage() {
  const [records, setRecords] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [form, setForm] = useState({
    title: '',
    category: 'general',
    record_date: new Date().toISOString().slice(0, 10),
    provider: '',
    notes: '',
    is_private: true,
  });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadRecords = async (cat = categoryFilter) => {
    try {
      const data = await apiRequest(`/api/records?category=${encodeURIComponent(cat)}`);
      setRecords(data.records || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadRecords(categoryFilter);
  }, [categoryFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!form.title.trim()) {
      setError('Please enter a record title.');
      return;
    }
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('category', form.category);
      fd.append('record_date', form.record_date);
      fd.append('provider', form.provider);
      fd.append('notes', form.notes);
      fd.append('is_private', String(form.is_private));
      if (file) fd.append('file', file);
      await apiRequest('/api/records', { method: 'POST', body: fd });
      setForm({
        title: '',
        category: 'general',
        record_date: new Date().toISOString().slice(0, 10),
        provider: '',
        notes: '',
        is_private: true,
      });
      setFile(null);
      setNotice('Health record stored securely.');
      loadRecords(categoryFilter);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/api/records/${id}`, { method: 'DELETE' });
      loadRecords(categoryFilter);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Health Records</h1>
          <p>Centralized, private storage for medical documents, prescriptions, vaccinations, and visit notes.</p>
        </div>
        <span className="badge badge-teal"><Lock size={13} /> Encrypted per-user isolation</span>
      </div>

      {error && <div className="banner banner-danger">{error}</div>}
      {notice && <div className="banner banner-success">{notice}</div>}

      <div className="grid grid-2" style={{ gridTemplateColumns: '400px minmax(0, 1fr)' }}>
        <div className="card" style={{ alignSelf: 'start' }}>
          <div className="card-header">
            <h3>Add New Record</h3>
          </div>
          <form onSubmit={handleSubmit} className="form-grid">
            <div className="field full">
              <label>Record Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g., Annual Check-up Summary"
              />
            </div>
            <div className="field">
              <label>Category</label>
              <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.filter((c) => c.value !== 'all').map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Date</label>
              <input type="date" value={form.record_date} onChange={(e) => setForm((f) => ({ ...f, record_date: e.target.value }))} />
            </div>
            <div className="field full">
              <label>Doctor / Hospital / Lab</label>
              <input type="text" value={form.provider} onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))} placeholder="Optional" />
            </div>
            <div className="field full">
              <label>Attach File (PDF, PNG, JPG, TXT — max 10 MB)</label>
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
            <div className="field full">
              <label>Notes</label>
              <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="field full">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={form.is_private} onChange={(e) => setForm((f) => ({ ...f, is_private: e.target.checked }))} />
                Mark as private record
              </label>
            </div>
            <div className="full">
              <button type="submit" className="btn btn-primary"><Plus size={15} /> Save Record</button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Record History ({records.length})</h3>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--color-border-strong)', background: '#fff' }}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          {records.length === 0 ? (
            <EmptyState
              icon={FolderHeart}
              title="No health records in this category"
              description="Upload prescriptions, discharge summaries, immunization cards, or private visit notes to keep them organized."
            />
          ) : (
            <div className="list-stack">
              {records.map((r) => (
                <div className="list-item" key={r.id}>
                  <div>
                    <div className="utility-row">
                      <strong>{r.title}</strong>
                      <span className="badge badge-teal">{r.category.replace('_', ' ')}</span>
                      {r.is_private && <span className="badge badge-neutral"><Lock size={11} /> Private</span>}
                    </div>
                    <div className="text-muted mt-2" style={{ fontSize: '0.82rem' }}>
                      {r.record_date} {r.provider ? `• ${r.provider}` : ''}
                      {r.file_name ? ` • ${r.file_name}` : ''}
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
                        <Download size={14} /> Download
                      </button>
                    )}
                    <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => handleDelete(r.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
