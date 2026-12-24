import { FirebaseError } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  applicationStatuses,
  type JobApplication,
  type JobApplicationInput,
} from '@/features/career/types/application.types';
import { getFirestoreInstance } from '@/services/firebase/firestore';

type ApplicationDocument = Record<string, unknown>;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const urlPattern = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

function isRecord(value: unknown): value is ApplicationDocument {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isValidDate(value: string): boolean {
  if (!datePattern.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function validateInput(input: JobApplicationInput): JobApplicationInput {
  const normalized: JobApplicationInput = {
    company: input.company.trim(),
    jobTitle: input.jobTitle.trim(),
    country: input.country.trim(),
    city: input.city.trim(),
    employmentType: input.employmentType.trim(),
    jobUrl: input.jobUrl?.trim() || null,
    companyUrl: input.companyUrl?.trim() || null,
    salary: input.salary,
    currency: input.currency?.trim().toUpperCase() || null,
    status: input.status,
    applicationDate: input.applicationDate || null,
    deadline: input.deadline || null,
    interviewDate: input.interviewDate || null,
    notes: input.notes.trim(),
    resumeReference: input.resumeReference?.trim() || null,
  };

  if (!normalized.company || normalized.company.length > 120) {
    throw new Error('Company must be between 1 and 120 characters.');
  }
  if (!normalized.jobTitle || normalized.jobTitle.length > 160) {
    throw new Error('Role must be between 1 and 160 characters.');
  }
  if (!normalized.country || normalized.country.length > 100) {
    throw new Error('Country must be between 1 and 100 characters.');
  }
  if (normalized.city.length > 100) {
    throw new Error('City can’t exceed 100 characters.');
  }
  if (normalized.employmentType.length > 60) {
    throw new Error('Employment type can’t exceed 60 characters.');
  }
  if (!applicationStatuses.includes(normalized.status)) {
    throw new Error('Choose a valid application status.');
  }
  for (const [label, value] of [
    ['Application date', normalized.applicationDate],
    ['Deadline', normalized.deadline],
    ['Interview date', normalized.interviewDate],
  ] as const) {
    if (value && !isValidDate(value)) {
      throw new Error(`${label} must be a real date in YYYY-MM-DD format.`);
    }
  }
  if (
    normalized.salary !== null &&
    (!Number.isFinite(normalized.salary) ||
      normalized.salary < 0 ||
      normalized.salary > 1000000000)
  ) {
    throw new Error('Enter a valid non-negative salary amount.');
  }
  if (normalized.salary !== null && !/^[A-Z]{3}$/.test(normalized.currency ?? '')) {
    throw new Error('Choose a three-letter currency code for the salary.');
  }
  if (normalized.salary === null) normalized.currency = null;
  for (const [label, value] of [
    ['Job URL', normalized.jobUrl],
    ['Company website', normalized.companyUrl],
  ] as const) {
    if (value && (value.length > 2048 || !urlPattern.test(value))) {
      throw new Error(`${label} must be a valid http or https URL.`);
    }
  }
  if (normalized.notes.length > 10000) {
    throw new Error('Application notes can’t exceed 10,000 characters.');
  }
  if (normalized.resumeReference && normalized.resumeReference.length > 2048) {
    throw new Error('Resume reference can’t exceed 2,048 characters.');
  }

  return normalized;
}

function applicationsCollection(uid: string) {
  if (!uid.trim()) throw new Error('Sign in before managing applications.');
  return collection(getFirestoreInstance(), 'users', uid, 'applications');
}

function parseApplication(id: string, value: unknown): JobApplication {
  if (!isRecord(value)) {
    throw new Error('An application has an invalid Firestore document shape.');
  }
  const nullableFields = [
    'jobUrl',
    'companyUrl',
    'currency',
    'applicationDate',
    'deadline',
    'interviewDate',
    'resumeReference',
  ] as const;
  if (
    value.id !== id ||
    typeof value.company !== 'string' ||
    typeof value.jobTitle !== 'string' ||
    typeof value.country !== 'string' ||
    typeof value.city !== 'string' ||
    typeof value.employmentType !== 'string' ||
    nullableFields.some((field) => !isNullableString(value[field])) ||
    !(value.salary === null || typeof value.salary === 'number') ||
    !applicationStatuses.includes(
      value.status as (typeof applicationStatuses)[number],
    ) ||
    typeof value.notes !== 'string' ||
    !(value.createdAt instanceof Timestamp) ||
    !(value.updatedAt instanceof Timestamp)
  ) {
    throw new Error('An application has invalid Firestore field values.');
  }

  const parsedInput = validateInput({
    company: value.company,
    jobTitle: value.jobTitle,
    country: value.country,
    city: value.city,
    employmentType: value.employmentType,
    jobUrl: value.jobUrl as string | null,
    companyUrl: value.companyUrl as string | null,
    salary: value.salary as number | null,
    currency: value.currency as string | null,
    status: value.status as JobApplication['status'],
    applicationDate: value.applicationDate as string | null,
    deadline: value.deadline as string | null,
    interviewDate: value.interviewDate as string | null,
    notes: value.notes,
    resumeReference: value.resumeReference as string | null,
  });

  return {
    id,
    ...parsedInput,
    createdAt: value.createdAt.toDate().toISOString(),
    updatedAt: value.updatedAt.toDate().toISOString(),
  };
}

export function subscribeToUserApplications(
  uid: string,
  onApplications: (applications: JobApplication[]) => void,
  onError: (error: unknown) => void,
): () => void {
  const applicationsQuery = query(
    applicationsCollection(uid),
    orderBy('updatedAt', 'desc'),
  );
  return onSnapshot(
    applicationsQuery,
    { includeMetadataChanges: false },
    (snapshot) => {
      try {
        onApplications(
          snapshot.docs.map((application) =>
            parseApplication(
              application.id,
              application.data({ serverTimestamps: 'estimate' }),
            ),
          ),
        );
      } catch (error) {
        onError(error);
      }
    },
    onError,
  );
}

export async function createUserApplication(
  uid: string,
  input: JobApplicationInput,
): Promise<string> {
  const application = validateInput(input);
  const applicationRef = doc(applicationsCollection(uid));
  await setDoc(applicationRef, {
    id: applicationRef.id,
    ...application,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return applicationRef.id;
}

export async function updateUserApplication(
  uid: string,
  applicationId: string,
  input: JobApplicationInput,
): Promise<void> {
  if (!applicationId.trim()) throw new Error('An application ID is required.');
  const application = validateInput(input);
  await updateDoc(doc(applicationsCollection(uid), applicationId), {
    ...application,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteUserApplication(
  uid: string,
  applicationId: string,
): Promise<void> {
  if (!applicationId.trim()) throw new Error('An application ID is required.');
  await deleteDoc(doc(applicationsCollection(uid), applicationId));
}

export function getApplicationErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
      return 'You don’t have permission to access these applications. Sign in again and retry.';
    }
    if (
      error.code === 'unavailable' ||
      error.code === 'deadline-exceeded' ||
      error.code === 'network-request-failed'
    ) {
      return 'Career data is temporarily unavailable. Check your connection and try again.';
    }
    if (error.code === 'not-found') return 'This application no longer exists.';
  }
  return error instanceof Error
    ? error.message
    : 'Something went wrong while managing applications.';
}
