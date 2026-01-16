// src/lib/commands/index.ts

import { registerViewCommands, unregisterViewCommands } from './viewCommands';
import { registerSettingsCommands, unregisterSettingsCommands } from './settingsCommands';
import { registerGeneralCommands, unregisterGeneralCommands } from './generalCommands';

export { commandRegistry } from './commandRegistry';
export {
  getRecentCommandIds,
  addRecentCommandId,
  clearRecentCommands,
  MAX_RECENT,
} from './recentCommands';

/**
 * Register all application commands.
 * Call this once during app initialization.
 */
export function registerAllCommands(): void {
  registerViewCommands();
  registerSettingsCommands();
  registerGeneralCommands();
}

/**
 * Unregister all application commands.
 * Useful for testing cleanup.
 */
export function unregisterAllCommands(): void {
  unregisterViewCommands();
  unregisterSettingsCommands();
  unregisterGeneralCommands();
}

// Re-export individual register functions for fine-grained control
export { registerViewCommands, unregisterViewCommands } from './viewCommands';
export { registerSettingsCommands, unregisterSettingsCommands } from './settingsCommands';
export { registerGeneralCommands, unregisterGeneralCommands } from './generalCommands';
