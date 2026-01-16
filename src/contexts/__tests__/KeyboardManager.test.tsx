// src/contexts/__tests__/KeyboardManager.test.tsx

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, renderHook, act, cleanup, fireEvent } from '@testing-library/react';
import { KeyboardProvider, useKeyboardManager, useRegisterShortcut } from '../KeyboardManager';
import { useUIStore } from '@/stores/uiStore';
import type { ShortcutDefinition } from '@/types/keyboard';

// Reset UI store state before each test
beforeEach(() => {
  useUIStore.getState().resetTransientState();
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

// Helper to create a keyboard event
function dispatchKeydown(key: string, options: Partial<KeyboardEventInit> = {}) {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...options,
  });
  document.dispatchEvent(event);
  return event;
}

describe('KeyboardManager', () => {
  describe('useKeyboardManager', () => {
    it('throws when used outside KeyboardProvider', () => {
      // Suppress console.error for this test
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => {
        renderHook(() => useKeyboardManager());
      }).toThrow('useKeyboardManager must be used within a KeyboardProvider');

      consoleSpy.mockRestore();
    });

    it('returns register, unregister, and getShortcuts functions', () => {
      const { result } = renderHook(() => useKeyboardManager(), {
        wrapper: KeyboardProvider,
      });

      expect(typeof result.current.register).toBe('function');
      expect(typeof result.current.unregister).toBe('function');
      expect(typeof result.current.getShortcuts).toBe('function');
    });
  });

  describe('shortcut registration', () => {
    it('registers a shortcut', () => {
      const { result } = renderHook(() => useKeyboardManager(), {
        wrapper: KeyboardProvider,
      });

      const shortcut: ShortcutDefinition = {
        id: 'test-shortcut',
        key: 'j',
        scope: 'list',
        handler: vi.fn(),
      };

      act(() => {
        result.current.register(shortcut);
      });

      const shortcuts = result.current.getShortcuts();
      expect(shortcuts).toHaveLength(1);
      expect(shortcuts[0]?.id).toBe('test-shortcut');
    });

    it('unregisters a shortcut via returned cleanup function', () => {
      const { result } = renderHook(() => useKeyboardManager(), {
        wrapper: KeyboardProvider,
      });

      const shortcut: ShortcutDefinition = {
        id: 'test-shortcut',
        key: 'j',
        scope: 'list',
        handler: vi.fn(),
      };

      let cleanup: () => void;
      act(() => {
        cleanup = result.current.register(shortcut);
      });

      expect(result.current.getShortcuts()).toHaveLength(1);

      act(() => {
        cleanup();
      });

      expect(result.current.getShortcuts()).toHaveLength(0);
    });

    it('unregisters a shortcut via unregister method', () => {
      const { result } = renderHook(() => useKeyboardManager(), {
        wrapper: KeyboardProvider,
      });

      const shortcut: ShortcutDefinition = {
        id: 'test-shortcut',
        key: 'j',
        scope: 'list',
        handler: vi.fn(),
      };

      act(() => {
        result.current.register(shortcut);
      });

      expect(result.current.getShortcuts()).toHaveLength(1);

      act(() => {
        result.current.unregister('test-shortcut');
      });

      expect(result.current.getShortcuts()).toHaveLength(0);
    });
  });

  describe('shortcut execution', () => {
    it('executes handler when matching key is pressed', () => {
      const handler = vi.fn();

      function TestComponent() {
        const { register } = useKeyboardManager();

        React.useEffect(() => {
          return register({
            id: 'test-j',
            key: 'j',
            scope: 'list',
            handler,
          });
        }, [register]);

        return null;
      }

      render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      act(() => {
        dispatchKeydown('j');
      });

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('does not execute handler when different key is pressed', () => {
      const handler = vi.fn();

      function TestComponent() {
        const { register } = useKeyboardManager();

        React.useEffect(() => {
          return register({
            id: 'test-j',
            key: 'j',
            scope: 'list',
            handler,
          });
        }, [register]);

        return null;
      }

      render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      act(() => {
        dispatchKeydown('k');
      });

      expect(handler).not.toHaveBeenCalled();
    });

    it('does not execute disabled shortcuts', () => {
      const handler = vi.fn();

      function TestComponent() {
        const { register } = useKeyboardManager();

        React.useEffect(() => {
          return register({
            id: 'test-j',
            key: 'j',
            scope: 'list',
            handler,
            enabled: () => false,
          });
        }, [register]);

        return null;
      }

      render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      act(() => {
        dispatchKeydown('j');
      });

      expect(handler).not.toHaveBeenCalled();
    });

    it('executes enabled shortcuts', () => {
      const handler = vi.fn();
      let isEnabled = true;

      function TestComponent() {
        const { register } = useKeyboardManager();

        React.useEffect(() => {
          return register({
            id: 'test-j',
            key: 'j',
            scope: 'list',
            handler,
            enabled: () => isEnabled,
          });
        }, [register]);

        return null;
      }

      render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      act(() => {
        dispatchKeydown('j');
      });
      expect(handler).toHaveBeenCalledTimes(1);

      // Disable the shortcut
      isEnabled = false;

      act(() => {
        dispatchKeydown('j');
      });
      expect(handler).toHaveBeenCalledTimes(1); // Still 1, not called again
    });
  });

  describe('scope priority', () => {
    it('executes highest priority scope when multiple shortcuts match', () => {
      const listHandler = vi.fn();
      const detailHandler = vi.fn();

      function TestComponent() {
        const { register } = useKeyboardManager();

        React.useEffect(() => {
          const cleanup1 = register({
            id: 'list-j',
            key: 'j',
            scope: 'list',
            handler: listHandler,
          });
          const cleanup2 = register({
            id: 'detail-j',
            key: 'j',
            scope: 'detail',
            handler: detailHandler,
          });
          return () => {
            cleanup1();
            cleanup2();
          };
        }, [register]);

        return null;
      }

      render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      // No overlay - both list and detail are active, detail has higher priority
      act(() => {
        dispatchKeydown('j');
      });

      // Detail scope (priority 60) should win over list scope (priority 40)
      expect(detailHandler).toHaveBeenCalledTimes(1);
      expect(listHandler).not.toHaveBeenCalled();
    });

    it('list shortcuts are suppressed when modal overlay is active', () => {
      const listHandler = vi.fn();

      function TestComponent() {
        const { register } = useKeyboardManager();

        React.useEffect(() => {
          return register({
            id: 'list-j',
            key: 'j',
            scope: 'list',
            handler: listHandler,
          });
        }, [register]);

        return null;
      }

      render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      // Activate modal overlay
      act(() => {
        useUIStore.getState().setActiveOverlay('modal');
      });

      act(() => {
        dispatchKeydown('j');
      });

      expect(listHandler).not.toHaveBeenCalled();
    });

    it('list shortcuts are suppressed when palette overlay is active', () => {
      const listHandler = vi.fn();

      function TestComponent() {
        const { register } = useKeyboardManager();

        React.useEffect(() => {
          return register({
            id: 'list-j',
            key: 'j',
            scope: 'list',
            handler: listHandler,
          });
        }, [register]);

        return null;
      }

      render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      // Activate palette overlay
      act(() => {
        useUIStore.getState().setActiveOverlay('palette');
      });

      act(() => {
        dispatchKeydown('j');
      });

      expect(listHandler).not.toHaveBeenCalled();
    });

    it('palette shortcuts fire when palette overlay is active', () => {
      const paletteHandler = vi.fn();

      function TestComponent() {
        const { register } = useKeyboardManager();

        React.useEffect(() => {
          return register({
            id: 'palette-escape',
            key: 'Escape',
            scope: 'palette',
            handler: paletteHandler,
          });
        }, [register]);

        return null;
      }

      render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      // Activate palette overlay
      act(() => {
        useUIStore.getState().setActiveOverlay('palette');
      });

      act(() => {
        dispatchKeydown('Escape');
      });

      expect(paletteHandler).toHaveBeenCalledTimes(1);
    });

    it('all scopes fire when no overlay is active', () => {
      const listHandler = vi.fn();
      const globalHandler = vi.fn();

      function TestComponent() {
        const { register } = useKeyboardManager();

        React.useEffect(() => {
          const cleanup1 = register({
            id: 'list-j',
            key: 'j',
            scope: 'list',
            handler: listHandler,
          });
          const cleanup2 = register({
            id: 'global-k',
            key: 'k',
            scope: 'global',
            handler: globalHandler,
          });
          return () => {
            cleanup1();
            cleanup2();
          };
        }, [register]);

        return null;
      }

      render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      act(() => {
        dispatchKeydown('j');
      });
      expect(listHandler).toHaveBeenCalledTimes(1);

      act(() => {
        dispatchKeydown('k');
      });
      expect(globalHandler).toHaveBeenCalledTimes(1);
    });
  });

  describe('input field suppression', () => {
    it('does not execute shortcuts when focus is on input', () => {
      const handler = vi.fn();

      function TestComponent() {
        const { register } = useKeyboardManager();

        React.useEffect(() => {
          return register({
            id: 'test-j',
            key: 'j',
            scope: 'list',
            handler,
          });
        }, [register]);

        return <input data-testid="input" />;
      }

      const { getByTestId } = render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      const input = getByTestId('input');
      input.focus();

      act(() => {
        fireEvent.keyDown(input, { key: 'j' });
      });

      expect(handler).not.toHaveBeenCalled();
    });

    it('does not execute shortcuts when focus is on textarea', () => {
      const handler = vi.fn();

      function TestComponent() {
        const { register } = useKeyboardManager();

        React.useEffect(() => {
          return register({
            id: 'test-j',
            key: 'j',
            scope: 'list',
            handler,
          });
        }, [register]);

        return <textarea data-testid="textarea" />;
      }

      const { getByTestId } = render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      const textarea = getByTestId('textarea');
      textarea.focus();

      act(() => {
        fireEvent.keyDown(textarea, { key: 'j' });
      });

      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('useRegisterShortcut hook', () => {
    it('registers shortcut on mount and unregisters on unmount', () => {
      const handler = vi.fn();

      function TestComponent() {
        useRegisterShortcut({
          id: 'test-shortcut',
          key: 'j',
          scope: 'list',
          handler,
        });
        return null;
      }

      const { unmount } = render(
        <KeyboardProvider>
          <TestComponent />
        </KeyboardProvider>
      );

      act(() => {
        dispatchKeydown('j');
      });
      expect(handler).toHaveBeenCalledTimes(1);

      unmount();

      // Re-render provider only to have a fresh listener
      render(<KeyboardProvider>{null}</KeyboardProvider>);

      act(() => {
        dispatchKeydown('j');
      });
      // Should still be 1, not called after unmount
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('does nothing when shortcut is null', () => {
      function TestComponent() {
        useRegisterShortcut(null);
        return null;
      }

      // Should not throw
      expect(() => {
        render(
          <KeyboardProvider>
            <TestComponent />
          </KeyboardProvider>
        );
      }).not.toThrow();
    });
  });

  describe('single listener', () => {
    it('installs only one listener even with multiple components', () => {
      const addEventListenerSpy = vi.spyOn(document, 'addEventListener');

      function TestComponent1() {
        const { register } = useKeyboardManager();
        React.useEffect(() => {
          return register({
            id: 'shortcut-1',
            key: 'j',
            scope: 'list',
            handler: vi.fn(),
          });
        }, [register]);
        return null;
      }

      function TestComponent2() {
        const { register } = useKeyboardManager();
        React.useEffect(() => {
          return register({
            id: 'shortcut-2',
            key: 'k',
            scope: 'list',
            handler: vi.fn(),
          });
        }, [register]);
        return null;
      }

      render(
        <KeyboardProvider>
          <TestComponent1 />
          <TestComponent2 />
        </KeyboardProvider>
      );

      // Count keydown listeners - should be exactly one from KeyboardProvider
      const keydownCalls = addEventListenerSpy.mock.calls.filter((call) => call[0] === 'keydown');
      expect(keydownCalls.length).toBe(1);

      addEventListenerSpy.mockRestore();
    });

    it('removes listener on unmount', () => {
      const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');

      const { unmount } = render(
        <KeyboardProvider>
          <div />
        </KeyboardProvider>
      );

      unmount();

      const keydownCalls = removeEventListenerSpy.mock.calls.filter(
        (call) => call[0] === 'keydown'
      );
      expect(keydownCalls.length).toBeGreaterThanOrEqual(1);

      removeEventListenerSpy.mockRestore();
    });
  });
});

// Import React for JSX
import * as React from 'react';
