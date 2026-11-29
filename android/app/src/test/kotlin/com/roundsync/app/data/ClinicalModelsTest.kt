package com.roundsync.app.data

import junit.framework.TestCase.assertEquals
import org.junit.Test

class ClinicalModelsTest {
  @Test
  fun severityFromWire_mapsValidValuesAndDefaultsToWatch() {
    assertEquals(Severity.ROUTINE, Severity.fromWire("ROUTINE"))
    assertEquals(Severity.URGENT, Severity.fromWire("urgent"))
    assertEquals(Severity.CRITICAL, Severity.fromWire("CRITICAL"))
    assertEquals(Severity.WATCH, Severity.fromWire("unknown"))
  }

  @Test
  fun demoSeed_containsThreePatientsAndPresets() {
    val patients = DemoSeedData.patients(1_700_000_000_000L)
    val visits = DemoSeedData.visits(1_700_000_000_000L)
    assertEquals(3, patients.size)
    assertEquals(4, visits.size)
    assertEquals(3, DemoSeedData.presets.size)
  }
}
