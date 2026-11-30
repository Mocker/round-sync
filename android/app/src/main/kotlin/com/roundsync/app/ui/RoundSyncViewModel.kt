package com.roundsync.app.ui

import android.app.Application
import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.google.firebase.Firebase
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.auth
import com.google.firebase.remoteconfig.remoteConfig
import com.roundsync.app.ai.HybridTriageEngine
import com.roundsync.app.ai.NanoDeviceReadiness
import com.roundsync.app.data.Patient
import com.roundsync.app.data.PatientRepository
import com.roundsync.app.data.RequestedInferenceMode
import com.roundsync.app.data.Visit
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import java.util.UUID

data class RoundSyncUiState(
  val isFirebaseConfigured: Boolean = false,
  val user: FirebaseUser? = null,
  val isOnline: Boolean = true,
  val nanoReadiness: NanoDeviceReadiness = NanoDeviceReadiness.UNAVAILABLE,
  val nanoStatusDetail: String = "",
  val cloudModelName: String = "gemini-4-hydrogen",
  val requestedMode: RequestedInferenceMode = RequestedInferenceMode.PREFER_ON_DEVICE,
  val patients: List<Patient> = emptyList(),
  val selectedPatientId: String? = null,
  val visits: List<Visit> = emptyList(),
  val authBusy: Boolean = false,
  val authError: String? = null,
  val triageBusy: Boolean = false,
  val triageError: String? = null,
  val triageNotice: String? = null,
) {
  val selectedPatient: Patient?
    get() = patients.firstOrNull { it.id == selectedPatientId } ?: patients.firstOrNull()
}

class RoundSyncViewModel(application: Application) : AndroidViewModel(application) {
  private val triageEngine = HybridTriageEngine()
  private val repository = PatientRepository()

  private val _uiState = MutableStateFlow(RoundSyncUiState())
  val uiState: StateFlow<RoundSyncUiState> = _uiState.asStateFlow()

  private val connectivityManager =
    application.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

  private var patientsJob: Job? = null
  private var visitsJob: Job? = null

  private val networkCallback = object : ConnectivityManager.NetworkCallback() {
    override fun onAvailable(network: Network) {
      _uiState.update { it.copy(isOnline = checkCurrentConnectivity()) }
    }

    override fun onLost(network: Network) {
      _uiState.update { it.copy(isOnline = checkCurrentConnectivity()) }
    }

    override fun onCapabilitiesChanged(network: Network, capabilities: NetworkCapabilities) {
      _uiState.update { it.copy(isOnline = checkCurrentConnectivity()) }
    }
  }

  private val authListener = FirebaseAuth.AuthStateListener { auth ->
    val currentUser = auth.currentUser
    _uiState.update { it.copy(user = currentUser, authError = null) }
    if (currentUser != null) {
      startPatientSubscription(currentUser.uid)
    } else {
      patientsJob?.cancel()
      visitsJob?.cancel()
      _uiState.update { it.copy(patients = emptyList(), visits = emptyList(), selectedPatientId = null) }
    }
  }

  init {
    val configured = FirebaseApp.getApps(application).isNotEmpty()
    _uiState.update {
      it.copy(
        isFirebaseConfigured = configured,
        isOnline = checkCurrentConnectivity(),
      )
    }

    runCatching { connectivityManager.registerDefaultNetworkCallback(networkCallback) }

    viewModelScope.launch {
      val readiness = triageEngine.checkNanoStatus()
      _uiState.update {
        it.copy(
          nanoReadiness = readiness,
          nanoStatusDetail = readiness.label,
        )
      }
    }

    if (configured) {
      Firebase.auth.addAuthStateListener(authListener)
      viewModelScope.launch {
        runCatching {
          Firebase.remoteConfig.fetchAndActivate().await()
          val model = Firebase.remoteConfig.getString("cloud_model_name").trim()
          if (model.isNotEmpty()) {
            _uiState.update { it.copy(cloudModelName = model) }
          }
        }
      }
    }
  }

  private fun checkCurrentConnectivity(): Boolean {
    val network = connectivityManager.activeNetwork ?: return false
    val caps = connectivityManager.getNetworkCapabilities(network) ?: return false
    return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
  }

  fun launchDemoShift() {
    if (!_uiState.value.isFirebaseConfigured) return
    viewModelScope.launch {
      _uiState.update { it.copy(authBusy = true, authError = null) }
      runCatching { Firebase.auth.signInAnonymously().await() }
        .onFailure { err ->
          _uiState.update { it.copy(authError = err.message ?: "Anonymous sign-in failed") }
        }
      _uiState.update { it.copy(authBusy = false) }
    }
  }

  fun signInWithEmail(email: String, password: String, createAccount: Boolean) {
    if (!_uiState.value.isFirebaseConfigured) return
    viewModelScope.launch {
      _uiState.update { it.copy(authBusy = true, authError = null) }
      runCatching {
        if (createAccount) {
          Firebase.auth.createUserWithEmailAndPassword(email.trim(), password).await()
        } else {
          Firebase.auth.signInWithEmailAndPassword(email.trim(), password).await()
        }
      }.onFailure { err ->
        _uiState.update { it.copy(authError = err.message ?: "Authentication failed") }
      }
      _uiState.update { it.copy(authBusy = false) }
    }
  }

  fun signOut() {
    if (_uiState.value.isFirebaseConfigured) {
      Firebase.auth.signOut()
    }
  }

  fun downloadNanoWeights() {
    viewModelScope.launch {
      _uiState.update { it.copy(nanoReadiness = NanoDeviceReadiness.DOWNLOADING) }
      triageEngine.downloadNanoModel()
        .catch { err ->
          _uiState.update {
            it.copy(
              nanoReadiness = NanoDeviceReadiness.UNAVAILABLE,
              nanoStatusDetail = err.message ?: "Download error",
            )
          }
        }
        .collect { label ->
          val readiness = triageEngine.checkNanoStatus()
          _uiState.update { it.copy(nanoReadiness = readiness, nanoStatusDetail = label) }
        }
    }
  }

  fun setRequestedMode(mode: RequestedInferenceMode) {
    _uiState.update { it.copy(requestedMode = mode) }
  }

  fun selectPatient(patientId: String) {
    val uid = _uiState.value.user?.uid ?: return
    _uiState.update {
      it.copy(
        selectedPatientId = patientId,
        triageError = null,
        triageNotice = null,
      )
    }
    startVisitsSubscription(uid, patientId)
  }

  private fun startPatientSubscription(uid: String) {
    patientsJob?.cancel()
    patientsJob = viewModelScope.launch {
      runCatching { repository.ensureSeeded(uid) }
      repository.observePatients(uid)
        .catch { err ->
          _uiState.update { it.copy(triageError = err.message) }
        }
        .collect { patients ->
          val chosenId = _uiState.value.selectedPatientId?.takeIf { id ->
            patients.any { it.id == id }
          } ?: patients.firstOrNull()?.id

          _uiState.update {
            it.copy(
              patients = patients,
              selectedPatientId = chosenId,
            )
          }
          if (chosenId != null) {
            startVisitsSubscription(uid, chosenId)
          }
        }
    }
  }

  private fun startVisitsSubscription(uid: String, patientId: String) {
    visitsJob?.cancel()
    visitsJob = viewModelScope.launch {
      repository.observeVisits(uid, patientId)
        .catch { err ->
          _uiState.update { it.copy(triageError = err.message) }
        }
        .collect { visits ->
          _uiState.update { it.copy(visits = visits) }
        }
    }
  }

  fun submitBedsideNote(shorthand: String, onSuccess: () -> Unit) {
    val state = _uiState.value
    val uid = state.user?.uid ?: return
    val patient = state.selectedPatient ?: return
    if (shorthand.isBlank()) return

    viewModelScope.launch {
      _uiState.update { it.copy(triageBusy = true, triageError = null, triageNotice = null) }
      runCatching {
        val output = triageEngine.runBedsideTriage(
          patient = patient,
          shorthand = shorthand,
          requestedMode = state.requestedMode,
          cloudModelName = state.cloudModelName,
        )

        val capturedOffline = !state.isOnline
        val visit = Visit(
          id = "visit-${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(4)}",
          patientId = patient.id,
          capturedAtMs = System.currentTimeMillis(),
          capturedOnPlatform = "ANDROID",
          capturedOffline = capturedOffline,
          rawShorthand = shorthand.trim(),
          severity = output.severity,
          oneLineSummary = output.oneLineSummary,
          vitals = output.vitals,
          keySymptoms = output.keySymptoms,
          medicationFlags = output.medicationFlags,
          bedsideChecklist = output.bedsideChecklist,
          aiTelemetry = output.telemetry,
          hasPendingWrites = capturedOffline,
        )
        repository.queueOrSaveVisit(uid, visit)
        visit
      }.onSuccess { savedVisit ->
        _uiState.update {
          it.copy(
            triageBusy = false,
            triageNotice =
              "${savedVisit.severity.label} · ${savedVisit.aiTelemetry.inferenceSource.label} (${savedVisit.aiTelemetry.latencyMs}ms)",
          )
        }
        onSuccess()
      }.onFailure { err ->
        android.util.Log.e("RoundSyncAI", "submitBedsideNote failed", err)
        _uiState.update {
          it.copy(
            triageBusy = false,
            triageError = err.message ?: "Hybrid triage failed.",
          )
        }
      }
    }
  }

  override fun onCleared() {
    super.onCleared()
    runCatching { connectivityManager.unregisterNetworkCallback(networkCallback) }
    if (_uiState.value.isFirebaseConfigured) {
      Firebase.auth.removeAuthStateListener(authListener)
    }
  }
}
