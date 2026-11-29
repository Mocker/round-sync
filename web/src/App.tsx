import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  Activity,
  AlertTriangle,
  CheckSquare,
  Cpu,
  Info,
  Loader2,
  LogOut,
  MapPin,
  Pill,
  Send,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { runCloudLongitudinalHandoff } from './ai/cloudSynthesis';
import { runHybridBedsideTriage, warmUpOnDeviceNano } from './ai/hybridTriage';
import { checkChromeNanoStatus } from './ai/nanoStatus';
import { AuthGate } from './components/AuthGate';
import {
  BrainSourceBadge,
  PlatformBadge,
  SeverityBadge,
  SyncStateBadge,
} from './components/Badges';
import { HybridInspectorModal } from './components/HybridInspectorModal';
import { SbarHandoffPanel } from './components/SbarHandoffPanel';
import { VitalsTrendChart } from './components/VitalsTrendChart';
import {
  ensureDemoPatientsSeeded,
  saveHandoffReport,
  saveTriagedVisit,
  subscribePatientHandoffs,
  subscribePatients,
  subscribePatientVisits,
} from './data/repository';
import { SHORTHAND_PRESETS } from './data/seedPatients';
import {
  DEFAULT_REMOTE_THRESHOLDS,
  getFirebaseServices,
  loadRemoteThresholds,
} from './firebase/client';
import type {
  HandoffReport,
  NanoRuntimeStatus,
  Patient,
  RemoteThresholds,
  RequestedInferenceMode,
  Visit,
} from './types/clinical';

const MODE_OPTIONS: Array<{
  value: RequestedInferenceMode;
  label: string;
  hint: string;
}> = [
  {
    value: 'PREFER_ON_DEVICE',
    label: 'Hybrid · Prefer On-Device',
    hint: 'Runs local Gemini Nano when ready; auto-falls back to Cloud Gemini.',
  },
  {
    value: 'ONLY_ON_DEVICE',
    label: 'Strict On-Device',
    hint: 'Forces Chrome Gemini Nano locally (0 bytes sent to cloud).',
  },
  {
    value: 'ONLY_IN_CLOUD',
    label: 'Cloud Only',
    hint: 'Routes bedside prompt directly to Cloud Gemini for comparison.',
  },
];

export default function App() {
  const services = getFirebaseServices();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [nanoStatus, setNanoStatus] = useState<NanoRuntimeStatus>({
    availability: 'unavailable',
    detail: 'Checking Chrome Built-in AI...',
  });
  const [downloadPercent, setDownloadPercent] = useState<number | null>(null);
  const [thresholds, setThresholds] = useState<RemoteThresholds>(
    DEFAULT_REMOTE_THRESHOLDS,
  );
  const [requestedMode, setRequestedMode] =
    useState<RequestedInferenceMode>('PREFER_ON_DEVICE');

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [visits, setVisits] = useState<Visit[]>([]);
  const [handoffs, setHandoffs] = useState<HandoffReport[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  const [shorthand, setShorthand] = useState('');
  const [triageBusy, setTriageBusy] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [triageNotice, setTriageNotice] = useState<string | null>(null);

  const [handoffBusy, setHandoffBusy] = useState(false);
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [checkedActions, setCheckedActions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);

    void checkChromeNanoStatus().then(setNanoStatus);
    void loadRemoteThresholds().then((cfg) => {
      setThresholds(cfg);
      setRequestedMode(cfg.defaultInferenceMode);
    });

    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    if (!services) {
      setAuthReady(true);
      return;
    }
    return onAuthStateChanged(services.auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
  }, [services]);

  useEffect(() => {
    if (!user) {
      setPatients([]);
      setSelectedPatientId('');
      return;
    }

    let active = true;
    void ensureDemoPatientsSeeded(user.uid).catch((err) => {
      if (active) {
        setDataError(
          err instanceof Error ? err.message : 'Unable to seed demo patients.',
        );
      }
    });

    const unsub = subscribePatients(
      user.uid,
      (list) => {
        setPatients(list);
        setSelectedPatientId((prev) =>
          prev && list.some((p) => p.id === prev) ? prev : (list[0]?.id ?? ''),
        );
      },
      (err) => setDataError(err.message),
    );

    return () => {
      active = false;
      unsub();
    };
  }, [user]);

  useEffect(() => {
    if (!user || !selectedPatientId) {
      setVisits([]);
      setHandoffs([]);
      return;
    }

    const unsubVisits = subscribePatientVisits(
      user.uid,
      selectedPatientId,
      setVisits,
      (err) => setDataError(err.message),
    );
    const unsubHandoffs = subscribePatientHandoffs(
      user.uid,
      selectedPatientId,
      setHandoffs,
      (err) => setDataError(err.message),
    );

    return () => {
      unsubVisits();
      unsubHandoffs();
    };
  }, [user, selectedPatientId]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) ?? null,
    [patients, selectedPatientId],
  );

  const patientPresets = useMemo(
    () => SHORTHAND_PRESETS.filter((p) => p.patientId === selectedPatientId),
    [selectedPatientId],
  );

  async function handleWarmUpNano() {
    setTriageError(null);
    setDownloadPercent(0);
    try {
      await warmUpOnDeviceNano(thresholds.cloudModelName, (pct) =>
        setDownloadPercent(pct),
      );
      setNanoStatus(await checkChromeNanoStatus());
      setTriageNotice('Chrome Gemini Nano warmed and ready offline.');
    } catch (err) {
      setTriageError(
        err instanceof Error ? err.message : 'Failed to initialize Gemini Nano.',
      );
    } finally {
      setDownloadPercent(null);
    }
  }

  async function handleBedsideSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user || !selectedPatient || !shorthand.trim()) return;

    setTriageBusy(true);
    setTriageError(null);
    setTriageNotice(null);

    try {
      const { result, telemetry } = await runHybridBedsideTriage({
        patient: selectedPatient,
        shorthand,
        requestedMode,
        cloudModelName: thresholds.cloudModelName,
      });

      const visitId = `visit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const visit: Visit = {
        id: visitId,
        patientId: selectedPatient.id,
        capturedAtMs: Date.now(),
        capturedOnPlatform: 'WEB',
        capturedOffline: !isOnline,
        rawShorthand: shorthand.trim(),
        ...result,
        aiTelemetry: telemetry,
      };

      await saveTriagedVisit(user.uid, visit);
      setShorthand('');
      setTriageNotice(
        `Visit saved (${visit.severity}) · Answered by ${
          telemetry.inferenceSource === 'ON_DEVICE'
            ? 'On-Device Gemini Nano'
            : `Cloud ${telemetry.modelLabel}`
        } in ${telemetry.latencyMs}ms${
          !isOnline ? ' · Queued in Firestore offline cache' : ''
        }.`,
      );
    } catch (err) {
      setTriageError(
        err instanceof Error
          ? err.message
          : 'Hybrid triage failed. Verify Firebase AI Logic and App Check setup.',
      );
    } finally {
      setTriageBusy(false);
    }
  }

  async function handleRunCloudHandoff() {
    if (!user || !selectedPatient) return;
    setHandoffBusy(true);
    setHandoffError(null);
    try {
      const reportCore = await runCloudLongitudinalHandoff({
        patient: selectedPatient,
        visits,
        cloudModelName: thresholds.cloudModelName,
      });
      await saveHandoffReport(user.uid, {
        ...reportCore,
        id: `handoff-${Date.now()}`,
      });
    } catch (err) {
      setHandoffError(
        err instanceof Error
          ? err.message
          : 'Unable to run Cloud longitudinal handoff.',
      );
    } finally {
      setHandoffBusy(false);
    }
  }

  if (!authReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f6f8fa] text-slate-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#0f4c5c]" />
        Initializing RoundSync clinical workspace...
      </div>
    );
  }

  if (!services || !user) {
    return <AuthGate />;
  }

  const activeModeHint =
    MODE_OPTIONS.find((opt) => opt.value === requestedMode)?.hint ?? '';

  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f8fa] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f4c5c] text-white shadow-xs">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  RoundSync
                </span>
                <span className="hidden rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-block">
                  Home-Health Nursing Station
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Hybrid AI Logic · On-Device Triage + Cloud Longitudinal SBAR
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              role="status"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                isOnline
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isOnline ? 'Online · Firestore Live' : 'Offline · Local Cache Active'}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                nanoStatus.availability === 'available'
                  ? 'border-teal-200 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-slate-100 text-slate-700'
              }`}
              title={nanoStatus.detail}
            >
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              {nanoStatus.availability === 'available'
                ? 'Chrome Nano Ready'
                : nanoStatus.availability === 'downloadable'
                  ? 'Chrome Nano Downloadable'
                  : 'Nano Unavailable (Cloud Fallback)'}
            </span>

            {nanoStatus.availability === 'downloadable' && (
              <button
                type="button"
                onClick={() => void handleWarmUpNano()}
                disabled={downloadPercent !== null}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100"
              >
                {downloadPercent !== null
                  ? `Downloading ${downloadPercent}%`
                  : 'Warm Up Gemini Nano'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Info className="h-3.5 w-3.5 text-[#0f4c5c]" aria-hidden="true" />
              Hybrid Inspector
            </button>

            <button
              type="button"
              onClick={() => void signOut(services.auth)}
              title={user.isAnonymous ? 'Demo Shift Session' : user.email || 'Signed in'}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {user.isAnonymous ? 'End Demo' : 'Sign Out'}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-12">
        <aside className="space-y-3 lg:col-span-4 xl:col-span-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Assigned Shift Roster ({patients.length})
            </h2>
            <span className="text-[11px] text-slate-400">
              {user.isAnonymous ? 'Demo UID' : user.email}
            </span>
          </div>

          {dataError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
            >
              {dataError}
            </div>
          )}

          <div className="space-y-2.5">
            {patients.map((patient) => {
              const selected = patient.id === selectedPatientId;
              return (
                <button
                  key={patient.id}
                  type="button"
                  onClick={() => {
                    setSelectedPatientId(patient.id);
                    setTriageError(null);
                    setHandoffError(null);
                    setTriageNotice(null);
                  }}
                  aria-current={selected ? 'true' : undefined}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    selected
                      ? 'border-[#0f4c5c] bg-white ring-2 ring-[#0f4c5c]/15'
                      : 'border-slate-200 bg-white/80 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {patient.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {patient.age}
                        {patient.sex} · {patient.primaryCondition}
                      </p>
                    </div>
                    <SeverityBadge severity={patient.latestSeverity} />
                  </div>
                  <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{patient.routeLabel}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">
              Dual-Platform Live Sync Tip
            </p>
            <p className="mt-1 leading-relaxed">
              Sign in with the same Nurse Email on your Pixel 10 Pro and Laptop
              Chrome. Put the Pixel in Airplane Mode, capture Eleanor&apos;s Visit 3,
              then reconnect to see the offline record arrive here in real time.
            </p>
          </div>
        </aside>

        <main className="space-y-6 lg:col-span-8 xl:col-span-9">
          {selectedPatient ? (
            <>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        {selectedPatient.name}
                      </h1>
                      <SeverityBadge severity={selectedPatient.latestSeverity} />
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {selectedPatient.age}
                      {selectedPatient.sex} · {selectedPatient.primaryCondition} ·{' '}
                      <span className="text-slate-500">
                        {selectedPatient.routeLabel}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="tabular-nums rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700">
                      Baseline Wt: {selectedPatient.baselineWeightLbs} lbs
                    </span>
                    <span className="tabular-nums rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700">
                      Baseline BP: {selectedPatient.baselineBp}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <Pill className="h-3.5 w-3.5" aria-hidden="true" />
                    Meds:
                  </span>
                  {selectedPatient.medications.map((med) => (
                    <span
                      key={med}
                      className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {med}
                    </span>
                  ))}
                </div>

                <div className="mt-4">
                  <VitalsTrendChart visits={visits} thresholds={thresholds} />
                </div>
              </section>

              <section
                aria-labelledby="capture-heading"
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-900">
                        <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                        Bedside Capture · Structured Output
                      </span>
                    </div>
                    <h2
                      id="capture-heading"
                      className="mt-1.5 text-lg font-semibold text-slate-900"
                    >
                      Log Bedside Shorthand Note
                    </h2>
                  </div>

                  <fieldset className="flex flex-wrap gap-1.5">
                    <legend className="sr-only">
                      Hybrid inference routing mode
                    </legend>
                    {MODE_OPTIONS.map((option) => (
                      <label
                        key={option.value}
                        className={`inline-flex min-h-9 cursor-pointer items-center rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          requestedMode === option.value
                            ? 'border-[#0f4c5c] bg-[#0f4c5c] text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="radio"
                          name="inference-mode"
                          value={option.value}
                          checked={requestedMode === option.value}
                          onChange={() => setRequestedMode(option.value)}
                          className="sr-only"
                        />
                        {option.label}
                      </label>
                    ))}
                  </fieldset>
                </div>

                <p className="mt-1.5 text-xs text-slate-500">{activeModeHint}</p>

                {patientPresets.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      Quick test note:
                    </span>
                    {patientPresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setShorthand(preset.shorthand)}
                        className="inline-flex min-h-8 items-center gap-1 rounded-full border border-teal-200 bg-teal-50/80 px-3 py-1 text-xs font-semibold text-teal-900 hover:bg-teal-100"
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => void handleBedsideSubmit(e)}
                  className="mt-3 space-y-3"
                >
                  <div>
                    <label
                      htmlFor="bedside-shorthand"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Bedside Nurse Shorthand (works offline with Chrome Gemini
                      Nano)
                    </label>
                    <textarea
                      id="bedside-shorthand"
                      name="shorthand"
                      rows={3}
                      required
                      value={shorthand}
                      onChange={(e) => setShorthand(e.target.value)}
                      placeholder="e.g., BP 156/94, HR 96, SpO2 92%, wt 155 lbs, +2 pitting ankle edema, out of furosemide 2 days..."
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#0f4c5c] focus:outline-2 focus:outline-[#0f4c5c]/30"
                    />
                  </div>

                  {triageError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900"
                    >
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{triageError}</span>
                    </div>
                  )}

                  {triageNotice && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900"
                    >
                      {triageNotice}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      Structured JSON Schema enforced identically across{' '}
                      <code>onDeviceParams</code> and <code>inCloudParams</code>.
                    </span>
                    <button
                      type="submit"
                      disabled={triageBusy || !shorthand.trim()}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0f4c5c] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0c3c49] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {triageBusy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Structuring Visit...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" aria-hidden="true" />
                          Triage &amp; Save Visit
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </section>

              <SbarHandoffPanel
                handoffs={handoffs}
                visitCount={visits.length}
                isOnline={isOnline}
                isGenerating={handoffBusy}
                cloudModelName={thresholds.cloudModelName}
                errorMessage={handoffError}
                onGenerate={() => void handleRunCloudHandoff()}
              />

              <section aria-labelledby="timeline-heading" className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h2
                    id="timeline-heading"
                    className="text-base font-bold text-slate-900"
                  >
                    Visit Timeline ({visits.length})
                  </h2>
                  <span className="text-xs text-slate-500">
                    Newest first · Live Firestore snapshot
                  </span>
                </div>

                {visits.map((visit) => (
                  <article
                    key={visit.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={visit.severity} />
                        <PlatformBadge platform={visit.capturedOnPlatform} />
                        <SyncStateBadge
                          hasPendingWrites={visit.hasPendingWrites}
                          capturedOffline={visit.capturedOffline}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <BrainSourceBadge telemetry={visit.aiTelemetry} />
                        <time className="text-xs text-slate-500">
                          {new Date(visit.capturedAtMs).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </time>
                      </div>
                    </div>

                    <p className="mt-3 text-sm font-semibold text-slate-900">
                      {visit.oneLineSummary}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      {visit.vitals.bp && (
                        <span className="tabular-nums rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-800">
                          BP {visit.vitals.bp}
                        </span>
                      )}
                      {visit.vitals.hr !== null && (
                        <span className="tabular-nums rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-800">
                          HR {visit.vitals.hr} bpm
                        </span>
                      )}
                      {visit.vitals.spo2 !== null && (
                        <span className="tabular-nums rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-800">
                          SpO2 {visit.vitals.spo2}%
                        </span>
                      )}
                      {visit.vitals.weightLbs !== null && (
                        <span className="tabular-nums rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-800">
                          Wt {visit.vitals.weightLbs} lbs
                        </span>
                      )}
                      {visit.vitals.tempF !== null && (
                        <span className="tabular-nums rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-800">
                          Temp {visit.vitals.tempF}°F
                        </span>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                      {visit.keySymptoms.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                            Extracted Symptoms
                          </h3>
                          <ul className="mt-1.5 space-y-1 text-xs text-slate-800">
                            {visit.keySymptoms.map((s, idx) => (
                              <li key={idx}>• {s}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {visit.medicationFlags.length > 0 && (
                        <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3">
                          <h3 className="text-[11px] font-bold uppercase tracking-wide text-orange-900">
                            Medication &amp; Adherence Flags
                          </h3>
                          <ul className="mt-1.5 space-y-1 text-xs text-orange-950">
                            {visit.medicationFlags.map((flag, idx) => (
                              <li key={idx}>• {flag}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {visit.bedsideChecklist.length > 0 && (
                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/40 p-3">
                        <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-600">
                          <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          Bedside Follow-Up Checklist
                        </h3>
                        <div className="mt-2 space-y-1.5">
                          {visit.bedsideChecklist.map((item, idx) => {
                            const key = `${visit.id}-${idx}`;
                            return (
                              <label
                                key={key}
                                className="flex cursor-pointer items-center gap-2 text-xs text-slate-800"
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(checkedActions[key])}
                                  onChange={(e) =>
                                    setCheckedActions((prev) => ({
                                      ...prev,
                                      [key]: e.target.checked,
                                    }))
                                  }
                                  className="h-4 w-4 accent-[#0f4c5c]"
                                />
                                <span
                                  className={
                                    checkedActions[key]
                                      ? 'line-through opacity-60'
                                      : ''
                                  }
                                >
                                  {item}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <details className="mt-3 text-xs text-slate-500">
                      <summary className="cursor-pointer font-medium hover:text-slate-800">
                        View raw bedside shorthand
                      </summary>
                      <p className="mt-1.5 rounded-lg bg-slate-50 p-2.5 font-mono text-[11px] text-slate-700">
                        {visit.rawShorthand}
                      </p>
                    </details>
                  </article>
                ))}
              </section>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              Loading assigned home-health patient roster...
            </div>
          )}
        </main>
      </div>

      <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center text-xs text-slate-500">
        RoundSync is a nursing documentation &amp; shift-handoff aid — not an
        autonomous diagnostic medical device. Synthetic demo patients only.
      </footer>

      <HybridInspectorModal
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        nanoStatus={nanoStatus}
        thresholds={thresholds}
        appCheckMode={services.appCheckMode}
        isOnline={isOnline}
      />
    </div>
  );
}
