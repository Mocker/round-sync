package com.roundsync.app.data

import com.google.firebase.Firebase
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.MetadataChanges
import com.google.firebase.firestore.Query
import com.google.firebase.firestore.SetOptions
import com.google.firebase.firestore.firestore
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await

object DemoSeedData {
  private const val DAY_MS = 24L * 60L * 60L * 1000L

  val presets = listOf(
    ShorthandPreset(
      id = "eleanor-visit-3-overload",
      label = "CHF Visit 3 Escalation (Eleanor)",
      patientId = "eleanor-vance",
      shorthand =
        "BP 156/94, HR 96, SpO2 92% RA, wt 155 lbs. +2 pitting ankle edema, sleeping on 3 pillows, bibasilar crackles. Ran out of furosemide 2 days ago.",
    ),
    ShorthandPreset(
      id = "dorothy-wound-flare",
      label = "Wound & Fever Check (Dorothy)",
      patientId = "dorothy-kim",
      shorthand =
        "BP 152/88, HR 94, SpO2 95%, temp 100.8F. R foot erythema expanded 2cm beyond pen mark, purulent drainage, FBG 264, skipped AM metformin due to nausea.",
    ),
    ShorthandPreset(
      id = "marcus-routine-pt",
      label = "Steady PT Milestone (Marcus)",
      patientId = "marcus-delgado",
      shorthand =
        "BP 122/74, HR 68, SpO2 99%, temp 98.0F, wt 185 lbs. Climbing 8 stairs with cane, incision well approximated, pain 1/10, taking apixaban consistently.",
    ),
  )

  fun patients(nowMs: Long = System.currentTimeMillis()): List<Patient> = listOf(
    Patient(
      id = "eleanor-vance",
      name = "Eleanor Vance",
      age = 78,
      sex = "F",
      primaryCondition = "Post-Hospital Heart Failure (CHF)",
      routeLabel = "Rural Route 4 · Low Cell Zone",
      medications = listOf(
        "Furosemide 40mg PO daily",
        "Lisinopril 10mg PO daily",
        "Metoprolol Succinate 25mg daily",
      ),
      baselineWeightLbs = 148.0,
      baselineBp = "128/76",
      latestSeverity = Severity.WATCH,
      updatedAtMs = nowMs - 2 * DAY_MS,
    ),
    Patient(
      id = "marcus-delgado",
      name = "Marcus Delgado",
      age = 64,
      sex = "M",
      primaryCondition = "Post-Right Total Knee Arthroplasty",
      routeLabel = "Apt 4B · Basement Signal Dead Zone",
      medications = listOf("Apixaban 2.5mg BID", "Acetaminophen 500mg PRN"),
      baselineWeightLbs = 186.0,
      baselineBp = "126/78",
      latestSeverity = Severity.ROUTINE,
      updatedAtMs = nowMs - 1 * DAY_MS,
    ),
    Patient(
      id = "dorothy-kim",
      name = "Dorothy Kim",
      age = 82,
      sex = "F",
      primaryCondition = "Type 2 Diabetes & Foot Ulcer Care",
      routeLabel = "Oakridge Valley · Intermittent LTE",
      medications = listOf(
        "Metformin 500mg BID",
        "Insulin Glargine 18u QHS",
        "Atorvastatin 20mg daily",
      ),
      baselineWeightLbs = 134.0,
      baselineBp = "132/78",
      latestSeverity = Severity.WATCH,
      updatedAtMs = nowMs - (36L * 60L * 60L * 1000L),
    ),
  )

  fun visits(nowMs: Long = System.currentTimeMillis()): List<Visit> = listOf(
    Visit(
      id = "eleanor-visit-1",
      patientId = "eleanor-vance",
      capturedAtMs = nowMs - 5 * DAY_MS,
      capturedOnPlatform = "ANDROID",
      capturedOffline = true,
      rawShorthand =
        "Post-discharge day 2 check. BP 130/78, HR 74, SpO2 97% RA, wt 148 lbs. Lungs clear, trace ankle puffiness, taking furosemide on schedule.",
      severity = Severity.ROUTINE,
      oneLineSummary =
        "Stable post-discharge baseline with clear lungs and full diuretic adherence.",
      vitals = PatientVitals(
        bp = "130/78",
        systolic = 130,
        diastolic = 78,
        hr = 74,
        spo2 = 97,
        weightLbs = 148.0,
      ),
      keySymptoms = listOf("Trace bilateral ankle puffiness", "Lungs clear"),
      medicationFlags = emptyList(),
      bedsideChecklist = listOf(
        "Reinforce daily morning weight log",
        "Verify low-sodium meal plan handouts",
      ),
      aiTelemetry = AiTelemetry(
        inferenceSource = InferenceSourceLabel.ON_DEVICE,
        requestedMode = RequestedInferenceMode.PREFER_ON_DEVICE,
        latencyMs = 380L,
        modelLabel = "Gemini Nano (Seeded On-Device Record)",
      ),
    ),
    Visit(
      id = "eleanor-visit-2",
      patientId = "eleanor-vance",
      capturedAtMs = nowMs - 2 * DAY_MS,
      capturedOnPlatform = "ANDROID",
      capturedOffline = true,
      rawShorthand =
        "BP 142/86, HR 82, SpO2 95% RA, wt 151.5 lbs (+3.5 since Tue). Mild SOB climbing 4 porch steps, 1+ ankle edema, skipped morning furosemide once to run errands.",
      severity = Severity.WATCH,
      oneLineSummary =
        "Subtle +3.5 lb weight uptick and mild exertional dyspnea after skipped morning diuretic.",
      vitals = PatientVitals(
        bp = "142/86",
        systolic = 142,
        diastolic = 86,
        hr = 82,
        spo2 = 95,
        weightLbs = 151.5,
      ),
      keySymptoms = listOf("Mild exertional SOB", "1+ ankle edema"),
      medicationFlags = listOf("Skipped 1 morning furosemide dose"),
      bedsideChecklist = listOf(
        "Coach morning pill timing before errands",
        "Monitor daily weight for further gain > 2 lbs",
      ),
      aiTelemetry = AiTelemetry(
        inferenceSource = InferenceSourceLabel.ON_DEVICE,
        requestedMode = RequestedInferenceMode.PREFER_ON_DEVICE,
        latencyMs = 412L,
        modelLabel = "Gemini Nano (Seeded On-Device Record)",
      ),
    ),
    Visit(
      id = "marcus-visit-1",
      patientId = "marcus-delgado",
      capturedAtMs = nowMs - 4 * DAY_MS,
      capturedOnPlatform = "ANDROID",
      capturedOffline = true,
      rawShorthand =
        "POD 5 R TKA. BP 132/80, HR 78, SpO2 98%, temp 98.4F. Incision clean/dry, mild swelling, flex 85 deg, apixaban BID adherent.",
      severity = Severity.ROUTINE,
      oneLineSummary = "Post-op day 5 knee incision clean with expected mild swelling.",
      vitals = PatientVitals(
        bp = "132/80",
        systolic = 132,
        diastolic = 80,
        hr = 78,
        spo2 = 98,
        weightLbs = 186.0,
        tempF = 98.4,
      ),
      keySymptoms = listOf("Mild post-op knee swelling", "Flexion 85 deg"),
      medicationFlags = emptyList(),
      bedsideChecklist = listOf(
        "Ice & elevation 20 min post-PT exercises",
        "Continue DVT prophylaxis adherence",
      ),
      aiTelemetry = AiTelemetry(
        inferenceSource = InferenceSourceLabel.ON_DEVICE,
        requestedMode = RequestedInferenceMode.PREFER_ON_DEVICE,
        latencyMs = 345L,
        modelLabel = "Gemini Nano (Seeded On-Device Record)",
      ),
    ),
    Visit(
      id = "dorothy-visit-1",
      patientId = "dorothy-kim",
      capturedAtMs = nowMs - (36L * 60L * 60L * 1000L),
      capturedOnPlatform = "ANDROID",
      capturedOffline = true,
      rawShorthand =
        "BP 144/84, HR 80, SpO2 96%, temp 99.1F. R plantar border mildly warm with light serous drainage, FBG 218 after missed night glargine.",
      severity = Severity.WATCH,
      oneLineSummary =
        "Mild periwound warmth and elevated fasting glucose following missed evening insulin.",
      vitals = PatientVitals(
        bp = "144/84",
        systolic = 144,
        diastolic = 84,
        hr = 80,
        spo2 = 96,
        weightLbs = 134.2,
        tempF = 99.1,
      ),
      keySymptoms = listOf("Mild periwound warmth", "Light serous drainage"),
      medicationFlags = listOf("Missed evening insulin glargine", "FBG 218 mg/dL"),
      bedsideChecklist = listOf(
        "Mark erythema border with skin pen for comparison",
        "Verify insulin pen needle supply",
      ),
      aiTelemetry = AiTelemetry(
        inferenceSource = InferenceSourceLabel.ON_DEVICE,
        requestedMode = RequestedInferenceMode.PREFER_ON_DEVICE,
        latencyMs = 390L,
        modelLabel = "Gemini Nano (Seeded On-Device Record)",
      ),
    ),
  )
}

class PatientRepository {
  private val db get() = Firebase.firestore

  private fun patientsRef(uid: String) =
    db.collection("users").document(uid).collection("patients")

  private fun visitsRef(uid: String, patientId: String) =
    patientsRef(uid).document(patientId).collection("visits")

  suspend fun ensureSeeded(uid: String) {
    val existing = patientsRef(uid).limit(1).get().await()
    if (!existing.isEmpty) return

    val now = System.currentTimeMillis()
    val batch = db.batch()
    for (patient in DemoSeedData.patients(now)) {
      batch.set(patientsRef(uid).document(patient.id), patientToMap(patient))
    }
    for (visit in DemoSeedData.visits(now)) {
      batch.set(visitsRef(uid, visit.patientId).document(visit.id), visitToMap(visit))
    }
    batch.commit().await()
  }

  fun observePatients(uid: String): Flow<List<Patient>> = callbackFlow {
    val registration = patientsRef(uid)
      .orderBy("updatedAtMs", Query.Direction.DESCENDING)
      .addSnapshotListener(MetadataChanges.INCLUDE) { snapshot, error ->
        if (error != null) {
          close(error)
          return@addSnapshotListener
        }
        val list = snapshot?.documents?.mapNotNull(::docToPatient).orEmpty()
        trySend(list)
      }
    awaitClose { registration.remove() }
  }

  fun observeVisits(uid: String, patientId: String): Flow<List<Visit>> = callbackFlow {
    val registration = visitsRef(uid, patientId)
      .orderBy("capturedAtMs", Query.Direction.DESCENDING)
      .addSnapshotListener(MetadataChanges.INCLUDE) { snapshot, error ->
        if (error != null) {
          close(error)
          return@addSnapshotListener
        }
        val list = snapshot?.documents?.mapNotNull(::docToVisit).orEmpty()
        trySend(list)
      }
    awaitClose { registration.remove() }
  }

  /**
   * Queues the write into Firestore's persistent offline cache immediately without blocking
   * on network confirmation when the device is in Airplane Mode.
   */
  fun queueOrSaveVisit(uid: String, visit: Visit) {
    val batch = db.batch()
    batch.set(visitsRef(uid, visit.patientId).document(visit.id), visitToMap(visit))
    batch.set(
      patientsRef(uid).document(visit.patientId),
      mapOf(
        "latestSeverity" to visit.severity.name,
        "updatedAtMs" to visit.capturedAtMs,
      ),
      SetOptions.merge(),
    )
    batch.commit()
  }

  private fun patientToMap(patient: Patient): Map<String, Any> = mapOf(
    "id" to patient.id,
    "name" to patient.name,
    "age" to patient.age,
    "sex" to patient.sex,
    "primaryCondition" to patient.primaryCondition,
    "routeLabel" to patient.routeLabel,
    "medications" to patient.medications,
    "baselineWeightLbs" to patient.baselineWeightLbs,
    "baselineBp" to patient.baselineBp,
    "latestSeverity" to patient.latestSeverity.name,
    "updatedAtMs" to patient.updatedAtMs,
  )

  private fun visitToMap(visit: Visit): Map<String, Any> = mapOf(
    "id" to visit.id,
    "patientId" to visit.patientId,
    "capturedAtMs" to visit.capturedAtMs,
    "capturedOnPlatform" to visit.capturedOnPlatform,
    "capturedOffline" to visit.capturedOffline,
    "rawShorthand" to visit.rawShorthand,
    "severity" to visit.severity.name,
    "oneLineSummary" to visit.oneLineSummary,
    "vitals" to mapOf(
      "bp" to visit.vitals.bp,
      "systolic" to visit.vitals.systolic,
      "diastolic" to visit.vitals.diastolic,
      "hr" to visit.vitals.hr,
      "spo2" to visit.vitals.spo2,
      "weightLbs" to visit.vitals.weightLbs,
      "tempF" to visit.vitals.tempF,
    ),
    "keySymptoms" to visit.keySymptoms,
    "medicationFlags" to visit.medicationFlags,
    "bedsideChecklist" to visit.bedsideChecklist,
    "aiTelemetry" to mapOf(
      "inferenceSource" to visit.aiTelemetry.inferenceSource.name,
      "requestedMode" to visit.aiTelemetry.requestedMode.name,
      "latencyMs" to visit.aiTelemetry.latencyMs,
      "modelLabel" to visit.aiTelemetry.modelLabel,
    ),
  )

  @Suppress("UNCHECKED_CAST")
  private fun docToPatient(doc: DocumentSnapshot): Patient? {
    val name = doc.getString("name") ?: return null
    return Patient(
      id = doc.getString("id") ?: doc.id,
      name = name,
      age = doc.getLong("age")?.toInt() ?: 0,
      sex = doc.getString("sex") ?: "",
      primaryCondition = doc.getString("primaryCondition") ?: "",
      routeLabel = doc.getString("routeLabel") ?: "",
      medications = (doc.get("medications") as? List<*>)?.mapNotNull { it as? String }.orEmpty(),
      baselineWeightLbs = doc.getDouble("baselineWeightLbs") ?: 0.0,
      baselineBp = doc.getString("baselineBp") ?: "",
      latestSeverity = Severity.fromWire(doc.getString("latestSeverity")),
      updatedAtMs = doc.getLong("updatedAtMs") ?: 0L,
    )
  }

  @Suppress("UNCHECKED_CAST")
  private fun docToVisit(doc: DocumentSnapshot): Visit? {
    val patientId = doc.getString("patientId") ?: return null
    val vitalsMap = doc.get("vitals") as? Map<String, Any?> ?: emptyMap()
    val telemetryMap = doc.get("aiTelemetry") as? Map<String, Any?> ?: emptyMap()

    val sourceWire = telemetryMap["inferenceSource"] as? String
    val modeWire = telemetryMap["requestedMode"] as? String

    return Visit(
      id = doc.getString("id") ?: doc.id,
      patientId = patientId,
      capturedAtMs = doc.getLong("capturedAtMs") ?: 0L,
      capturedOnPlatform = doc.getString("capturedOnPlatform") ?: "ANDROID",
      capturedOffline = doc.getBoolean("capturedOffline") ?: false,
      rawShorthand = doc.getString("rawShorthand") ?: "",
      severity = Severity.fromWire(doc.getString("severity")),
      oneLineSummary = doc.getString("oneLineSummary") ?: "",
      vitals = PatientVitals(
        bp = vitalsMap["bp"] as? String,
        systolic = (vitalsMap["systolic"] as? Number)?.toInt(),
        diastolic = (vitalsMap["diastolic"] as? Number)?.toInt(),
        hr = (vitalsMap["hr"] as? Number)?.toInt(),
        spo2 = (vitalsMap["spo2"] as? Number)?.toInt(),
        weightLbs = (vitalsMap["weightLbs"] as? Number)?.toDouble(),
        tempF = (vitalsMap["tempF"] as? Number)?.toDouble(),
      ),
      keySymptoms = (doc.get("keySymptoms") as? List<*>)?.mapNotNull { it as? String }.orEmpty(),
      medicationFlags = (doc.get("medicationFlags") as? List<*>)?.mapNotNull { it as? String }.orEmpty(),
      bedsideChecklist = (doc.get("bedsideChecklist") as? List<*>)?.mapNotNull { it as? String }.orEmpty(),
      aiTelemetry = AiTelemetry(
        inferenceSource = if (sourceWire == "ON_DEVICE") {
          InferenceSourceLabel.ON_DEVICE
        } else {
          InferenceSourceLabel.IN_CLOUD
        },
        requestedMode = RequestedInferenceMode.entries.firstOrNull { it.name == modeWire }
          ?: RequestedInferenceMode.PREFER_ON_DEVICE,
        latencyMs = (telemetryMap["latencyMs"] as? Number)?.toLong() ?: 0L,
        modelLabel = telemetryMap["modelLabel"] as? String ?: "Gemini",
      ),
      hasPendingWrites = doc.metadata.hasPendingWrites(),
    )
  }
}
