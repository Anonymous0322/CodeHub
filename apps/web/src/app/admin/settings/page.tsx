'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useCourseStore } from '@/store/courseStore';
import { useAuthStore } from '@/store/authStore';
import { useI18n } from '@/components/ui/providers';
import { getSupabase } from '@/lib/supabase';
import { FREE_GROQ_MODELS, FREE_OPENROUTER_MODELS } from '@/lib/admin/generatedLessonSchema';
import type { SeasonMode } from '@/components/effects/SeasonEffect';
import { isSeasonMode, SEASON_MODE_EVENT, SEASON_MODE_STORAGE_KEY } from '@/components/effects/seasonSettings';

type AiProvider = 'groq' | 'openrouter';

interface ProviderStatus {
  provider: AiProvider;
  configured: boolean;
  defaultModel: string;
  endpoint: string;
}

interface AlphabetPreview {
  records: number;
  fields: number;
  samples: { table: string; field: string; before: string; after: string }[];
}

const PREFS_KEY = 'codehub-admin-ai-prefs';

export default function AdminSettingsPage() {
  const courses = useCourseStore(state => state.courses);
  const syncError = useCourseStore(state => state.syncError);
  const coursesInitialized = useCourseStore(state => state.initialized);
  const { currentUser } = useAuthStore();
  const { tr } = useI18n();

  // AI Settings (Groq & OpenRouter — NO API keys stored in browser or DB!)
  const [statuses, setStatuses] = useState<ProviderStatus[]>([]);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [primaryProvider, setPrimaryProvider] = useState<AiProvider>('groq');
  const [groqModel, setGroqModel] = useState<string>(FREE_GROQ_MODELS[0]);
  const [openrouterModel, setOpenrouterModel] = useState<string>(FREE_OPENROUTER_MODELS[0]);
  const [allowFallback, setAllowFallback] = useState(true);
  const [maxTokens, setMaxTokens] = useState(4096);
  const [temperature, setTemperature] = useState(0.4);
  const [aiMessage, setAiMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [testingProvider, setTestingProvider] = useState<AiProvider | null>(null);

  // Website settings state
  const [siteName, setSiteName] = useState('CodeHub');
  const [siteTagline, setSiteTagline] = useState('Learn to code interactively');
  const [supportEmail, setSupportEmail] = useState('');
  const [defaultLanguage, setDefaultLanguage] = useState<'uz' | 'ru' | 'en'>('uz');
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [announcementEnabled, setAnnouncementEnabled] = useState(false);
  const [announcementText, setAnnouncementText] = useState('');
  const [siteSaving, setSiteSaving] = useState(false);
  const [siteMessage, setSiteMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [seasonMode, setSeasonMode] = useState<SeasonMode>('winter');
  const [seasonSaving, setSeasonSaving] = useState(false);
  const [seasonMessage, setSeasonMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [alphabetBusy, setAlphabetBusy] = useState(false);
  const [alphabetAction, setAlphabetAction] = useState<'preview' | 'apply' | null>(null);
  const [alphabetPreview, setAlphabetPreview] = useState<AlphabetPreview | null>(null);
  const [alphabetMessage, setAlphabetMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (!alphabetMessage || alphabetMessage.type !== 'success') return;
    const timeoutId = window.setTimeout(() => setAlphabetMessage(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [alphabetMessage]);

  useEffect(() => {
    if (!seasonMessage) return;
    const timeoutId = window.setTimeout(() => setSeasonMessage(null), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [seasonMessage]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PREFS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<{
          primaryProvider: AiProvider;
          groqModel: string;
          openrouterModel: string;
          allowFallback: boolean;
          maxTokens: number;
          temperature: number;
        }>;
        if (parsed.primaryProvider === 'groq' || parsed.primaryProvider === 'openrouter') setPrimaryProvider(parsed.primaryProvider);
        if (parsed.groqModel) setGroqModel(parsed.groqModel);
        if (parsed.openrouterModel) setOpenrouterModel(parsed.openrouterModel);
        if (typeof parsed.allowFallback === 'boolean') setAllowFallback(parsed.allowFallback);
        if (typeof parsed.maxTokens === 'number') setMaxTokens(parsed.maxTokens);
        if (typeof parsed.temperature === 'number') setTemperature(parsed.temperature);
      }
    } catch {
      // ignore
    }

    let active = true;
    void (async () => {
      try {
        const { data } = await getSupabase().auth.getSession();
        const token = data.session?.access_token;
        if (!token) return;
        const res = await fetch('/api/admin/ai/status', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!res.ok) return;
        const json = await res.json() as { providers?: ProviderStatus[] };
        if (active && Array.isArray(json.providers)) setStatuses(json.providers);
      } finally {
        if (active) setLoadingStatus(false);
      }
    })();

    void (async () => {
      try {
        const { data, error } = await getSupabase().from('site_settings').select('*').eq('id', 'default').maybeSingle();
        if (!active || error || !data) return;
        setSiteName(data.site_name || 'CodeHub');
        setSiteTagline(data.site_tagline || '');
        setSupportEmail(data.support_email || '');
        if (data.default_language === 'uz' || data.default_language === 'ru' || data.default_language === 'en') {
          setDefaultLanguage(data.default_language);
        }
        setRegistrationEnabled(Boolean(data.registration_enabled));
        setMaintenanceMode(Boolean(data.maintenance_mode));
        setAnnouncementEnabled(Boolean(data.announcement_enabled));
        setAnnouncementText(data.announcement_text || '');
        if (isSeasonMode(data.season_mode)) {
          setSeasonMode(data.season_mode);
          try {
            window.localStorage.setItem(SEASON_MODE_STORAGE_KEY, data.season_mode);
          } catch {
            // Supabase remains the source of truth if local storage is unavailable.
          }
        }
      } catch {
        // Optional migration table may not exist yet.
      }
    })();

    try {
      const savedSeason = window.localStorage.getItem(SEASON_MODE_STORAGE_KEY);
      if (isSeasonMode(savedSeason)) {
        setSeasonMode(savedSeason);
      }
    } catch {
      // The database value is loaded independently above.
    }

    return () => { active = false; };
  }, []);

  const saveAiPrefs = (e: FormEvent) => {
    e.preventDefault();
    window.localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({ primaryProvider, groqModel, openrouterModel, allowFallback, maxTokens, temperature }),
    );
    setAiMessage({ text: tr('AI generator sozlamalari saqlandi.', 'Настройки AI генератора сохранены.', 'AI generator preferences saved.'), type: 'success' });
  };

  const handleTestProvider = async (provider: AiProvider) => {
    setTestingProvider(provider);
    setAiMessage(null);
    try {
      const { data } = await getSupabase().auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error('Please sign in again.');
      const model = provider === 'groq' ? groqModel : openrouterModel;
      const res = await fetch('/api/admin/ai/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ provider, model }),
      });
      const json = await res.json() as { ok?: boolean; model?: string; latencyMs?: number; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `${provider} connection test failed.`);
      }
      setAiMessage({
        text: `${provider.toUpperCase()} connected successfully (${json.model}, ${json.latencyMs}ms).`,
        type: 'success',
      });
    } catch (err) {
      setAiMessage({ text: err instanceof Error ? err.message : 'Connection test failed.', type: 'error' });
    } finally {
      setTestingProvider(null);
    }
  };

  const saveSiteSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSiteSaving(true);
    setSiteMessage(null);
    try {
      const { error } = await getSupabase().from('site_settings').upsert({
        id: 'default',
        site_name: siteName.trim() || 'CodeHub',
        site_tagline: siteTagline.trim(),
        support_email: supportEmail.trim(),
        default_language: defaultLanguage,
        registration_enabled: registrationEnabled,
        maintenance_mode: maintenanceMode,
        announcement_enabled: announcementEnabled,
        announcement_text: announcementText.trim(),
        updated_at: new Date().toISOString(),
        updated_by: currentUser?.id ?? null,
      }, { onConflict: 'id' });
      if (error) throw error;
      setSiteMessage({ text: tr('Sayt sozlamalari saqlandi.', 'Настройки сайта сохранены.', 'Website settings saved.'), type: 'success' });
    } catch (err) {
      setSiteMessage({
        text: err instanceof Error ? `${err.message} (site_settings migratsiyasini tekshiring)` : 'Could not save website settings.',
        type: 'error',
      });
    } finally {
      setSiteSaving(false);
    }
  };

  const saveSeasonMode = async (mode: SeasonMode) => {
    setSeasonMode(mode);
    setSeasonSaving(true);
    setSeasonMessage(null);
    let localSaved = false;
    let databaseSaved = false;
    let databaseError: unknown;
    try {
      window.localStorage.setItem(SEASON_MODE_STORAGE_KEY, mode);
      localSaved = true;
    } catch {
      // Continue with Supabase when browser storage is unavailable.
    }
    window.dispatchEvent(new Event(SEASON_MODE_EVENT));

    try {
      const { error } = await getSupabase().from('site_settings').upsert({
        id: 'default',
        season_mode: mode,
        updated_at: new Date().toISOString(),
        updated_by: currentUser?.id ?? null,
      }, { onConflict: 'id' });
      if (error) throw error;
      databaseSaved = true;
    } catch (error) {
      databaseError = error;
    } finally {
      setSeasonSaving(false);
    }

    if (databaseSaved) {
      setSeasonMessage({ text: 'Fasl effekti sozlamasi saqlandi.', type: 'success' });
    } else if (localSaved) {
      setSeasonMessage({
        text: 'Qurilmada saqlandi; bazaga ulanish imkoni bo‘lmadi.',
        type: 'success',
      });
    } else {
      setSeasonMessage({
        text: databaseError instanceof Error ? databaseError.message : 'Fasl sozlamasini saqlab bo‘lmadi.',
        type: 'error',
      });
    }
  };

  const runAlphabetConversion = async (mode: 'preview' | 'apply') => {
    if (mode === 'apply' && !window.confirm(
      `Bazadagi ${alphabetPreview?.records ?? 0} ta yozuv yangilanadi. Davom etasizmi?`,
    )) {
      return;
    }

    setAlphabetBusy(true);
    setAlphabetAction(mode);
    setAlphabetMessage(null);
    if (mode === 'preview') setAlphabetPreview(null);
    try {
      const { data } = await getSupabase().auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error('Iltimos, qayta tizimga kiring.');
      const response = await fetch('/api/admin/convert-alphabet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ mode }),
        cache: 'no-store',
      });
      const result = await response.json() as {
        error?: string;
        records?: number;
        fields?: number;
        samples?: AlphabetPreview['samples'];
        updatedRows?: number;
        updatedFields?: number;
      };
      if (!response.ok) {
        throw new Error(
          result.error
            ? `${result.error}${typeof result.updatedRows === 'number' ? ` Yangilangan yozuvlar: ${result.updatedRows}.` : ''}`
            : 'Alifbo konvertatsiyasini bajarib bo‘lmadi.',
        );
      }

      if (mode === 'preview') {
        setAlphabetPreview({
          records: result.records ?? 0,
          fields: result.fields ?? 0,
          samples: result.samples ?? [],
        });
        setAlphabetMessage({ text: 'Tekshirish yakunlandi.', type: 'success' });
      } else {
        setAlphabetPreview(null);
        setAlphabetMessage({
          text: `Muvaffaqiyatli yangilandi: ${result.updatedRows ?? 0} ta yozuv, ${result.updatedFields ?? 0} ta maydon.`,
          type: 'success',
        });
      }
    } catch (error) {
      setAlphabetMessage({
        text: error instanceof Error ? error.message : 'Alifbo konvertatsiyasini bajarib bo‘lmadi.',
        type: 'error',
      });
    } finally {
      setAlphabetBusy(false);
      setAlphabetAction(null);
    }
  };

  const groqStatus = statuses.find(s => s.provider === 'groq');
  const openrouterStatus = statuses.find(s => s.provider === 'openrouter');

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="pb-4 border-b border-white/10">
        <h1 className="font-[Space_Grotesk] text-2xl sm:text-3xl font-bold text-white">
          {tr('Tizim va AI sozlamalari', 'Настройки системы и AI', 'System & AI Settings')}
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          {tr('Platforma holati, Groq / OpenRouter AI provayderlari va umumiy sayt sozlamalari.', 'Состояние платформы, провайдеры Groq / OpenRouter и общие настройки сайта.', 'Platform status, Groq / OpenRouter AI configuration, and website settings.')}
        </p>
      </div>

      <section className="admin-card space-y-4 rounded-2xl border border-white/10 bg-zinc-900/50 p-5 backdrop-blur-xl sm:p-6">
        <div>
          <h2 className="text-base font-bold text-white">Fasl effektlari (Sayt vibe)</h2>
          <p className="mt-1 text-xs text-slate-400">
            Sayt bo‘ylab ko‘rinadigan fasl animatsiyasini tanlang.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {([
            { mode: 'winter', label: tr('Qish (Yangi yil)', 'Зима (Новый год)', 'Winter (New Year)'), symbol: '❄' },
            { mode: 'spring', label: tr('Bahor', 'Весна', 'Spring'), symbol: '✿' },
            { mode: 'summer', label: tr('Yoz', 'Лето', 'Summer'), symbol: '☀' },
            { mode: 'autumn', label: tr('Kuz', 'Осень', 'Autumn'), symbol: '🍂' },
            { mode: 'off', label: tr('O‘chirilgan', 'Выключено', 'Off'), symbol: '○' },
          ] satisfies { mode: SeasonMode; label: string; symbol: string }[]).map(option => {
            const isActive = seasonMode === option.mode;
            return (
              <button
                key={option.mode}
                type="button"
                aria-pressed={isActive}
                disabled={seasonSaving}
                onClick={() => void saveSeasonMode(option.mode)}
                className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border px-3 py-3 text-sm font-semibold transition-all disabled:cursor-wait disabled:opacity-60 ${
                  isActive
                    ? 'border-indigo-400 bg-gradient-to-br from-indigo-500/20 to-blue-500/20 text-white shadow-[0_0_18px_rgba(99,102,241,0.25)] ring-1 ring-blue-400/40'
                    : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:bg-white/[0.06]'
                }`}
              >
                <span aria-hidden="true" className="text-lg">{option.symbol}</span>
                {option.label}
              </button>
            );
          })}
        </div>
        {seasonMessage && (
          <p role="status" className={`rounded-xl border px-4 py-2 text-xs ${
            seasonMessage.type === 'success'
              ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200'
              : 'border-rose-400/20 bg-rose-400/10 text-rose-200'
          }`}>
            {seasonMessage.text}
          </p>
        )}
      </section>

      <section className="admin-card space-y-4 rounded-2xl border border-white/10 bg-zinc-900/50 p-5 backdrop-blur-xl sm:p-6">
        <div>
          <h2 className="text-base font-bold text-white">Yangi O&apos;zbek Alifbosi (Ş, Ç, Ö, Ğ)</h2>
          <p className="mt-1 text-xs text-slate-400">
            Eski yozuvlarni faqat o‘zbekcha kontentda almashtiradi. Kod bloklari, inline kod, HTML teglar, URL manzillar, sluglar va RU/EN tarjimalar saqlanib qoladi.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={alphabetBusy}
            onClick={() => void runAlphabetConversion('preview')}
            className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2.5 text-xs font-bold text-cyan-100 transition hover:bg-cyan-500/20 disabled:cursor-wait disabled:opacity-50"
          >
            {alphabetAction === 'preview' ? 'Tekshirilmoqda...' : 'Tekshirish (Preview)'}
          </button>
          <button
            type="button"
            disabled={alphabetBusy || !alphabetPreview || alphabetPreview.records === 0}
            onClick={() => void runAlphabetConversion('apply')}
            className="rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-violet-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {alphabetAction === 'apply' ? 'Yangilanmoqda...' : 'Bazasidagi eski harflarni yangilash'}
          </button>
        </div>
        {alphabetPreview && (
          <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs">
            <p className="font-semibold text-white">
              {alphabetPreview.records} ta yozuv va {alphabetPreview.fields} ta maydon yangilanadi.
            </p>
            {alphabetPreview.samples.length > 0 && (
              <ul className="space-y-3">
                {alphabetPreview.samples.map((sample, index) => (
                  <li key={`${sample.table}-${sample.field}-${index}`} className="space-y-1">
                    <p className="font-mono text-[10px] text-slate-400">{sample.table} · {sample.field}</p>
                    <p className="break-words text-rose-200"><span className="font-semibold">Eski:</span> {sample.before}</p>
                    <p className="break-words text-emerald-200"><span className="font-semibold">Yangi:</span> {sample.after}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {alphabetMessage && (
          <p
            role="status"
            aria-live="polite"
            className={`fixed right-4 top-4 z-[100] max-w-xl rounded-xl border px-4 py-2 text-xs shadow-xl ${
              alphabetMessage.type === 'success'
                ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200'
                : 'border-rose-400/20 bg-rose-400/10 text-rose-200'
            }`}
          >
            {alphabetMessage.text}
          </p>
        )}
      </section>

      {/* System info */}
      <div className="admin-card rounded-2xl border border-white/10 bg-zinc-900/50 p-6 backdrop-blur-xl">
        <h2 className="text-sm font-bold text-white mb-4">{tr('Tizim holati', 'Состояние системы', 'System status')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
            <span className="text-slate-400 block mb-1">{tr('Platforma:', 'Платформа:', 'Platform:')}</span>
            <span className="text-white font-mono font-bold">CodeHub</span>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
            <span className="text-slate-400 block mb-1">{tr('Boşqaruvçi:', 'Администратор:', 'Administrator:')}</span>
            <span className="text-neon-cyan font-mono font-bold">{currentUser?.name} ({currentUser?.role?.toUpperCase()})</span>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
            <span className="text-slate-400 block mb-1">{tr('Faol kurslar:', 'Активные курсы:', 'Active courses:')}</span>
            <span className="text-emerald-400 font-mono font-bold">{courses.filter(course => course.isActive).length}</span>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
            <span className="text-slate-400 block mb-1">{tr('Ma’lumotlar bazasi:', 'База данных:', 'Database:')}</span>
            <span className={`font-mono font-bold ${syncError ? 'text-red-300' : 'text-purple-300'}`}>
              {syncError ? tr('Ulaniş xatosi', 'Ошибка подключения', 'Connection error') : coursesInitialized ? tr('Supabase bilan ulangan', 'Подключено к Supabase', 'Connected to Supabase') : tr('Ulanmoqda...', 'Подключение...', 'Connecting...')}
            </span>
          </div>
        </div>
      </div>

      {/* Groq & OpenRouter AI Settings */}
      <form onSubmit={saveAiPrefs} className="admin-card space-y-5 rounded-2xl border border-white/10 bg-zinc-900/50 p-5 text-xs backdrop-blur-xl sm:p-6">
        <div>
          <h2 className="text-base font-bold text-white">{tr('AI Dars Generator sozlamalari', 'Настройки AI генератора уроков', 'AI Lesson Generator Settings')}</h2>
          <p className="mt-1 text-slate-400">
            {tr(
              'API kalitlari faqat server muhit o‘zgaruvchilarida (GROQ_API_KEY, OPENROUTER_API_KEY) saqlanadi va frontendga uzatilmaydi.',
              'API-ключи хранятся только в серверных переменных окружения (GROQ_API_KEY, OPENROUTER_API_KEY) и никогда не передаются в браузер.',
              'API keys are strictly server-only environment variables (GROQ_API_KEY, OPENROUTER_API_KEY) and are never stored in browser localStorage.',
            )}
          </p>
        </div>

        {/* Provider Status Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">Groq (Primary Free)</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-mono ${groqStatus?.configured ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-200'}`}>
                {loadingStatus ? '...' : groqStatus?.configured ? 'CONFIGURED' : 'NOT SET'}
              </span>
            </div>
            <p className="font-mono text-[10px] text-slate-500">ENV: GROQ_API_KEY / GROQ_MODEL</p>
            <select
              value={groqModel}
              onChange={e => setGroqModel(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-2 font-mono text-[11px] text-white"
            >
              {FREE_GROQ_MODELS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <button
              type="button"
              disabled={testingProvider !== null || !groqStatus?.configured}
              onClick={() => void handleTestProvider('groq')}
              className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-200 disabled:opacity-40"
            >
              {testingProvider === 'groq' ? 'Testing...' : 'Test Groq Connection'}
            </button>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">OpenRouter (:free only)</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-mono ${openrouterStatus?.configured ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-500/15 text-slate-400'}`}>
                {loadingStatus ? '...' : openrouterStatus?.configured ? 'CONFIGURED' : 'OPTIONAL'}
              </span>
            </div>
            <p className="font-mono text-[10px] text-slate-500">ENV: OPENROUTER_API_KEY / OPENROUTER_MODEL</p>
            <select
              value={openrouterModel}
              onChange={e => setOpenrouterModel(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-2 font-mono text-[11px] text-white"
            >
              {FREE_OPENROUTER_MODELS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <button
              type="button"
              disabled={testingProvider !== null || !openrouterStatus?.configured}
              onClick={() => void handleTestProvider('openrouter')}
              className="rounded-lg border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 text-[11px] font-semibold text-violet-200 disabled:opacity-40"
            >
              {testingProvider === 'openrouter' ? 'Testing...' : 'Test OpenRouter Connection'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="space-y-1 text-slate-300">
            <span className="font-semibold">{tr('Asosiy provayder', 'Основной провайдер', 'Primary provider')}</span>
            <select value={primaryProvider} onChange={e => setPrimaryProvider(e.target.value as AiProvider)} className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-white">
              <option value="groq">Groq</option>
              <option value="openrouter">OpenRouter (:free)</option>
            </select>
          </label>
          <label className="space-y-1 text-slate-300">
            <span className="font-semibold">{tr('Max output tokens', 'Макс. токенов', 'Max output length')}</span>
            <input type="number" min={512} max={8192} value={maxTokens} onChange={e => setMaxTokens(Math.min(8192, Math.max(512, Number(e.target.value) || 4096)))} className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-white" />
          </label>
          <label className="space-y-1 text-slate-300">
            <span className="font-semibold">Temperature ({temperature})</span>
            <input type="range" min={0} max={1} step={0.1} value={temperature} onChange={e => setTemperature(Number(e.target.value))} className="w-full mt-2" />
          </label>
        </div>

        <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
          <input type="checkbox" checked={allowFallback} onChange={e => setAllowFallback(e.target.checked)} />
          <span>{tr('Rate limit yoki vaqtinchalik xatoda ikkinchi bepul provayderga o‘tish', 'Использовать резервный бесплатный провайдер при лимите', 'Automatically fall back to the secondary free provider on rate limit or temporary outage')}</span>
        </label>

        {aiMessage && (
          <p role="status" className={aiMessage.type === 'success' ? 'text-emerald-300' : 'text-rose-300'}>
            {aiMessage.text}
          </p>
        )}

        <div className="flex justify-end border-t border-white/10 pt-4">
          <button type="submit" className="rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-violet-500/20">
            {tr('AI sozlamalarini saqlash', 'Сохранить настройки AI', 'Save AI preferences')}
          </button>
        </div>
      </form>

      {/* Website Settings */}
      <form onSubmit={saveSiteSettings} className="admin-card space-y-4 rounded-2xl border border-white/10 bg-zinc-900/50 p-5 text-xs backdrop-blur-xl sm:p-6">
        <div>
          <h2 className="text-base font-bold text-white">{tr('Sayt sozlamalari', 'Настройки сайта', 'Website settings')}</h2>
          <p className="mt-1 text-slate-400">
            {tr('Umumiy platforma parametrlari (public.site_settings).', 'Общие параметры платформы (public.site_settings).', 'General platform configuration stored in public.site_settings.')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-slate-300">
            <span className="font-semibold">{tr('Platforma nomi', 'Название платформы', 'Site name')}</span>
            <input value={siteName} onChange={e => setSiteName(e.target.value)} className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-white" />
          </label>
          <label className="space-y-1 text-slate-300">
            <span className="font-semibold">{tr('Asosiy til', 'Язык по умолчанию', 'Default language')}</span>
            <select value={defaultLanguage} onChange={e => setDefaultLanguage(e.target.value as 'uz' | 'ru' | 'en')} className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-white">
              <option value="uz">Özbekça (UZ)</option>
              <option value="ru">Русский (RU)</option>
              <option value="en">English (EN)</option>
            </select>
          </label>
          <label className="space-y-1 text-slate-300">
            <span className="font-semibold">{tr('Shior (Tagline)', 'Слоган', 'Tagline')}</span>
            <input value={siteTagline} onChange={e => setSiteTagline(e.target.value)} className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-white" />
          </label>
          <label className="space-y-1 text-slate-300">
            <span className="font-semibold">{tr('Yordam email', 'Email поддержки', 'Support email')}</span>
            <input type="email" value={supportEmail} onChange={e => setSupportEmail(e.target.value)} placeholder="support@codehub.uz" className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-white" />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
          <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-slate-200 cursor-pointer">
            <input type="checkbox" checked={registrationEnabled} onChange={e => setRegistrationEnabled(e.target.checked)} />
            <span>{tr('Ro‘yxatdan o‘tish ochiq', 'Регистрация открыта', 'Registration open')}</span>
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-slate-200 cursor-pointer">
            <input type="checkbox" checked={maintenanceMode} onChange={e => setMaintenanceMode(e.target.checked)} />
            <span>{tr('Texnik ishlar rejimi', 'Режим обслуживания', 'Maintenance mode')}</span>
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-slate-200 cursor-pointer">
            <input type="checkbox" checked={announcementEnabled} onChange={e => setAnnouncementEnabled(e.target.checked)} />
            <span>{tr('E‘lon banneri', 'Баннер объявления', 'Announcement banner')}</span>
          </label>
        </div>

        {announcementEnabled && (
          <label className="block space-y-1 text-slate-300">
            <span className="font-semibold">{tr('E‘lon matni', 'Текст объявления', 'Announcement text')}</span>
            <textarea rows={2} value={announcementText} onChange={e => setAnnouncementText(e.target.value)} className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-white" />
          </label>
        )}

        {siteMessage && (
          <p role="status" className={siteMessage.type === 'success' ? 'text-emerald-300' : 'text-rose-300'}>
            {siteMessage.text}
          </p>
        )}

        <div className="flex justify-end border-t border-white/10 pt-4">
          <button type="submit" disabled={siteSaving} className="rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50">
            {siteSaving ? tr('Saqlanmoqda...', 'Сохранение...', 'Saving...') : tr('Sayt sozlamalarini saqlash', 'Сохранить настройки сайта', 'Save website settings')}
          </button>
        </div>
      </form>
    </div>
  );
}
