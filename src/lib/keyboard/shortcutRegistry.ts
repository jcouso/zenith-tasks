// src/lib/keyboard/shortcutRegistry.ts

/**
 * Represents a single key combination (chord).
 * For example: ['Cmd', 'K'] means Cmd+K, ['j'] means just the j key.
 */
export interface KeyCombo {
  /** Keys that make up this chord, pressed together (e.g., ['Cmd', 'K'] or ['j']) */
  keys: string[];
  /** Platform-specific display override (e.g., ['Ctrl', 'K'] on Windows) */
  displayKeys?: string[];
}

/**
 * Categories for organizing shortcuts in the help modal.
 */
export type ShortcutCategory = 'navigation' | 'actions' | 'views' | 'search-commands';

/**
 * Definition of a keyboard shortcut for display purposes.
 */
export interface ShortcutDefinition {
  /** Unique identifier for the shortcut */
  id: string;
  /** Array of key combinations (alternatives - user can press any of these) */
  combos: KeyCombo[];
  /** Human-readable description of what the shortcut does */
  description: string;
  /** Category for grouping in the help modal */
  category: ShortcutCategory;
  /** Optional range display (e.g., '1-4' for priority shortcuts) */
  range?: string;
}

/**
 * Human-readable labels for each category.
 */
export const CATEGORY_LABELS: Record<ShortcutCategory, string> = {
  navigation: 'Navigation',
  actions: 'Actions',
  views: 'Views',
  'search-commands': 'Search & Commands',
};

/**
 * Order in which categories should be displayed.
 */
export const CATEGORY_ORDER: ShortcutCategory[] = [
  'navigation',
  'actions',
  'views',
  'search-commands',
];

/**
 * Registry of all keyboard shortcuts in the application.
 * This is the single source of truth for both handlers and display.
 */
export const SHORTCUT_REGISTRY: ShortcutDefinition[] = [
  // Navigation shortcuts
  {
    id: 'nav-down',
    combos: [{ keys: ['j'] }, { keys: ['ArrowDown'] }],
    description: 'Move selection down',
    category: 'navigation',
  },
  {
    id: 'nav-up',
    combos: [{ keys: ['k'] }, { keys: ['ArrowUp'] }],
    description: 'Move selection up',
    category: 'navigation',
  },
  {
    id: 'open-detail',
    combos: [{ keys: ['Enter'] }],
    description: 'Open task detail panel',
    category: 'navigation',
  },
  {
    id: 'close-escape',
    combos: [{ keys: ['Escape'] }],
    description: 'Close panel / clear selection',
    category: 'navigation',
  },

  // Action shortcuts
  {
    id: 'new-task',
    combos: [{ keys: ['n'] }],
    description: 'Create new task',
    category: 'actions',
  },
  {
    id: 'edit-task',
    combos: [{ keys: ['e'] }],
    description: 'Edit selected task',
    category: 'actions',
  },
  {
    id: 'toggle-done',
    combos: [{ keys: ['d'] }],
    description: 'Toggle task completion',
    category: 'actions',
  },
  {
    id: 'delete-task',
    combos: [{ keys: ['Delete'] }, { keys: ['Backspace'] }],
    description: 'Delete selected task',
    category: 'actions',
  },
  {
    id: 'set-priority',
    combos: [{ keys: ['1'] }, { keys: ['2'] }, { keys: ['3'] }, { keys: ['4'] }],
    description: 'Set priority P1-P4',
    category: 'actions',
    range: '1-4',
  },

  // View shortcuts
  {
    id: 'move-today',
    combos: [{ keys: ['t'] }],
    description: 'Move to Today',
    category: 'views',
  },
  {
    id: 'move-someday',
    combos: [{ keys: ['s'] }],
    description: 'Move to Someday',
    category: 'views',
  },
  {
    id: 'move-inbox',
    combos: [{ keys: ['i'] }],
    description: 'Move to Inbox',
    category: 'views',
  },

  // Search & Commands shortcuts
  {
    id: 'focus-search',
    combos: [{ keys: ['/'] }],
    description: 'Focus search',
    category: 'search-commands',
  },
  {
    id: 'show-shortcuts',
    combos: [{ keys: ['?'] }],
    description: 'Show keyboard shortcuts',
    category: 'search-commands',
  },
  {
    id: 'command-palette',
    combos: [
      { keys: ['Cmd', 'K'], displayKeys: ['Cmd', 'K'] },
      { keys: ['Ctrl', 'K'], displayKeys: ['Ctrl', 'K'] },
    ],
    description: 'Open command palette',
    category: 'search-commands',
  },
];

/**
 * Get shortcuts filtered by category.
 */
export function getShortcutsByCategory(category: ShortcutCategory): ShortcutDefinition[] {
  return SHORTCUT_REGISTRY.filter((s) => s.category === category);
}

/**
 * Get all categories that have at least one shortcut.
 */
export function getCategoriesWithShortcuts(): ShortcutCategory[] {
  const categoriesWithShortcuts = new Set<ShortcutCategory>();
  SHORTCUT_REGISTRY.forEach((s) => categoriesWithShortcuts.add(s.category));
  return CATEGORY_ORDER.filter((cat) => categoriesWithShortcuts.has(cat));
}

/**
 * Detect the current platform for display purposes.
 * Returns 'mac' for macOS, 'other' for Windows/Linux.
 * Uses userAgentData when available, falls back to userAgent.
 */
export function detectPlatform(): 'mac' | 'other' {
  if (typeof navigator === 'undefined') return 'other';

  // Try modern userAgentData API first
  const userAgentData = (navigator as Navigator & { userAgentData?: { platform?: string } })
    .userAgentData;
  if (userAgentData?.platform) {
    return /macOS|iOS/i.test(userAgentData.platform) ? 'mac' : 'other';
  }

  // Fall back to userAgent string
  if (navigator.userAgent) {
    return /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'mac' : 'other';
  }

  return 'other';
}

/**
 * Format a key for display, handling platform-specific modifiers.
 */
export function formatKeyForDisplay(
  key: string,
  platform: 'mac' | 'other' = detectPlatform()
): string {
  // Platform-specific modifier mappings
  const modifierMap: Record<string, Record<'mac' | 'other', string>> = {
    Cmd: { mac: '\u2318', other: 'Ctrl' },
    Meta: { mac: '\u2318', other: 'Win' },
    Ctrl: { mac: '\u2303', other: 'Ctrl' },
    Alt: { mac: '\u2325', other: 'Alt' },
    Shift: { mac: '\u21E7', other: 'Shift' },
    Enter: { mac: '\u21A9', other: 'Enter' },
    Escape: { mac: 'Esc', other: 'Esc' },
    ArrowUp: { mac: '\u2191', other: '\u2191' },
    ArrowDown: { mac: '\u2193', other: '\u2193' },
    ArrowLeft: { mac: '\u2190', other: '\u2190' },
    ArrowRight: { mac: '\u2192', other: '\u2192' },
    Backspace: { mac: '\u232B', other: 'Backspace' },
    Delete: { mac: '\u2326', other: 'Del' },
    Tab: { mac: '\u21E5', other: 'Tab' },
    Space: { mac: 'Space', other: 'Space' },
  };

  const mapped = modifierMap[key];
  if (mapped) {
    return mapped[platform];
  }

  // Return single character keys uppercase for display
  if (key.length === 1) {
    return key.toUpperCase();
  }

  return key;
}

/**
 * Get the appropriate combo to display based on platform.
 * For Cmd/Ctrl combos, shows Cmd on Mac and Ctrl on other platforms.
 */
export function getDisplayCombo(
  combo: KeyCombo,
  platform: 'mac' | 'other' = detectPlatform()
): string[] {
  // If there's a platform-specific display override, use it on the appropriate platform
  if (combo.displayKeys && platform === 'other') {
    // Check if this is a Cmd combo that should show Ctrl on non-Mac
    if (combo.keys.includes('Cmd')) {
      return combo.keys.map((k) => (k === 'Cmd' ? 'Ctrl' : k));
    }
  }
  return combo.keys;
}
