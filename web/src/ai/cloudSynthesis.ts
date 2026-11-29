import {
  getGenerativeModel,
  InferenceMode,
  InferenceSource,
} from 'firebase/ai';
import { getFirebaseServices } from '../firebase/client';
import type {
  HandoffReport,
  Patient,
  Trajectory,
  Visit,
} from '../types/clinical';
import { handoffSchema } from './schemas';

const VALID_TRAJECTORIES: Trajectory[] = [
  'IMPROVING',
  'STABLE',
  'WATCH',
  'DETERIORATING',
];

function sanitizeJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
}

function formatChronologicalVisits(visits: Visit[]): string {
  const ordered = [...visits].sort((a, b) => a.capturedAtMs - b.capturedAtMs);
  return ordered
    .map((visit, idx) => {
      const dateStr = new Date(visit.capturedAtMs).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      const vitalsSummary = [
        visit.vitals.bp ? `BP ${visit.vitals.bp}` : null,
        visit.vitals.hr !== null ? `HR ${visit.vitals.hr}` : null,
        visit.vitals.spo2 !== null ? `SpO2 ${visit.vitals.spo2}%` : null,
        visit.vitals.weightLbs !== null
          ? `Weight ${visit.vitals.weightLbs} lbs`
          : null,
        visit.vitals.tempF !== null ? `Temp ${visit.vitals.tempF}F` : null,
      ]
        .filter(Boolean)
        .join(', ');

      return [
        `Visit ${idx + 1} (${dateStr}, captured on ${visit.capturedOnPlatform}${visit.capturedOffline ? ' OFFLINE' : ''}, severity=${visit.severity}, triaged via=${visit.aiTelemetry.inferenceSource}):`,
        `  Summary: ${visit.oneLineSummary}`,
        `  Vitals: ${vitalsSummary || 'none recorded'}`,
        `  Symptoms: ${visit.keySymptoms.join('; ') || 'none'}`,
        `  Med Flags: ${visit.medicationFlags.join('; ') || 'none'}`,
        `  Raw Note: ${visit.rawShorthand}`,
      ].join('\n');
    })
    .join('\n\n');
}

export async function runCloudLongitudinalHandoff(params: {
  patient: Patient;
  visits: Visit[];
  cloudModelName: string;
}): Promise<Omit<HandoffReport, 'id' | 'hasPendingWrites'>> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase is not configured.');
  }
  if (!navigator.onLine) {
    throw new Error(
      'Longitudinal Cloud synthesis requires an internet connection. Bedside capture remains available offline.',
    );
  }
  if (params.visits.length === 0) {
    throw new Error('Add at least one visit before generating a shift handoff.');
  }

  const model = getGenerativeModel(services.ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: {
      model: params.cloudModelName,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: handoffSchema,
        temperature: 0.2,
      },
      systemInstruction:
        'You are a senior home-health clinical care coordinator synthesizing multi-visit timelines into a clear longitudinal trend analysis and formal SBAR shift handoff. Be concrete with numbers and deltas across visits. Frame recommendations as nursing documentation and escalation steps, not independent medical diagnoses.',
    },
  });

  const prompt = [
    `Patient: ${params.patient.name} (${params.patient.age}${params.patient.sex})`,
    `Primary Condition: ${params.patient.primaryCondition}`,
    `Route / Zone: ${params.patient.routeLabel}`,
    `Baseline: Weight ${params.patient.baselineWeightLbs} lbs, BP ${params.patient.baselineBp}`,
    `Active Medications: ${params.patient.medications.join(', ')}`,
    '',
    'Chronological Visit Timeline:',
    formatChronologicalVisits(params.visits),
  ].join('\n');

  const startedAt = performance.now();
  const responseResult = await model.generateContent(prompt);
  const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));

  const response = responseResult.response;
  const source: 'ON_DEVICE' | 'IN_CLOUD' =
    response.inferenceSource === InferenceSource.ON_DEVICE
      ? 'ON_DEVICE'
      : 'IN_CLOUD';

  const parsed = JSON.parse(sanitizeJsonText(response.text())) as Record<
    string,
    unknown
  >;
  const rawTrajectory =
    typeof parsed.trajectory === 'string'
      ? parsed.trajectory.toUpperCase()
      : 'WATCH';
  const trajectory: Trajectory = VALID_TRAJECTORIES.includes(
    rawTrajectory as Trajectory,
  )
    ? (rawTrajectory as Trajectory)
    : 'WATCH';

  const sbarRaw =
    parsed.sbar && typeof parsed.sbar === 'object'
      ? (parsed.sbar as Record<string, unknown>)
      : {};

  return {
    patientId: params.patient.id,
    generatedAtMs: Date.now(),
    visitCountAnalyzed: params.visits.length,
    trajectory,
    headline:
      typeof parsed.headline === 'string' && parsed.headline.trim()
        ? parsed.headline.trim()
        : 'Longitudinal shift review complete.',
    trendAlerts: toStringArray(parsed.trendAlerts),
    sbar: {
      situation:
        typeof sbarRaw.situation === 'string' ? sbarRaw.situation.trim() : '',
      background:
        typeof sbarRaw.background === 'string' ? sbarRaw.background.trim() : '',
      assessment:
        typeof sbarRaw.assessment === 'string' ? sbarRaw.assessment.trim() : '',
      recommendation:
        typeof sbarRaw.recommendation === 'string'
          ? sbarRaw.recommendation.trim()
          : '',
    },
    priorityActions: toStringArray(parsed.priorityActions),
    aiTelemetry: {
      inferenceSource: source,
      requestedMode: 'ONLY_IN_CLOUD',
      latencyMs,
      modelLabel: params.cloudModelName,
    },
  };
}
