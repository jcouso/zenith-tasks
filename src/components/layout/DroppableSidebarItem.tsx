// src/components/layout/DroppableSidebarItem.tsx

import { useDroppable } from '@dnd-kit/core';
import type { LucideIcon } from 'lucide-react';
import { Inbox, Sun, Calendar, Clock, Folder, Tag, List, CheckCircle, Search } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { VIEW_META, type ViewIconId } from '@/config/viewRegistry';
import {
  createSidebarDroppableId,
  SIDEBAR_DROPPABLE_TARGETS,
  type SidebarDroppableData,
} from '@/types/dnd';
import type { TaskStatus } from '@/types/task';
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
 */
function formatCount(count: number): string {
  if (count > MAX_DISPLAY_COUNT) {
    return '99+';
  }
  return count.toString();
}

export interface DroppableSidebarItemProps extends SidebarNavItemProps {
  /** Whether this item is a valid drop target for the current drag */
  isValidDropTarget: boolean;
  /** Whether a drag is currently over this item */
  isDraggedOver: boolean;
  /** Whether any drag operation is in progress */
  isDragging: boolean;
}

/**
 * Sidebar navigation item with droppable zone for cross-view drag.
 *
 * This component wraps the standard SidebarNavItem behavior with @dnd-kit's
 * useDroppable hook, enabling tasks to be dragged and dropped onto sidebar
 * navigation items to change their status.
 *
 * Visual feedback:
 * - Valid drop targets show a highlighted ring when any task is being dragged
 * - Active drop target (being hovered) shows a stronger highlight
 * - Invalid targets (current status, non-status views) show no highlight
 *
 * Accessibility:
 * - Proper ARIA attributes for keyboard navigation
 * - Screen reader announcements via dnd-kit's accessibility config
 * - Minimum 44x44px touch target
 */
export function DroppableSidebarItem({
  viewId,
  isActive,
  isCollapsed,
  count,
  onClick,
  isValidDropTarget,
  isDraggedOver,
  isDragging,
}: DroppableSidebarItemProps) {
  const meta = VIEW_META[viewId];
  const IconComponent = ICON_MAP[meta.iconId];

  // Only enable droppable for status-based views
  const isDroppableView = SIDEBAR_DROPPABLE_TARGETS.includes(viewId as TaskStatus);

  const { setNodeRef, isOver } = useDroppable({
    id: createSidebarDroppableId(viewId as TaskStatus),
    disabled: !isDroppableView,
    data: {
      type: 'sidebarTarget',
      targetStatus: viewId as TaskStatus,
    } as SidebarDroppableData,
  });

  // Determine if we should show the badge
  const showBadge = meta.showCount && count !== undefined;

  // Visual feedback states
  const showValidTargetHighlight = isDragging && isValidDropTarget && !isDraggedOver;
  const showActiveDropHighlight = isDragging && isValidDropTarget && (isDraggedOver || isOver);

  return (
    <button
      ref={isDroppableView ? setNodeRef : undefined}
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      data-droppable={isDragging && isValidDropTarget ? 'true' : undefined}
      className={cn(
        // Base styles
        'group relative flex w-full items-center gap-3 rounded-md px-3 py-2',
        'text-left text-sm font-medium',
        // Focus styles
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
        // Transitions with reduced motion support
        'motion-safe:transition-all motion-safe:duration-150',
        // Active navigation state
        isActive
          ? 'bg-accent/10 text-accent dark:bg-accent/20'
          : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary',
        // Collapsed mode adjustments
        isCollapsed && 'justify-center px-2',
        // Valid drop target highlight (while dragging, before hovering)
        showValidTargetHighlight && ['ring-2 ring-accent/40 ring-offset-1', 'bg-accent/5'],
        // Active drop highlight (being hovered over)
        showActiveDropHighlight && [
          'ring-2 ring-accent ring-offset-2',
          'bg-accent/15 dark:bg-accent/25',
          'scale-[1.02]',
        ]
      )}
    >
      {/* Icon - always visible */}
      <Icon
        icon={IconComponent}
        size="md"
        className={cn(
          'shrink-0',
          isActive ? 'text-accent' : 'text-text-muted group-hover:text-text-secondary',
          // Highlight icon during active drop
          showActiveDropHighlight && 'text-accent'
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

      {/* Drop indicator overlay */}
      {showActiveDropHighlight && (
        <span
          className="absolute inset-0 rounded-md border-2 border-accent border-dashed pointer-events-none"
          aria-hidden="true"
        />
      )}
    </button>
  );
}

DroppableSidebarItem.displayName = 'DroppableSidebarItem';
