import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import {
  useToast,
  ToastProvider,
  MAX_TOASTS,
  DEFAULT_DURATIONS,
  DEDUP_WINDOW_MS,
} from '../useToast';

// Wrapper component for tests
function wrapper({ children }: { children: ReactNode }) {
  return createElement(ToastProvider, null, children);
}

describe('useToast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('context validation', () => {
    it('throws error when used outside of ToastProvider', () => {
      // Suppress console.error for this test
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      expect(() => {
        renderHook(() => useToast());
      }).toThrow('useToast must be used within a ToastProvider');

      consoleSpy.mockRestore();
    });

    it('returns toast methods when used within ToastProvider', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      expect(result.current).toHaveProperty('success');
      expect(result.current).toHaveProperty('error');
      expect(result.current).toHaveProperty('warning');
      expect(result.current).toHaveProperty('info');
      expect(result.current).toHaveProperty('addToast');
      expect(result.current).toHaveProperty('removeToast');
      expect(result.current).toHaveProperty('clearAll');
      expect(result.current).toHaveProperty('toasts');
    });
  });

  describe('addToast', () => {
    it('creates toast with unique ID', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.success('Test message 1');
        // Advance past dedup window to allow second toast
        vi.advanceTimersByTime(DEDUP_WINDOW_MS + 1);
        result.current.success('Test message 2');
      });

      expect(result.current.toasts).toHaveLength(2);
      expect(result.current.toasts[0]!.id).toBeDefined();
      expect(result.current.toasts[1]!.id).toBeDefined();
      expect(result.current.toasts[0]!.id).not.toBe(result.current.toasts[1]!.id);
      // UUID v4 format
      expect(result.current.toasts[0]!.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
    });

    it('respects variant-specific default durations for info/success', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.info('Info message');
      });
      expect(result.current.toasts[0]!.duration).toBe(DEFAULT_DURATIONS.info);
      expect(result.current.toasts[0]!.duration).toBe(5000);

      act(() => {
        result.current.clearAll();
      });

      act(() => {
        result.current.success('Success message');
      });
      expect(result.current.toasts[0]!.duration).toBe(DEFAULT_DURATIONS.success);
      expect(result.current.toasts[0]!.duration).toBe(5000);
    });

    it('respects variant-specific default durations for error/warning', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.error('Error message');
      });
      expect(result.current.toasts[0]!.duration).toBe(DEFAULT_DURATIONS.error);
      expect(result.current.toasts[0]!.duration).toBe(8000);

      act(() => {
        result.current.clearAll();
      });

      act(() => {
        result.current.warning('Warning message');
      });
      expect(result.current.toasts[0]!.duration).toBe(DEFAULT_DURATIONS.warning);
      expect(result.current.toasts[0]!.duration).toBe(8000);
    });

    it('uses custom duration when provided', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.success('Custom duration', { duration: 3000 });
      });

      expect(result.current.toasts[0]!.duration).toBe(3000);
    });

    it('sets toast as dismissible by default', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.info('Test');
      });

      expect(result.current.toasts[0]!.dismissible).toBe(true);
    });

    it('allows setting dismissible to false', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.info('Non-dismissible', { dismissible: false });
      });

      expect(result.current.toasts[0]!.dismissible).toBe(false);
    });
  });

  describe('removeToast', () => {
    it('removes specific toast by ID', () => {
      const { result } = renderHook(() => useToast(), { wrapper });
      let toastId = '';

      act(() => {
        toastId = result.current.success('To be removed');
      });

      expect(result.current.toasts).toHaveLength(1);

      act(() => {
        result.current.removeToast(toastId);
      });

      expect(result.current.toasts).toHaveLength(0);
    });

    it('only removes the specified toast, not others', () => {
      const { result } = renderHook(() => useToast(), { wrapper });
      let toastId1 = '';
      let toastId2 = '';

      act(() => {
        toastId1 = result.current.success('First');
      });

      act(() => {
        vi.advanceTimersByTime(DEDUP_WINDOW_MS + 1);
        toastId2 = result.current.success('Second');
      });

      expect(result.current.toasts).toHaveLength(2);

      act(() => {
        result.current.removeToast(toastId1);
      });

      expect(result.current.toasts).toHaveLength(1);
      expect(result.current.toasts[0]!.id).toBe(toastId2);
    });

    it('does nothing if ID does not exist', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.success('Test');
      });

      const beforeCount = result.current.toasts.length;

      act(() => {
        result.current.removeToast('non-existent-id');
      });

      expect(result.current.toasts.length).toBe(beforeCount);
    });
  });

  describe('clearAll', () => {
    it('removes all toasts', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.success('First');
        vi.advanceTimersByTime(DEDUP_WINDOW_MS + 1);
        result.current.error('Second');
        vi.advanceTimersByTime(DEDUP_WINDOW_MS + 1);
        result.current.warning('Third');
      });

      expect(result.current.toasts.length).toBe(3);

      act(() => {
        result.current.clearAll();
      });

      expect(result.current.toasts).toHaveLength(0);
    });

    it('clears all pending auto-dismiss timers', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.success('First', { duration: 10000 });
        vi.advanceTimersByTime(DEDUP_WINDOW_MS + 1);
        result.current.success('Second', { duration: 10000 });
      });

      act(() => {
        result.current.clearAll();
      });

      // Advance time past the original duration
      act(() => {
        vi.advanceTimersByTime(15000);
      });

      // Should not throw or have any side effects
      expect(result.current.toasts).toHaveLength(0);
    });
  });

  describe('auto-dismiss', () => {
    it('removes toast after duration elapses', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.success('Auto dismiss me', { duration: 5000 });
      });

      expect(result.current.toasts).toHaveLength(1);

      // Advance time but not enough
      act(() => {
        vi.advanceTimersByTime(4999);
      });
      expect(result.current.toasts).toHaveLength(1);

      // Advance past duration
      act(() => {
        vi.advanceTimersByTime(2);
      });

      expect(result.current.toasts).toHaveLength(0);
    });

    it('cleans up timer when toast is manually dismissed', () => {
      const { result } = renderHook(() => useToast(), { wrapper });
      let toastId = '';

      act(() => {
        toastId = result.current.success('Test', { duration: 10000 });
      });

      // Manually dismiss before auto-dismiss
      act(() => {
        result.current.removeToast(toastId);
      });

      expect(result.current.toasts).toHaveLength(0);

      // Advance time past the original duration
      act(() => {
        vi.advanceTimersByTime(15000);
      });

      // Should not throw or have any side effects
      expect(result.current.toasts).toHaveLength(0);
    });

    it('does not auto-dismiss when duration is 0 (persistent)', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.info('Persistent toast', { duration: 0 });
      });

      expect(result.current.toasts).toHaveLength(1);

      // Advance time significantly
      act(() => {
        vi.advanceTimersByTime(60000);
      });

      // Toast should still be there
      expect(result.current.toasts).toHaveLength(1);
      expect(result.current.toasts[0]!.message).toBe('Persistent toast');
    });

    it('does not auto-dismiss when duration is Infinity (persistent)', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.info('Forever toast', { duration: Infinity });
      });

      expect(result.current.toasts).toHaveLength(1);

      // Advance time significantly
      act(() => {
        vi.advanceTimersByTime(100000);
      });

      // Toast should still be there
      expect(result.current.toasts).toHaveLength(1);
      expect(result.current.toasts[0]!.message).toBe('Forever toast');
    });

    it('does not auto-dismiss when duration is null (persistent)', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.info('Null duration toast', { duration: null });
      });

      expect(result.current.toasts).toHaveLength(1);
      expect(result.current.toasts[0]!.duration).toBe(0);

      // Advance time significantly
      act(() => {
        vi.advanceTimersByTime(60000);
      });

      // Toast should still be there
      expect(result.current.toasts).toHaveLength(1);
    });
  });

  describe('maximum toast limit', () => {
    it('enforces MAX_TOASTS limit by removing oldest toast', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      // Add MAX_TOASTS + 1 toasts
      act(() => {
        for (let i = 1; i <= MAX_TOASTS + 1; i++) {
          result.current.info(`Toast ${String(i)}`, { duration: Infinity });
          vi.advanceTimersByTime(DEDUP_WINDOW_MS + 1);
        }
      });

      // Should only have MAX_TOASTS toasts
      expect(result.current.toasts).toHaveLength(MAX_TOASTS);

      // First toast should have been removed (oldest)
      expect(result.current.toasts[0]!.message).toBe('Toast 2');
      expect(result.current.toasts[MAX_TOASTS - 1]!.message).toBe(
        `Toast ${String(MAX_TOASTS + 1)}`
      );
    });

    it('MAX_TOASTS constant is 5', () => {
      expect(MAX_TOASTS).toBe(5);
    });
  });

  describe('deduplication', () => {
    it('rejects duplicate toast within DEDUP_WINDOW_MS', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.success('Same message');
        result.current.success('Same message'); // Should be rejected
      });

      expect(result.current.toasts).toHaveLength(1);
    });

    it('allows same message after DEDUP_WINDOW_MS', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.success('Same message');
      });

      expect(result.current.toasts).toHaveLength(1);

      // Advance past dedup window
      act(() => {
        vi.advanceTimersByTime(DEDUP_WINDOW_MS + 1);
      });

      act(() => {
        result.current.success('Same message');
      });

      expect(result.current.toasts).toHaveLength(2);
    });

    it('allows same message with different variant', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.success('Same message');
        result.current.error('Same message'); // Different variant, should be allowed
      });

      expect(result.current.toasts).toHaveLength(2);
    });

    it('returns empty string for rejected duplicates', () => {
      const { result } = renderHook(() => useToast(), { wrapper });
      let firstId = '';
      let secondId = '';

      act(() => {
        firstId = result.current.success('Same message');
        secondId = result.current.success('Same message');
      });

      expect(firstId).toBeTruthy();
      expect(secondId).toBe('');
    });

    it('DEDUP_WINDOW_MS constant is 500', () => {
      expect(DEDUP_WINDOW_MS).toBe(500);
    });
  });

  describe('toast variants', () => {
    it('success creates toast with success variant', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.success('Success!');
      });

      expect(result.current.toasts[0]!.variant).toBe('success');
    });

    it('error creates toast with error variant', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.error('Error!');
      });

      expect(result.current.toasts[0]!.variant).toBe('error');
    });

    it('warning creates toast with warning variant', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.warning('Warning!');
      });

      expect(result.current.toasts[0]!.variant).toBe('warning');
    });

    it('info creates toast with info variant', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.info('Info!');
      });

      expect(result.current.toasts[0]!.variant).toBe('info');
    });

    it('addToast allows explicit variant', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.addToast('Custom variant', 'warning');
      });

      expect(result.current.toasts[0]!.variant).toBe('warning');
    });
  });

  describe('toast structure', () => {
    it('creates toast with all required properties', () => {
      const { result } = renderHook(() => useToast(), { wrapper });

      act(() => {
        result.current.success('Complete toast');
      });

      const toast = result.current.toasts[0]!;
      expect(toast).toHaveProperty('id');
      expect(toast).toHaveProperty('message', 'Complete toast');
      expect(toast).toHaveProperty('variant', 'success');
      expect(toast).toHaveProperty('duration');
      expect(toast).toHaveProperty('dismissible');
      expect(toast).toHaveProperty('createdAt');
      expect(typeof toast.createdAt).toBe('number');
    });
  });

  describe('hook stability', () => {
    it('methods are stable across rerenders', () => {
      const { result, rerender } = renderHook(() => useToast(), { wrapper });

      const firstSuccess = result.current.success;
      const firstError = result.current.error;
      const firstRemoveToast = result.current.removeToast;
      const firstClearAll = result.current.clearAll;

      rerender();

      expect(result.current.success).toBe(firstSuccess);
      expect(result.current.error).toBe(firstError);
      expect(result.current.removeToast).toBe(firstRemoveToast);
      expect(result.current.clearAll).toBe(firstClearAll);
    });
  });
});
