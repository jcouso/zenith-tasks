// src/lib/commands/generalCommands.ts

import { commandRegistry } from './commandRegistry';
import { useUIStore } from '@/stores/uiStore';
import { useViewStore } from '@/stores/viewStore';

/**
 * Register all general-purpose commands.
 */
export function registerGeneralCommands(): void {
  // Create New Task
  commandRegistry.register({
    id: 'general:new-task',
    label: 'Create New Task',
    description: 'Focus the new task input',
    keywords: ['add', 'todo', 'item'],
    category: 'general',
    shortcut: 'N',
    isAvailable: () => {
      const focusRefs = useUIStore.getState().focusRefs;
      return focusRefs.newTaskInput !== null;
    },
    execute: () => {
      const focusRefs = useUIStore.getState().focusRefs;
      focusRefs.newTaskInput?.focus();
    },
  });

  // Focus Search
  commandRegistry.register({
    id: 'general:focus-search',
    label: 'Focus Search',
    description: 'Focus the search input',
    keywords: ['find', 'filter', 'query'],
    category: 'general',
    shortcut: '/',
    isAvailable: () => {
      const focusRefs = useUIStore.getState().focusRefs;
      return focusRefs.searchInput !== null;
    },
    execute: () => {
      const focusRefs = useUIStore.getState().focusRefs;
      focusRefs.searchInput?.focus();
    },
  });

  // Clear Search
  commandRegistry.register({
    id: 'general:clear-search',
    label: 'Clear Search',
    description: 'Clear the current search query',
    keywords: ['reset', 'filter'],
    category: 'general',
    isAvailable: () => {
      const searchQuery = useViewStore.getState().searchQuery;
      return searchQuery.length > 0;
    },
    execute: () => {
      useViewStore.getState().setSearchQueryImmediate('');
    },
  });

  // Clear All Filters
  commandRegistry.register({
    id: 'general:clear-filters',
    label: 'Clear All Filters',
    description: 'Reset all search and filter options',
    keywords: ['reset', 'clean'],
    category: 'general',
    execute: () => {
      useViewStore.getState().clearAllFilters();
    },
  });

  // Close Panel / Clear Selection
  commandRegistry.register({
    id: 'general:close-panel',
    label: 'Close Panel',
    description: 'Close detail panel and clear selection',
    keywords: ['escape', 'dismiss'],
    category: 'general',
    shortcut: 'Esc',
    execute: () => {
      useUIStore.getState().clearSelection();
    },
  });
}

/**
 * Unregister all general commands.
 */
export function unregisterGeneralCommands(): void {
  commandRegistry.unregister('general:new-task');
  commandRegistry.unregister('general:focus-search');
  commandRegistry.unregister('general:clear-search');
  commandRegistry.unregister('general:clear-filters');
  commandRegistry.unregister('general:close-panel');
}
