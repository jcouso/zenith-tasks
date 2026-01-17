// src/config/viewRegistry.ts

import type { ViewType } from '@/stores/types';

/**
 * Re-export ViewType as ViewId for semantic clarity in navigation contexts.
 * ViewId represents a navigable view in the sidebar.
 */
export type ViewId = ViewType;

/**
 * Icon identifiers for view items.
 * Maps to Lucide icon names for lookup in the Icon component.
 */
export type ViewIconId =
  | 'inbox'
  | 'sun'
  | 'calendar'
  | 'clock'
  | 'folder'
  | 'tag'
  | 'list'
  | 'check-circle'
  | 'search';

/**
 * Metadata for a single view in the sidebar navigation.
 */
export interface ViewMeta {
  /** Unique identifier for the view */
  id: ViewId;
  /** Display label for the view */
  label: string;
  /** Icon identifier (Lucide icon name) */
  iconId: ViewIconId;
  /** Whether to show task count badge for this view */
  showCount: boolean;
}

/**
 * Centralized view metadata registry.
 * Single source of truth for view configuration consumed by:
 * - Sidebar navigation
 * - Command palette
 * - View store
 */
export const VIEW_META: Record<ViewId, ViewMeta> = {
  inbox: {
    id: 'inbox',
    label: 'Inbox',
    iconId: 'inbox',
    showCount: true,
  },
  today: {
    id: 'today',
    label: 'Today',
    iconId: 'sun',
    showCount: true,
  },
  upcoming: {
    id: 'upcoming',
    label: 'Upcoming',
    iconId: 'calendar',
    showCount: true,
  },
  someday: {
    id: 'someday',
    label: 'Someday',
    iconId: 'clock',
    showCount: true,
  },
  projects: {
    id: 'projects',
    label: 'Projects',
    iconId: 'folder',
    showCount: false,
  },
  tags: {
    id: 'tags',
    label: 'Tags',
    iconId: 'tag',
    showCount: false,
  },
  all: {
    id: 'all',
    label: 'All Tasks',
    iconId: 'list',
    showCount: true,
  },
  completed: {
    id: 'completed',
    label: 'Completed',
    iconId: 'check-circle',
    showCount: false,
  },
  search: {
    id: 'search',
    label: 'Search',
    iconId: 'search',
    showCount: false,
  },
};

/**
 * Ordered list of view IDs for sidebar navigation.
 * Determines the display order of navigation items.
 */
export const SIDEBAR_NAV_ORDER: ViewId[] = [
  'inbox',
  'today',
  'upcoming',
  'someday',
  'projects',
  'tags',
  'all',
  'completed',
  'search',
];

/**
 * Get view metadata by ID with type safety.
 */
export function getViewMeta(viewId: ViewId): ViewMeta {
  return VIEW_META[viewId];
}

/**
 * Get all view metadata in navigation order.
 */
export function getOrderedViewMeta(): ViewMeta[] {
  return SIDEBAR_NAV_ORDER.map((id) => VIEW_META[id]);
}
