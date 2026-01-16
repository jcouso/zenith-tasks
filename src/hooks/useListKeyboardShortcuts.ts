// src/hooks/useListKeyboardShortcuts.ts

import { useEffect } from 'react';
import { useKeyboardManager } from '@/contexts/KeyboardManager';
import { useUIStore } from '@/stores/uiStore';
import { Keys } from '@/types/keyboard';
import type { UseKeyboardNavigationResult } from './useKeyboardNavigation';

/**
 * Options for the list keyboard shortcuts hook.
 */
export interface UseListKeyboardShortcutsOptions {
  /** Navigation result from useKeyboardNavigation */
  navigation: UseKeyboardNavigationResult;
  /** Whether shortcuts are enabled (default: true) */
  enabled?: boolean;
}

/**
 * Hook for registering list-scoped keyboard shortcuts.
 *
 * Registers shortcuts for:
 * - j: Navigate down
 * - k: Navigate up
 * - ArrowDown: Navigate down
 * - ArrowUp: Navigate up
 * - Enter: Open detail panel (when task is selected)
 * - Escape: Close detail panel or clear selection
 *
 * The shortcuts are automatically unregistered when the component unmounts.
 * They are suppressed when modals or palettes are active.
 *
 * @example
 * ```tsx
 * function TaskListContainer() {
 *   const taskIds = useMemo(() => tasks.map(t => t.id), [tasks]);
 *   const navigation = useKeyboardNavigation({ taskIds });
 *
 *   // Register j/k/Enter/Escape shortcuts
 *   useListKeyboardShortcuts({ navigation });
 *
 *   return <TaskList ... />;
 * }
 * ```
 */
export function useListKeyboardShortcuts({
  navigation,
  enabled = true,
}: UseListKeyboardShortcutsOptions): void {
  const { register } = useKeyboardManager();

  // Get UI state for detail panel management
  const detailPanelOpen = useUIStore((state) => state.detailPanelOpen);
  const openDetailPanel = useUIStore((state) => state.openDetailPanel);
  const closeDetailPanel = useUIStore((state) => state.closeDetailPanel);
  const activeOverlay = useUIStore((state) => state.activeOverlay);

  useEffect(() => {
    if (!enabled) return;

    // Dynamic check for shortcut availability
    const isAvailable = () => activeOverlay !== 'modal' && activeOverlay !== 'palette';

    const unregisters: (() => void)[] = [];

    // j - Navigate down
    unregisters.push(
      register({
        id: 'list-nav-down-j',
        key: Keys.J,
        scope: 'list',
        enabled: isAvailable,
        handler: () => navigation.navigateDown(),
        description: 'Move selection down',
      })
    );

    // k - Navigate up
    unregisters.push(
      register({
        id: 'list-nav-up-k',
        key: Keys.K,
        scope: 'list',
        enabled: isAvailable,
        handler: () => navigation.navigateUp(),
        description: 'Move selection up',
      })
    );

    // ArrowDown - Navigate down
    unregisters.push(
      register({
        id: 'list-nav-down-arrow',
        key: Keys.ARROW_DOWN,
        scope: 'list',
        enabled: isAvailable,
        handler: () => navigation.navigateDown(),
        description: 'Move selection down',
      })
    );

    // ArrowUp - Navigate up
    unregisters.push(
      register({
        id: 'list-nav-up-arrow',
        key: Keys.ARROW_UP,
        scope: 'list',
        enabled: isAvailable,
        handler: () => navigation.navigateUp(),
        description: 'Move selection up',
      })
    );

    // Enter - Open detail panel
    unregisters.push(
      register({
        id: 'list-open-detail',
        key: Keys.ENTER,
        scope: 'list',
        enabled: () => isAvailable() && navigation.selectedTaskId !== null,
        handler: () => {
          if (navigation.selectedTaskId) {
            openDetailPanel(navigation.selectedTaskId);
          }
        },
        description: 'Open task detail',
      })
    );

    // Escape - Close detail panel or clear selection
    unregisters.push(
      register({
        id: 'list-escape',
        key: Keys.ESCAPE,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          if (detailPanelOpen) {
            closeDetailPanel();
          } else {
            navigation.clearSelection();
          }
        },
        description: 'Close detail panel or clear selection',
      })
    );

    // Cleanup all shortcuts on unmount
    return () => {
      unregisters.forEach((unregister) => unregister());
    };
  }, [
    enabled,
    register,
    navigation,
    activeOverlay,
    detailPanelOpen,
    openDetailPanel,
    closeDetailPanel,
  ]);
}
