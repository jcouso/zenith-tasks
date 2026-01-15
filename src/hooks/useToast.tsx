import {
  createContext,
  useContext,
  useCallback,
  useState,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';
import { v4 as uuidv4 } from 'uuid';

// ============================================================================
// Types and Constants
// ============================================================================

/** Toast variant types */
export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

/** Toast object structure */
export interface Toast {
  /** Unique identifier */
  id: string;
  /** Message to display */
  message: string;
  /** Visual variant */
  variant: ToastVariant;
  /** Duration in ms before auto-dismiss (0/Infinity for persistent) */
  duration: number;
  /** Whether the toast can be manually dismissed */
  dismissible: boolean;
  /** Timestamp when the toast was created */
  createdAt: number;
}

/** Options for creating a toast */
export interface ToastOptions {
  /** Duration in ms before auto-dismiss (0/null/Infinity for persistent) */
  duration?: number | null;
  /** Whether the toast can be manually dismissed */
  dismissible?: boolean;
}

/** Context value for toast management */
export interface ToastContextValue {
  /** Current list of toasts */
  toasts: Toast[];
  /** Add a new toast */
  addToast: (message: string, variant: ToastVariant, options?: ToastOptions) => string;
  /** Remove a specific toast by ID */
  removeToast: (id: string) => void;
  /** Clear all toasts */
  clearAll: () => void;
}

/** Maximum number of toasts displayed at once */
export const MAX_TOASTS = 5;

/** Default durations by variant (in ms) */
export const DEFAULT_DURATIONS: Record<ToastVariant, number> = {
  success: 5000,
  info: 5000,
  error: 8000,
  warning: 8000,
};

/** Time window for duplicate detection (in ms) */
export const DEDUP_WINDOW_MS = 500;

// ============================================================================
// Context
// ============================================================================

const ToastContext = createContext<ToastContextValue | null>(null);

// ============================================================================
// Provider Component
// ============================================================================

export interface ToastProviderProps {
  children: ReactNode;
}

/**
 * ToastProvider manages toast state and provides context for the useToast hook.
 * Mount at the app root level to enable toasts throughout the application.
 */
export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  // Track recent toasts for deduplication: key = message+variant, value = timestamp
  const recentToastsRef = useRef<Map<string, number>>(new Map());

  // Cleanup timers on unmount
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const removeToast = useCallback((id: string) => {
    // Clear timer if exists
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, variant: ToastVariant, options?: ToastOptions): string => {
      const now = Date.now();
      const dedupKey = `${variant}:${message}`;

      // Check for duplicates within the dedup window
      const lastOccurrence = recentToastsRef.current.get(dedupKey);
      if (lastOccurrence && now - lastOccurrence < DEDUP_WINDOW_MS) {
        // Return empty string to indicate duplicate was rejected
        return '';
      }

      // Update recent toasts tracking
      recentToastsRef.current.set(dedupKey, now);

      // Clean up old entries from recentToastsRef
      for (const [key, timestamp] of recentToastsRef.current.entries()) {
        if (now - timestamp > DEDUP_WINDOW_MS) {
          recentToastsRef.current.delete(key);
        }
      }

      const id = uuidv4();
      const duration =
        options?.duration === null || options?.duration === 0
          ? 0
          : options?.duration === Infinity
            ? Infinity
            : (options?.duration ?? DEFAULT_DURATIONS[variant]);

      const toast: Toast = {
        id,
        message,
        variant,
        duration,
        dismissible: options?.dismissible ?? true,
        createdAt: now,
      };

      setToasts((prev) => {
        // If at max capacity, remove the oldest toast
        const newToasts = prev.length >= MAX_TOASTS ? prev.slice(1) : prev;
        return [...newToasts, toast];
      });

      // Set up auto-dismiss timer (skip for persistent toasts)
      if (duration > 0 && duration !== Infinity) {
        const timer = setTimeout(() => {
          removeToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [removeToast]
  );

  const clearAll = useCallback(() => {
    // Clear all timers
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  const value: ToastContextValue = {
    toasts,
    addToast,
    removeToast,
    clearAll,
  };

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

ToastProvider.displayName = 'ToastProvider';

// ============================================================================
// Hook
// ============================================================================

/**
 * Hook for creating and managing toast notifications.
 *
 * @throws Error if used outside of ToastProvider
 *
 * @example
 * ```tsx
 * const toast = useToast();
 *
 * // Show different toast types
 * toast.success('Changes saved!');
 * toast.error('Something went wrong');
 * toast.warning('Please review your input');
 * toast.info('New updates available');
 *
 * // With custom duration
 * toast.success('Quick message', { duration: 2000 });
 *
 * // Persistent toast (won't auto-dismiss)
 * toast.info('Click to dismiss', { duration: 0 });
 * ```
 */
export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }

  const { addToast, removeToast, clearAll, toasts } = context;

  return {
    /** Current list of toasts */
    toasts,

    /** Remove a specific toast by ID */
    removeToast,

    /** Clear all toasts */
    clearAll,

    /** Show a success toast */
    success: useCallback(
      (message: string, options?: ToastOptions) => addToast(message, 'success', options),
      [addToast]
    ),

    /** Show an error toast */
    error: useCallback(
      (message: string, options?: ToastOptions) => addToast(message, 'error', options),
      [addToast]
    ),

    /** Show a warning toast */
    warning: useCallback(
      (message: string, options?: ToastOptions) => addToast(message, 'warning', options),
      [addToast]
    ),

    /** Show an info toast */
    info: useCallback(
      (message: string, options?: ToastOptions) => addToast(message, 'info', options),
      [addToast]
    ),

    /** Add a toast with explicit variant */
    addToast,
  };
}
