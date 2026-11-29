package com.roundsync.app

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.ui.NavDisplay
import com.roundsync.app.ui.RoundSyncViewModel
import com.roundsync.app.ui.screens.BedsideCaptureScreen
import com.roundsync.app.ui.screens.PatientRosterScreen
import com.roundsync.app.ui.screens.SignInScreen

@Composable
fun MainNavigation(viewModel: RoundSyncViewModel = viewModel()) {
  val uiState by viewModel.uiState.collectAsStateWithLifecycle()

  if (uiState.user == null) {
    SignInScreen(
      uiState = uiState,
      onLaunchDemo = viewModel::launchDemoShift,
      onEmailAuth = viewModel::signInWithEmail,
    )
    return
  }

  val backStack = rememberNavBackStack(RosterRoute)

  NavDisplay(
    backStack = backStack,
    onBack = { backStack.removeLastOrNull() },
    entryProvider = entryProvider {
      entry<RosterRoute> {
        PatientRosterScreen(
          uiState = uiState,
          onSelectPatient = { patientId ->
            viewModel.selectPatient(patientId)
            backStack.add(BedsideRoute(patientId))
          },
          onDownloadNano = viewModel::downloadNanoWeights,
          onSignOut = viewModel::signOut,
        )
      }
      entry<BedsideRoute> {
        BedsideCaptureScreen(
          uiState = uiState,
          onBack = { backStack.removeLastOrNull() },
          onSelectMode = viewModel::setRequestedMode,
          onSubmitShorthand = viewModel::submitBedsideNote,
        )
      }
    },
  )
}
