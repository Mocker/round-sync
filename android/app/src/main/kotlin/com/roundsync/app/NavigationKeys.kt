package com.roundsync.app

import androidx.navigation3.runtime.NavKey
import kotlinx.serialization.Serializable

@Serializable data object RosterRoute : NavKey

@Serializable data class BedsideRoute(val patientId: String) : NavKey
