import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '../../lib/cn';
import { useFloatingPosition, type FloatingPlacement } from '../../hooks/useFloatingPosition';
import { FloatingPortal } from './FloatingPortal';

export interface TooltipProps {
  /** Content to display in the tooltip */
  content: ReactNode;
  /** Preferred placement of the tooltip */
  placement?: FloatingPlacement;
  /** Delay in milliseconds before showing the tooltip */
  delay?: number;
  /** Whether the tooltip is disabled */
  disabled?: boolean;
  /** The trigger element (must be a single React element) */
  children: ReactElement;
  /** Additional class name for the tooltip */
  className?: string;
}

/**
 * Tooltip component for displaying contextual information on hover or focus.
 *
 * Features:
 * - Portal rendering to avoid overflow issues
 * - Automatic positioning with flip behavior
 * - Configurable delay
 * - Keyboard accessibility (shows on focus)
 * - Proper timer cleanup to prevent stale tooltips
 * - Animation with reduced motion support
 *
 * Note: On touch devices, tooltips show via focus (keyboard navigation).
 * Long-press behavior can be added in a future iteration.
 *
 * @example
 * ```tsx
 * <Tooltip content="More information">
 *   <Button>Hover me</Button>
 * </Tooltip>
 * ```
 */
export function Tooltip({
  content,
  placement = 'top',
  delay = 300,
  disabled = false,
  children,
  className,
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const triggerRef = useRef<HTMLElement>(null);
  const timeoutRef = useRef<number | null>(null);
  const tooltipId = useId();

  const { position, floatingRef } = useFloatingPosition({
    placement,
    offset: 8,
    triggerRef,
    isOpen: isVisible,
  });

  // Clear any pending delay timer
  const clearDelayTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => clearDelayTimer();
  }, [clearDelayTimer]);

  const handleMouseEnter = useCallback(() => {
    if (disabled) return;
    clearDelayTimer();
    timeoutRef.current = window.setTimeout(() => {
      setIsVisible(true);
    }, delay);
  }, [disabled, delay, clearDelayTimer]);

  const handleMouseLeave = useCallback(() => {
    clearDelayTimer();
    setIsVisible(false);
  }, [clearDelayTimer]);

  const handleFocus = useCallback(() => {
    if (disabled) return;
    // Show immediately on focus for keyboard users
    setIsVisible(true);
  }, [disabled]);

  const handleBlur = useCallback(() => {
    clearDelayTimer();
    setIsVisible(false);
  }, [clearDelayTimer]);

  // Callback ref to set the trigger element
  const setTriggerRef = useCallback((node: HTMLElement | null) => {
    triggerRef.current = node;
  }, []);

  // Validate that children is a valid React element
  if (!isValidElement(children)) {
    console.warn('Tooltip: children must be a valid React element');
    return <>{children}</>;
  }

  // Get original handlers from children props
  const childProps = children.props as Record<string, unknown>;
  const originalMouseEnter = childProps.onMouseEnter as ((e: React.MouseEvent) => void) | undefined;
  const originalMouseLeave = childProps.onMouseLeave as ((e: React.MouseEvent) => void) | undefined;
  const originalFocus = childProps.onFocus as ((e: React.FocusEvent) => void) | undefined;
  const originalBlur = childProps.onBlur as ((e: React.FocusEvent) => void) | undefined;

  // Build props for cloned element
  const cloneProps: {
    ref: (node: HTMLElement | null) => void;
    onMouseEnter: (e: React.MouseEvent) => void;
    onMouseLeave: (e: React.MouseEvent) => void;
    onFocus: (e: React.FocusEvent) => void;
    onBlur: (e: React.FocusEvent) => void;
    'aria-describedby'?: string;
  } = {
    ref: setTriggerRef,
    onMouseEnter: (e: React.MouseEvent) => {
      handleMouseEnter();
      originalMouseEnter?.(e);
    },
    onMouseLeave: (e: React.MouseEvent) => {
      handleMouseLeave();
      originalMouseLeave?.(e);
    },
    onFocus: (e: React.FocusEvent) => {
      handleFocus();
      originalFocus?.(e);
    },
    onBlur: (e: React.FocusEvent) => {
      handleBlur();
      originalBlur?.(e);
    },
  };

  // Only add aria-describedby when tooltip is visible (exactOptionalPropertyTypes compatibility)
  if (isVisible) {
    cloneProps['aria-describedby'] = tooltipId;
  }

  // Clone the trigger element to add event handlers and ref
  // Note: We're passing a callback ref function, not accessing a ref value during render
  // eslint-disable-next-line react-hooks/refs
  const trigger = cloneElement(children, cloneProps);

  // Arrow indicator rotation based on actual placement
  const arrowRotation: Record<FloatingPlacement, string> = {
    top: 'rotate-180',
    bottom: 'rotate-0',
    left: 'rotate-90',
    right: '-rotate-90',
  };

  // Arrow position based on actual placement
  const arrowPosition: Record<FloatingPlacement, string> = {
    top: 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2',
    bottom: 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2',
    left: 'right-0 top-1/2 -translate-y-1/2 translate-x-1/2',
    right: 'left-0 top-1/2 -translate-y-1/2 -translate-x-1/2',
  };

  return (
    <>
      {trigger}
      {isVisible && (
        <FloatingPortal zIndex="tooltip">
          <div
            ref={floatingRef}
            id={tooltipId}
            role="tooltip"
            className={cn(
              'fixed pointer-events-none',
              'max-w-[280px] px-3 py-2',
              'bg-slate-900 text-white text-sm rounded-md shadow-lg',
              'dark:bg-slate-700',
              // Animation
              'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95',
              'motion-safe:duration-150',
              // Reduced motion
              'motion-reduce:opacity-100',
              className
            )}
            style={{
              left: position.x,
              top: position.y,
            }}
          >
            {content}
            {/* Arrow indicator */}
            <span
              className={cn(
                'absolute w-2 h-2 bg-slate-900 dark:bg-slate-700',
                'transform rotate-45',
                arrowPosition[position.actualPlacement],
                arrowRotation[position.actualPlacement]
              )}
              aria-hidden="true"
            />
          </div>
        </FloatingPortal>
      )}
    </>
  );
}

Tooltip.displayName = 'Tooltip';
