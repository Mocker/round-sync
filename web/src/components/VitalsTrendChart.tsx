import type { RemoteThresholds, Visit } from '../types/clinical';

interface Point {
  label: string;
  weight: number | null;
  systolic: number | null;
  spo2: number | null;
}

function buildPolyline(
  values: Array<number | null>,
  minVal: number,
  maxVal: number,
  width: number,
  height: number,
  padX: number,
  padY: number,
): string {
  const span = Math.max(1, maxVal - minVal);
  const count = Math.max(1, values.length - 1);

  return values
    .map((val, index) => {
      if (val === null) return null;
      const x =
        values.length === 1
          ? width / 2
          : padX + (index / count) * (width - padX * 2);
      const y =
        padY + (1 - (val - minVal) / span) * (height - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .filter(Boolean)
    .join(' ');
}

function MetricSparkCard({
  title,
  unit,
  values,
  labels,
  stroke,
  threshold,
  thresholdLabel,
  invertThreshold,
}: {
  title: string;
  unit: string;
  values: Array<number | null>;
  labels: string[];
  stroke: string;
  threshold?: number;
  thresholdLabel?: string;
  invertThreshold?: boolean;
}) {
  const numeric = values.filter((v): v is number => v !== null);
  const latest = numeric.at(-1) ?? null;
  const first = numeric[0] ?? null;
  const delta =
    latest !== null && first !== null && numeric.length > 1
      ? Number((latest - first).toFixed(1))
      : null;

  const width = 220;
  const height = 76;
  const padX = 14;
  const padY = 12;

  const candidates = [...numeric];
  if (threshold !== undefined) candidates.push(threshold);
  const rawMin = candidates.length ? Math.min(...candidates) : 0;
  const rawMax = candidates.length ? Math.max(...candidates) : 100;
  const minVal = rawMin - Math.max(2, (rawMax - rawMin) * 0.2);
  const maxVal = rawMax + Math.max(2, (rawMax - rawMin) * 0.2);

  const points = buildPolyline(values, minVal, maxVal, width, height, padX, padY);
  const thresholdY =
    threshold !== undefined
      ? padY +
        (1 - (threshold - minVal) / Math.max(1, maxVal - minVal)) *
          (height - padY * 2)
      : null;

  const isAlert =
    latest !== null &&
    threshold !== undefined &&
    (invertThreshold ? latest <= threshold : latest >= threshold);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{title}</span>
        {delta !== null && (
          <span
            className={`tabular-nums text-xs font-semibold ${
              isAlert ? 'text-orange-700' : 'text-slate-600'
            }`}
          >
            {delta > 0 ? `+${delta}` : delta} {unit}
          </span>
        )}
      </div>

      <div className="mt-1 flex items-baseline gap-1.5">
        <span
          className={`tabular-nums text-xl font-bold ${
            isAlert ? 'text-orange-700' : 'text-slate-900'
          }`}
        >
          {latest !== null ? latest : '—'}
        </span>
        <span className="text-xs text-slate-500">{unit}</span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-2 block h-16 w-full"
        role="img"
        aria-label={`${title} trend across ${labels.length} visits`}
      >
        {thresholdY !== null && (
          <>
            <line
              x1={padX}
              x2={width - padX}
              y1={thresholdY}
              y2={thresholdY}
              stroke="#ea580c"
              strokeDasharray="4 3"
              strokeWidth="1.2"
              opacity="0.7"
            />
            {thresholdLabel && (
              <text
                x={width - padX}
                y={Math.max(9, thresholdY - 3)}
                textAnchor="end"
                fontSize="8.5"
                fill="#c2410c"
              >
                {thresholdLabel}
              </text>
            )}
          </>
        )}

        {numeric.length >= 2 && (
          <polyline
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
        )}

        {values.map((val, idx) => {
          if (val === null) return null;
          const x =
            values.length === 1
              ? width / 2
              : padX +
                (idx / Math.max(1, values.length - 1)) * (width - padX * 2);
          const y =
            padY +
            (1 - (val - minVal) / Math.max(1, maxVal - minVal)) *
              (height - padY * 2);
          return (
            <circle
              key={`${labels[idx]}-${idx}`}
              cx={x}
              cy={y}
              r={idx === values.length - 1 ? 4 : 3}
              fill={idx === values.length - 1 ? stroke : '#ffffff'}
              stroke={stroke}
              strokeWidth="2"
            />
          );
        })}
      </svg>

      <div className="mt-1 flex justify-between text-[11px] text-slate-400">
        <span>{labels[0] || ''}</span>
        <span>{labels.length > 1 ? labels[labels.length - 1] : ''}</span>
      </div>
    </div>
  );
}

export function VitalsTrendChart({
  visits,
  thresholds,
}: {
  visits: Visit[];
  thresholds: RemoteThresholds;
}) {
  const chronological = [...visits].sort(
    (a, b) => a.capturedAtMs - b.capturedAtMs,
  );

  if (chronological.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-4 text-sm text-slate-500">
        Record a bedside visit to chart longitudinal vitals.
      </div>
    );
  }

  const points: Point[] = chronological.map((v, idx) => ({
    label: `V${idx + 1}`,
    weight: v.vitals.weightLbs,
    systolic: v.vitals.systolic,
    spo2: v.vitals.spo2,
  }));

  const labels = points.map((p) => p.label);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <MetricSparkCard
        title="Weight Trend"
        unit="lbs"
        values={points.map((p) => p.weight)}
        labels={labels}
        stroke="#0f4c5c"
      />
      <MetricSparkCard
        title="Systolic BP"
        unit="mmHg"
        values={points.map((p) => p.systolic)}
        labels={labels}
        stroke="#d97706"
        threshold={thresholds.urgentSystolicThreshold}
        thresholdLabel={`Alert ≥${thresholds.urgentSystolicThreshold}`}
      />
      <MetricSparkCard
        title="Oxygen Saturation"
        unit="%"
        values={points.map((p) => p.spo2)}
        labels={labels}
        stroke="#0284c7"
        threshold={thresholds.urgentSpo2Threshold}
        thresholdLabel={`Floor ≤${thresholds.urgentSpo2Threshold}%`}
        invertThreshold
      />
    </div>
  );
}
