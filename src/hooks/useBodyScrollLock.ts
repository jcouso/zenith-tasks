import { useEffect, useRef } from 'react';

// Module-level lock counter for nested modals
let lockCount = 0;

// Store original body styles
let originalStyles: {
  overflow: string;
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
} | null = null;

// Store scroll position
let scrollPosition = 0;

// Safety timeout ID for orphaned lock cleanup
let safetyTimeoutId: ReturnType<typeof setTimeout> | null = null;
const SAFETY_TIMEOUT_MS = 5000;

/**
 * Applies scroll lock to the body element.
 * Uses position: fixed technique to support iOS Safari.
 */
function applyScrollLock(): void {
  if (typeof document === 'undefined') return;

  // Store scroll position before locking
  scrollPosition = window.scrollY;

  // Store original styles if this is the first lock
  originalStyles ??= {
    overflow: document.body.style.overflow,
    position: document.body.style.position,
    top: document.body.style.top,
    left: document.body.style.left,
    right: document.body.style.right,
    width: document.body.style.width,
  };

  // Apply scroll lock styles (position: fixed for iOS Safari support)
  document.body.style.overflow = 'hidden';
  document.body.style.position = 'fixed';
  document.body.style.top = `-${String(scrollPosition)}px`;
  document.body.style.left = '0';
  document.body.style.right = '0';
  document.body.style.width = '100%';
}

/**
 * Removes scroll lock from the body element.
 * Restores original styles and scroll position.
 */
function removeScrollLock(): void {
  if (typeof document === 'undefined' || originalStyles === null) return;

  // Restore original styles
  document.body.style.overflow = originalStyles.overflow;
  document.body.style.position = originalStyles.position;
  document.body.style.top = originalStyles.top;
  document.body.style.left = originalStyles.left;
  document.body.style.right = originalStyles.right;
  document.body.style.width = originalStyles.width;

  // Clear stored styles
  originalStyles = null;

  // Restore scroll position
  window.scrollTo(0, scrollPosition);
}

/**
 * Acquires a scroll lock.
 * Increments lock counter and applies lock on first acquisition.
 */
function acquireLock(): void {
  lockCount++;

  // Clear any safety timeout since we're actively using locks
  if (safetyTimeoutId !== null) {
    clearTimeout(safetyTimeoutId);
    safetyTimeoutId = null;
  }

  if (lockCount === 1) {
    applyScrollLock();
  }
}

/**
 * Releases a scroll lock.
 * Decrements lock counter and removes lock when counter reaches 0.
 */
function releaseLock(): void {
  lockCount = Math.max(0, lockCount - 1);

  if (lockCount === 0) {
    removeScrollLock();
  }
}

/**
 * Resets the scroll lock state.
 * Used for testing and emergency cleanup.
 */
export function resetScrollLockState(): void {
  if (lockCount > 0) {
    removeScrollLock();
  }
  lockCount = 0;
  originalStyles = null;
  if (safetyTimeoutId !== null) {
    clearTimeout(safetyTimeoutId);
    safetyTimeoutId = null;
  }
}

/**
 * Hook to lock body scroll when a component is mounted.
 * Uses module-level reference counting to support nested modals.
 *
 * @param isLocked - Whether to apply the scroll lock
 *
 * @example
 * ```tsx
 * function Modal({ isOpen }) {
 *   useBodyScrollLock(isOpen);
 *   // ...
 * }
 * ```
 */
export function useBodyScrollLock(isLocked: boolean): void {
  const hasLockRef = useRef(false);

  useEffect(() => {
    if (isLocked && !hasLockRef.current) {
      acquireLock();
      hasLockRef.current = true;

      // Set up safety timeout to detect orphaned locks
      // This handles edge cases like error boundaries unmounting without cleanup
      if (safetyTimeoutId !== null) {
        clearTimeout(safetyTimeoutId);
      }
      safetyTimeoutId = setTimeout(() => {
        // Check if there are still active locks after timeout
        // If locks exist but nothing is using them, they may be orphaned
        if (lockCount > 0 && typeof document !== 'undefined') {
          // Check if any modals are actually visible
          const visibleModals = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
          if (visibleModals.length === 0) {
            // Orphaned lock detected - clean up
            resetScrollLockState();
          }
        }
        safetyTimeoutId = null;
      }, SAFETY_TIMEOUT_MS);
    } else if (!isLocked && hasLockRef.current) {
      releaseLock();
      hasLockRef.current = false;
    }

    // Cleanup on unmount
    return () => {
      if (hasLockRef.current) {
        releaseLock();
        hasLockRef.current = false;
      }
    };
  }, [isLocked]);
}

// Export lock count getter for testing
export function getLockCount(): number {
  return lockCount;
}
