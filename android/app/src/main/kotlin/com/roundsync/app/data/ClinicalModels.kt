package com.roundsync.app.data

enum class Severity(val label: String) {
  ROUTINE("Routine"),
  WATCH("Watch"),
  URGENT("Urgent"),
  CRITICAL("Critical");

  companion object {
    fun fromWire(value: String?): Severity =
      entries.firstOrNull { it.name.equals(value, ignoreCase = true) } ?: WATCH
  }
}

enum class RequestedInferenceMode(val label: String, val hint: String) {
  PREFER_ON_DEVICE(
    "Prefer On-Device",
    "Runs local Gemini Nano via AICore; falls back to Cloud Gemini when unavailable.",
  ),
  ONLY_ON_DEVICE(
    "Strict On-Device",
    "Forces local Gemini Nano only (0 bytes sent over network).",
  ),
  ONLY_IN_CLOUD(
    "Cloud Only",
    "Routes bedside triage directly to Cloud Gemini for comparison.",
  ),
}

enum class InferenceSourceLabel(val label: String) {
  ON_DEVICE("On-Device · Gemini Nano"),
  IN_CLOUD("Cloud · Gemini"),
}

data class PatientVitals(
  val bp: String? = null,
  val systolic: Int? = null,
  val diastolic: Int? = null,
  val hr: Int? = null,
  val spo2: Int? = null,
  val weightLbs: Double? = null,
  val tempF: Double? = null,
)

data class AiTelemetry(
  val inferenceSource: InferenceSourceLabel,
  val requestedMode: RequestedInferenceMode,
  val latencyMs: Long,
  val modelLabel: String,
)

data class Patient(
  val id: String,
  val name: String,
  val age: Int,
  val sex: String,
  val primaryCondition: String,
  val routeLabel: String,
  val medications: List<String>,
  val baselineWeightLbs: Double,
  val baselineBp: String,
  val latestSeverity: Severity,
  val updatedAtMs: Long,
)

data class Visit(
  val id: String,
  val patientId: String,
  val capturedAtMs: Long,
  val capturedOnPlatform: String,
  val capturedOffline: Boolean,
  val rawShorthand: String,
  val severity: Severity,
  val oneLineSummary: String,
  val vitals: PatientVitals,
  val keySymptoms: List<String>,
  val medicationFlags: List<String>,
  val bedsideChecklist: List<String>,
  val aiTelemetry: AiTelemetry,
  val hasPendingWrites: Boolean = false,
)

data class ShorthandPreset(
  val id: String,
  val label: String,
  val patientId: String,
  val shorthand: String,
)
