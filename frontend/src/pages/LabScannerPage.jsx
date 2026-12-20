import React, { useEffect, useState } from 'react';
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Download, FileScan, RefreshCw, Trash2, Upload } from 'lucide-react';
import { apiRequest, downloadProtectedFile } from '../api/client';
import DisclaimerBanner from '../components/DisclaimerBanner';
import EmptyState from '../components/EmptyState';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function LabScannerPage() {
  const [reports, setReports] = useState([]);
  const [ocrStatus, setOcrStatus] = useState({ pdf_extraction: false, image_ocr: false });
  const [selectedReport, setSelectedReport] = useState(null);
  const [selectedResults, setSelectedResults] = useState([]);
  const [editText, setEditText] = useState('');
  const [compareSeries, setCompareSeries] = useState([]);
  const [activeMetric, setActiveMetric] = useState('');

  const [file, setFile] = useState(null);
  const [reportTitle, setReportTitle] = useState('');
  const [labName, setLabName] = useState('');
  const [reportDate, setReportDate] = useState(new Date().toISOString().slice(0, 10));
  const [manualText, setManualText] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [warning, setWarning] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadReports = async () => {
    try {
      const [repData, cmpData] = await Promise.all([
        apiRequest('/api/lab-reports'),
        apiRequest('/api/lab-reports/compare'),
      ]);
      setReports(repData.reports || []);
      if (repData.ocr) setOcrStatus(repData.ocr);
      const series = cmpData.series || [];
      setCompareSeries(series);
      if (series.length > 0 && !activeMetric) {
        setActiveMetric(series[0].test_name);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const openReport = async (id) => {
    setError('');
    try {
      const data = await apiRequest(`/api/lab-reports/${id}`);
      setSelectedReport(data.report);
      setSelectedResults(data.results || []);
      setEditText(data.report.raw_text || '');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setError('');
    setWarning('');
    setNotice('');
    if (!file && !manualText.trim()) {
      setError('Please upload a PDF, JPG, or PNG report file, or paste extracted report text.');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      if (file) fd.append('file', file);
      if (reportTitle.trim()) fd.append('report_title', reportTitle.trim());
      if (labName.trim()) fd.append('lab_name', labName.trim());
      fd.append('report_date', reportDate);
      if (manualText.trim()) fd.append('manual_text', manualText.trim());

      const data = await apiRequest('/api/lab-reports', { method: 'POST', body: fd });
      setSelectedReport(data.report);
      setSelectedResults(data.results || []);
      setEditText(data.report.raw_text || '');
      if (data.warning) setWarning(data.warning);
      setNotice('Lab report processed and saved securely.');
      setFile(null);
      setReportTitle('');
      setLabName('');
      setManualText('');
      loadReports();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReparse = async () => {
    if (!selectedReport) return;
    setError('');
    setNotice('');
    try {
      const data = await apiRequest(`/api/lab-reports/${selectedReport.id}/reparse`, {
        method: 'POST',
        body: { raw_text: editText },
      });
      setSelectedReport(data.report);
      setSelectedResults(data.results || []);
      setNotice('Report text verified and re-parsed.');
      loadReports();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/api/lab-reports/${id}`, { method: 'DELETE' });
      if (selectedReport?.id === id) {
        setSelectedReport(null);
        setSelectedResults([]);
      }
      loadReports();
    } catch (err) {
      setError(err.message);
    }
  };

  const currentSeries = compareSeries.find((s) => s.test_name === activeMetric);
  const chartData = currentSeries
    ? {
        labels: currentSeries.points.map((p) => p.report_date),
        datasets: [
          {
            label: `${currentSeries.test_name} ${currentSeries.unit ? `(${currentSeries.unit})` : ''}`,
            data: currentSeries.points.map((p) => p.value),
            borderColor: '#2e6f73',
            backgroundColor: 'rgba(46, 111, 115, 0.14)',
            tension: 0.25,
            pointRadius: 5,
            fill: true,
          },
        ],
      }
    : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Lab Report Scanner</h1>
          <p>Upload PDF, JPG, or PNG lab reports to extract values, highlight out-of-range markers, and track trends.</p>
        </div>
        <div className="utility-row">
          <span className={`badge ${ocrStatus.pdf_extraction ? 'badge-success' : 'badge-warning'}`}>
            PDF Extract: {ocrStatus.pdf_extraction ? 'Ready' : 'Unavailable'}
          </span>
          <span className={`badge ${ocrStatus.image_ocr ? 'badge-success' : 'badge-warning'}`}>
            Image OCR: {ocrStatus.image_ocr ? 'Tesseract Ready' : 'Install Tesseract / Manual Paste'}
          </span>
        </div>
      </div>

      <DisclaimerBanner tone="warning" title="Verification Disclaimer">
        Automated OCR extraction and plain-language interpretation may contain errors and must <strong>always</strong> be verified against the original laboratory report and reviewed with a qualified healthcare professional.
      </DisclaimerBanner>

      {error && <div className="banner banner-danger">{error}</div>}
      {warning && <div className="banner banner-warning">{warning}</div>}
      {notice && <div className="banner banner-success">{notice}</div>}

      <div className="grid grid-2 mb-4">
        <div className="card">
          <div className="card-header">
            <h3>Upload &amp; Scan Report</h3>
          </div>
          <form onSubmit={handleUpload} className="form-grid">
            <div className="field full">
              <label>Report Title</label>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder="e.g., Complete Blood Count (CBC)"
              />
            </div>
            <div className="field">
              <label>Laboratory Name</label>
              <input type="text" value={labName} onChange={(e) => setLabName(e.target.value)} placeholder="Optional" />
            </div>
            <div className="field">
              <label>Report Date *</label>
              <input type="date" required value={reportDate} onChange={(e) => setReportDate(e.target.value)} />
            </div>
            <div className="field full">
              <label>Upload File (PDF, JPG, PNG — max 10 MB)</label>
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
            <div className="field full">
              <label>Or Paste Report Text (optional fallback for verification)</label>
              <textarea
                placeholder={'Example format:\nHemoglobin    11.8    g/dL    12.0 - 15.5\nFasting Blood Sugar   94   mg/dL   70 - 100'}
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
              />
            </div>
            <div className="full">
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Upload size={16} /> {submitting ? 'Scanning…' : 'Scan & Save Report'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Saved Reports ({reports.length})</h3>
          </div>
          {reports.length === 0 ? (
            <EmptyState
              icon={FileScan}
              title="No reports scanned yet"
              description="Upload a lab report or paste report text to automatically identify test values, units, and stated reference ranges."
            />
          ) : (
            <div className="list-stack">
              {reports.map((r) => (
                <div
                  className="list-item"
                  key={r.id}
                  style={{
                    borderColor: selectedReport?.id === r.id ? 'var(--color-teal)' : undefined,
                    background: selectedReport?.id === r.id ? 'var(--color-teal-soft)' : undefined,
                    cursor: 'pointer',
                  }}
                  onClick={() => openReport(r.id)}
                >
                  <div>
                    <strong>{r.report_title}</strong>
                    <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                      {r.report_date} {r.lab_name ? `• ${r.lab_name}` : ''} • {r.ocr_method}
                    </div>
                  </div>
                  <div className="utility-row" onClick={(e) => e.stopPropagation()}>
                    <span className={`badge ${r.abnormal_count > 0 ? 'badge-warning' : 'badge-success'}`}>
                      {r.abnormal_count > 0 ? `${r.abnormal_count} flagged` : `${r.total_tests} tests`}
                    </span>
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

      {/* Detailed Report View */}
      {selectedReport && (
        <div className="card mb-4">
          <div className="card-header">
            <div>
              <h2>{selectedReport.report_title}</h2>
              <div className="card-subtitle">
                {selectedReport.report_date} {selectedReport.lab_name ? `• ${selectedReport.lab_name}` : ''} • Method: {selectedReport.ocr_method}
              </div>
            </div>
            {selectedReport.stored_path && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => downloadProtectedFile(`/api/lab-reports/${selectedReport.id}/file`, selectedReport.file_name)}
              >
                <Download size={14} /> Original File
              </button>
            )}
          </div>

          <div className="banner banner-info">
            <div>
              <strong>Plain-Language Summary:</strong> {selectedReport.summary}
            </div>
          </div>

          {selectedResults.length === 0 ? (
            <EmptyState
              icon={FileScan}
              title="No structured rows detected automatically"
              description="Edit or paste the extracted report text below (one test per line with value, unit, and range) and click Re-parse."
            />
          ) : (
            <div className="table-wrap mb-4">
              <table>
                <thead>
                  <tr>
                    <th>Test Name</th>
                    <th>Result</th>
                    <th>Reference Range</th>
                    <th>Status</th>
                    <th>Simple Explanation</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedResults.map((row) => (
                    <tr key={row.id} className={row.status === 'low' || row.status === 'high' ? 'row-flagged' : ''}>
                      <td><strong>{row.test_name}</strong></td>
                      <td>{row.value_text} {row.unit}</td>
                      <td className="text-muted">{row.reference_range || '—'}</td>
                      <td>
                        <span
                          className={`badge ${
                            row.status === 'low' || row.status === 'high'
                              ? 'badge-danger'
                              : row.status === 'normal'
                              ? 'badge-success'
                              : 'badge-neutral'
                          }`}
                        >
                          {row.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="text-secondary" style={{ fontSize: '0.84rem', maxWidth: 340 }}>
                        {row.explanation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="field">
            <label>Extracted Text (verify &amp; edit if OCR missed any value)</label>
            <textarea
              style={{ minHeight: 120, fontFamily: 'monospace', fontSize: '0.84rem' }}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
            />
            <div className="mt-2">
              <button type="button" className="btn btn-soft btn-sm" onClick={handleReparse}>
                <RefreshCw size={14} /> Re-parse Verified Text
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Historical Comparison Chart */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>Historical Lab Value Comparison</h3>
            <div className="card-subtitle">Compare biomarkers across your previously scanned reports</div>
          </div>
          {compareSeries.length > 0 && (
            <select
              value={activeMetric}
              onChange={(e) => setActiveMetric(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--color-border-strong)', background: '#fff' }}
            >
              {compareSeries.map((s) => (
                <option key={s.test_name} value={s.test_name}>
                  {s.test_name} ({s.points.length} reading{s.points.length > 1 ? 's' : ''})
                </option>
              ))}
            </select>
          )}
        </div>
        {chartData ? (
          <div style={{ maxHeight: 300 }}>
            <Line
              data={chartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'top' } },
                scales: { y: { beginAtZero: false } },
              }}
              height={260}
            />
          </div>
        ) : (
          <EmptyState
            icon={FileScan}
            title="Not enough historical data yet"
            description="Upload two or more reports containing the same test name to visualize changes over time."
          />
        )}
      </div>
    </div>
  );
}
