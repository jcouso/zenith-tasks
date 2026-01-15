// src/utils/crashReporter.ts
import type { ErrorInfo } from 'react';
import type { CrashReport } from '@/types/error';
import { generateUUID } from '@/lib/utils/uuid';

/** localStorage key for crash reports */
const STORAGE_KEY = 'taskflow_crash_reports';

/** Maximum number of crash reports to store (FIFO) */
export const MAX_CRASH_REPORTS = 10;

/**
 * Check if localStorage is available.
 * May be unavailable in private browsing or when storage is full.
 */
function isLocalStorageAvailable(): boolean {
  try {
    const testKey = '__localStorage_test__';
    localStorage.setItem(testKey, 'test');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Report a crash/error to storage.
 * Creates a crash report with timestamp and stores it in localStorage.
 * Limits storage to MAX_CRASH_REPORTS entries (FIFO).
 *
 * @param error - The error that was caught
 * @param errorInfo - React error info with component stack (optional)
 * @param boundaryId - Identifier of which ErrorBoundary caught the error (optional)
 */
export function reportCrash(error: Error, errorInfo?: ErrorInfo, boundaryId?: string): void {
  // Gracefully fail if localStorage is unavailable
  if (!isLocalStorageAvailable()) {
    console.warn('[CrashReporter] localStorage unavailable, crash report not stored');
    return;
  }

  const report: CrashReport = {
    id: generateUUID(),
    timestamp: new Date().toISOString(),
    message: error.message,
    stack: error.stack,
    componentStack: errorInfo?.componentStack ?? undefined,
    boundaryId,
  };

  try {
    const existing = getCrashReports();
    const updated = [...existing, report];

    // Keep only the most recent MAX_CRASH_REPORTS entries (FIFO)
    const trimmed = updated.slice(-MAX_CRASH_REPORTS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch (e) {
    // Storage might be full or corrupted
    console.warn('[CrashReporter] Failed to store crash report:', e);
  }
}

/**
 * Retrieve all stored crash reports.
 *
 * @returns Array of crash reports, sorted by timestamp (oldest first)
 */
export function getCrashReports(): CrashReport[] {
  if (!isLocalStorageAvailable()) {
    return [];
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return [];
    }

    const reports = JSON.parse(stored) as unknown;

    // Validate the parsed data is an array
    if (!Array.isArray(reports)) {
      console.warn('[CrashReporter] Invalid crash reports data, clearing');
      localStorage.removeItem(STORAGE_KEY);
      return [];
    }

    return reports as CrashReport[];
  } catch {
    // Parse error or corrupted data
    console.warn('[CrashReporter] Failed to read crash reports, clearing');
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

/**
 * Clear all stored crash reports.
 */
export function clearCrashReports(): void {
  if (!isLocalStorageAvailable()) {
    return;
  }

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors when clearing
  }
}
