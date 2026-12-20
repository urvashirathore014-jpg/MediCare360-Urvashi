import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PreferencesProvider } from './context/PreferencesContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import WomensHealthPage from './pages/WomensHealthPage';
import RuralHealthPage from './pages/RuralHealthPage';
import PharmacyPage from './pages/PharmacyPage';
import ElderlyCarePage from './pages/ElderlyCarePage';
import MedicalAIPage from './pages/MedicalAIPage';
import LabScannerPage from './pages/LabScannerPage';
import SymptomTrackerPage from './pages/SymptomTrackerPage';
import HealthRecordsPage from './pages/HealthRecordsPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';

export default function App() {
  return (
    <AuthProvider>
      <PreferencesProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<AuthPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/womens-health" element={<WomensHealthPage />} />
              <Route path="/rural-health" element={<RuralHealthPage />} />
              <Route path="/pharmacy" element={<PharmacyPage />} />
              <Route path="/elderly-care" element={<ElderlyCarePage />} />
              <Route path="/medical-ai" element={<MedicalAIPage />} />
              <Route path="/lab-scanner" element={<LabScannerPage />} />
              <Route path="/symptom-tracker" element={<SymptomTrackerPage />} />
              <Route path="/records" element={<HealthRecordsPage />} />
              <Route path="/settings" element={<ProfileSettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </PreferencesProvider>
    </AuthProvider>
  );
}
