// src/types/command.ts

/**
 * Context available to command execution and availability checks.
 * Provides information about the current application state.
 */
export interface CommandContext {
  /** ID of the currently selected task, if any */
  selectedTaskId?: string | undefined;
  /** Name of the current view */
  currentView?: string | undefined;
}

/**
 * Categories for organizing commands in the palette.
 */
export type CommandCategory = 'view' | 'task' | 'settings' | 'general';

/**
 * Human-readable labels for command categories.
 */
export const COMMAND_CATEGORY_LABELS: Record<CommandCategory, string> = {
  view: 'Views',
  task: 'Tasks',
  settings: 'Settings',
  general: 'General',
};

/**
 * Order in which categories should be displayed.
 */
export const COMMAND_CATEGORY_ORDER: CommandCategory[] = ['general', 'view', 'task', 'settings'];

/**
 * Definition of a command that can be executed via the command palette.
 */
export interface Command {
  /** Unique identifier for the command */
  id: string;
  /** Human-readable label displayed in the palette */
  label: string;
  /** Optional description providing more detail */
  description?: string;
  /** Additional search terms for fuzzy matching */
  keywords?: string[];
  /** Category for grouping commands */
  category: CommandCategory;
  /** Keyboard shortcut display string (e.g., "Cmd+K", "?") */
  shortcut?: string;
  /** Execute the command. May be async. */
  execute: (ctx: CommandContext) => void | Promise<void>;
  /** Check if command is available given current context. Defaults to true. */
  isAvailable?: (ctx: CommandContext) => boolean;
}

/**
 * Serializable entry for recent commands storage.
 * Only stores command ID and timestamp for persistence.
 */
export interface RecentCommandEntry {
  /** Command ID */
  id: string;
  /** Timestamp when command was last executed */
  timestamp: number;
}
