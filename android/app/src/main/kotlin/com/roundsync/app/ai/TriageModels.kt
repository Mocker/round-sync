package com.roundsync.app.ai

import com.google.firebase.ai.annotations.Generable
import com.google.firebase.ai.annotations.Guide
import kotlinx.serialization.Serializable

@Serializable
enum class TriageSeverityWire {
  ROUTINE,
  WATCH,
  URGENT,
  CRITICAL,
}

@Serializable
@Generable(description = "Parsed vital signs from a bedside nurse shorthand note")
data class BedsideVitalsPayload(
  @Guide(description = "Formatted blood pressure string such as 156/94, or null if not stated")
  val bp: String? = null,
  @Guide(description = "Systolic blood pressure in mmHg if reported")
  val systolic: Int? = null,
  @Guide(description = "Diastolic blood pressure in mmHg if reported")
  val diastolic: Int? = null,
  @Guide(description = "Heart rate in bpm if reported")
  val hr: Int? = null,
  @Guide(description = "Oxygen saturation SpO2 percentage if reported")
  val spo2: Int? = null,
  @Guide(description = "Weight in pounds if reported")
  val weightLbs: Double? = null,
  @Guide(description = "Body temperature in Fahrenheit if reported")
  val tempF: Double? = null,
) {
  companion object
}

@Serializable
@Generable(description = "Structured bedside nursing triage note")
data class BedsideTriagePayload(
  @Guide(description = "Urgency tier: ROUTINE, WATCH, URGENT, or CRITICAL")
  val severity: TriageSeverityWire,
  @Guide(description = "Concise one-sentence clinical documentation summary")
  val oneLineSummary: String,
  @Guide(description = "Extracted numeric and BP vitals")
  val vitals: BedsideVitalsPayload,
  @Guide(description = "Short clinical symptoms or exam findings observed", maxItems = 8)
  val keySymptoms: List<String>,
  @Guide(description = "Medication adherence concerns or missed doses", maxItems = 8)
  val medicationFlags: List<String>,
  @Guide(description = "Immediate practical bedside follow-up actions", minItems = 1, maxItems = 5)
  val bedsideChecklist: List<String>,
) {
  companion object
}
