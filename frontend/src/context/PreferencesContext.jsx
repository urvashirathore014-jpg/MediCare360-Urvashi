import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const { user } = useAuth();
  const [language, setLanguage] = useState(() => localStorage.getItem('mc360_lang') || 'en');
  const [fontScale, setFontScale] = useState(() => localStorage.getItem('mc360_font') || 'normal');
  const [lowBandwidth, setLowBandwidth] = useState(() => localStorage.getItem('mc360_lowbw') === 'true');

  useEffect(() => {
    if (user) {
      if (user.preferred_language) setLanguage(user.preferred_language);
      if (user.font_scale) setFontScale(user.font_scale);
      if (typeof user.low_bandwidth_mode === 'boolean') setLowBandwidth(user.low_bandwidth_mode);
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem('mc360_lang', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('mc360_font', fontScale);
    document.documentElement.setAttribute('data-font-scale', fontScale);
  }, [fontScale]);

  useEffect(() => {
    localStorage.setItem('mc360_lowbw', String(lowBandwidth));
    document.documentElement.setAttribute('data-low-bandwidth', String(lowBandwidth));
  }, [lowBandwidth]);

  return (
    <PreferencesContext.Provider
      value={{
        language,
        setLanguage,
        fontScale,
        setFontScale,
        lowBandwidth,
        setLowBandwidth,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}
