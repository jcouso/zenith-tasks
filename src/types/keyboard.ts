// src/types/keyboard.ts

/**
 * Keyboard scope defines the context in which shortcuts are active.
 * Higher priority scopes take precedence over lower ones.
 */
export type KeyboardScope = 'global' | 'list' | 'detail' | 'palette' | 'modal';

/**
 * Scope priority mapping - higher values take precedence.
 * When multiple shortcuts match the same key, the one with highest priority scope executes.
 */
export const SCOPE_PRIORITY: Record<KeyboardScope, number> = {
  modal: 100,
  palette: 80,
  detail: 60,
  list: 40,
  global: 0,
};

/**
 * Definition of a keyboard shortcut.
 */
export interface ShortcutDefinition {
  /** Unique identifier for the shortcut (for registration/unregistration) */
  id: string;
  /** Key combination string (e.g., 'j', 'Enter', 'Escape', 'Ctrl+k', 'Meta+k') */
  key: string;
  /** Handler function called when the shortcut is triggered */
  handler: (e: KeyboardEvent) => void;
  /** Scope determines priority when multiple shortcuts match */
  scope: KeyboardScope;
  /** Dynamic enable check - return false to disable the shortcut */
  enabled?: () => boolean;
  /** Human-readable description for help displays */
  description?: string;
}

/**
 * Common key constants for consistent usage across the application.
 */
export const Keys = {
  ESCAPE: 'Escape',
  ENTER: 'Enter',
  TAB: 'Tab',
  SPACE: ' ',
  ARROW_UP: 'ArrowUp',
  ARROW_DOWN: 'ArrowDown',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  BACKSPACE: 'Backspace',
  DELETE: 'Delete',
  // Vim-style navigation
  J: 'j',
  K: 'k',
  // Quick actions
  N: 'n',
  E: 'e',
  D: 'd',
  T: 't',
  S: 's',
  I: 'i',
  // Priority keys
  ONE: '1',
  TWO: '2',
  THREE: '3',
  FOUR: '4',
  // Search and help
  SLASH: '/',
  QUESTION: '?',
} as const;

/**
 * Active overlay type for tracking what overlay is currently open.
 * Used to suppress keyboard shortcuts when overlays are active.
 */
export type ActiveOverlay = 'modal' | 'palette' | 'detail' | null;
