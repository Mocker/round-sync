import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Cloud,
  Copy,
  Loader2,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import type { HandoffReport } from '../types/clinical';
import { BrainSourceBadge, TrajectoryBadge } from './Badges';

export function SbarHandoffPanel({
  handoffs,
  visitCount,
  isOnline,
  isGenerating,
  cloudModelName,
  errorMessage,
  onGenerate,
}: {
  handoffs: HandoffReport[];
  visitCount: number;
  isOnline: boolean;
  isGenerating: boolean;
  cloudModelName: string;
  errorMessage: string | null;
  onGenerate: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const latest = handoffs[0] ?? null;

  async function handleCopySbar(report: HandoffReport) {
    const formatted = [
      `ROUNDSYNC SBAR HANDOFF — ${report.headline} (${report.trajectory})`,
      `S — Situation: ${report.sbar.situation}`,
      `B — Background: ${report.sbar.background}`,
      `A — Assessment: ${report.sbar.assessment}`,
      `R — Recommendation: ${report.sbar.recommendation}`,
      '',
      `Priority Actions:`,
      ...report.priorityActions.map((item) => `- ${item}`),
    ].join('\n');

    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section
      aria-labelledby="handoff-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-800">
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              Cloud Longitudinal Brain · ONLY_IN_CLOUD
            </span>
            <span className="text-xs text-slate-500">{cloudModelName}</span>
          </div>
          <h2
            id="handoff-heading"
            className="mt-1.5 text-lg font-semibold text-slate-900"
          >
            Multi-Visit Trend &amp; SBAR Shift Handoff
          </h2>
          <p className="text-sm text-slate-600">
            Synthesizes all {visitCount} synced bedside visits to catch gradual
            patterns across shifts and draft a formal SBAR brief.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {latest && (
            <button
              type="button"
              onClick={() => void handleCopySbar(latest)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  Copied SBAR
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy SBAR
                </>
              )}
            </button>
          )}
          <button
            type="button"
            disabled={!isOnline || isGenerating || visitCount === 0}
            onClick={onGenerate}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0f4c5c] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0c3c49] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Synthesizing...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Run Cloud SBAR Handoff
              </>
            )}
          </button>
        </div>
      </div>

      {!isOnline && (
        <div
          role="status"
          className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          Offline now: Cloud longitudinal SBAR resumes automatically once reconnected.
          Bedside capture above still runs locally with Gemini Nano.
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {latest ? (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <TrajectoryBadge trajectory={latest.trajectory} />
                <span className="text-xs text-slate-500">
                  Analyzed {latest.visitCountAnalyzed} visits ·{' '}
                  {new Date(latest.generatedAtMs).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900">
                {latest.headline}
              </p>
            </div>
            <BrainSourceBadge telemetry={latest.aiTelemetry} />
          </div>

          {latest.trendAlerts.length > 0 && (
            <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-orange-900">
                Cross-Visit Trend Signals Detected
              </h3>
              <ul className="mt-2 space-y-1 text-sm text-orange-950">
                {latest.trendAlerts.map((alert, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-600" />
                    <span>{alert}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(
              [
                ['S · Situation', latest.sbar.situation],
                ['B · Background', latest.sbar.background],
                ['A · Assessment', latest.sbar.assessment],
                ['R · Recommendation', latest.sbar.recommendation],
              ] as const
            ).map(([title, body]) => (
              <div
                key={title}
                className="rounded-xl border border-slate-200 bg-slate-50/40 p-3.5"
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0f4c5c]">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                  {body}
                </p>
              </div>
            ))}
          </div>

          {latest.priorityActions.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Priority Coordination Actions
              </h3>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-800">
                {latest.priorityActions.map((act, idx) => (
                  <li key={idx}>{act}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-sm text-slate-600">
          No longitudinal SBAR generated yet for this patient. Capture Visit 3 (or
          click <strong>Run Cloud SBAR Handoff</strong>) to let Cloud Gemini analyze
          multi-visit changes across the timeline.
        </div>
      )}
    </section>
  );
}
