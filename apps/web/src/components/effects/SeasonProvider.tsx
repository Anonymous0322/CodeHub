'use client';

import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getSupabase } from '@/lib/supabase';
import { SeasonEffect, type SeasonMode } from '@/components/effects/SeasonEffect';
import { isSeasonMode, SEASON_MODE_EVENT, SEASON_MODE_STORAGE_KEY } from '@/components/effects/seasonSettings';

const EFFECTS_ENABLED_STORAGE_KEY = 'codehub-effects-enabled';

interface SeasonSettings {
  effectsEnabled: boolean;
  setEffectsEnabled: (enabled: boolean) => void;
}

const SeasonSettingsContext = createContext<SeasonSettings>({
  effectsEnabled: true,
  setEffectsEnabled: () => {},
});

export function useSeasonSettings() {
  return useContext(SeasonSettingsContext);
}

export function SeasonProvider({ children }: { children: ReactNode }) {
  const [season, setSeason] = useState<SeasonMode>('winter');
  const [effectsEnabled, setEffectsEnabledState] = useState<boolean | null>(null);
  const changedLocally = useRef(false);

  useEffect(() => {
    try {
      const savedPreference = window.localStorage.getItem(EFFECTS_ENABLED_STORAGE_KEY);
      setEffectsEnabledState(savedPreference !== 'false');
    } catch (error) {
      console.error('Mavsumiy effekt sozlamasini o‘qib bo‘lmadi.', error);
      setEffectsEnabledState(true);
    }

    const handleEffectsStorage = (event: StorageEvent) => {
      if (event.key === EFFECTS_ENABLED_STORAGE_KEY) {
        setEffectsEnabledState(event.newValue !== 'false');
      }
    };
    window.addEventListener('storage', handleEffectsStorage);

    try {
      const saved = window.localStorage.getItem(SEASON_MODE_STORAGE_KEY);
      if (isSeasonMode(saved)) {
        console.log('[SeasonProvider] Active season from localStorage:', saved);
        setSeason(saved);
      }
    } catch {
      // Continue with the database preference when browser storage is unavailable.
    }

    const handleSeasonChange = (event: Event) => {
      const mode = (event as CustomEvent<unknown>).detail;
      let storedMode: string | null = null;
      try {
        storedMode = window.localStorage.getItem(SEASON_MODE_STORAGE_KEY);
      } catch {
        // A custom event may still carry the updated mode when storage is unavailable.
      }
      const nextMode = isSeasonMode(mode) ? mode : storedMode;
      if (!isSeasonMode(nextMode)) return;
      changedLocally.current = true;
      setSeason(nextMode);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== SEASON_MODE_STORAGE_KEY || !isSeasonMode(event.newValue)) return;
      changedLocally.current = true;
      setSeason(event.newValue);
    };

    window.addEventListener(SEASON_MODE_EVENT, handleSeasonChange);
    window.addEventListener('storage', handleStorage);

    let active = true;
    void (async () => {
      try {
        const { data, error } = await getSupabase()
          .from('site_settings')
          .select('season_mode')
          .eq('id', 'default')
          .maybeSingle();
        if (active && !changedLocally.current && !error && isSeasonMode(data?.season_mode)) {
          console.log('[SeasonProvider] Active season from Supabase:', data.season_mode);
          setSeason(data.season_mode);
          try {
            window.localStorage.setItem(SEASON_MODE_STORAGE_KEY, data.season_mode);
          } catch {
            // Supabase remains the source of truth if local storage is unavailable.
          }
        }
      } catch {
        // The local preference remains available when Supabase is not configured.
      }
    })();

    return () => {
      active = false;
      window.removeEventListener('storage', handleEffectsStorage);
      window.removeEventListener(SEASON_MODE_EVENT, handleSeasonChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setEffectsEnabled = useCallback((enabled: boolean) => {
    setEffectsEnabledState(enabled);
    try {
      window.localStorage.setItem(EFFECTS_ENABLED_STORAGE_KEY, String(enabled));
    } catch (error) {
      console.error('Mavsumiy effekt sozlamasini saqlab bo‘lmadi.', error);
      throw error;
    }
  }, []);

  return (
    <SeasonSettingsContext.Provider value={{ effectsEnabled: effectsEnabled === true, setEffectsEnabled }}>
      <SeasonEffect season={season} effectsEnabled={effectsEnabled === true} />
      {children}
    </SeasonSettingsContext.Provider>
  );
}
