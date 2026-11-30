package com.roundsync.app.ai

import android.os.SystemClock
import android.util.Log
import com.google.firebase.Firebase
import com.google.firebase.ai.InferenceMode
import com.google.firebase.ai.InferenceSource
import com.google.firebase.ai.OnDeviceConfig
import com.google.firebase.ai.ai
import com.google.firebase.ai.ondevice.DownloadStatus
import com.google.firebase.ai.ondevice.FirebaseAIOnDevice
import com.google.firebase.ai.ondevice.OnDeviceModelStatus
import com.google.firebase.ai.type.GenerativeBackend
import com.google.firebase.ai.type.PublicPreviewAPI
import com.google.firebase.ai.type.generationConfig
import com.roundsync.app.data.AiTelemetry
import com.roundsync.app.data.InferenceSourceLabel
import com.roundsync.app.data.Patient
import com.roundsync.app.data.PatientVitals
import com.roundsync.app.data.RequestedInferenceMode
import com.roundsync.app.data.Severity
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.serialization.json.Json

enum class NanoDeviceReadiness(val label: String) {
  AVAILABLE("Gemini Nano Ready"),
  DOWNLOADABLE("Nano Downloadable"),
  DOWNLOADING("Nano Downloading"),
  UNAVAILABLE("Nano Unavailable (Cloud Fallback)"),
}

data class HybridTriageOutput(
  val severity: Severity,
  val oneLineSummary: String,
  val vitals: PatientVitals,
  val keySymptoms: List<String>,
  val medicationFlags: List<String>,
  val bedsideChecklist: List<String>,
  val telemetry: AiTelemetry,
)

@OptIn(PublicPreviewAPI::class)
class HybridTriageEngine {
  private val jsonParser = Json {
    ignoreUnknownKeys = true
    isLenient = true
    coerceInputValues = true
  }

  suspend fun checkNanoStatus(): NanoDeviceReadiness =
    runCatching {
      when (FirebaseAIOnDevice.checkStatus()) {
        OnDeviceModelStatus.AVAILABLE -> NanoDeviceReadiness.AVAILABLE
        OnDeviceModelStatus.DOWNLOADABLE -> NanoDeviceReadiness.DOWNLOADABLE
        OnDeviceModelStatus.DOWNLOADING -> NanoDeviceReadiness.DOWNLOADING
        else -> NanoDeviceReadiness.UNAVAILABLE
      }
    }.getOrDefault(NanoDeviceReadiness.UNAVAILABLE)

  fun downloadNanoModel(): Flow<String> =
    FirebaseAIOnDevice.download().map { status ->
      when (status) {
        is DownloadStatus.DownloadStarted -> "Starting Gemini Nano download..."
        is DownloadStatus.DownloadInProgress ->
          "Downloading (${status.totalBytesDownloaded / (1024 * 1024)} MB)..."
        is DownloadStatus.DownloadCompleted -> "Gemini Nano Ready"
        is DownloadStatus.DownloadFailed -> "Download failed — check network or AICore availability"
        else -> "Updating Gemini Nano..."
      }
    }

  suspend fun runBedsideTriage(
    patient: Patient,
    shorthand: String,
    requestedMode: RequestedInferenceMode,
    cloudModelName: String,
  ): HybridTriageOutput {
    val sdkMode = when (requestedMode) {
      RequestedInferenceMode.PREFER_ON_DEVICE -> InferenceMode.PREFER_ON_DEVICE
      RequestedInferenceMode.ONLY_ON_DEVICE -> InferenceMode.ONLY_ON_DEVICE
      RequestedInferenceMode.ONLY_IN_CLOUD -> InferenceMode.ONLY_IN_CLOUD
    }

    val ai = Firebase.ai(
      backend = GenerativeBackend.googleAI(),
      useLimitedUseAppCheckTokens = true,
    )

    val model = ai.generativeModel(
      modelName = cloudModelName,
      generationConfig = generationConfig {
        temperature = 0.15f
      },
      onDeviceConfig = OnDeviceConfig(
        mode = sdkMode,
      ),
    )

    val prompt = buildString {
      appendLine("Extract a structured home-health clinical documentation record from this bedside shorthand.")
      appendLine("Never invent vitals that are not mentioned; leave unmentioned vital fields null.")
      appendLine("Severity guide: CRITICAL (SpO2 < 90, chest pain, syncope, acute distress), URGENT (marked worsening, systolic >= 150, SpO2 90-92, missed critical meds with symptoms), WATCH (mild worsening or adherence concern), ROUTINE (stable/improving).")
      appendLine("Patient: ${patient.name}, ${patient.age}${patient.sex}, ${patient.primaryCondition}")
      appendLine("Baseline: Weight ${patient.baselineWeightLbs} lbs, BP ${patient.baselineBp}, Meds: ${patient.medications.joinToString(", ")}")
      appendLine("Bedside shorthand: \"\"\"${shorthand.trim()}\"\"\"")
    }

    val startedAt = SystemClock.elapsedRealtime()
    val (payload, rawSource) = runCatching {
      val result = model.generateObject(BedsideTriagePayload.firebaseAISchema(), prompt)
      val obj = result.getObject()
        ?: throw IllegalStateException("Model returned empty structured payload.")
      obj to result.response.inferenceSource
    }.getOrElse { structuredErr ->
      Log.w("RoundSyncAI", "generateObject failed, falling back to on-device/hybrid JSON generateContent", structuredErr)
      val jsonPrompt = buildString {
        appendLine(prompt)
        appendLine()
        appendLine("Return ONLY valid JSON (no markdown fences, no commentary) matching this exact schema:")
        appendLine("""{"severity":"ROUTINE|WATCH|URGENT|CRITICAL","oneLineSummary":"string","vitals":{"bp":"string or null","systolic":156,"diastolic":94,"hr":96,"spo2":92,"weightLbs":155.0,"tempF":null},"keySymptoms":["string"],"medicationFlags":["string"],"bedsideChecklist":["string"]}""")
      }
      val response = model.generateContent(jsonPrompt)
      val rawText = response.text?.trim()
        ?: throw IllegalStateException("Model returned empty text response.")
      val parsed = parseBedsidePayload(rawText)
      parsed to response.inferenceSource
    }
    val latencyMs = (SystemClock.elapsedRealtime() - startedAt).coerceAtLeast(1L)

    val source = when (rawSource) {
      InferenceSource.ON_DEVICE -> InferenceSourceLabel.ON_DEVICE
      else -> InferenceSourceLabel.IN_CLOUD
    }

    val bp = payload.vitals.bp?.takeIf { it.isNotBlank() }
      ?: if (payload.vitals.systolic != null && payload.vitals.diastolic != null) {
        "${payload.vitals.systolic}/${payload.vitals.diastolic}"
      } else {
        null
      }

    return HybridTriageOutput(
      severity = Severity.fromWire(payload.severity.name),
      oneLineSummary = payload.oneLineSummary.trim(),
      vitals = PatientVitals(
        bp = bp,
        systolic = payload.vitals.systolic,
        diastolic = payload.vitals.diastolic,
        hr = payload.vitals.hr,
        spo2 = payload.vitals.spo2,
        weightLbs = payload.vitals.weightLbs,
        tempF = payload.vitals.tempF,
      ),
      keySymptoms = payload.keySymptoms.map { it.trim() }.filter { it.isNotEmpty() },
      medicationFlags = payload.medicationFlags.map { it.trim() }.filter { it.isNotEmpty() },
      bedsideChecklist = payload.bedsideChecklist.map { it.trim() }.filter { it.isNotEmpty() },
      telemetry = AiTelemetry(
        inferenceSource = source,
        requestedMode = requestedMode,
        latencyMs = latencyMs,
        modelLabel = if (source == InferenceSourceLabel.ON_DEVICE) {
          "Gemini Nano (Android AICore)"
        } else {
          cloudModelName
        },
      ),
    )
  }

  private fun parseBedsidePayload(rawText: String): BedsideTriagePayload {
    val start = rawText.indexOf('{')
    val end = rawText.lastIndexOf('}')
    val slice = if (start >= 0 && end > start) {
      rawText.substring(start, end + 1)
    } else {
      rawText
    }
    val normalized = slice.replace(Regex(""""severity"\s*:\s*"([a-zA-Z]+)"""" )) { m ->
      """"severity":"${m.groupValues[1].uppercase()}""""
    }
    return jsonParser.decodeFromString<BedsideTriagePayload>(normalized)
  }
}
