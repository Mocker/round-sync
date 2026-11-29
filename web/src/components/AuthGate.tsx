import { useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  signInAnonymously,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import {
  Activity,
  AlertCircle,
  Cloud,
  Cpu,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { getFirebaseServices, isFirebaseConfigured } from '../firebase/client';

export function AuthGate() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [busy, setBusy] = useState<'demo' | 'email' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDemoShift() {
    const services = getFirebaseServices();
    if (!services) return;
    setError(null);
    setBusy('demo');
    try {
      await signInAnonymously(services.auth);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to start demo shift.',
      );
    } finally {
      setBusy(null);
    }
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    const services = getFirebaseServices();
    if (!services) return;
    setError(null);
    setBusy('email');
    try {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(services.auth, email.trim(), password);
      } else {
        await signInWithEmailAndPassword(services.auth, email.trim(), password);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Authentication failed.',
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="min-h-dvh bg-[#f6f8fa] px-4 py-10">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <section className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            Built for Home-Health Visiting Nurses &amp; Care Coordinators
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              RoundSync
            </h1>
            <p className="text-lg font-medium text-slate-700">
              Offline-First Bedside Triage + Cloud Longitudinal Shift Handoff
            </p>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
              Visiting nurses work in rural dead zones and apartment basements where
              cloud-only AI assistants stall. RoundSync pairs{' '}
              <strong>on-device Gemini Nano</strong> for instant zero-connectivity
              shorthand structuring with <strong>Cloud Gemini</strong> for
              cross-visit deterioration tracking and formal SBAR handoffs.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <Cpu className="h-5 w-5 text-[#0f4c5c]" aria-hidden="true" />
              <h2 className="mt-2 text-sm font-semibold text-slate-900">
                On-Device Nano
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Structures messy vitals &amp; symptoms offline via{' '}
                <code>PREFER_ON_DEVICE</code>.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <Smartphone className="h-5 w-5 text-[#0f4c5c]" aria-hidden="true" />
              <h2 className="mt-2 text-sm font-semibold text-slate-900">
                Web + Android Sync
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Queued Pixel visits stream live to Chrome Base Station on reconnect.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <Cloud className="h-5 w-5 text-indigo-700" aria-hidden="true" />
              <h2 className="mt-2 text-sm font-semibold text-slate-900">
                Cloud SBAR Brain
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Flags multi-week trends across synced notes via{' '}
                <code>ONLY_IN_CLOUD</code>.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          {!isFirebaseConfigured ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-amber-800">
                <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h2 className="text-base font-semibold">
                  Firebase Project Config Needed
                </h2>
              </div>
              <p className="text-sm text-slate-600">
                Copy <code>web/.env.example</code> to <code>web/.env.local</code>{' '}
                and populate your Firebase Web App credentials (plus run{' '}
                <code>npx firebase-tools init ailogic</code>) to enable Auth,
                Firestore sync, App Check, and Firebase AI Logic.
              </p>
              <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                {`cp web/.env.example web/.env.local\nnpx -y firebase-tools@latest apps:sdkconfig WEB`}
              </pre>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Start Your Nursing Shift
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Test immediately with 3 synthetic home-health patients, or sign
                  in with email to sync live between Laptop Chrome and Pixel 10 Pro.
                </p>
              </div>

              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void handleDemoShift()}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0f4c5c] px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0c3c49] disabled:opacity-60"
              >
                {busy === 'demo' ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                )}
                Launch Instant Demo Shift (Zero-Signup)
              </button>

              <div className="relative flex items-center py-1">
                <div className="grow border-t border-slate-200" />
                <span className="mx-3 text-xs font-medium text-slate-400">
                  OR SYNC ACROSS DEVICES
                </span>
                <div className="grow border-t border-slate-200" />
              </div>

              <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
                <div className="space-y-1">
                  <label
                    htmlFor="nurse-email"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Nurse Email
                  </label>
                  <input
                    id="nurse-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nurse.demo@example.com"
                    className="min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-[#0f4c5c] focus:outline-2 focus:outline-[#0f4c5c]/30"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="nurse-password"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="nurse-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        mode === 'signup' ? 'new-password' : 'current-password'
                      }
                      minLength={6}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="min-h-11 w-full rounded-lg border border-slate-300 py-2 pl-3 pr-11 text-base text-slate-900 focus:border-[#0f4c5c] focus:outline-2 focus:outline-[#0f4c5c]/30"
                    />
                    <button
                      type="button"
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 hover:text-slate-800"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-rose-700">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy !== null}
                  className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                >
                  {busy === 'email'
                    ? 'Connecting...'
                    : mode === 'signin'
                      ? 'Sign In & Sync Roster'
                      : 'Create Shift Account'}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setMode((prev) => (prev === 'signin' ? 'signup' : 'signin'))
                  }
                  className="w-full text-center text-xs font-medium text-[#0f4c5c] hover:underline"
                >
                  {mode === 'signin'
                    ? 'Need an account to pair your Pixel 10 Pro? Create one'
                    : 'Already have a shift account? Sign in'}
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
