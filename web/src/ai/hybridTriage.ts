import {
  getGenerativeModel,
  InferenceMode,
  InferenceSource,
} from 'firebase/ai';
import { getFirebaseServices } from '../firebase/client';
import type {
  AiTelemetry,
  Patient,
  RequestedInferenceMode,
  Severity,
  TriageResult,
} from '../types/clinical';
import { triageSchema } from './schemas';

export interface TriageRunOutput {
  result: TriageResult;
  telemetry: AiTelemetry;
}

const VALID_SEVERITIES: Severity[] = ['ROUTINE', 'WATCH', 'URGENT', 'CRITICAL'];

function toSdkInferenceMode(mode: RequestedInferenceMode): InferenceMode {
  switch (mode) {
    case 'ONLY_ON_DEVICE':
      return InferenceMode.ONLY_ON_DEVICE;
    case 'ONLY_IN_CLOUD':
      return InferenceMode.ONLY_IN_CLOUD;
    default:
      return InferenceMode.PREFER_ON_DEVICE;
  }
}

function buildBedsidePrompt(patient: Patient, shorthand: string): string {
  return [
    'You are a structured home-health clinical documentation assistant.',
    'Parse the nurse bedside shorthand into strict JSON matching the schema.',
    'Do not invent vitals that are not mentioned; set unmentioned vital fields to null.',
    'Severity guide: CRITICAL (acute distress, SpO2 < 90, chest pain, syncope, severe instability), URGENT (marked worsening, systolic >= 150, SpO2 90-92, missed critical meds with symptoms), WATCH (mild worsening or adherence concern), ROUTINE (stable/improving).',
    `Patient: ${patient.name}, ${patient.age}${patient.sex}, Condition: ${patient.primaryCondition}`,
    `Baseline: Weight ${patient.baselineWeightLbs} lbs, BP ${patient.baselineBp}, Meds: ${patient.medications.join(', ')}`,
    `Bedside note: """${shorthand.trim()}"""`,
  ].join('\n');
}

function sanitizeJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

function toNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
}

function normalizeTriagePayload(raw: Record<string, unknown>): TriageResult {
  const rawSeverity =
    typeof raw.severity === 'string' ? raw.severity.toUpperCase() : 'WATCH';
  const severity: Severity = VALID_SEVERITIES.includes(rawSeverity as Severity)
    ? (rawSeverity as Severity)
    : 'WATCH';

  const v =
    raw.vitals && typeof raw.vitals === 'object'
      ? (raw.vitals as Record<string, unknown>)
      : {};

  const systolic = toNullableNumber(v.systolic);
  const diastolic = toNullableNumber(v.diastolic);
  const bpFromParts =
    systolic !== null && diastolic !== null ? `${systolic}/${diastolic}` : null;

  return {
    severity,
    oneLineSummary:
      typeof raw.oneLineSummary === 'string' && raw.oneLineSummary.trim()
        ? raw.oneLineSummary.trim()
        : 'Bedside visit captured and structured.',
    vitals: {
      bp:
        typeof v.bp === 'string' && v.bp.trim()
          ? v.bp.trim()
          : bpFromParts,
      systolic,
      diastolic,
      hr: toNullableNumber(v.hr),
      spo2: toNullableNumber(v.spo2),
      weightLbs: toNullableNumber(v.weightLbs),
      tempF: toNullableNumber(v.tempF),
    },
    keySymptoms: toStringArray(raw.keySymptoms),
    medicationFlags: toStringArray(raw.medicationFlags),
    bedsideChecklist: toStringArray(raw.bedsideChecklist),
  };
}

export async function warmUpOnDeviceNano(
  cloudModelName: string,
  onProgress?: (percent: number) => void,
): Promise<void> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase configuration is missing.');
  }

  const model = getGenerativeModel(services.ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: { model: cloudModelName },
    onDeviceParams: {
      createOptions: {
        expectedInputs: [{ type: 'text', languages: ['en'] }],
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
      },
      promptOptions: {
        responseConstraint: triageSchema,
      },
    },
  });

  await model.initializeDeviceModel((progressValue) => {
    onProgress?.(Math.round(progressValue * 100));
  });
}

export async function runHybridBedsideTriage(params: {
  patient: Patient;
  shorthand: string;
  requestedMode: RequestedInferenceMode;
  cloudModelName: string;
}): Promise<TriageRunOutput> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error(
      'Firebase is not configured yet. Add your Firebase config to web/.env.local to run AI Logic.',
    );
  }

  const sdkMode = toSdkInferenceMode(params.requestedMode);
  const model = getGenerativeModel(services.ai, {
    mode: sdkMode,
    inCloudParams: {
      model: params.cloudModelName,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: triageSchema,
        temperature: 0.15,
      },
    },
    onDeviceParams: {
      createOptions: {
        expectedInputs: [{ type: 'text', languages: ['en'] }],
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
        initialPrompts: [
          {
            role: 'system',
            content: [
              {
                type: 'text',
                value:
                  'Extract home-health nurse shorthand into strict clinical JSON. Never invent unstated vitals.',
              },
            ],
          },
        ],
      },
      promptOptions: {
        responseConstraint: triageSchema,
      },
    },
  });

  const startedAt = performance.now();
  const prompt = buildBedsidePrompt(params.patient, params.shorthand);
  const responseResult = await model.generateContent(prompt);
  const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));

  const response = responseResult.response;
  const source: AiTelemetry['inferenceSource'] =
    response.inferenceSource === InferenceSource.ON_DEVICE
      ? 'ON_DEVICE'
      : 'IN_CLOUD';

  const parsed = JSON.parse(sanitizeJsonText(response.text())) as Record<
    string,
    unknown
  >;

  return {
    result: normalizeTriagePayload(parsed),
    telemetry: {
      inferenceSource: source,
      requestedMode: params.requestedMode,
      latencyMs,
      modelLabel:
        source === 'ON_DEVICE'
          ? 'Gemini Nano (Chrome Built-in AI)'
          : params.cloudModelName,
    },
  };
}
