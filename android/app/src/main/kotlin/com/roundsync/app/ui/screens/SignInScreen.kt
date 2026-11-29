package com.roundsync.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.LocalHospital
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.roundsync.app.ui.RoundSyncUiState
import com.roundsync.app.ui.components.ConnectivityChip

@Composable
fun SignInScreen(
  uiState: RoundSyncUiState,
  onLaunchDemo: () -> Unit,
  onEmailAuth: (email: String, password: String, createAccount: Boolean) -> Unit,
) {
  var email by rememberSaveable { mutableStateOf("") }
  var password by rememberSaveable { mutableStateOf("") }
  var createAccount by rememberSaveable { mutableStateOf(false) }

  Column(
    modifier = Modifier
      .fillMaxSize()
      .safeDrawingPadding()
      .verticalScroll(rememberScrollState())
      .padding(20.dp),
    verticalArrangement = Arrangement.spacedBy(16.dp),
  ) {
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        Icon(
          imageVector = Icons.Outlined.LocalHospital,
          contentDescription = null,
          tint = Color(0xFF0F4C5C),
        )
        Text(
          text = "RoundSync Field",
          style = MaterialTheme.typography.titleLarge,
          fontWeight = FontWeight.Bold,
        )
      }
      ConnectivityChip(isOnline = uiState.isOnline)
    }

    Text(
      text = "Offline-first bedside triage for Home-Health Visiting Nurses. Structure vitals locally with Gemini Nano and sync live to the Web Base Station.",
      style = MaterialTheme.typography.bodyMedium,
      color = Color(0xFF475569),
    )

    Card(
      shape = RoundedCornerShape(16.dp),
      colors = CardDefaults.cardColors(containerColor = Color(0xFFF0FDFA)),
    ) {
      Row(
        modifier = Modifier.padding(14.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Icon(Icons.Outlined.Memory, contentDescription = null, tint = Color(0xFF0F4C5C))
        Column {
          Text(
            text = "Device AI Status: ${uiState.nanoStatusDetail.ifBlank { uiState.nanoReadiness.label }}",
            style = MaterialTheme.typography.labelLarge,
            color = Color(0xFF134E4A),
          )
          Text(
            text = "Uses Firebase AI Logic PREFER_ON_DEVICE + @Generable schema.",
            style = MaterialTheme.typography.bodySmall,
            color = Color(0xFF115E59),
          )
        }
      }
    }

    if (!uiState.isFirebaseConfigured) {
      Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color(0xFFFFFBEB)),
      ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
          Text(
            text = "Add android/app/google-services.json",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = Color(0xFF92400E),
          )
          Text(
            text = "Register Android app com.roundsync.app in your Firebase project, place google-services.json in android/app/, rebuild, and register the App Check Debug Token shown in Logcat.",
            style = MaterialTheme.typography.bodySmall,
            color = Color(0xFF78350F),
          )
        }
      }
    } else {
      Button(
        onClick = onLaunchDemo,
        enabled = !uiState.authBusy,
        modifier = Modifier
          .fillMaxWidth()
          .height(50.dp),
        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF0F4C5C)),
      ) {
        Text(
          text = if (uiState.authBusy) "Connecting..." else "Launch Instant Demo Shift",
          fontWeight = FontWeight.SemiBold,
        )
      }

      Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        HorizontalDivider(modifier = Modifier.weight(1f))
        Text("OR PAIR WITH WEB STATION", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
        HorizontalDivider(modifier = Modifier.weight(1f))
      }

      Card(shape = RoundedCornerShape(16.dp)) {
        Column(
          modifier = Modifier.padding(16.dp),
          verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
          Text(
            text = "Use the same nurse email on Pixel 10 Pro and Laptop Chrome for live cross-device sync.",
            style = MaterialTheme.typography.bodySmall,
            color = Color(0xFF475569),
          )
          OutlinedTextField(
            value = email,
            onValueChange = { email = it },
            label = { Text("Nurse Email") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
            modifier = Modifier.fillMaxWidth(),
          )
          OutlinedTextField(
            value = password,
            onValueChange = { password = it },
            label = { Text("Password") },
            singleLine = true,
            visualTransformation = PasswordVisualTransformation(),
            modifier = Modifier.fillMaxWidth(),
          )
          if (uiState.authError != null) {
            Text(
              text = uiState.authError,
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.error,
            )
          }
          OutlinedButton(
            onClick = { onEmailAuth(email, password, createAccount) },
            enabled = !uiState.authBusy && email.isNotBlank() && password.length >= 6,
            modifier = Modifier
              .fillMaxWidth()
              .height(48.dp),
          ) {
            Text(if (createAccount) "Create Account & Sync" else "Sign In & Sync")
          }
          TextButton(
            onClick = { createAccount = !createAccount },
            modifier = Modifier.align(Alignment.CenterHorizontally),
          ) {
            Text(
              if (createAccount) "Already have an account? Sign in" else "First time? Create a shift account",
            )
          }
        }
      }
    }

    Spacer(modifier = Modifier.height(8.dp))
    Text(
      text = "Documentation & shift-handoff aid only — synthetic demo data.",
      style = MaterialTheme.typography.labelSmall,
      color = Color(0xFF64748B),
    )
  }
}
