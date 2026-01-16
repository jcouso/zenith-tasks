// src/lib/commands/settingsCommands.ts

import { commandRegistry } from './commandRegistry';
import { useUIStore } from '@/stores/uiStore';

/**
 * Register all settings-related commands.
 */
export function registerSettingsCommands(): void {
  // Toggle Dark Mode
  commandRegistry.register({
    id: 'settings:toggle-dark-mode',
    label: 'Toggle Dark Mode',
    description: 'Switch between light and dark themes',
    keywords: ['theme', 'light', 'night', 'appearance'],
    category: 'settings',
    execute: () => {
      useUIStore.getState().toggleTheme();
    },
  });

  // Toggle Sidebar
  commandRegistry.register({
    id: 'settings:toggle-sidebar',
    label: 'Toggle Sidebar',
    description: 'Show or hide the sidebar',
    keywords: ['navigation', 'panel', 'menu'],
    category: 'settings',
    execute: () => {
      useUIStore.getState().toggleSidebar();
    },
  });

  // Show Keyboard Shortcuts
  commandRegistry.register({
    id: 'settings:show-shortcuts',
    label: 'Show Keyboard Shortcuts',
    description: 'View all available keyboard shortcuts',
    keywords: ['help', 'keys', 'hotkeys', 'bindings'],
    category: 'settings',
    shortcut: '?',
    execute: () => {
      // Close command palette first, then open shortcuts modal
      useUIStore.getState().closeCommandPalette();
      // Small delay to allow command palette to close
      setTimeout(() => {
        useUIStore.getState().openShortcutsModal();
      }, 100);
    },
  });
}

/**
 * Unregister all settings commands.
 */
export function unregisterSettingsCommands(): void {
  commandRegistry.unregister('settings:toggle-dark-mode');
  commandRegistry.unregister('settings:toggle-sidebar');
  commandRegistry.unregister('settings:show-shortcuts');
}
