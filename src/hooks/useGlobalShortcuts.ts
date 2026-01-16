// src/hooks/useGlobalShortcuts.ts

import { useEffect } from 'react';
import { useKeyboardManager } from '@/contexts/KeyboardManager';
import { useUIStore } from '@/stores/uiStore';
import { Keys } from '@/types/keyboard';

/**
 * Hook for registering global keyboard shortcuts that are available app-wide.
 *
 * Currently registers:
 * - '?' - Toggle keyboard shortcuts modal
 * - '/' - Focus search (TODO: implement when search is added)
 * - 'Cmd/Ctrl+K' - Open command palette (TODO: implement when palette is added)
 *
 * These shortcuts are suppressed when:
 * - Focus is in an input field
 * - A modal is already open (except for '?' which can close its own modal)
 *
 * @param enabled - Whether global shortcuts are enabled (default: true)
 */
export function useGlobalShortcuts(enabled = true): void {
  const { register } = useKeyboardManager();

  // Get UI state for modal management
  const isShortcutsModalOpen = useUIStore((state) => state.isShortcutsModalOpen);
  const toggleShortcutsModal = useUIStore((state) => state.toggleShortcutsModal);
  const setActiveOverlay = useUIStore((state) => state.setActiveOverlay);

  useEffect(() => {
    if (!enabled) return;

    const unregisters: (() => void)[] = [];

    // ? - Toggle keyboard shortcuts modal
    // This is registered with 'global' scope but we handle the modal state internally
    unregisters.push(
      register({
        id: 'global-shortcuts-modal',
        key: Keys.QUESTION,
        scope: 'global',
        handler: () => {
          // Toggle the modal
          toggleShortcutsModal();
          // Update overlay state based on new state (after toggle)
          const newState = !isShortcutsModalOpen;
          setActiveOverlay(newState ? 'modal' : null);
        },
        description: 'Show keyboard shortcuts',
      })
    );

    return () => {
      unregisters.forEach((unregister) => unregister());
    };
  }, [enabled, register, isShortcutsModalOpen, toggleShortcutsModal, setActiveOverlay]);

  // Sync modal state with activeOverlay when shortcuts modal changes
  // This handles cases where the modal is closed via Escape or backdrop click
  useEffect(() => {
    if (isShortcutsModalOpen) {
      setActiveOverlay('modal');
    } else {
      // Only clear overlay if it was set to 'modal' by this modal
      const currentOverlay = useUIStore.getState().activeOverlay;
      if (currentOverlay === 'modal') {
        setActiveOverlay(null);
      }
    }
  }, [isShortcutsModalOpen, setActiveOverlay]);
}
