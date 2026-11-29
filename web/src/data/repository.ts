import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  writeBatch,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirebaseServices } from '../firebase/client';
import type { HandoffReport, Patient, Visit } from '../types/clinical';
import { buildSeedPatients, buildSeedVisits } from './seedPatients';

function patientsCollection(uid: string) {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase is not initialized.');
  return collection(services.db, 'users', uid, 'patients');
}

function visitsCollection(uid: string, patientId: string) {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase is not initialized.');
  return collection(services.db, 'users', uid, 'patients', patientId, 'visits');
}

function handoffsCollection(uid: string, patientId: string) {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase is not initialized.');
  return collection(services.db, 'users', uid, 'patients', patientId, 'handoffs');
}

export async function ensureDemoPatientsSeeded(uid: string): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;

  const existing = await getDocs(patientsCollection(uid));
  if (!existing.empty) return;

  const now = Date.now();
  const patients = buildSeedPatients(now);
  const visits = buildSeedVisits(now);

  const batch = writeBatch(services.db);
  for (const patient of patients) {
    batch.set(doc(patientsCollection(uid), patient.id), patient);
  }
  for (const visit of visits) {
    batch.set(doc(visitsCollection(uid, visit.patientId), visit.id), visit);
  }
  await batch.commit();
}

export function subscribePatients(
  uid: string,
  onData: (patients: Patient[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(patientsCollection(uid), orderBy('updatedAtMs', 'desc'));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as Patient);
      onData(list);
    },
    (err) => onError(err),
  );
}

export function subscribePatientVisits(
  uid: string,
  patientId: string,
  onData: (visits: Visit[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(
    visitsCollection(uid, patientId),
    orderBy('capturedAtMs', 'desc'),
  );
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        ...(d.data() as Visit),
        hasPendingWrites: d.metadata.hasPendingWrites,
      }));
      onData(list);
    },
    (err) => onError(err),
  );
}

export function subscribePatientHandoffs(
  uid: string,
  patientId: string,
  onData: (handoffs: HandoffReport[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(
    handoffsCollection(uid, patientId),
    orderBy('generatedAtMs', 'desc'),
  );
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        ...(d.data() as HandoffReport),
        hasPendingWrites: d.metadata.hasPendingWrites,
      }));
      onData(list);
    },
    (err) => onError(err),
  );
}

export async function saveTriagedVisit(uid: string, visit: Visit): Promise<void> {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase is not initialized.');

  const batch = writeBatch(services.db);
  batch.set(doc(visitsCollection(uid, visit.patientId), visit.id), visit);
  batch.set(
    doc(patientsCollection(uid), visit.patientId),
    {
      latestSeverity: visit.severity,
      updatedAtMs: visit.capturedAtMs,
    },
    { merge: true },
  );
  // Don't hang on network acknowledgement when offline — persistent cache resolves locally right away,
  // while batch.commit() resolves once queued/synced depending on SDK connection state.
  await Promise.race([
    batch.commit(),
    new Promise<void>((resolve) => {
      if (!navigator.onLine) setTimeout(resolve, 120);
    }),
  ]);
}

export async function saveHandoffReport(
  uid: string,
  report: HandoffReport,
): Promise<void> {
  await setDoc(doc(handoffsCollection(uid, report.patientId), report.id), report);
}
