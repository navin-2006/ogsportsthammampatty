import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured, STORE_INFO } from '../lib/supabase';

const SettingsContext = createContext(null);

const DEFAULT_SETTINGS = {
  shop_name: STORE_INFO.name,
  tagline: STORE_INFO.tagline,
  logo_url: '',
  phone: STORE_INFO.phoneDisplay,
  owner_mobile: STORE_INFO.phoneDisplay,
  email: '',
  address: STORE_INFO.address,
  upi_id: '6381399295@okicici',
  instagram_url: '',
  facebook_url: '',
  youtube_url: '',
  whatsapp_number: '916381399295',
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const refreshSettings = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const { data, error } = await supabase
        .from('website_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (!error && data) {
        setSettings((prev) => ({
          ...prev,
          ...data,
        }));
      }
    } catch {
      // keep defaults if table hasn't been created yet
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
