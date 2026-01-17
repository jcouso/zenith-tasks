// src/lib/viewRegistry.ts

import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { ViewType } from '@/stores/types';

/**
 * Re-export ViewType as ViewId for semantic clarity.
 */
export type ViewId = ViewType;

/**
 * All valid view IDs as a const array.
 * Used for type guards and iteration.
 */
export const VIEW_IDS = [
  'inbox',
  'today',
  'upcoming',
  'someday',
  'projects',
  'tags',
  'all',
  'completed',
  'search',
] as const;

/**
 * View component type that accepts any props (views handle their own defaults).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ViewComponent = ComponentType<any>;

/**
 * Configuration for a single view component with lazy loading.
 */
export interface ViewComponentConfig {
  id: ViewId;
  component: LazyExoticComponent<ViewComponent>;
}

/**
 * Registry mapping view IDs to their lazy-loaded components.
 * This is the single source of truth for view routing.
 *
 * All view components are loaded lazily to enable code splitting
 * and reduce initial bundle size.
 */
export const viewComponentRegistry: Record<ViewId, ViewComponentConfig> = {
  inbox: {
    id: 'inbox',
    component: lazy(() => import('@/components/views/InboxView')),
  },
  today: {
    id: 'today',
    component: lazy(() => import('@/components/views/TodayView')),
  },
  upcoming: {
    id: 'upcoming',
    component: lazy(() => import('@/components/views/UpcomingView')),
  },
  someday: {
    id: 'someday',
    component: lazy(() => import('@/components/views/SomedayView')),
  },
  projects: {
    id: 'projects',
    component: lazy(() => import('@/components/views/ProjectsView')),
  },
  tags: {
    id: 'tags',
    component: lazy(() => import('@/components/views/TagsView')),
  },
  all: {
    id: 'all',
    component: lazy(() => import('@/components/views/AllTasksView')),
  },
  completed: {
    id: 'completed',
    component: lazy(() => import('@/components/views/CompletedView')),
  },
  search: {
    id: 'search',
    component: lazy(() => import('@/components/views/SearchView')),
  },
};

/**
 * Type guard to check if a string is a valid ViewId.
 * @param id - The string to check
 * @returns True if the string is a valid ViewId
 */
export function isValidViewId(id: string): id is ViewId {
  return VIEW_IDS.includes(id as ViewId);
}

/**
 * Get the lazy component for a view ID.
 * Falls back to inbox if the view ID is invalid.
 * @param viewId - The view ID to look up
 * @returns The lazy-loaded component for the view
 */
export function getViewComponent(viewId: string): LazyExoticComponent<ViewComponent> {
  if (isValidViewId(viewId)) {
    return viewComponentRegistry[viewId].component;
  }
  // Fallback to inbox for invalid view IDs
  console.error(`Invalid view ID: ${viewId}, falling back to inbox`);
  return viewComponentRegistry.inbox.component;
}

/**
 * Prefetch common views to improve perceived performance.
 * Triggers the lazy load for inbox and today views.
 * Call this after initial render to warm the cache.
 */
export function prefetchCommonViews(): void {
  // Trigger lazy load by accessing the component
  // The actual load happens when the component is rendered
  void import('@/components/views/InboxView');
  void import('@/components/views/TodayView');
}
