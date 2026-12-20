import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Bot,
  FileScan,
  FolderHeart,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MapPinHouse,
  Pill,
  Settings,
  ShieldPlus,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { t } from '../data/i18n';

export default function Sidebar({ isOpen, onClose }) {
  const { logout } = useAuth();
  const { language } = usePreferences();

  const mainNav = [
    { to: '/dashboard', label: t(language, 'dashboard'), icon: LayoutDashboard },
  ];

  const moduleNav = [
    { to: '/womens-health', label: t(language, 'womensHealth'), icon: HeartPulse },
    { to: '/rural-health', label: t(language, 'ruralHealth'), icon: MapPinHouse },
    { to: '/pharmacy', label: t(language, 'pharmacy'), icon: Pill },
    { to: '/elderly-care', label: t(language, 'elderlyCare'), icon: UsersRound },
    { to: '/medical-ai', label: t(language, 'medicalAI'), icon: Bot },
    { to: '/lab-scanner', label: t(language, 'labScanner'), icon: FileScan },
    { to: '/symptom-tracker', label: t(language, 'symptomTracker'), icon: Activity },
  ];

  const accountNav = [
    { to: '/records', label: t(language, 'healthRecords'), icon: FolderHeart },
    { to: '/settings', label: t(language, 'profileSettings'), icon: Settings },
  ];

  const renderLinks = (items) =>
    items.map(({ to, label, icon: Icon }) => (
      <NavLink
        key={to}
        to={to}
        onClick={onClose}
        className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
      >
        <Icon size={18} strokeWidth={1.9} />
        <span>{label}</span>
      </NavLink>
    ));

  return (
    <>
      <div className={`sidebar-backdrop${isOpen ? ' open' : ''}`} onClick={onClose} />
      <aside className={`sidebar${isOpen ? ' open' : ''}`} aria-label="Main Navigation">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <ShieldPlus size={22} strokeWidth={2.1} />
          </div>
          <div className="brand-text">
            <strong>MediCare360</strong>
            <span>Smart Healthcare Platform</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {renderLinks(mainNav)}
          <div className="nav-section-label">Healthcare Modules</div>
          {renderLinks(moduleNav)}
          <div className="nav-section-label">Personal</div>
          {renderLinks(accountNav)}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="btn btn-secondary" style={{ width: '100%' }} onClick={logout}>
            <LogOut size={16} />
            <span>{t(language, 'signOut')}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
