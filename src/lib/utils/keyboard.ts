// src/lib/utils/keyboard.ts

import type { ActiveOverlay } from '@/types/keyboard';

/**
 * Input element selector for detecting when shortcuts should be suppressed.
 * Includes standard form elements and ARIA text input roles.
 */
const INPUT_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [role="textbox"], [role="combobox"], [role="searchbox"], [role="spinbutton"]';

/**
 * Checks if the event target is an input element where keyboard shortcuts should be ignored.
 * Uses composedPath() for shadow DOM support and checks isComposing for IME input.
 *
 * @param e - The keyboard event to check
 * @returns true if the event originates from an input element
 */
export function isInputElement(e: KeyboardEvent): boolean {
  // Get the actual target, using composedPath for shadow DOM support
  const target = e.composedPath()[0] ?? e.target;

  if (!(target instanceof Element)) {
    return false;
  }

  // Check if we're in IME composition mode (typing CJK characters, etc.)
  if (e.isComposing) {
    return true;
  }

  // Check if the target is an input element or has an input role
  return target.matches(INPUT_SELECTOR);
}

/**
 * Checks if a modifier key (Ctrl or Meta/Cmd) is pressed.
 * Used for detecting keyboard shortcuts like Ctrl+K or Cmd+K.
 *
 * @param e - The keyboard event to check
 * @returns true if Ctrl or Meta key is pressed
 */
export function isModifierKeyPressed(e: KeyboardEvent): boolean {
  return e.ctrlKey || e.metaKey;
}

/**
 * Checks if an aria-modal dialog is currently open in the DOM.
 *
 * @returns true if a modal dialog is detected
 */
export function isModalOpen(): boolean {
  return !!document.querySelector('[aria-modal="true"], dialog[open]');
}

/**
 * Determines if a keyboard event should be ignored for shortcut handling.
 * Events are ignored when:
 * - The target is an input element
 * - The active overlay is 'modal'
 * - An aria-modal dialog is open in the DOM
 *
 * @param e - The keyboard event to check
 * @param activeOverlay - The currently active overlay from UI state
 * @returns true if the event should be ignored
 */
export function shouldIgnoreKeyEvent(e: KeyboardEvent, activeOverlay: ActiveOverlay): boolean {
  // Always ignore events from input elements
  if (isInputElement(e)) {
    return true;
  }

  // Ignore when modal overlay is active
  if (activeOverlay === 'modal') {
    return true;
  }

  // Ignore when aria-modal is present in DOM
  if (isModalOpen()) {
    return true;
  }

  return false;
}

/**
 * Shortcut scope types for scoped shortcut handling.
 * - 'taskList': Shortcuts that operate on the task list (e.g., d, 1-4, t, s, i)
 * - 'modal': Shortcuts that operate within modal dialogs
 * - 'global': Shortcuts that work everywhere (e.g., Cmd+K)
 */
export type ShortcutScope = 'taskList' | 'modal' | 'global';

/**
 * Determines if a keyboard shortcut should be suppressed based on context and scope.
 * Used by task action shortcuts to avoid firing during inappropriate contexts.
 *
 * Shortcuts are suppressed when:
 * - An input element is focused (input, textarea, contenteditable, etc.)
 * - A modal is open and the scope is not 'modal'
 * - The data-modal-open attribute is set on body and scope is not 'modal'
 *
 * @param e - The keyboard event to check
 * @param scope - Optional scope to filter shortcuts (default: 'global')
 * @returns true if the shortcut should be suppressed
 */
export function shouldSuppressShortcut(e: KeyboardEvent, scope: ShortcutScope = 'global'): boolean {
  // Always suppress for input elements
  if (isInputElement(e)) {
    return true;
  }

  // Check if modal is open via aria-modal or data attribute
  const modalOpen = isModalOpen() || document.body.hasAttribute('data-modal-open');

  // If modal is open, only allow modal-scoped shortcuts
  if (modalOpen && scope !== 'modal') {
    return true;
  }

  return false;
}

/**
 * Keys that inherently require Shift to type, so we don't add Shift to the combo.
 * For example, '?' is typed with Shift+/ but we want to match on '?' not 'Shift+?'
 */
const SHIFTED_KEYS = new Set([
  '?',
  '!',
  '@',
  '#',
  '$',
  '%',
  '^',
  '&',
  '*',
  '(',
  ')',
  '_',
  '+',
  '{',
  '}',
  '|',
  ':',
  '"',
  '<',
  '>',
  '~',
]);

/**
 * Normalizes a keyboard event into a key combination string.
 * Format: [Ctrl+][Meta+][Alt+][Shift+]<key>
 *
 * Examples:
 * - 'j' (plain j key)
 * - 'Ctrl+k' (Ctrl+K on any platform)
 * - 'Meta+k' (Cmd+K on Mac)
 * - 'Shift+Enter' (Shift+Enter)
 * - '?' (question mark, even though Shift is held)
 *
 * Note: Key is normalized to lowercase for letter keys to ensure consistent matching.
 * For keys that inherently require Shift (like '?'), Shift is not added to the combo.
 *
 * @param e - The keyboard event to normalize
 * @returns A normalized key combination string
 */
export function getKeyCombo(e: KeyboardEvent): string {
  const parts: string[] = [];

  if (e.ctrlKey) parts.push('Ctrl');
  if (e.metaKey) parts.push('Meta');
  if (e.altKey) parts.push('Alt');

  // Only add Shift if the key doesn't inherently require Shift to type
  // For example, '?' requires Shift+/ but we want to match on '?' not 'Shift+?'
  if (e.shiftKey && !SHIFTED_KEYS.has(e.key)) {
    parts.push('Shift');
  }

  // Normalize single letter keys to lowercase for consistent matching
  // Keep special keys (Enter, Escape, etc.) as-is
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  parts.push(key);

  return parts.join('+');
}

/**
 * Parses a key combo string into its modifier and key components.
 * Useful for displaying shortcuts in UI or for comparison.
 *
 * @param combo - A key combination string (e.g., 'Ctrl+k')
 * @returns Object with modifiers array and key string
 */
export function parseKeyCombo(combo: string): {
  modifiers: ('Ctrl' | 'Meta' | 'Alt' | 'Shift')[];
  key: string;
} {
  const parts = combo.split('+');
  const key = parts.pop() ?? '';
  const modifiers = parts as ('Ctrl' | 'Meta' | 'Alt' | 'Shift')[];
  return { modifiers, key };
}

/**
 * Checks if a key combo matches a KeyboardEvent.
 * Handles platform-agnostic matching for Ctrl/Meta (e.g., 'CmdOrCtrl+k' matches both).
 *
 * @param combo - The key combination string to match
 * @param e - The keyboard event to check against
 * @returns true if the event matches the combo
 */
export function matchesKeyCombo(combo: string, e: KeyboardEvent): boolean {
  const eventCombo = getKeyCombo(e);

  // Direct match
  if (eventCombo === combo) {
    return true;
  }

  // Handle CmdOrCtrl pattern - matches either Ctrl or Meta with the same key
  if (combo.startsWith('CmdOrCtrl+')) {
    const keyPart = combo.slice('CmdOrCtrl+'.length);
    return eventCombo === `Ctrl+${keyPart}` || eventCombo === `Meta+${keyPart}`;
  }

  return false;
}
