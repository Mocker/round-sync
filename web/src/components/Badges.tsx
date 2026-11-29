import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cloud,
  Cpu,
  Eye,
  Monitor,
  Smartphone,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  AiTelemetry,
  PlatformOrigin,
  Severity,
  Trajectory,
} from '../types/clinical';

const SEVERITY_STYLES: Record<
  Severity,
  { badge: string; dot: string; label: string }
> = {
  ROUTINE: {
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    dot: 'bg-emerald-600',
    label: 'Routine',
  },
  WATCH: {
    badge: 'border-amber-200 bg-amber-50 text-amber-900',
    dot: 'bg-amber-600',
    label: 'Watch',
  },
  URGENT: {
    badge: 'border-orange-300 bg-orange-50 text-orange-900',
    dot: 'bg-orange-600',
    label: 'Urgent',
  },
  CRITICAL: {
    badge: 'border-rose-300 bg-rose-50 text-rose-900',
    dot: 'bg-rose-600',
    label: 'Critical',
  },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const style = SEVERITY_STYLES[severity];
  const Icon =
    severity === 'CRITICAL'
      ? AlertOctagon
      : severity === 'URGENT'
        ? AlertTriangle
        : severity === 'WATCH'
          ? Eye
          : CheckCircle2;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide uppercase ${style.badge}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {style.label}
    </span>
  );
}

export function BrainSourceBadge({
  telemetry,
}: {
  telemetry: Pick<AiTelemetry, 'inferenceSource' | 'latencyMs' | 'modelLabel'>;
}) {
  const isOnDevice = telemetry.inferenceSource === 'ON_DEVICE';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${
        isOnDevice
          ? 'border-teal-200 bg-teal-50 text-teal-900'
          : 'border-indigo-200 bg-indigo-50 text-indigo-900'
      }`}
      title={`Executed via ${telemetry.modelLabel} in ${telemetry.latencyMs}ms`}
    >
      {isOnDevice ? (
        <Cpu className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
      ) : (
        <Cloud
          className="h-3.5 w-3.5 shrink-0 text-indigo-700"
          aria-hidden="true"
        />
      )}
      <span>
        {isOnDevice ? 'On-Device · Gemini Nano' : `Cloud · ${telemetry.modelLabel}`}
      </span>
      <span className="tabular-nums opacity-70">{telemetry.latencyMs}ms</span>
    </span>
  );
}

export function SyncStateBadge({
  hasPendingWrites,
  capturedOffline,
}: {
  hasPendingWrites?: boolean;
  capturedOffline: boolean;
}) {
  if (hasPendingWrites) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Queued Offline
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
      <CheckCircle2
        className="h-3.5 w-3.5 shrink-0 text-emerald-600"
        aria-hidden="true"
      />
      {capturedOffline ? 'Captured Offline · Synced' : 'Synced to Cloud'}
    </span>
  );
}

export function PlatformBadge({ platform }: { platform: PlatformOrigin }) {
  const isAndroid = platform === 'ANDROID';
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700">
      {isAndroid ? (
        <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#0f4c5c]" aria-hidden="true" />
      ) : (
        <Monitor className="h-3.5 w-3.5 shrink-0 text-[#0f4c5c]" aria-hidden="true" />
      )}
      {isAndroid ? 'Pixel Field App' : 'Web Station'}
    </span>
  );
}

export function TrajectoryBadge({ trajectory }: { trajectory: Trajectory }) {
  const map: Record<
    Trajectory,
    { style: string; label: string; Icon: typeof TrendingUp }
  > = {
    IMPROVING: {
      style: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      label: 'Improving Trajectory',
      Icon: TrendingUp,
    },
    STABLE: {
      style: 'border-slate-200 bg-slate-100 text-slate-800',
      label: 'Stable Trajectory',
      Icon: CheckCircle2,
    },
    WATCH: {
      style: 'border-amber-200 bg-amber-50 text-amber-900',
      label: 'Watch Closely',
      Icon: Eye,
    },
    DETERIORATING: {
      style: 'border-rose-300 bg-rose-50 text-rose-900',
      label: 'Deteriorating Trend',
      Icon: TrendingDown,
    },
  };
  const cfg = map[trajectory];
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${cfg.style}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {cfg.label}
    </span>
  );
}
