import type { Patient, Visit } from '../types/clinical';

export interface ShorthandPreset {
  id: string;
  label: string;
  patientId: string;
  shorthand: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function buildSeedPatients(nowMs = Date.now()): Patient[] {
  return [
    {
      id: 'eleanor-vance',
      name: 'Eleanor Vance',
      age: 78,
      sex: 'F',
      primaryCondition: 'Post-Hospital Heart Failure (CHF)',
      routeLabel: 'Rural Route 4 · Low Cell Zone',
      medications: [
        'Furosemide 40mg PO daily',
        'Lisinopril 10mg PO daily',
        'Metoprolol Succinate 25mg daily',
      ],
      baselineWeightLbs: 148,
      baselineBp: '128/76',
      latestSeverity: 'WATCH',
      updatedAtMs: nowMs - 2 * DAY_MS,
    },
    {
      id: 'marcus-delgado',
      name: 'Marcus Delgado',
      age: 64,
      sex: 'M',
      primaryCondition: 'Post-Right Total Knee Arthroplasty',
      routeLabel: 'Apt 4B · Basement Signal Dead Zone',
      medications: ['Apixaban 2.5mg BID', 'Acetaminophen 500mg PRN'],
      baselineWeightLbs: 186,
      baselineBp: '126/78',
      latestSeverity: 'ROUTINE',
      updatedAtMs: nowMs - 1 * DAY_MS,
    },
    {
      id: 'dorothy-kim',
      name: 'Dorothy Kim',
      age: 82,
      sex: 'F',
      primaryCondition: 'Type 2 Diabetes & Foot Ulcer Care',
      routeLabel: 'Oakridge Valley · Intermittent LTE',
      medications: [
        'Metformin 500mg BID',
        'Insulin Glargine 18u QHS',
        'Atorvastatin 20mg daily',
      ],
      baselineWeightLbs: 134,
      baselineBp: '132/78',
      latestSeverity: 'WATCH',
      updatedAtMs: nowMs - 1.5 * DAY_MS,
    },
  ];
}

export function buildSeedVisits(nowMs = Date.now()): Visit[] {
  return [
    {
      id: 'eleanor-visit-1',
      patientId: 'eleanor-vance',
      capturedAtMs: nowMs - 5 * DAY_MS,
      capturedOnPlatform: 'ANDROID',
      capturedOffline: true,
      rawShorthand:
        'Post-discharge day 2 check. BP 130/78, HR 74, SpO2 97% RA, wt 148 lbs. Lungs clear, trace ankle puffiness, taking furosemide on schedule.',
      severity: 'ROUTINE',
      oneLineSummary:
        'Stable post-discharge baseline with clear lungs and full diuretic adherence.',
      vitals: {
        bp: '130/78',
        systolic: 130,
        diastolic: 78,
        hr: 74,
        spo2: 97,
        weightLbs: 148,
        tempF: null,
      },
      keySymptoms: ['Trace bilateral ankle puffiness', 'Lungs clear'],
      medicationFlags: [],
      bedsideChecklist: [
        'Reinforce daily morning weight log',
        'Verify low-sodium meal plan handouts',
      ],
      aiTelemetry: {
        inferenceSource: 'ON_DEVICE',
        requestedMode: 'PREFER_ON_DEVICE',
        latencyMs: 380,
        modelLabel: 'Gemini Nano (Seeded On-Device Record)',
      },
    },
    {
      id: 'eleanor-visit-2',
      patientId: 'eleanor-vance',
      capturedAtMs: nowMs - 2 * DAY_MS,
      capturedOnPlatform: 'ANDROID',
      capturedOffline: true,
      rawShorthand:
        'BP 142/86, HR 82, SpO2 95% RA, wt 151.5 lbs (+3.5 since Tue). Mild SOB climbing 4 porch steps, 1+ ankle edema, skipped morning furosemide once to run errands.',
      severity: 'WATCH',
      oneLineSummary:
        'Subtle +3.5 lb weight uptick and mild exertional dyspnea after skipped morning diuretic.',
      vitals: {
        bp: '142/86',
        systolic: 142,
        diastolic: 86,
        hr: 82,
        spo2: 95,
        weightLbs: 151.5,
        tempF: null,
      },
      keySymptoms: ['Mild exertional SOB', '1+ ankle edema'],
      medicationFlags: ['Skipped 1 morning furosemide dose'],
      bedsideChecklist: [
        'Coach morning pill timing before errands',
        'Monitor daily weight for further gain > 2 lbs',
      ],
      aiTelemetry: {
        inferenceSource: 'ON_DEVICE',
        requestedMode: 'PREFER_ON_DEVICE',
        latencyMs: 412,
        modelLabel: 'Gemini Nano (Seeded On-Device Record)',
      },
    },
    {
      id: 'marcus-visit-1',
      patientId: 'marcus-delgado',
      capturedAtMs: nowMs - 4 * DAY_MS,
      capturedOnPlatform: 'ANDROID',
      capturedOffline: true,
      rawShorthand:
        'POD 5 R TKA. BP 132/80, HR 78, SpO2 98%, temp 98.4F. Incision clean/dry, mild swelling, flex 85 deg, apixaban BID adherent.',
      severity: 'ROUTINE',
      oneLineSummary: 'Post-op day 5 knee incision clean with expected mild swelling.',
      vitals: {
        bp: '132/80',
        systolic: 132,
        diastolic: 80,
        hr: 78,
        spo2: 98,
        weightLbs: 186,
        tempF: 98.4,
      },
      keySymptoms: ['Mild post-op knee swelling', 'Flexion 85 deg'],
      medicationFlags: [],
      bedsideChecklist: [
        'Ice & elevation 20 min post-PT exercises',
        'Continue DVT prophylaxis adherence',
      ],
      aiTelemetry: {
        inferenceSource: 'ON_DEVICE',
        requestedMode: 'PREFER_ON_DEVICE',
        latencyMs: 345,
        modelLabel: 'Gemini Nano (Seeded On-Device Record)',
      },
    },
    {
      id: 'marcus-visit-2',
      patientId: 'marcus-delgado',
      capturedAtMs: nowMs - 1 * DAY_MS,
      capturedOnPlatform: 'WEB',
      capturedOffline: false,
      rawShorthand:
        'POD 8 R TKA. BP 124/76, HR 72, SpO2 99%, temp 98.1F. Walking 60ft with walker, swelling down, flex 98 deg, pain 2/10.',
      severity: 'ROUTINE',
      oneLineSummary:
        'Steady knee rehab progress with improved 98-degree flexion and decreased swelling.',
      vitals: {
        bp: '124/76',
        systolic: 124,
        diastolic: 76,
        hr: 72,
        spo2: 99,
        weightLbs: 185.5,
        tempF: 98.1,
      },
      keySymptoms: ['Decreased swelling', 'Pain 2/10'],
      medicationFlags: [],
      bedsideChecklist: ['Confirm outpatient PT transition dates'],
      aiTelemetry: {
        inferenceSource: 'ON_DEVICE',
        requestedMode: 'PREFER_ON_DEVICE',
        latencyMs: 320,
        modelLabel: 'Gemini Nano (Seeded On-Device Record)',
      },
    },
    {
      id: 'dorothy-visit-1',
      patientId: 'dorothy-kim',
      capturedAtMs: nowMs - 4.5 * DAY_MS,
      capturedOnPlatform: 'ANDROID',
      capturedOffline: true,
      rawShorthand:
        'BP 134/78, HR 76, SpO2 96%, temp 98.2F, wt 134 lbs. FBG 162 mg/dL. R plantar ulcer 1.8x1.2cm clean granulation, dry border.',
      severity: 'ROUTINE',
      oneLineSummary: 'Clean granulation on plantar ulcer; fasting glucose slightly above goal.',
      vitals: {
        bp: '134/78',
        systolic: 134,
        diastolic: 78,
        hr: 76,
        spo2: 96,
        weightLbs: 134,
        tempF: 98.2,
      },
      keySymptoms: ['R plantar ulcer 1.8x1.2cm clean granulation'],
      medicationFlags: ['FBG 162 mg/dL'],
      bedsideChecklist: ['Refresh offloading boot dressing'],
      aiTelemetry: {
        inferenceSource: 'ON_DEVICE',
        requestedMode: 'PREFER_ON_DEVICE',
        latencyMs: 360,
        modelLabel: 'Gemini Nano (Seeded On-Device Record)',
      },
    },
    {
      id: 'dorothy-visit-2',
      patientId: 'dorothy-kim',
      capturedAtMs: nowMs - 1.5 * DAY_MS,
      capturedOnPlatform: 'ANDROID',
      capturedOffline: true,
      rawShorthand:
        'BP 144/84, HR 80, SpO2 96%, temp 99.1F. R plantar border mildly warm with light serous drainage, FBG 218 after missed night glargine.',
      severity: 'WATCH',
      oneLineSummary:
        'Mild periwound warmth and elevated fasting glucose following missed evening insulin.',
      vitals: {
        bp: '144/84',
        systolic: 144,
        diastolic: 84,
        hr: 80,
        spo2: 96,
        weightLbs: 134.2,
        tempF: 99.1,
      },
      keySymptoms: ['Mild periwound warmth', 'Light serous drainage'],
      medicationFlags: ['Missed evening insulin glargine', 'FBG 218 mg/dL'],
      bedsideChecklist: [
        'Mark erythema border with skin pen for comparison',
        'Verify insulin pen needle supply',
      ],
      aiTelemetry: {
        inferenceSource: 'ON_DEVICE',
        requestedMode: 'PREFER_ON_DEVICE',
        latencyMs: 390,
        modelLabel: 'Gemini Nano (Seeded On-Device Record)',
      },
    },
  ];
}

export const SHORTHAND_PRESETS: ShorthandPreset[] = [
  {
    id: 'eleanor-visit-3-overload',
    label: 'CHF Visit 3 Escalation (Eleanor)',
    patientId: 'eleanor-vance',
    shorthand:
      'BP 156/94, HR 96, SpO2 92% RA, wt 155 lbs. +2 pitting ankle edema, sleeping on 3 pillows, bibasilar crackles. Ran out of furosemide 2 days ago.',
  },
  {
    id: 'dorothy-wound-flare',
    label: 'Wound & Fever Check (Dorothy)',
    patientId: 'dorothy-kim',
    shorthand:
      'BP 152/88, HR 94, SpO2 95%, temp 100.8F. R foot erythema expanded 2cm beyond pen mark, purulent drainage, FBG 264, skipped AM metformin due to nausea.',
  },
  {
    id: 'marcus-routine-pt',
    label: 'Steady PT Milestone (Marcus)',
    patientId: 'marcus-delgado',
    shorthand:
      'BP 122/74, HR 68, SpO2 99%, temp 98.0F, wt 185 lbs. Climbing 8 stairs with cane, incision well approximated, pain 1/10, taking apixaban consistently.',
  },
];
