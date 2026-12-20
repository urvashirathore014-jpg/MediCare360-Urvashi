import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bot,
  CalendarDays,
  FileScan,
  FolderHeart,
  HeartPulse,
  MapPinHouse,
  Pill,
  UsersRound,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { t } from '../data/i18n';
import EmptyState from '../components/EmptyState';

const SERVICE_MODULES = [
  {
    to: '/womens-health',
    title: "Women's Healthcare",
    description: 'Cycle tracking, period calendar, PCOS & pregnancy education, and private records.',
    icon: HeartPulse,
    tone: 'teal',
  },
  {
    to: '/rural-health',
    title: 'Rural Healthcare',
    description: 'Clinic directories, simple-language guides, helplines, and low-bandwidth care.',
    icon: MapPinHouse,
    tone: 'sage',
  },
  {
    to: '/pharmacy',
    title: 'Medicine & Pharmacy',
    description: 'Medicine schedules, refill reminders, safety info, and pharmacy directory.',
    icon: Pill,
    tone: 'sky',
  },
  {
    to: '/elderly-care',
    title: 'Elderly Care',
    description: 'Simplified large-text view for daily check-ins, caregivers, and reminders.',
    icon: UsersRound,
    tone: 'sage',
  },
  {
    to: '/medical-ai',
    title: 'Medical AI Assistant',
    description: 'Multilingual health education assistant with clear emergency guidance.',
    icon: Bot,
    tone: 'teal',
  },
  {
    to: '/lab-scanner',
    title: 'Lab Report Scanner',
    description: 'OCR extraction for PDF/image reports with plain-language biomarker explanations.',
    icon: FileScan,
    tone: 'sky',
  },
  {
    to: '/symptom-tracker',
    title: 'Symptom Tracker',
    description: 'Log symptoms, view severity trend charts, and review when to see a doctor.',
    icon: Activity,
    tone: 'teal',
  },
];

export default function DashboardPage() {
  const { user, databaseMode } = useAuth();
  const { language } = usePreferences();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest('/api/dashboard');
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const counts = data?.counts || {
    active_medicines: 0,
    upcoming_appointments: 0,
    lab_reports: 0,
    health_records: 0,
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>
            {t(language, 'welcome')}, {user?.full_name || 'Patient'}
          </h1>
          <p>
            Your centralized healthcare overview — real data saved securely to your account.
          </p>
        </div>
        <div className="utility-row">
          <span className="badge badge-teal">
            Database: {databaseMode === 'supabase' ? 'Supabase Cloud' : 'Local SQLite'}
          </span>
          <Link to="/lab-scanner" className="btn btn-primary btn-sm">
            <FileScan size={16} /> Scan Report
          </Link>
        </div>
      </div>

      {error && <div className="banner banner-danger">{error}</div>}

      {/* Summary KPIs */}
      <div className="grid grid-4 mb-4">
        <div className="stat-card">
          <div>
            <div className="stat-value">{counts.active_medicines}</div>
            <div className="stat-label">Active Medicines</div>
          </div>
          <div className="module-icon sky"><Pill size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-value">{counts.upcoming_appointments}</div>
            <div className="stat-label">Upcoming Appointments</div>
          </div>
          <div className="module-icon sage"><CalendarDays size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-value">{counts.lab_reports}</div>
            <div className="stat-label">Lab Reports Scanned</div>
          </div>
          <div className="module-icon"><FileScan size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-value">{counts.health_records}</div>
            <div className="stat-label">Saved Health Records</div>
          </div>
          <div className="module-icon sage"><FolderHeart size={20} /></div>
        </div>
      </div>

      {/* Seven Main Healthcare Service Cards */}
      <section className="mb-4">
        <div className="card-header" style={{ marginBottom: 12 }}>
          <h2>{t(language, 'quickAccess')}</h2>
          <span className="text-muted">7 centralized care modules</span>
        </div>
        <div className="module-grid">
          {SERVICE_MODULES.map(({ to, title, description, icon: Icon, tone }) => (
            <div className="module-card" key={to}>
              <div>
                <div className={`module-icon ${tone === 'teal' ? '' : tone}`}>
                  <Icon size={21} strokeWidth={1.9} />
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
              <Link to={to} className="btn btn-soft btn-sm" style={{ alignSelf: 'flex-start' }}>
                <span>{t(language, 'explore')}</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="card text-muted">Loading your dashboard activity…</div>
      ) : (
        <>
          {/* Activity Row 1: Reports & Medicines */}
          <div className="grid grid-2 mb-4">
            <div className="card">
              <div className="card-header">
                <div>
                  <h3>Recently Uploaded Reports</h3>
                  <div className="card-subtitle">Automated OCR lab report history</div>
                </div>
                <Link to="/lab-scanner" className="btn btn-secondary btn-sm">View all</Link>
              </div>
              {data?.recent_reports?.length ? (
                <div className="list-stack">
                  {data.recent_reports.map((r) => (
                    <div className="list-item" key={r.id}>
                      <div>
                        <strong style={{ fontSize: '0.92rem' }}>{r.report_title}</strong>
                        <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                          {r.report_date} {r.lab_name ? `• ${r.lab_name}` : ''}
                        </div>
                      </div>
                      <span className={`badge ${r.abnormal_count > 0 ? 'badge-warning' : 'badge-success'}`}>
                        {r.abnormal_count > 0 ? `${r.abnormal_count} outside range` : `${r.total_tests} parsed`}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={FileScan}
                  title="No lab reports uploaded yet"
                  description="Upload a PDF, JPG, or PNG lab report to extract values and review plain-language explanations."
                  actionLabel="Open Lab Scanner"
                  onAction={() => navigate('/lab-scanner')}
                />
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3>Medicine Reminders</h3>
                  <div className="card-subtitle">Active schedule & upcoming refills</div>
                </div>
                <Link to="/pharmacy" className="btn btn-secondary btn-sm">Manage</Link>
              </div>
              {data?.medicine_reminders?.length ? (
                <div className="list-stack">
                  {data.medicine_reminders.map((m) => (
                    <div className="list-item" key={m.id}>
                      <div>
                        <strong style={{ fontSize: '0.92rem' }}>{m.name}</strong>
                        <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                          {m.dosage ? `${m.dosage} • ` : ''}Times: {m.schedule_times}
                        </div>
                      </div>
                      {m.refill_date ? (
                        <span className="badge badge-info">Refill {m.refill_date}</span>
                      ) : (
                        <span className="badge badge-success">Active</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Pill}
                  title="No active medicine reminders"
                  description="Add your prescribed medicines to track daily schedules and refill dates safely."
                  actionLabel="Add Medicine"
                  onAction={() => navigate('/pharmacy')}
                />
              )}
            </div>
          </div>

          {/* Activity Row 2: Appointments & Recent Symptoms */}
          <div className="grid grid-2 mb-4">
            <div className="card">
              <div className="card-header">
                <div>
                  <h3>Upcoming Appointments</h3>
                  <div className="card-subtitle">Doctor visits across care modules</div>
                </div>
                <Link to="/elderly-care" className="btn btn-secondary btn-sm">Schedule</Link>
              </div>
              {data?.upcoming_appointments?.length ? (
                <div className="list-stack">
                  {data.upcoming_appointments.map((a) => (
                    <div className="list-item" key={a.id}>
                      <div>
                        <strong style={{ fontSize: '0.92rem' }}>{a.doctor_name}</strong>
                        <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                          {a.specialty || 'Consultation'} {a.facility ? `• ${a.facility}` : ''}
                        </div>
                      </div>
                      <span className="badge badge-teal">
                        {a.appointment_date} • {a.appointment_time}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={CalendarDays}
                  title="No upcoming appointments"
                  description="Keep track of upcoming hospital visits and specialist consultations here."
                  actionLabel="Add Appointment"
                  onAction={() => navigate('/elderly-care')}
                />
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3>Recent Symptom Activity</h3>
                  <div className="card-subtitle">Latest self-recorded observations</div>
                </div>
                <Link to="/symptom-tracker" className="btn btn-secondary btn-sm">Track</Link>
              </div>
              {data?.recent_symptoms?.length ? (
                <div className="list-stack">
                  {data.recent_symptoms.map((s) => (
                    <div className="list-item" key={s.id}>
                      <div>
                        <strong style={{ fontSize: '0.92rem' }}>{s.symptom_name}</strong>
                        <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                          {s.observed_date} • Duration: {s.duration_days} day(s)
                        </div>
                      </div>
                      <span className={`badge ${s.severity >= 7 ? 'badge-danger' : s.severity >= 4 ? 'badge-warning' : 'badge-success'}`}>
                        Severity {s.severity}/10
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Activity}
                  title="No symptoms recorded"
                  description="Log symptoms with duration and severity to visualize trends over time."
                  actionLabel="Log Symptom"
                  onAction={() => navigate('/symptom-tracker')}
                />
              )}
            </div>
          </div>

          {/* Health Awareness & Educational Updates */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3>Health Awareness & Educational Updates</h3>
                <div className="card-subtitle">Curated preventive health guidance</div>
              </div>
            </div>
            <div className="grid grid-2">
              {(data?.awareness_updates || []).map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: 14,
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    background: '#fafcfc',
                  }}
                >
                  <span className="badge badge-teal">{item.category}</span>
                  <h4 style={{ marginTop: 8, fontSize: '0.96rem' }}>{item.title}</h4>
                  <p className="text-muted mt-2" style={{ fontSize: '0.85rem' }}>
                    {item.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
