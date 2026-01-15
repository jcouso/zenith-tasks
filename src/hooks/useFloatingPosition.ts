import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/** Placement options for floating elements */
export type FloatingPlacement = 'top' | 'right' | 'bottom' | 'left';

export interface UseFloatingPositionOptions {
  /** Preferred placement of the floating element */
  placement: FloatingPlacement;
  /** Offset from the trigger element in pixels */
  offset?: number;
  /** Reference to the trigger element */
  triggerRef: RefObject<HTMLElement | null>;
  /** Whether the floating element is currently visible */
  isOpen: boolean;
}

export interface FloatingPosition {
  /** X coordinate for the floating element */
  x: number;
  /** Y coordinate for the floating element */
  y: number;
  /** Actual placement after potential flip */
  actualPlacement: FloatingPlacement;
}

/**
 * Calculates whether the floating element fits within the viewport at a given placement.
 * @param triggerRect - Bounding rect of the trigger element
 * @param floatingWidth - Width of the floating element
 * @param floatingHeight - Height of the floating element
 * @param placement - Desired placement
 * @param offset - Offset from trigger
 * @returns Whether the element fits at the given placement
 */
export function fitsInViewport(
  triggerRect: DOMRect,
  floatingWidth: number,
  floatingHeight: number,
  placement: FloatingPlacement,
  offset: number
): boolean {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  switch (placement) {
    case 'top':
      return triggerRect.top - floatingHeight - offset >= 0;
    case 'bottom':
      return triggerRect.bottom + floatingHeight + offset <= viewportHeight;
    case 'left':
      return triggerRect.left - floatingWidth - offset >= 0;
    case 'right':
      return triggerRect.right + floatingWidth + offset <= viewportWidth;
    default:
      return true;
  }
}

/**
 * Gets the opposite placement for flip behavior.
 */
function getOppositePlacement(placement: FloatingPlacement): FloatingPlacement {
  const opposites: Record<FloatingPlacement, FloatingPlacement> = {
    top: 'bottom',
    bottom: 'top',
    left: 'right',
    right: 'left',
  };
  return opposites[placement];
}

/**
 * Calculates position coordinates for a floating element.
 */
function calculatePosition(
  triggerRect: DOMRect,
  floatingWidth: number,
  floatingHeight: number,
  placement: FloatingPlacement,
  offset: number
): { x: number; y: number } {
  let x = 0;
  let y = 0;

  switch (placement) {
    case 'top':
      x = triggerRect.left + triggerRect.width / 2 - floatingWidth / 2;
      y = triggerRect.top - floatingHeight - offset;
      break;
    case 'bottom':
      x = triggerRect.left + triggerRect.width / 2 - floatingWidth / 2;
      y = triggerRect.bottom + offset;
      break;
    case 'left':
      x = triggerRect.left - floatingWidth - offset;
      y = triggerRect.top + triggerRect.height / 2 - floatingHeight / 2;
      break;
    case 'right':
      x = triggerRect.right + offset;
      y = triggerRect.top + triggerRect.height / 2 - floatingHeight / 2;
      break;
  }

  // Clamp to viewport edges with small padding
  const padding = 8;
  x = Math.max(padding, Math.min(x, window.innerWidth - floatingWidth - padding));
  y = Math.max(padding, Math.min(y, window.innerHeight - floatingHeight - padding));

  return { x, y };
}

/**
 * Hook for calculating floating element positions with viewport boundary detection.
 *
 * Features:
 * - Position calculation relative to trigger element
 * - Automatic flip when insufficient viewport space
 * - Configurable offset
 * - Passive scroll/resize listeners (only attached when open)
 * - Throttled resize handling for performance
 * - Proper cleanup on unmount
 *
 * @example
 * ```tsx
 * const { position, floatingRef, updatePosition } = useFloatingPosition({
 *   placement: 'bottom',
 *   offset: 8,
 *   triggerRef,
 *   isOpen: true,
 * });
 * ```
 */
export function useFloatingPosition({
  placement,
  offset = 8,
  triggerRef,
  isOpen,
}: UseFloatingPositionOptions) {
  const [position, setPosition] = useState<FloatingPosition>({
    x: 0,
    y: 0,
    actualPlacement: placement,
  });

  const floatingRef = useRef<HTMLDivElement>(null);
  const resizeTimeoutRef = useRef<number | null>(null);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current || !floatingRef.current) return;

    const triggerRect = triggerRef.current.getBoundingClientRect();
    const floatingRect = floatingRef.current.getBoundingClientRect();
    const floatingWidth = floatingRect.width || 200; // Fallback for unmeasured
    const floatingHeight = floatingRect.height || 100;

    // Check if preferred placement fits
    let actualPlacement = placement;
    if (!fitsInViewport(triggerRect, floatingWidth, floatingHeight, placement, offset)) {
      const opposite = getOppositePlacement(placement);
      if (fitsInViewport(triggerRect, floatingWidth, floatingHeight, opposite, offset)) {
        actualPlacement = opposite;
      }
      // If neither fits, stick with original placement
    }

    const { x, y } = calculatePosition(
      triggerRect,
      floatingWidth,
      floatingHeight,
      actualPlacement,
      offset
    );

    setPosition({ x, y, actualPlacement });
  }, [placement, offset, triggerRef]);

  // Update position when open or dependencies change
  useEffect(() => {
    if (!isOpen) return;

    // Initial position calculation (deferred to allow floating element to mount)
    const initialUpdate = requestAnimationFrame(() => {
      updatePosition();
    });

    return () => cancelAnimationFrame(initialUpdate);
  }, [isOpen, updatePosition]);

  // Attach scroll/resize listeners only when open
  useEffect(() => {
    if (!isOpen) return;

    const handleScroll = () => {
      updatePosition();
    };

    const handleResize = () => {
      // Throttle resize events (100ms)
      if (resizeTimeoutRef.current !== null) {
        return;
      }
      resizeTimeoutRef.current = window.setTimeout(() => {
        resizeTimeoutRef.current = null;
        updatePosition();
      }, 100);
    };

    // Use passive listeners for better scroll performance
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      // Clean up any pending resize timeout
      if (resizeTimeoutRef.current !== null) {
        window.clearTimeout(resizeTimeoutRef.current);
        resizeTimeoutRef.current = null;
      }
    };
  }, [isOpen, updatePosition]);

  return {
    position,
    floatingRef,
    updatePosition,
  };
}
