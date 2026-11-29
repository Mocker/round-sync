# RoundSync

**Offline-First Bedside Triage + Cloud Longitudinal Shift Handoff for Home-Health Visiting Nurses**

Built for **Firebase #BuildHybridAI 2026** (Web PWA + Android Companion sharing one Cloud Firestore, Auth, Remote Config, and App Check backend).

> **Clinical Scope Notice:** RoundSync is a nursing documentation and shift-handoff aid — not an autonomous diagnostic medical device. All included patient profiles are synthetic demo data.

---

## Why Hybrid Inference Is Essential Here

Home-health visiting nurses routinely work in rural cellular dead zones, concrete apartment basements, and high-interference corridors where cloud-only AI stalls or fails. Yet patient safety across shifts depends on spotting subtle multi-day deterioration (e.g., gradual weight gain + rising systolic BP + creeping dyspnea + repeated missed diuretics) across **all** prior visits.

RoundSync splits the AI workload along real clinical and connectivity boundaries using **Firebase AI Logic**:

| Workflow Stage | Execution Brain | `InferenceMode` | Structured Schema Enforcement | Why This Brain? |
|---|---|---|---|---|
| **Bedside Shorthand Triage** *(Pixel 10 Pro + Web PWA)* | **On-Device Gemini Nano** *(with automatic Cloud fallback on unsupported browsers/devices)* | `PREFER_ON_DEVICE` *(also user-toggleable to `ONLY_ON_DEVICE` / `ONLY_IN_CLOUD`)* | Web: shared `Schema` on `onDeviceParams.promptOptions.responseConstraint` & `inCloudParams.generationConfig.responseSchema`<br>Android: KSP `@Generable` + `generateObject()` | Works instantly in Airplane Mode with zero inference cost and zero network dependency; captures vitals, `ROUTINE`/`WATCH`/`URGENT`/`CRITICAL` triage tier, medication flags, and a bedside checklist. |
| **Longitudinal Trend & SBAR Handoff** *(Web Base Station)* | **Cloud Gemini** (`gemini-3.8-flash` via Remote Config) | `ONLY_IN_CLOUD` | Strict `handoffSchema` JSON (`trajectory` enum, `trendAlerts[]`, `sbar` object, `priorityActions[]`) | Analyzes the full chronological Firestore timeline across days/weeks to surface subtle multi-visit trends and draft a copy-ready SBAR shift handoff. |

Every visit card reads the real SDK `response.inferenceSource` (`ON_DEVICE` vs `IN_CLOUD`) and Firestore snapshot `metadata.hasPendingWrites` (`Queued Offline` vs `Synced`) — no mocked telemetry.

---

## Architecture Overview

```text
+-----------------------------------+       +-----------------------------------+
|   Android Field App (Kotlin/M3)   |       |     Web Base Station (React PWA)  |
|   Pixel 10 Pro / Android API 26+  |       |     Desktop Chrome v139+ / Web    |
|                                   |       |                                   |
|  - Bedside Shorthand Capture      |       |  - Bedside Capture + Offline PWA  |
|  - Firebase AI Logic On-Device    |       |  - Firebase AI Logic Hybrid SDK   |
|    (AICore Gemini Nano + KSP)     |       |    (Chrome Prompt API + Cloud)    |
|  - Firestore Persistent Cache     |       |  - Firestore persistentLocalCache |
+-----------------+-----------------+       +-----------------+-----------------+
                  |                                           |
                  +-------------------+-----------------------+
                                      |
                        Firebase Shared Backend
        +-----------------------------+-----------------------------+
        |  Firebase AI Logic (Gemini Developer API + App Check)     |
        |  Cloud Firestore (/users/{uid}/patients/*/visits/*)       |
        |  Firebase Auth (1-Click Anonymous Demo + Email/Password)  |
        |  Firebase Remote Config (cloud_model_name, BP/SpO2 alerts)|
        |  Firebase Hosting (PWA Shell + Offline Service Worker)    |
        +-----------------------------------------------------------+
```

---

## Repository Structure

```text
round-sync/
├── LICENSE                       # Apache License 2.0
├── firebase.json                 # Hosting, Firestore, Remote Config wiring
├── firestore.rules               # Auth-scoped strict schema security rules
├── firestore.indexes.json
├── remoteconfig.template.json    # cloud_model_name & clinical threshold defaults
├── web/                          # React + TypeScript + Tailwind v4 + Vite PWA
│   ├── .env.example
│   ├── public/sw.js              # Offline PWA app-shell service worker
│   └── src/
│       ├── ai/                   # Shared schemas, Chrome Nano probe, hybrid triage, cloud SBAR
│       ├── data/                 # Firestore persistent repository + 3-patient demo seeder
│       ├── firebase/             # App Check, Auth, Firestore, Remote Config, AI Logic init
│       └── components/           # Clinical workspace, SVG vitals trends, SBAR panel, Inspector
└── android/                      # Kotlin + Jetpack Compose + Material 3 + Navigation 3
    └── app/
        ├── google-services.json.example
        └── src/main/kotlin/com/roundsync/app/
            ├── RoundSyncApp.kt   # Debug App Check provider + Firestore disk cache + Remote Config
            ├── ai/               # @Generable KSP schemas + HybridTriageEngine (PREFER_ON_DEVICE)
            ├── data/             # Shared Firestore schema repository + offline queue
            └── ui/               # SignInScreen, PatientRosterScreen, BedsideCaptureScreen
```

---

## Quick Start & Setup

### Prerequisites
- Node.js 20+ and npm
- A Firebase project with **Firebase AI Logic** (Gemini Developer API) provisioned:
  ```bash
  npx -y firebase-tools@latest login
  npx -y firebase-tools@latest use <YOUR_PROJECT_ID>
  npx -y firebase-tools@latest init ailogic
  ```
- Enable **Authentication** sign-in providers in Firebase Console: **Anonymous** (for 1-click demo) and **Email/Password** (for pairing Android + Web on the same nurse roster).
- Deploy Firestore rules and Remote Config:
  ```bash
  npx -y firebase-tools@latest deploy --only firestore,remoteconfig
  ```

### 1. Run the Web PWA (`web/`)

1. Copy the env template and export your Firebase Web app config:
   ```bash
   cp web/.env.example web/.env.local
   npx -y firebase-tools@latest apps:sdkconfig WEB
   ```
   Fill `VITE_FIREBASE_*` in `web/.env.local`.
2. **App Check:**
   - On `localhost`, `web/src/firebase/client.ts` automatically sets `self.FIREBASE_APPCHECK_DEBUG_TOKEN` (set `VITE_APPCHECK_DEBUG_TOKEN` in `web/.env.local` to persist your registered debug UUID across reloads). Register the token under **Firebase Console > Security > App Check > Apps > Manage debug tokens**.
   - For hosted production (`Firebase Hosting`), register **reCAPTCHA v3** and set `VITE_RECAPTCHA_SITE_KEY`.
3. *(Optional for local Chrome on-device Gemini Nano)* In Desktop Chrome v139+, enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and restart Chrome, or click **Warm Up Gemini Nano** inside the app header. Browsers without Nano automatically fall back to Cloud Gemini via `PREFER_ON_DEVICE`.
4. Install and run:
   ```bash
   cd web
   npm install
   npm run dev
   ```
5. Deploy to Firebase Hosting:
   ```bash
   cd web && npm run build
   cd .. && npx -y firebase-tools@latest deploy --only hosting
   ```

### 2. Run the Android Companion App (`android/`)

1. Register Android app ID `com.roundsync.app` in your Firebase project and download `google-services.json` into `android/app/google-services.json` (see `android/app/google-services.json.example`).
2. Build and install on a Pixel / Android API 26+ device:
   ```bash
   cd android
   ./gradlew assembleDebug
   adb install -r app/build/outputs/apk/debug/app-debug.apk
   ```
3. Launch the app and copy the `DebugAppCheckProvider` UUID from `adb logcat`, then register it under **Firebase Console > App Check > Apps > Manage debug tokens** (or save `APP_CHECK_DEBUG_TOKEN=<uuid>` in `android/local.properties`).
4. For on-device Gemini Nano execution, use a supported device (such as Pixel 9 / Pixel 10 Pro with AICore) and tap **Get Nano** if AICore weights need downloading.

---

## License

Apache License 2.0 — see [LICENSE](./LICENSE).
