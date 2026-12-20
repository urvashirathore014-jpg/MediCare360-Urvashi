import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Menu, Search, Type } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { LANGUAGES, t } from '../data/i18n';

export default function Topbar({ onMenuToggle }) {
  const { user } = useAuth();
  const { language, setLanguage, fontScale, setFontScale } = usePreferences();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [showSearch, setShowSearch] = useState(false);

  const [showNotifs, setShowNotifs] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const searchRef = useRef(null);
  const notifRef = useRef(null);

  const loadNotifications = async () => {
    try {
      const data = await apiRequest('/api/notifications');
      setNotifications(data.notifications || []);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSearch(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const data = await apiRequest(`/api/search?q=${encodeURIComponent(query.trim())}`);
        setResults(data.results || []);
        setShowSearch(true);
      } catch {
        setResults([]);
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [query]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PUT' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // silent
    }
  };

  const cycleFont = () => {
    const order = ['normal', 'large', 'xlarge'];
    const next = order[(order.indexOf(fontScale) + 1) % order.length];
    setFontScale(next);
  };

  const initials = (user?.full_name || user?.email || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="mobile-menu-btn" onClick={onMenuToggle} aria-label="Toggle navigation">
          <Menu size={20} />
        </button>

        <div className="search-wrap" ref={searchRef}>
          <Search size={16} className="search-icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => query.trim() && setShowSearch(true)}
            placeholder={t(language, 'searchPlaceholder')}
            aria-label="Search across MediCare360"
          />
          {showSearch && (
            <div className="search-dropdown">
              {results.length === 0 ? (
                <div style={{ padding: '12px 14px' }} className="text-muted">
                  No matching items found.
                </div>
              ) : (
                results.map((item, idx) => (
                  <button
                    key={`${item.type}-${idx}`}
                    type="button"
                    className="search-result-item"
                    onClick={() => {
                      setShowSearch(false);
                      setQuery('');
                      navigate(item.route);
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--color-text)' }}>
                        {item.title}
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                        {item.subtitle}
                      </div>
                    </div>
                    <span className="badge badge-teal">{item.type}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="topbar-right">
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          aria-label="Language selector"
          style={{
            padding: '7px 10px',
            borderRadius: '8px',
            border: '1px solid var(--color-border)',
            background: 'var(--color-surface)',
            color: 'var(--color-text)',
            fontSize: '0.84rem',
          }}
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="icon-btn"
          onClick={cycleFont}
          title={`Text size: ${fontScale} (click to adjust)`}
          aria-label="Adjust text size"
        >
          <Type size={18} />
        </button>

        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              const next = !showNotifs;
              setShowNotifs(next);
              if (next) loadNotifications();
            }}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="notif-dot" />}
          </button>

          {showNotifs && (
            <div
              className="search-dropdown"
              style={{ left: 'auto', right: 0, width: 320, padding: 10 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px 10px' }}>
                <strong style={{ fontSize: '0.9rem' }}>Reminders & Alerts</strong>
                {unreadCount > 0 && (
                  <button type="button" className="btn btn-sm btn-soft" onClick={markAllRead}>
                    <CheckCheck size={14} /> Mark all read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="text-muted" style={{ padding: '14px 8px', textAlign: 'center' }}>
                  No reminders yet. Add a medicine refill date or appointment to get notified.
                </div>
              ) : (
                <div className="list-stack" style={{ gap: 6 }}>
                  {notifications.slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: '9px 10px',
                        borderRadius: 8,
                        background: n.is_read ? 'var(--color-surface)' : 'var(--color-teal-soft)',
                        border: '1px solid var(--color-border)',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{n.title}</div>
                      <div className="text-muted" style={{ fontSize: '0.78rem', marginTop: 2 }}>
                        {n.message}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/settings')}
          style={{
            border: 'none',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
            padding: '2px 4px',
          }}
          aria-label="Open profile and settings"
        >
          <div className="avatar">{initials}</div>
        </button>
      </div>
    </header>
  );
}
