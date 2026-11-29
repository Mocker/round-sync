package com.roundsync.app

import android.app.Application
import com.google.firebase.Firebase
import com.google.firebase.FirebaseApp
import com.google.firebase.appcheck.appCheck
import com.google.firebase.appcheck.debug.DebugAppCheckProviderFactory
import com.google.firebase.firestore.firestore
import com.google.firebase.firestore.firestoreSettings
import com.google.firebase.firestore.persistentCacheSettings
import com.google.firebase.remoteconfig.remoteConfig
import com.google.firebase.remoteconfig.remoteConfigSettings

class RoundSyncApp : Application() {
  override fun onCreate() {
    super.onCreate()

    if (FirebaseApp.getApps(this).isEmpty()) {
      FirebaseApp.initializeApp(this)
    }

    if (FirebaseApp.getApps(this).isNotEmpty()) {
      if (BuildConfig.DEBUG) {
        Firebase.appCheck.installAppCheckProviderFactory(
          DebugAppCheckProviderFactory.getInstance(),
        )
      }

      val db = Firebase.firestore
      db.firestoreSettings = firestoreSettings {
        setLocalCacheSettings(persistentCacheSettings {})
      }

      val rc = Firebase.remoteConfig
      rc.setConfigSettingsAsync(
        remoteConfigSettings {
          minimumFetchIntervalInSeconds = if (BuildConfig.DEBUG) 60L else 3600L
        },
      )
      rc.setDefaultsAsync(R.xml.remote_config_defaults)
    }
  }
}
