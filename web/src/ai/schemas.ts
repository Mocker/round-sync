import { Schema } from 'firebase/ai';

export const triageSchema = Schema.object({
  description:
    'Structured clinical documentation record extracted from home-health nurse shorthand.',
  properties: {
    severity: Schema.enumString({
      enum: ['ROUTINE', 'WATCH', 'URGENT', 'CRITICAL'],
      description: 'Triage escalation urgency for the home-health care team.',
    }),
    oneLineSummary: Schema.string({
      description: 'Concise 1-sentence plain clinical summary of the bedside note.',
    }),
    vitals: Schema.object({
      description: 'Parsed numeric and formatted vitals, nullable if not stated.',
      properties: {
        bp: Schema.string({
          nullable: true,
          description: 'Formatted blood pressure string such as 156/94, or null.',
        }),
        systolic: Schema.integer({
          nullable: true,
          description: 'Systolic BP in mmHg if reported.',
        }),
        diastolic: Schema.integer({
          nullable: true,
          description: 'Diastolic BP in mmHg if reported.',
        }),
        hr: Schema.integer({
          nullable: true,
          description: 'Heart rate in bpm if reported.',
        }),
        spo2: Schema.integer({
          nullable: true,
          description: 'Pulse oximetry percentage if reported.',
        }),
        weightLbs: Schema.number({
          nullable: true,
          description: 'Weight in pounds if reported.',
        }),
        tempF: Schema.number({
          nullable: true,
          description: 'Temperature in Fahrenheit if reported.',
        }),
      },
      optionalProperties: [
        'bp',
        'systolic',
        'diastolic',
        'hr',
        'spo2',
        'weightLbs',
        'tempF',
      ],
    }),
    keySymptoms: Schema.array({
      description: 'Short phrases describing key symptoms or physical observations.',
      items: Schema.string(),
    }),
    medicationFlags: Schema.array({
      description:
        'Adherence issues, missed doses, depleted refills, or side effects mentioned.',
      items: Schema.string(),
    }),
    bedsideChecklist: Schema.array({
      description:
        '2 to 4 immediate practical documentation/follow-up actions for the nurse on site.',
      items: Schema.string(),
    }),
  },
});

export const handoffSchema = Schema.object({
  description:
    'Longitudinal trend evaluation and formal SBAR shift handoff across multiple home-health visits.',
  properties: {
    trajectory: Schema.enumString({
      enum: ['IMPROVING', 'STABLE', 'WATCH', 'DETERIORATING'],
      description: 'Overall clinical trajectory across the patient timeline.',
    }),
    headline: Schema.string({
      description: 'Short bold headline summarizing the cross-visit trajectory.',
    }),
    trendAlerts: Schema.array({
      description:
        'Specific quantitative multi-visit trends (e.g., weight +7 lbs over 6 days, rising BP, repeated missed doses).',
      items: Schema.string(),
    }),
    sbar: Schema.object({
      description: 'Formal SBAR communication for care coordinator / physician review.',
      properties: {
        situation: Schema.string({
          description: 'Current status and reason for escalation or routine handoff.',
        }),
        background: Schema.string({
          description: 'Relevant patient history, baseline, and medications.',
        }),
        assessment: Schema.string({
          description: 'Longitudinal vitals, symptom, and adherence pattern analysis.',
        }),
        recommendation: Schema.string({
          description: 'Specific requested next step or care coordination action.',
        }),
      },
    }),
    priorityActions: Schema.array({
      description: 'Ordered next steps for the receiving nurse or care coordinator.',
      items: Schema.string(),
    }),
  },
});
