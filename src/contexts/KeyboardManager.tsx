// src/contexts/KeyboardManager.tsx

import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { shouldIgnoreKeyEvent, getKeyCombo } from '@/lib/utils/keyboard';
import { SCOPE_PRIORITY, type ShortcutDefinition, type KeyboardScope } from '@/types/keyboard';

/**
 * Context value for the keyboard manager.
 */
interface KeyboardManagerContextValue {
  /**
   * Register a keyboard shortcut.
   * @param shortcut - The shortcut definition to register
   * @returns A cleanup function to unregister the shortcut
   */
  register: (shortcut: ShortcutDefinition) => () => void;
  /**
   * Unregister a keyboard shortcut by ID.
   * @param id - The shortcut ID to unregister
   */
  unregister: (id: string) => void;
  /**
   * Get all registered shortcuts (useful for help displays).
   */
  getShortcuts: () => ShortcutDefinition[];
}

const KeyboardManagerContext = createContext<KeyboardManagerContextValue | null>(null);

/**
 * Hook to access the keyboard manager context.
 * Must be used within a KeyboardProvider.
 */
export function useKeyboardManager(): KeyboardManagerContextValue {
  const context = useContext(KeyboardManagerContext);
  if (!context) {
    throw new Error('useKeyboardManager must be used within a KeyboardProvider');
  }
  return context;
}

/**
 * Hook to register a keyboard shortcut with automatic cleanup.
 * Convenience wrapper around useKeyboardManager().register().
 *
 * @param shortcut - The shortcut definition to register
 * @param deps - Dependencies array for when to re-register the shortcut
 */
export function useRegisterShortcut(
  shortcut: ShortcutDefinition | null,
  deps: React.DependencyList = []
): void {
  const { register } = useKeyboardManager();

  useEffect(() => {
    if (!shortcut) return;
    return register(shortcut);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [register, ...deps]);
}

interface KeyboardProviderProps {
  children: ReactNode;
}

/**
 * Provides centralized keyboard shortcut management.
 *
 * Features:
 * - Single global keydown listener (no duplicates)
 * - Scope-based priority system (modal > palette > detail > list > global)
 * - Automatic input field detection
 * - Dynamic enable/disable support
 * - Proper cleanup on unmount
 *
 * @example
 * ```tsx
 * // In App.tsx
 * <KeyboardProvider>
 *   <App />
 * </KeyboardProvider>
 *
 * // In a component
 * const { register } = useKeyboardManager();
 * useEffect(() => {
 *   return register({
 *     id: 'my-shortcut',
 *     key: 'j',
 *     scope: 'list',
 *     handler: () => console.log('j pressed'),
 *   });
 * }, [register]);
 * ```
 */
export function KeyboardProvider({ children }: KeyboardProviderProps) {
  // Use ref to store shortcuts to avoid re-registering listener on every change
  const shortcutsRef = useRef<Map<string, ShortcutDefinition>>(new Map());

  // Get activeOverlay from UI store for scope filtering
  const activeOverlay = useUIStore((state) => state.activeOverlay);
  const activeOverlayRef = useRef(activeOverlay);

  // Update the ref in an effect to avoid updating during render
  useEffect(() => {
    activeOverlayRef.current = activeOverlay;
  }, [activeOverlay]);

  /**
   * Register a keyboard shortcut.
   * Uses useCallback to ensure stable reference.
   */
  const register = useCallback((shortcut: ShortcutDefinition): (() => void) => {
    shortcutsRef.current.set(shortcut.id, shortcut);

    return () => {
      shortcutsRef.current.delete(shortcut.id);
    };
  }, []);

  /**
   * Unregister a keyboard shortcut by ID.
   */
  const unregister = useCallback((id: string): void => {
    shortcutsRef.current.delete(id);
  }, []);

  /**
   * Get all registered shortcuts.
   */
  const getShortcuts = useCallback((): ShortcutDefinition[] => {
    return Array.from(shortcutsRef.current.values());
  }, []);

  /**
   * Determine if a shortcut should be active based on current overlay state.
   * Modal scope shortcuts only fire when modal is active.
   * List/detail shortcuts are suppressed when modal or palette is active.
   */
  const isScopeActive = useCallback((scope: KeyboardScope): boolean => {
    const overlay = activeOverlayRef.current;

    switch (overlay) {
      case 'modal':
        // Only modal-scoped shortcuts can fire
        return scope === 'modal';
      case 'palette':
        // Only palette and modal shortcuts can fire
        return scope === 'palette' || scope === 'modal';
      case 'detail':
        // Detail panel is open, but not blocking list navigation
        // All scopes can fire, but detail scope takes priority
        return true;
      default:
        // No overlay, all scopes active
        return true;
    }
  }, []);

  // Install the global keydown listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if we should ignore this event (input field, modal, etc.)
      if (shouldIgnoreKeyEvent(e, activeOverlayRef.current)) {
        return;
      }

      const keyCombo = getKeyCombo(e);

      // Find all shortcuts matching this key combo
      const matching: ShortcutDefinition[] = [];
      shortcutsRef.current.forEach((shortcut) => {
        // Match the key
        if (shortcut.key !== keyCombo) return;

        // Check if scope is currently active
        if (!isScopeActive(shortcut.scope)) return;

        // Check dynamic enable condition
        if (shortcut.enabled && !shortcut.enabled()) return;

        matching.push(shortcut);
      });

      if (matching.length === 0) return;

      // Sort by scope priority (highest first)
      matching.sort((a, b) => SCOPE_PRIORITY[b.scope] - SCOPE_PRIORITY[a.scope]);

      // Execute the highest priority matching shortcut
      e.preventDefault();
      const topMatch = matching[0];
      if (topMatch) topMatch.handler(e);
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isScopeActive]);

  const contextValue: KeyboardManagerContextValue = {
    register,
    unregister,
    getShortcuts,
  };

  return (
    <KeyboardManagerContext.Provider value={contextValue}>
      {children}
    </KeyboardManagerContext.Provider>
  );
}
