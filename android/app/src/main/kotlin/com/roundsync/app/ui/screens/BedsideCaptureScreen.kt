package com.roundsync.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Send
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.roundsync.app.data.DemoSeedData
import com.roundsync.app.data.RequestedInferenceMode
import com.roundsync.app.data.Visit
import com.roundsync.app.ui.RoundSyncUiState
import com.roundsync.app.ui.components.AiSourceChip
import com.roundsync.app.ui.components.ConnectivityChip
import com.roundsync.app.ui.components.SeverityChip
import com.roundsync.app.ui.components.SyncChip
import java.text.DateFormat
import java.util.Date

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun BedsideCaptureScreen(
  uiState: RoundSyncUiState,
  onBack: () -> Unit,
  onSelectMode: (RequestedInferenceMode) -> Unit,
  onSubmitShorthand: (String, onSuccess: () -> Unit) -> Unit,
) {
  val patient = uiState.selectedPatient
  var shorthand by rememberSaveable(patient?.id) { mutableStateOf("") }
  val presets = DemoSeedData.presets.filter { it.patientId == patient?.id }

  Scaffold(
    topBar = {
      TopAppBar(
        navigationIcon = {
          IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Back to roster")
          }
        },
        title = {
          Column {
            Text(patient?.name ?: "Bedside Capture", fontWeight = FontWeight.Bold)
            Text(
              text = patient?.primaryCondition ?: "",
              style = MaterialTheme.typography.labelSmall,
              color = Color(0xFF64748B),
            )
          }
        },
        actions = {
          ConnectivityChip(isOnline = uiState.isOnline)
        },
      )
    },
  ) { innerPadding ->
    if (patient == null) {
      Column(
        modifier = Modifier
          .fillMaxSize()
          .padding(innerPadding)
          .padding(20.dp),
      ) {
        Text("No patient selected.")
      }
      return@Scaffold
    }

    LazyColumn(
      modifier = Modifier
        .fillMaxSize()
        .padding(innerPadding),
      contentPadding = PaddingValues(16.dp),
      verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
      item {
        Card(
          shape = RoundedCornerShape(16.dp),
          colors = CardDefaults.cardColors(containerColor = Color.White),
          border = BorderStroke(1.dp, Color(0xFFE2E8F0)),
        ) {
          Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Text("Hybrid Routing Mode", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
              SeverityChip(severity = patient.latestSeverity)
            }

            Row(
              modifier = Modifier.horizontalScroll(rememberScrollState()),
              horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
              RequestedInferenceMode.entries.forEach { mode ->
                FilterChip(
                  selected = uiState.requestedMode == mode,
                  onClick = { onSelectMode(mode) },
                  label = { Text(mode.label) },
                )
              }
            }

            Text(
              text = uiState.requestedMode.hint,
              style = MaterialTheme.typography.bodySmall,
              color = Color(0xFF475569),
            )

            if (presets.isNotEmpty()) {
              Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
              ) {
                presets.forEach { preset ->
                  AssistChip(
                    onClick = { shorthand = preset.shorthand },
                    leadingIcon = { Icon(Icons.Outlined.AutoAwesome, contentDescription = null) },
                    label = { Text(preset.label) },
                  )
                }
              }
            }

            OutlinedTextField(
              value = shorthand,
              onValueChange = { shorthand = it },
              label = { Text("Bedside shorthand (offline ready)") },
              placeholder = { Text("BP 156/94, HR 96, SpO2 92%, wt 155 lbs...") },
              minLines = 3,
              maxLines = 6,
              modifier = Modifier.fillMaxWidth(),
            )

            if (uiState.triageError != null) {
              Text(
                text = uiState.triageError,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.error,
              )
            }

            if (uiState.triageNotice != null) {
              Surface(
                color = Color(0xFFF0FDFA),
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, Color(0xFF99F6E4)),
              ) {
                Text(
                  text = uiState.triageNotice,
                  style = MaterialTheme.typography.labelMedium,
                  color = Color(0xFF134E4A),
                  modifier = Modifier
                    .fillMaxWidth()
                    .padding(10.dp),
                )
              }
            }

            Button(
              onClick = { onSubmitShorthand(shorthand) { shorthand = "" } },
              enabled = !uiState.triageBusy && shorthand.isNotBlank(),
              modifier = Modifier
                .fillMaxWidth()
                .height(48.dp),
              colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF0F4C5C)),
            ) {
              if (uiState.triageBusy) {
                CircularProgressIndicator(
                  strokeWidth = 2.dp,
                  color = Color.White,
                  modifier = Modifier.padding(end = 8.dp),
                )
                Text("Structuring with Hybrid AI...")
              } else {
                Icon(Icons.Outlined.Send, contentDescription = null)
                Text(
                  text = if (uiState.isOnline) "Triage & Sync Visit" else "Triage & Queue Offline",
                  modifier = Modifier.padding(start = 8.dp),
                  fontWeight = FontWeight.SemiBold,
                )
              }
            }
          }
        }
      }

      item {
        Text(
          text = "Visit Timeline (${uiState.visits.size})",
          style = MaterialTheme.typography.titleSmall,
          fontWeight = FontWeight.Bold,
          color = Color(0xFF334155),
        )
      }

      items(uiState.visits, key = { it.id }) { visit ->
        VisitCard(visit = visit)
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun VisitCard(visit: Visit) {
  Card(
    shape = RoundedCornerShape(16.dp),
    colors = CardDefaults.cardColors(containerColor = Color.White),
    border = BorderStroke(1.dp, Color(0xFFE2E8F0)),
  ) {
    Column(
      modifier = Modifier
        .fillMaxWidth()
        .padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        SeverityChip(severity = visit.severity)
        AiSourceChip(telemetry = visit.aiTelemetry)
        SyncChip(hasPendingWrites = visit.hasPendingWrites, capturedOffline = visit.capturedOffline)
      }

      Text(
        text = visit.oneLineSummary,
        style = MaterialTheme.typography.bodyMedium,
        fontWeight = FontWeight.SemiBold,
      )

      val vitalsText = listOfNotNull(
        visit.vitals.bp?.let { "BP $it" },
        visit.vitals.hr?.let { "HR $it" },
        visit.vitals.spo2?.let { "SpO2 $it%" },
        visit.vitals.weightLbs?.let { "Wt $it lbs" },
        visit.vitals.tempF?.let { "Temp ${it}F" },
      ).joinToString(" · ")

      if (vitalsText.isNotEmpty()) {
        Text(
          text = vitalsText,
          style = MaterialTheme.typography.labelMedium,
          color = Color(0xFF0F4C5C),
        )
      }

      if (visit.medicationFlags.isNotEmpty()) {
        Text(
          text = "Med flags: ${visit.medicationFlags.joinToString("; ")}",
          style = MaterialTheme.typography.bodySmall,
          color = Color(0xFF9A3412),
        )
      }

      if (visit.bedsideChecklist.isNotEmpty()) {
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
          Text(
            text = "Bedside Checklist",
            style = MaterialTheme.typography.labelSmall,
            color = Color(0xFF64748B),
          )
          visit.bedsideChecklist.forEach { item ->
            Text("• $item", style = MaterialTheme.typography.bodySmall, color = Color(0xFF334155))
          }
        }
      }

      Text(
        text = "${visit.capturedOnPlatform} · ${DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(visit.capturedAtMs))}",
        style = MaterialTheme.typography.labelSmall,
        color = Color(0xFF94A3B8),
      )
    }
  }
}
