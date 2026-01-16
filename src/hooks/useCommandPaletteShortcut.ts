// src/hooks/useCommandPaletteShortcut.ts

import { useEffect } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { matchesKeyCombo, isInputElement } from '@/lib/utils/keyboard';

/**
 * Hook to register the global Cmd+K / Ctrl+K shortcut for the command palette.
 * This shortcut is special - it works everywhere including when modals are open,
 * but not when typing in input fields.
 */
export function useCommandPaletteShortcut(): void {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent): void {
      // Check for Cmd+K or Ctrl+K
      if (!matchesKeyCombo('CmdOrCtrl+k', e)) {
        return;
      }

      // Don't trigger when typing in input fields (but do trigger when in modals)
      if (isInputElement(e)) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      // Toggle the command palette
      const { isCommandPaletteOpen, openCommandPalette, closeCommandPalette, closeShortcutsModal } =
        useUIStore.getState();

      if (isCommandPaletteOpen) {
        closeCommandPalette();
      } else {
        // Close other modals first
        closeShortcutsModal();
        openCommandPalette();
      }
    }

    // Use capture phase to catch the event before other handlers
    document.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, []);
}
