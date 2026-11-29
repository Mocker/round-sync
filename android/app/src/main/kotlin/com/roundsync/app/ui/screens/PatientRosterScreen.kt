package com.roundsync.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.Place
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.roundsync.app.ai.NanoDeviceReadiness
import com.roundsync.app.data.Patient
import com.roundsync.app.ui.RoundSyncUiState
import com.roundsync.app.ui.components.ConnectivityChip
import com.roundsync.app.ui.components.SeverityChip

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PatientRosterScreen(
  uiState: RoundSyncUiState,
  onSelectPatient: (String) -> Unit,
  onDownloadNano: () -> Unit,
  onSignOut: () -> Unit,
) {
  Scaffold(
    topBar = {
      TopAppBar(
        title = {
          Column {
            Text("RoundSync Rounds", fontWeight = FontWeight.Bold)
            Text(
              text = uiState.user?.email ?: "Demo Shift Active",
              style = MaterialTheme.typography.labelSmall,
              color = Color(0xFF64748B),
            )
          }
        },
        actions = {
          ConnectivityChip(isOnline = uiState.isOnline)
          IconButton(onClick = onSignOut) {
            Icon(Icons.AutoMirrored.Outlined.Logout, contentDescription = "Sign out")
          }
        },
      )
    },
  ) { innerPadding ->
    LazyColumn(
      modifier = Modifier
        .fillMaxSize()
        .padding(innerPadding),
      contentPadding = PaddingValues(16.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      item {
        Card(
          shape = RoundedCornerShape(16.dp),
          colors = CardDefaults.cardColors(containerColor = Color(0xFFF0FDFA)),
          border = BorderStroke(1.dp, Color(0xFF99F6E4)),
        ) {
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .padding(14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
          ) {
            Row(
              modifier = Modifier.weight(1f),
              horizontalArrangement = Arrangement.spacedBy(10.dp),
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Icon(Icons.Outlined.Memory, contentDescription = null, tint = Color(0xFF0F4C5C))
              Column {
                Text(
                  text = uiState.nanoStatusDetail.ifBlank { uiState.nanoReadiness.label },
                  style = MaterialTheme.typography.labelLarge,
                  color = Color(0xFF134E4A),
                )
                Text(
                  text = "Tap any patient to log bedside shorthand offline or online.",
                  style = MaterialTheme.typography.bodySmall,
                  color = Color(0xFF115E59),
                )
              }
            }

            if (uiState.nanoReadiness == NanoDeviceReadiness.DOWNLOADABLE) {
              FilledTonalButton(onClick = onDownloadNano) {
                Icon(Icons.Outlined.Download, contentDescription = null)
                Text("Get Nano", modifier = Modifier.padding(start = 4.dp))
              }
            }
          }
        }
      }

      if (uiState.patients.isEmpty()) {
        item {
          Text(
            text = "Loading assigned patient roster...",
            style = MaterialTheme.typography.bodyMedium,
            color = Color(0xFF64748B),
          )
        }
      } else {
        items(uiState.patients, key = { it.id }) { patient ->
          PatientCard(patient = patient, onClick = { onSelectPatient(patient.id) })
        }
      }
    }
  }
}

@Composable
private fun PatientCard(patient: Patient, onClick: () -> Unit) {
  Card(
    onClick = onClick,
    shape = RoundedCornerShape(16.dp),
    colors = CardDefaults.cardColors(containerColor = Color.White),
    border = BorderStroke(1.dp, Color(0xFFE2E8F0)),
  ) {
    Column(
      modifier = Modifier
        .fillMaxWidth()
        .padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.Top,
      ) {
        Column(modifier = Modifier.weight(1f)) {
          Text(
            text = "${patient.name} (${patient.age}${patient.sex})",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
          )
          Text(
            text = patient.primaryCondition,
            style = MaterialTheme.typography.bodySmall,
            color = Color(0xFF475569),
          )
        }
        SeverityChip(severity = patient.latestSeverity)
      }

      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
      ) {
        Icon(
          imageVector = Icons.Outlined.Place,
          contentDescription = null,
          tint = Color(0xFF64748B),
        )
        Text(
          text = "${patient.routeLabel} · Baseline ${patient.baselineWeightLbs} lbs",
          style = MaterialTheme.typography.labelMedium,
          color = Color(0xFF64748B),
        )
      }
    }
  }
}
