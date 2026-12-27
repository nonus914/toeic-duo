import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Moon,
  Monitor,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  AlertCircle,
} from 'lucide-react';
import {
  ensureUserStats,
  requestPersistentStorage,
  resetAllProgress,
  updateUserSettings,
} from '../db/database';
import { downloadBackup, importDatabaseJson } from '../db/backup';
import { getDaysUntilExam } from '../engine/examCountdown';
import type { ThemePreference, UserStatsRecord } from '../types/toeic';

export interface SettingsPageProps {
  onClose?: () => void;
  onThemeChange?: (theme: ThemePreference) => void;
  onSfxChange?: (enabled: boolean) => void;
  onDataImported?: () => void;
  onStartPlacementTest?: () => void;
}

interface FeedbackState {
  kind: 'success' | 'error';
  message: string;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  onClose,
  onThemeChange,
  onSfxChange,
  onDataImported,
  onStartPlacementTest,
}) => {
  const [stats, setStats] = useState<UserStatsRecord | null>(null);
  const [tokenDraft, setTokenDraft] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [storagePersisted, setStoragePersisted] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const current = await ensureUserStats();
      if (!active) return;
      setStats(current);
      setTokenDraft(current.apiToken ?? '');

      if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
        try {
          const persisted = await navigator.storage.persisted();
          if (active) setStoragePersisted(persisted);
        } catch {
          if (active) setStoragePersisted(current.storagePersisted);
        }
      } else {
        setStoragePersisted(current.storagePersisted);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const showNotice = (kind: 'success' | 'error', message: string) => {
    setFeedback({ kind, message });
  };

  const handleSelectTheme = async (theme: ThemePreference) => {
    const updated = await updateUserSettings({ themePreference: theme });
    setStats(updated);
    onThemeChange?.(theme);
    showNotice('success', `Thème mis à jour : ${theme === 'system' ? 'Auto' : theme === 'dark' ? 'Sombre' : 'Clair'}.`);
  };

  const handleToggleSfx = async () => {
    if (!stats) return;
    const nextValue = !stats.sfxEnabled;
    const updated = await updateUserSettings({ sfxEnabled: nextValue });
    setStats(updated);
    onSfxChange?.(nextValue);
  };

  const handleSaveToken = async () => {
    setBusyAction('token');
    try {
      const updated = await updateUserSettings({ apiToken: tokenDraft.trim() });
      setStats(updated);
      showNotice('success', 'Jeton X-App-Token enregistré localement.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Erreur lors de la sauvegarde du jeton.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExamDateChange = async (value: string) => {
    const nextDate = value.trim() || null;
    const updated = await updateUserSettings({ examDate: nextDate });
    setStats(updated);
    onDataImported?.();
    if (nextDate) {
      const days = getDaysUntilExam(nextDate);
      showNotice(
        'success',
        days !== null
          ? `Date d’examen enregistrée : ${days === 0 ? "Jour J !" : `J-${days}`}.`
          : 'Date d’examen enregistrée.',
      );
    } else {
      showNotice('success', 'Date d’examen effacée.');
    }
  };

  const handleRequestPersist = async () => {
    setBusyAction('persist');
    try {
      const ok = await requestPersistentStorage();
      setStoragePersisted(ok);
      showNotice(
        ok ? 'success' : 'error',
        ok
          ? 'Stockage persistant activé pour protéger tes révisions FSRS.'
          : 'Le navigateur n’a pas encore accordé la persistance (installe la PWA sur l’écran d’accueil).'
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Impossible de demander la persistance.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExport = async () => {
    setBusyAction('export');
    try {
      const fileName = await downloadBackup();
      showNotice('success', `Sauvegarde exportée : ${fileName}`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Erreur lors de l’export JSON.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setBusyAction('import');
    try {
      await importDatabaseJson(file);
      const refreshed = await ensureUserStats();
      setStats(refreshed);
      setTokenDraft(refreshed.apiToken ?? '');
      onThemeChange?.(refreshed.themePreference);
      onSfxChange?.(refreshed.sfxEnabled);
      onDataImported?.();
      showNotice('success', 'Sauvegarde importée avec succès ! Tes progrès ont été restaurés.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Échec de l’import JSON.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmReset = async () => {
    setBusyAction('reset');
    try {
      await resetAllProgress();
      onDataImported?.();
      setConfirmResetOpen(false);
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Échec de la réinitialisation.');
      setBusyAction(null);
    }
  };

  const themeOptions: Array<{ value: ThemePreference; label: string; icon: React.ReactNode }> = [
    { value: 'light', label: 'Clair', icon: <Sun className="h-4 w-4" /> },
    { value: 'dark', label: 'Sombre', icon: <Moon className="h-4 w-4" /> },
    { value: 'system', label: 'Auto', icon: <Monitor className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-slate-50 px-4 pb-12 pt-[max(1rem,env(safe-area-inset-top))] text-slate-900 dark:bg-[#131F24] dark:text-[#F1F5F9]">
      <header className="mb-5 flex items-center gap-3">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Retour"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl border-b-4 border-slate-300 bg-white text-slate-700 transition-transform active:translate-y-1 active:border-b-0 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <div>
          <h1 className="font-extrabold text-xl tracking-tight">Réglages</h1>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Apparence, audio, API IA et sauvegardes locales
          </p>
        </div>
      </header>

      {feedback && (
        <div
          role="status"
          className={`mb-4 flex items-start gap-2.5 rounded-2xl border-2 px-3.5 py-3 text-sm font-bold ${
            feedback.kind === 'success'
              ? 'border-[#58CC02] bg-[#58CC02]/10 text-[#3B8900] dark:text-[#7DE42B]'
              : 'border-[#FF4B4B] bg-[#FF4B4B]/10 text-[#C92A2A] dark:text-[#FF7878]'
          }`}
        >
          {feedback.kind === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {/* Theme selector */}
        <section className="rounded-2xl border-2 border-slate-200 bg-white p-4 dark:border-[#2B3E47] dark:bg-[#1B2B32]">
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-300">
            Thème d’affichage
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {themeOptions.map((option) => {
              const active = (stats?.themePreference ?? 'light') === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  data-testid={`theme-option-${option.value}`}
                  onClick={() => void handleSelectTheme(option.value)}
                  className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl border-b-4 px-2 py-2.5 text-xs font-extrabold transition-transform active:translate-y-1 active:border-b-0 ${
                    active
                      ? 'border-[#1899D6] bg-[#1CB0F6] text-white'
                      : 'border-slate-300 bg-slate-100 text-slate-700 dark:border-[#0D161A] dark:bg-[#131F24] dark:text-slate-200'
                  }`}
                >
                  {option.icon}
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* SFX toggle */}
        <section className="rounded-2xl border-2 border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/60">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF9600]/15 text-[#E07B00] dark:text-[#FFAC33]">
                {stats?.sfxEnabled ? (
                  <Volume2 className="h-5 w-5" />
                ) : (
                  <VolumeX className="h-5 w-5" />
                )}
              </div>
              <div>
                <h2 className="text-sm font-extrabold">Effets sonores (SFX)</h2>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Coupés automatiquement en mode Examen Blanc
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleToggleSfx()}
              aria-pressed={stats?.sfxEnabled ?? true}
              className={`min-h-[44px] rounded-2xl border-b-4 px-4 text-xs font-extrabold uppercase tracking-wide transition-transform active:translate-y-1 active:border-b-0 ${
                stats?.sfxEnabled ?? true
                  ? 'border-[#46A302] bg-[#58CC02] text-white'
                  : 'border-slate-300 bg-slate-200 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {stats?.sfxEnabled ?? true ? 'Activés' : 'Coupés'}
            </button>
          </div>
        </section>

        {/* TOEIC Exam Date */}
        <section className="rounded-2xl border-2 border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/60">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#1CB0F6]" />
              <h2 className="text-sm font-extrabold">Date de ton examen TOEIC</h2>
            </div>
            {(() => {
              const d = getDaysUntilExam(stats?.examDate);
              if (d === null) return null;
              return (
                <span className="rounded-full bg-[#DDF4FF] px-2.5 py-0.5 font-mono text-[11px] font-black text-[#1899D6]">
                  {d === 0 ? 'Jour J' : `J-${d}`}
                </span>
              );
            })()}
          </div>
          <p className="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Affiche un compte à rebours J-XX et le rythme conseillé pour atteindre ton objectif.
          </p>
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="Date de ton examen TOEIC"
              value={stats?.examDate ?? ''}
              onChange={(e) => void handleExamDateChange(e.target.value)}
              className="min-h-[44px] flex-1 rounded-2xl border-2 border-slate-200 bg-slate-50 px-3 text-[16px] font-bold text-slate-900 outline-none focus:border-[#1CB0F6] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            {stats?.examDate && (
              <button
                type="button"
                onClick={() => void handleExamDateChange('')}
                className="min-h-[44px] rounded-2xl border-b-4 border-slate-300 bg-slate-100 px-3 text-xs font-extrabold text-slate-700 transition-transform active:translate-y-1 active:border-b-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Effacer
              </button>
            )}
          </div>
        </section>

        {/* Explain API Token */}
        <section className="rounded-2xl border-2 border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/60">
          <div className="mb-2 flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#1CB0F6]" />
            <h2 className="text-sm font-extrabold">Jeton API « Explain My Answer »</h2>
          </div>
          <p className="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Optionnel : envoyé dans l’en-tête <code className="font-mono">X-App-Token</code> vers
            Cloudflare Pages Function.
          </p>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type={showToken ? 'text' : 'password'}
                value={tokenDraft}
                onChange={(e) => setTokenDraft(e.target.value)}
                placeholder="Token personnel"
                autoComplete="off"
                className="min-h-[44px] w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-3 pr-11 font-mono text-[16px] text-slate-900 outline-none focus:border-[#1CB0F6] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? 'Masquer le jeton' : 'Afficher le jeton'}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-700"
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={() => void handleSaveToken()}
              disabled={busyAction === 'token'}
              className="min-h-[44px] rounded-2xl border-b-4 border-[#1899D6] bg-[#1CB0F6] px-4 text-xs font-extrabold uppercase text-white transition-transform active:translate-y-1 active:border-b-0 disabled:opacity-60"
            >
              Sauver
            </button>
          </div>
        </section>

        {/* Storage persistence */}
        <section className="rounded-2xl border-2 border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/60">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-[#58CC02]" />
              <h2 className="text-sm font-extrabold">Stockage local persistant</h2>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                storagePersisted
                  ? 'bg-[#58CC02]/15 text-[#3B8900] dark:text-[#7DE42B]'
                  : 'bg-[#FF9600]/15 text-[#C76C00] dark:text-[#FFB340]'
              }`}
            >
              {storagePersisted ? 'Protégé' : 'Standard'}
            </span>
          </div>
          <p className="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Demande au navigateur (<code className="font-mono">navigator.storage.persist()</code>)
            de ne pas purger ta base IndexedDB.
          </p>
          <button
            type="button"
            onClick={() => void handleRequestPersist()}
            disabled={busyAction === 'persist'}
            className="min-h-[44px] w-full rounded-2xl border-b-4 border-[#46A302] bg-[#58CC02] px-4 text-sm font-extrabold text-white transition-transform active:translate-y-1 active:border-b-0 disabled:opacity-60"
          >
            {storagePersisted ? 'Vérifier la persistance' : 'Activer la persistance'}
          </button>
        </section>

        {/* Backup Export / Import */}
        <section className="rounded-2xl border-2 border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/60 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#FF9600]" />
            <h2 className="text-sm font-extrabold">Sauvegarder / Transférer ma progression</h2>
          </div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Exporte ou restaure tes cartes FSRS, historiques, scores d’examens blancs et cache IA en 1 clic.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleExport()}
              disabled={busyAction === 'export'}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-b-4 border-[#1899D6] bg-[#1CB0F6] px-3 text-xs font-extrabold text-white transition-transform active:translate-y-1 active:border-b-0 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              <span>Exporter</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={busyAction === 'import'}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-b-4 border-[#E07B00] bg-[#FF9600] px-3 text-xs font-extrabold text-white transition-transform active:translate-y-1 active:border-b-0 disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              <span>Importer</span>
            </button>
          </div>
          {onStartPlacementTest && (
            <button
              type="button"
              onClick={onStartPlacementTest}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-[#A560E8] bg-[#CE82FF] px-3 text-xs font-extrabold text-white"
            >
              Test de placement (5 min)
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
        </section>

        {/* Danger Zone */}
        <section className="rounded-2xl border-2 border-[#FF4B4B]/40 bg-[#FFF5F5] p-4 dark:border-[#FF4B4B]/50 dark:bg-[#2A1619] space-y-3">
          <div className="flex items-center gap-2">
            <Trash2 className="h-4 w-4 text-[#EA2B2B] dark:text-[#FF7878]" />
            <h2 className="text-sm font-extrabold text-[#C92A2A] dark:text-[#FF8A8A]">
              Zone de danger
            </h2>
          </div>
          <p className="text-xs font-semibold text-[#7A2727] dark:text-slate-300">
            Remet à zéro toute ta progression locale : XP, série, unités débloquées, examens blancs et cartes FSRS.
          </p>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            disabled={busyAction === 'reset'}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-[#EA2B2B] bg-[#FF4B4B] px-4 text-sm font-extrabold text-white transition-transform active:translate-y-1 active:border-b-0 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            <span>Réinitialiser ma progression</span>
          </button>
        </section>
      </div>

      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div className="w-[calc(100%-0px)] max-w-[360px] rounded-3xl border-2 border-[#E5E5E5] bg-white p-5 shadow-[0_6px_0_rgba(0,0,0,0.12)] dark:border-[#2B3E47] dark:bg-[#1B2B33]">
            <h3
              id="reset-dialog-title"
              className="text-lg font-black text-[#3C3C3C] dark:text-white"
            >
              Réinitialiser ma progression ?
            </h3>
            <p className="mt-2 text-sm font-bold text-[#666666] dark:text-slate-300">
              Tout remettre à zéro : XP, série, unités, examens et révisions FSRS ?
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                disabled={busyAction === 'reset'}
                className="flex min-h-[44px] items-center justify-center rounded-2xl border-2 border-b-4 border-[#E5E5E5] bg-white px-3 text-sm font-extrabold text-[#555555] transition-transform active:translate-y-[2px] active:border-b-2 dark:border-[#2B3E47] dark:bg-[#131F24] dark:text-slate-200"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmReset()}
                disabled={busyAction === 'reset'}
                className="flex min-h-[44px] items-center justify-center rounded-2xl border-b-4 border-[#EA2B2B] bg-[#FF4B4B] px-3 text-sm font-extrabold text-white transition-transform active:translate-y-1 active:border-b-0 disabled:opacity-60"
              >
                {busyAction === 'reset' ? 'Effacement…' : 'Oui, tout effacer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
