// src/lib/commands/viewCommands.ts

import { commandRegistry } from './commandRegistry';
import { useViewStore } from '@/stores/viewStore';
import type { ViewType } from '@/stores/types';

/**
 * View definitions for command registration.
 */
const VIEW_COMMANDS: {
  view: ViewType;
  label: string;
  keywords?: string[];
}[] = [
  { view: 'inbox', label: 'Go to Inbox', keywords: ['home', 'unsorted'] },
  { view: 'today', label: 'Go to Today', keywords: ['due', 'current'] },
  { view: 'upcoming', label: 'Go to Upcoming', keywords: ['week', 'scheduled', 'future'] },
  { view: 'someday', label: 'Go to Someday', keywords: ['later', 'maybe', 'backlog'] },
  { view: 'projects', label: 'Go to Projects', keywords: ['groups', 'organize'] },
  { view: 'tags', label: 'Go to Tags', keywords: ['labels', 'categories'] },
  { view: 'completed', label: 'Go to Completed', keywords: ['done', 'finished', 'archive'] },
  { view: 'all', label: 'Go to All Tasks', keywords: ['everything', 'list'] },
];

/**
 * Register all view-switching commands.
 */
export function registerViewCommands(): void {
  for (const { view, label, keywords } of VIEW_COMMANDS) {
    commandRegistry.register({
      id: `view:${view}`,
      label,
      ...(keywords ? { keywords } : {}),
      category: 'view',
      execute: () => {
        useViewStore.getState().setView(view);
      },
    });
  }
}

/**
 * Unregister all view commands.
 */
export function unregisterViewCommands(): void {
  for (const { view } of VIEW_COMMANDS) {
    commandRegistry.unregister(`view:${view}`);
  }
}
