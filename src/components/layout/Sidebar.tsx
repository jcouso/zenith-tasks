// src/components/layout/Sidebar.tsx

import { PanelLeftClose, PanelLeft, Settings, Keyboard } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { useViewStore } from '@/stores/viewStore';
import { useUIStore } from '@/stores/uiStore';
import { useViewCounts } from '@/hooks/useTaskSelectors';
import { useSidebarMode, useSidebarActions } from '@/hooks/useSidebarMode';
import { SIDEBAR_NAV_ORDER, type ViewId } from '@/config/viewRegistry';
import { useCrossViewDragContext } from '@/components/dnd';
import { SIDEBAR_DROPPABLE_TARGETS } from '@/types/dnd';
import type { TaskStatus } from '@/types/task';
import { SidebarNavItem } from './SidebarNavItem';
import { DroppableSidebarItem } from './DroppableSidebarItem';
import type { SidebarProps } from './Sidebar.types';

/**
 * Main sidebar navigation component.
 *
 * Features:
 * - Collapsible (60px) and expanded (240px) modes
 * - View navigation with task count badges
 * - Responsive behavior: hides on mobile (see SidebarOverlay for mobile)
 * - Keyboard shortcuts and settings access
 * - Accessible navigation with proper ARIA attributes
 */
export function Sidebar({ className }: SidebarProps) {
  const { mode, isMobile, isCollapsed } = useSidebarMode();
  const { toggleSidebar, closeMobileSidebar } = useSidebarActions();

  // View state
  const currentView = useViewStore((state) => state.currentView);
  const setView = useViewStore((state) => state.setView);

  // Task counts for badges
  const counts = useViewCounts();

  // UI actions
  const openShortcutsModal = useUIStore((state) => state.openShortcutsModal);

  // Cross-view drag context
  const { state: dragState, isValidDropTarget } = useCrossViewDragContext();

  // Handle navigation - close mobile sidebar after navigation
  const handleNavClick = (viewId: ViewId) => {
    setView(viewId);
    if (isMobile) {
      closeMobileSidebar();
    }
  };

  // Don't render on mobile (mobile uses SidebarOverlay instead)
  if (mode === 'hidden') {
    return null;
  }

  const sidebarCollapsed = mode === 'collapsed';

  // Helper to check if a viewId is a droppable target
  const isDroppableView = (viewId: ViewId): boolean => {
    return SIDEBAR_DROPPABLE_TARGETS.includes(viewId as TaskStatus);
  };

  return (
    <nav
      role="navigation"
      aria-label="Main navigation"
      className={cn(
        // Base layout
        'flex h-full flex-col border-r border-border bg-surface',
        // Width transitions
        'motion-safe:transition-[width] motion-safe:duration-200',
        sidebarCollapsed ? 'w-[60px]' : 'w-60',
        className
      )}
    >
      {/* Header with collapse toggle */}
      <div
        className={cn(
          'flex h-14 items-center border-b border-border px-3',
          sidebarCollapsed ? 'justify-center' : 'justify-between'
        )}
      >
        {/* Logo/Title - hidden when collapsed */}
        {!sidebarCollapsed && (
          <span className="text-lg font-semibold text-text-primary">TaskFlow</span>
        )}

        {/* Collapse toggle button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="shrink-0"
        >
          <Icon icon={sidebarCollapsed ? PanelLeft : PanelLeftClose} size="md" />
        </Button>
      </div>

      {/* Navigation items */}
      <div className="flex-1 overflow-y-auto p-2" role="menu">
        <ul className="space-y-1">
          {SIDEBAR_NAV_ORDER.map((viewId) => (
            <li key={viewId} role="none">
              {isDroppableView(viewId) ? (
                <DroppableSidebarItem
                  viewId={viewId}
                  isActive={currentView === viewId}
                  isCollapsed={isCollapsed}
                  count={counts[viewId]}
                  onClick={() => handleNavClick(viewId)}
                  isValidDropTarget={isValidDropTarget(viewId as TaskStatus)}
                  isDraggedOver={dragState.activeDropTarget === viewId}
                  isDragging={dragState.isDragging}
                />
              ) : (
                <SidebarNavItem
                  viewId={viewId}
                  isActive={currentView === viewId}
                  isCollapsed={isCollapsed}
                  count={counts[viewId]}
                  onClick={() => handleNavClick(viewId)}
                />
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Footer with settings and shortcuts */}
      <div
        className={cn(
          'border-t border-border p-2',
          sidebarCollapsed && 'flex flex-col items-center'
        )}
      >
        {/* Keyboard shortcuts button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={openShortcutsModal}
          aria-label="Keyboard shortcuts"
          className={cn('w-full', sidebarCollapsed ? 'justify-center px-2' : 'justify-start')}
        >
          <Icon icon={Keyboard} size="md" />
          {!sidebarCollapsed && <span className="ml-2">Shortcuts</span>}
        </Button>

        {/* Settings button (placeholder for future settings panel) */}
        <Button
          variant="ghost"
          size="sm"
          aria-label="Settings"
          className={cn('w-full', sidebarCollapsed ? 'justify-center px-2' : 'justify-start')}
        >
          <Icon icon={Settings} size="md" />
          {!sidebarCollapsed && <span className="ml-2">Settings</span>}
        </Button>
      </div>
    </nav>
  );
}

Sidebar.displayName = 'Sidebar';
