export type Severity = 'ROUTINE' | 'WATCH' | 'URGENT' | 'CRITICAL';

export type Trajectory = 'IMPROVING' | 'STABLE' | 'WATCH' | 'DETERIORATING';

export type InferenceSourceLabel = 'ON_DEVICE' | 'IN_CLOUD';

export type RequestedInferenceMode =
  | 'PREFER_ON_DEVICE'
  | 'ONLY_ON_DEVICE'
  | 'ONLY_IN_CLOUD';

export type PlatformOrigin = 'ANDROID' | 'WEB';

export interface PatientVitals {
  bp: string | null;
  systolic: number | null;
  diastolic: number | null;
  hr: number | null;
  spo2: number | null;
  weightLbs: number | null;
  tempF: number | null;
}

export interface AiTelemetry {
  inferenceSource: InferenceSourceLabel;
  requestedMode: RequestedInferenceMode;
  latencyMs: number;
  modelLabel: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  sex: string;
  primaryCondition: string;
  routeLabel: string;
  medications: string[];
  baselineWeightLbs: number;
  baselineBp: string;
  latestSeverity: Severity;
  updatedAtMs: number;
}

export interface TriageResult {
  severity: Severity;
  oneLineSummary: string;
  vitals: PatientVitals;
  keySymptoms: string[];
  medicationFlags: string[];
  bedsideChecklist: string[];
}

export interface Visit extends TriageResult {
  id: string;
  patientId: string;
  capturedAtMs: number;
  capturedOnPlatform: PlatformOrigin;
  capturedOffline: boolean;
  rawShorthand: string;
  aiTelemetry: AiTelemetry;
  hasPendingWrites?: boolean;
}

export interface SbarSummary {
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
}

export interface HandoffReport {
  id: string;
  patientId: string;
  generatedAtMs: number;
  visitCountAnalyzed: number;
  trajectory: Trajectory;
  headline: string;
  trendAlerts: string[];
  sbar: SbarSummary;
  priorityActions: string[];
  aiTelemetry: {
    inferenceSource: InferenceSourceLabel;
    requestedMode: 'ONLY_IN_CLOUD';
    latencyMs: number;
    modelLabel: string;
  };
  hasPendingWrites?: boolean;
}

export interface RemoteThresholds {
  cloudModelName: string;
  defaultInferenceMode: RequestedInferenceMode;
  urgentSystolicThreshold: number;
  urgentSpo2Threshold: number;
}

export type NanoAvailability =
  | 'available'
  | 'downloadable'
  | 'downloading'
  | 'unavailable';

export interface NanoRuntimeStatus {
  availability: NanoAvailability;
  detail: string;
}
