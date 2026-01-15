import { useEffect, useRef, useCallback, type RefObject } from 'react';

/** Selector for all focusable elements */
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(', ');

export interface UseFocusTrapOptions {
  /** Whether the focus trap is active */
  isActive: boolean;
  /** Ref to element that should receive initial focus */
  initialFocusRef?: RefObject<HTMLElement | null> | undefined;
  /** Ref to element that should receive focus when trap is deactivated */
  finalFocusRef?: RefObject<HTMLElement | null> | undefined;
}

/**
 * Checks if an element is visible and focusable.
 */
function isElementVisible(el: HTMLElement): boolean {
  // Check computed style
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') {
    return false;
  }

  // Check for hidden attribute
  if (el.hasAttribute('hidden')) {
    return false;
  }

  // offsetParent is null for hidden elements, but also for fixed/absolute positioned elements
  // and for elements that are not in the DOM. In jsdom, offsetParent is always null, so we
  // need to be lenient and only use it when it's available.
  if (typeof el.offsetParent !== 'undefined' && el.offsetParent === null) {
    // Additional check - if element has dimensions, it's likely visible
    // This helps with jsdom where offsetParent is always null
    if (el.offsetWidth === 0 && el.offsetHeight === 0) {
      // Check if element or ancestors have display:none by walking up
      let current: HTMLElement | null = el;
      while (current) {
        const currentStyle = window.getComputedStyle(current);
        if (currentStyle.display === 'none') {
          return false;
        }
        current = current.parentElement;
      }
    }
  }

  return true;
}

/**
 * Gets all focusable elements within a container.
 */
function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const elements = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
  return Array.from(elements).filter(isElementVisible);
}

/**
 * Hook for trapping focus within a container element.
 * Supports dynamic content via MutationObserver.
 *
 * Features:
 * - Traps Tab/Shift+Tab within container
 * - Stores previously focused element for restoration
 * - Supports initialFocusRef for custom initial focus
 * - Supports finalFocusRef for custom focus restoration
 * - MutationObserver for dynamic content changes
 * - Handles edge cases: empty container, single element
 *
 * @param containerRef - Ref to the container element to trap focus within
 * @param options - Configuration options
 *
 * @example
 * ```tsx
 * function Modal({ isOpen }) {
 *   const containerRef = useRef<HTMLDivElement>(null);
 *   useFocusTrap(containerRef, { isActive: isOpen });
 *   return <div ref={containerRef}>...</div>;
 * }
 * ```
 */
export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  options: UseFocusTrapOptions
): void {
  const { isActive, initialFocusRef, finalFocusRef } = options;

  // Store the element that was focused before trap activation
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  // Store focusable elements cache
  const focusableElementsRef = useRef<HTMLElement[]>([]);

  // Update focusable elements cache
  const updateFocusableElements = useCallback(() => {
    const container = containerRef.current;
    if (container !== null) {
      focusableElementsRef.current = getFocusableElements(container);
    }
  }, [containerRef]);

  // Handle keydown for Tab trapping
  useEffect(() => {
    const container = containerRef.current;
    if (!isActive || container === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;

      // Update focusable elements in case DOM changed
      updateFocusableElements();
      const focusableElements = focusableElementsRef.current;

      // No focusable elements - prevent tab from leaving
      if (focusableElements.length === 0) {
        event.preventDefault();
        // Focus the container itself as a fallback
        container.focus();
        return;
      }

      // We've already checked focusableElements.length > 0 above
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement as HTMLElement;

      // Safety check - should never happen after length > 0 check
      if (firstElement === undefined || lastElement === undefined) {
        return;
      }

      // Single focusable element - just keep focus on it
      if (focusableElements.length === 1) {
        event.preventDefault();
        firstElement.focus();
        return;
      }

      if (event.shiftKey) {
        // Shift+Tab: wrap from first to last
        if (activeElement === firstElement || !focusableElements.includes(activeElement)) {
          event.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab: wrap from last to first
        if (activeElement === lastElement || !focusableElements.includes(activeElement)) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    container.addEventListener('keydown', handleKeyDown);

    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActive, containerRef, updateFocusableElements]);

  // Set up MutationObserver for dynamic content
  useEffect(() => {
    const container = containerRef.current;
    if (!isActive || container === null) return;

    const observer = new MutationObserver(() => {
      updateFocusableElements();
    });

    observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'tabindex', 'hidden', 'style'],
    });

    return () => {
      observer.disconnect();
    };
  }, [isActive, containerRef, updateFocusableElements]);

  // Handle initial focus and focus restoration
  useEffect(() => {
    if (!isActive) {
      // Deactivating - restore focus
      const targetElement = finalFocusRef?.current ?? previouslyFocusedRef.current;
      if (targetElement && typeof targetElement.focus === 'function') {
        // Use requestAnimationFrame to ensure DOM is ready
        requestAnimationFrame(() => {
          targetElement.focus();
        });
      }
      previouslyFocusedRef.current = null;
      return;
    }

    // Activating - store current focus and set initial focus
    previouslyFocusedRef.current = document.activeElement as HTMLElement;

    // Small delay to ensure the container is rendered
    const timeoutId = setTimeout(() => {
      const container = containerRef.current;
      if (container === null) return;

      updateFocusableElements();

      // Determine what to focus
      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
      } else {
        const firstFocusable = focusableElementsRef.current[0];
        if (firstFocusable !== undefined) {
          firstFocusable.focus();
        } else {
          // No focusable elements - focus container (must have tabindex for this to work)
          container.setAttribute('tabindex', '-1');
          container.focus();
        }
      }
    }, 0);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [isActive, containerRef, initialFocusRef, finalFocusRef, updateFocusableElements]);
}
