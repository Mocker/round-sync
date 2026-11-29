import { useEffect, useRef } from 'react';
import { Cloud, Cpu, Database, ShieldCheck, Sliders, X } from 'lucide-react';
import type { NanoRuntimeStatus, RemoteThresholds } from '../types/clinical';

export function HybridInspectorModal({
  open,
  onClose,
  nanoStatus,
  thresholds,
  appCheckMode,
  isOnline,
}: {
  open: boolean;
  onClose: () => void;
  nanoStatus: NanoRuntimeStatus;
  thresholds: RemoteThresholds;
  appCheckMode: string;
  isOnline: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="inspector-dialog-title"
      onClose={onClose}
      className="w-full rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
        <div>
          <h1 id="inspector-dialog-title" className="text-lg font-bold text-slate-900">
            Firebase AI Logic Hybrid Architecture
          </h1>
          <p className="text-xs text-slate-500">
            Live runtime telemetry across Web PWA, Pixel 10 Pro, and Cloud Firestore
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close hybrid architecture inspector"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="clinical-scroll max-h-[75dvh] space-y-4 p-6 text-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4">
            <div className="flex items-center gap-2 font-semibold text-teal-900">
              <Cpu className="h-4 w-4" aria-hidden="true" />
              On-Device Brain (PREFER_ON_DEVICE)
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-teal-900/90">
              Bedside shorthand parsing uses Chrome Built-in AI (Gemini Nano) on
              laptop and Android AICore on Pixel 10 Pro with identical JSON Schema
              constraints (<code>responseConstraint</code> on Web,{' '}
              <code>@Generable</code> via KSP on Android).
            </p>
            <p className="mt-2 text-xs font-semibold text-teal-800">
              Chrome Nano status: {nanoStatus.availability.toUpperCase()}
            </p>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
            <div className="flex items-center gap-2 font-semibold text-indigo-900">
              <Cloud className="h-4 w-4" aria-hidden="true" />
              Cloud Brain (ONLY_IN_CLOUD)
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-indigo-900/90">
              Longitudinal SBAR shift synthesis runs strictly in the cloud via{' '}
              <code>{thresholds.cloudModelName}</code> across all synced visits, and
              also acts as automatic fallback when local Nano is unavailable.
            </p>
            <p className="mt-2 text-xs font-semibold text-indigo-800">
              Network status: {isOnline ? 'Online' : 'Offline (Queued Locally)'}
            </p>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Database className="h-4 w-4 text-[#0f4c5c]" aria-hidden="true" />
            Shared Firebase Services Active
          </div>
          <ul className="space-y-1.5 pl-6 list-disc">
            <li>
              <strong>Cloud Firestore Offline Cache:</strong>{' '}
              <code>persistentLocalCache</code> stores queued bedside triage visits
              offline and reflects real <code>hasPendingWrites</code> status.
            </li>
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                <strong>App Check:</strong> Active mode is{' '}
                <code>{appCheckMode}</code> with{' '}
                <code>useLimitedUseAppCheckTokens: true</code>.
              </span>
            </li>
            <li className="flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-[#0f4c5c] shrink-0" aria-hidden="true" />
              <span>
                <strong>Remote Config:</strong> Model{' '}
                <code>{thresholds.cloudModelName}</code>, Systolic alert{' '}
                <code>&ge;{thresholds.urgentSystolicThreshold}</code> mmHg, SpO2 floor{' '}
                <code>&le;{thresholds.urgentSpo2Threshold}%</code>.
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="flex justify-end border-t border-slate-200 px-6 py-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-10 items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Done
        </button>
      </div>
    </dialog>
  );
}
