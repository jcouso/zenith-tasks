// src/lib/utils/focus.ts

/**
 * Focus management utilities for keyboard navigation.
 */

/**
 * Focuses the task list container element.
 * The container should have role="listbox" for accessibility.
 */
export function focusTaskList(): void {
  const list = document.querySelector<HTMLElement>('[role="listbox"]');
  list?.focus();
}

/**
 * Restores focus to the task list after closing a modal or panel.
 * Uses requestAnimationFrame to ensure DOM updates are complete.
 */
export function restoreFocusToList(): void {
  requestAnimationFrame(() => {
    focusTaskList();
  });
}

/**
 * Finds the first focusable element within a container.
 *
 * @param container - The container element to search within
 * @returns The first focusable element, or null if none found
 */
export function findFirstFocusable(container: HTMLElement): HTMLElement | null {
  const focusableSelector = [
    'button:not([disabled])',
    'a[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');

  return container.querySelector<HTMLElement>(focusableSelector);
}

/**
 * Finds all focusable elements within a container.
 *
 * @param container - The container element to search within
 * @returns Array of focusable elements
 */
export function findAllFocusable(container: HTMLElement): HTMLElement[] {
  const focusableSelector = [
    'button:not([disabled])',
    'a[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');

  return Array.from(container.querySelectorAll<HTMLElement>(focusableSelector));
}

/**
 * Gets the currently focused element.
 *
 * @returns The currently focused element, or null if none
 */
export function getActiveElement(): Element | null {
  return document.activeElement;
}

/**
 * Checks if an element is currently focused.
 *
 * @param element - The element to check
 * @returns true if the element is focused
 */
export function isFocused(element: HTMLElement): boolean {
  return document.activeElement === element;
}
