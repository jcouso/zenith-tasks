// src/components/layout/SidebarNavItem.tsx

import type { LucideIcon } from 'lucide-react';
import { Inbox, Sun, Calendar, Clock, Folder, Tag, List, CheckCircle, Search } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { VIEW_META, type ViewIconId } from '@/config/viewRegistry';
import type { SidebarNavItemProps } from './Sidebar.types';

/**
 * Map of icon IDs to Lucide icon components.
 */
const ICON_MAP: Record<ViewIconId, LucideIcon> = {
  inbox: Inbox,
  sun: Sun,
  calendar: Calendar,
  clock: Clock,
  folder: Folder,
  tag: Tag,
  list: List,
  'check-circle': CheckCircle,
  search: Search,
};

/**
 * Maximum count to display before showing "99+".
 */
const MAX_DISPLAY_COUNT = 99;

/**
 * Formats a count for display in a badge.
 * Numbers over 99 are displayed as "99+".
 */
function formatCount(count: number): string {
  if (count > MAX_DISPLAY_COUNT) {
    return '99+';
  }
  return count.toString();
}

/**
 * Single navigation item in the sidebar.
 * Displays an icon, label (when expanded), and optional count badge.
 *
 * Accessibility:
 * - Uses button element for keyboard interaction
 * - aria-current="page" when active
 * - Visible focus ring for keyboard navigation
 * - Reduced motion support via motion-safe classes
 */
export function SidebarNavItem({
  viewId,
  isActive,
  isCollapsed,
  count,
  onClick,
}: SidebarNavItemProps) {
  const meta = VIEW_META[viewId];
  const IconComponent = ICON_MAP[meta.iconId];

  // Determine if we should show the badge
  // Show badge only if view has showCount enabled and count is defined
  const showBadge = meta.showCount && count !== undefined;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        // Base styles
        'group relative flex w-full items-center gap-3 rounded-md px-3 py-2',
        'text-left text-sm font-medium',
        // Focus styles
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
        // Transitions with reduced motion support
        'motion-safe:transition-colors motion-safe:duration-150',
        // Active state
        isActive
          ? 'bg-accent/10 text-accent dark:bg-accent/20'
          : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary',
        // Collapsed mode adjustments
        isCollapsed && 'justify-center px-2'
      )}
    >
      {/* Icon - always visible */}
      <Icon
        icon={IconComponent}
        size="md"
        className={cn(
          'shrink-0',
          isActive ? 'text-accent' : 'text-text-muted group-hover:text-text-secondary'
        )}
      />

      {/* Label - hidden when collapsed */}
      <span
        className={cn(
          'flex-1 truncate',
          // Hide label when collapsed with proper animation
          isCollapsed && 'sr-only'
        )}
      >
        {meta.label}
      </span>

      {/* Count badge - hidden when collapsed or count not shown */}
      {showBadge && !isCollapsed && (
        <span
          className={cn(
            'ml-auto rounded-full px-2 py-0.5 text-xs font-medium',
            'bg-surface-tertiary text-text-secondary',
            // Active state badge styling
            isActive && 'bg-accent/20 text-accent'
          )}
        >
          {formatCount(count)}
        </span>
      )}

      {/* Collapsed mode: show count as a small dot indicator */}
      {showBadge && isCollapsed && count > 0 && (
        <span
          className={cn(
            'absolute right-1.5 top-1.5 h-2 w-2 rounded-full',
            isActive ? 'bg-accent' : 'bg-text-muted'
          )}
          aria-label={`${String(count)} items`}
        />
      )}
    </button>
  );
}

SidebarNavItem.displayName = 'SidebarNavItem';
