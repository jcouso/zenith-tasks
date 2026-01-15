import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn';
import { useToast } from '../../hooks/useToast';
import { Toast } from './Toast';

// ============================================================================
// Z-Index Documentation
// ============================================================================
// ToastContainer uses z-[70] (--z-toast in globals.css)
// See Toast.tsx for full z-index scale reference

// ============================================================================
// ToastContainer Component
// ============================================================================

export interface ToastContainerProps {
  /** Additional class names for the container */
  className?: string;
}

/**
 * Container component that renders all active toasts.
 *
 * Features:
 * - Fixed positioning (bottom-right on desktop, bottom-center on mobile)
 * - Stacking with proper spacing
 * - ARIA live region for screen reader announcements
 * - Portal rendering to document.body
 *
 * Usage:
 * Place ToastContainer inside ToastProvider, typically at the app root.
 * Toasts will automatically appear here when created via useToast().
 *
 * @example
 * ```tsx
 * function App() {
 *   return (
 *     <ToastProvider>
 *       <YourApp />
 *       <ToastContainer />
 *     </ToastProvider>
 *   );
 * }
 * ```
 */
export function ToastContainer({ className }: ToastContainerProps) {
  const { toasts, removeToast } = useToast();

  // SSR guard
  if (typeof document === 'undefined') {
    return null;
  }

  // Don't render anything if no toasts
  if (toasts.length === 0) {
    return null;
  }

  const container = (
    <div
      data-toast-container
      aria-label="Notifications"
      className={cn(
        // Fixed positioning
        'fixed z-[70]',
        // Desktop: bottom-right
        'bottom-4 right-4',
        // Mobile: bottom-center, full width with padding
        'left-4 sm:left-auto',
        // Stack container
        'flex flex-col gap-3',
        // Ensure pointer events work
        'pointer-events-none',
        className
      )}
    >
      {/* ARIA live region for screen reader announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {toasts.length > 0 &&
          `${String(toasts.length)} notification${toasts.length > 1 ? 's' : ''}`}
      </div>

      {/* Toast stack */}
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <Toast toast={toast} onRemove={removeToast} />
        </div>
      ))}
    </div>
  );

  return createPortal(container, document.body);
}

ToastContainer.displayName = 'ToastContainer';
