// src/components/layout/Sidebar.types.ts

import type { ViewId } from '@/config/viewRegistry';

/**
 * Props for the main Sidebar component.
 */
export interface SidebarProps {
  /** Additional CSS classes */
  className?: string;
}

/**
 * Props for individual sidebar navigation items.
 */
export interface SidebarNavItemProps {
  /** The view ID this nav item represents */
  viewId: ViewId;
  /** Whether this view is currently active */
  isActive: boolean;
  /** Whether the sidebar is in collapsed mode */
  isCollapsed: boolean;
  /** Task count to display in badge (undefined means no badge) */
  count?: number;
  /** Click handler for navigation */
  onClick: () => void;
}

/**
 * Sidebar display modes based on viewport and user preference.
 * - 'expanded': Full width (240px) with visible labels
 * - 'collapsed': Icons only (60px) with hidden labels
 * - 'hidden': Not rendered (mobile when overlay is closed)
 */
export type SidebarMode = 'expanded' | 'collapsed' | 'hidden';

/**
 * Props for the mobile sidebar overlay.
 */
export interface SidebarOverlayProps {
  /** Whether the overlay is currently open */
  isOpen: boolean;
  /** Callback to close the overlay */
  onClose: () => void;
  /** Children to render inside the overlay */
  children: React.ReactNode;
}
