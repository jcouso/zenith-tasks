// src/hooks/useSidebarMode.ts

import { useUIStore } from '@/stores/uiStore';
import { useMediaQuery, BREAKPOINTS } from './useMediaQuery';
import type { SidebarMode } from '@/components/layout/Sidebar.types';

/**
 * Return type for useSidebarMode hook.
 */
export interface UseSidebarModeResult {
  /** Current sidebar display mode */
  mode: SidebarMode;
  /** True if viewport is desktop (>= 1024px) */
  isDesktop: boolean;
  /** True if viewport is tablet (640px - 1023px) */
  isTablet: boolean;
  /** True if viewport is mobile (< 640px) */
  isMobile: boolean;
  /** Whether the sidebar is in collapsed mode (desktop/tablet only) */
  isCollapsed: boolean;
}

/**
 * Hook that determines the current sidebar display mode based on viewport and user preferences.
 *
 * Responsive behavior:
 * - Desktop (>= 1024px): Uses user preference (collapsedPreference)
 * - Tablet (640px - 1023px): Uses user preference (collapsedPreference)
 * - Mobile (< 640px): Hidden by default, shown as overlay when mobileSidebarOpen is true
 *
 * @returns Current sidebar mode and viewport information
 *
 * @example
 * ```tsx
 * const { mode, isMobile } = useSidebarMode();
 *
 * if (mode === 'hidden') return null;
 *
 * const isCollapsed = mode === 'collapsed';
 * ```
 */
export function useSidebarMode(): UseSidebarModeResult {
  // Viewport detection
  const isDesktop = useMediaQuery(BREAKPOINTS.lg); // >= 1024px
  const isAboveMobile = useMediaQuery(BREAKPOINTS.sm); // >= 640px
  const isTablet = isAboveMobile && !isDesktop;
  const isMobile = !isAboveMobile;

  // User preferences from store
  const sidebarCollapsed = useUIStore((state) => state.sidebarCollapsed);
  const mobileSidebarOpen = useUIStore((state) => state.mobileSidebarOpen);

  // Compute effective mode based on viewport and preferences
  let mode: SidebarMode;

  if (isMobile) {
    // Mobile: hidden unless overlay is open, then expanded
    mode = mobileSidebarOpen ? 'expanded' : 'hidden';
  } else {
    // Desktop/Tablet: respect user preference
    mode = sidebarCollapsed ? 'collapsed' : 'expanded';
  }

  // isCollapsed is meaningful only on desktop/tablet
  const isCollapsed = !isMobile && sidebarCollapsed;

  return {
    mode,
    isDesktop,
    isTablet,
    isMobile,
    isCollapsed,
  };
}

/**
 * Hook that provides sidebar actions for responsive behavior.
 * Convenient wrapper for sidebar-related store actions.
 */
export function useSidebarActions() {
  const toggleSidebar = useUIStore((state) => state.toggleSidebar);
  const setSidebarCollapsed = useUIStore((state) => state.setSidebarCollapsed);
  const openMobileSidebar = useUIStore((state) => state.openMobileSidebar);
  const closeMobileSidebar = useUIStore((state) => state.closeMobileSidebar);

  return {
    toggleSidebar,
    setSidebarCollapsed,
    openMobileSidebar,
    closeMobileSidebar,
  };
}
