import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useState } from 'react';
import { useBodyScrollLock, resetScrollLockState, getLockCount } from '../useBodyScrollLock';

describe('useBodyScrollLock', () => {
  beforeEach(() => {
    // Reset scroll lock state before each test
    resetScrollLockState();

    // Reset body styles
    document.body.style.overflow = '';
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';

    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    resetScrollLockState();
  });

  describe('scroll lock activation', () => {
    it('adds overflow hidden when activated', () => {
      const { result } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      act(() => {
        result.current.setIsLocked(true);
      });

      expect(document.body.style.overflow).toBe('hidden');
    });

    it('applies position fixed for iOS Safari support', () => {
      const { result } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      act(() => {
        result.current.setIsLocked(true);
      });

      expect(document.body.style.position).toBe('fixed');
      expect(document.body.style.left).toBe('0px');
      expect(document.body.style.right).toBe('0px');
      expect(document.body.style.width).toBe('100%');
    });

    it('preserves scroll position via top style', () => {
      // Mock scroll position
      Object.defineProperty(window, 'scrollY', { value: 100, writable: true });

      const { result } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      act(() => {
        result.current.setIsLocked(true);
      });

      expect(document.body.style.top).toBe('-100px');
    });
  });

  describe('scroll lock deactivation', () => {
    it('removes overflow hidden when deactivated', () => {
      const { result } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(true);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      expect(document.body.style.overflow).toBe('hidden');

      act(() => {
        result.current.setIsLocked(false);
      });

      expect(document.body.style.overflow).toBe('');
    });

    it('restores original body styles', () => {
      // Set initial styles
      document.body.style.overflow = 'auto';
      document.body.style.position = 'relative';

      const { result } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      act(() => {
        result.current.setIsLocked(true);
      });

      expect(document.body.style.overflow).toBe('hidden');

      act(() => {
        result.current.setIsLocked(false);
      });

      expect(document.body.style.overflow).toBe('auto');
      expect(document.body.style.position).toBe('relative');
    });
  });

  describe('nested modals with reference counting', () => {
    it('maintains lock with nested modals via module counter', () => {
      // First modal
      const { result: result1 } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      // Second modal
      const { result: result2 } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      // Activate first modal
      act(() => {
        result1.current.setIsLocked(true);
      });
      expect(document.body.style.overflow).toBe('hidden');
      expect(getLockCount()).toBe(1);

      // Activate second modal
      act(() => {
        result2.current.setIsLocked(true);
      });
      expect(document.body.style.overflow).toBe('hidden');
      expect(getLockCount()).toBe(2);

      // Deactivate second modal - lock should remain
      act(() => {
        result2.current.setIsLocked(false);
      });
      expect(document.body.style.overflow).toBe('hidden');
      expect(getLockCount()).toBe(1);

      // Deactivate first modal - lock should be removed
      act(() => {
        result1.current.setIsLocked(false);
      });
      expect(document.body.style.overflow).toBe('');
      expect(getLockCount()).toBe(0);
    });

    it('handles out-of-order deactivation correctly', () => {
      const { result: result1 } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      const { result: result2 } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      // Activate both
      act(() => {
        result1.current.setIsLocked(true);
        result2.current.setIsLocked(true);
      });
      expect(getLockCount()).toBe(2);

      // Deactivate first modal first (out of order)
      act(() => {
        result1.current.setIsLocked(false);
      });
      expect(document.body.style.overflow).toBe('hidden');
      expect(getLockCount()).toBe(1);

      // Deactivate second modal
      act(() => {
        result2.current.setIsLocked(false);
      });
      expect(document.body.style.overflow).toBe('');
      expect(getLockCount()).toBe(0);
    });
  });

  describe('cleanup', () => {
    it('cleans up properly on unmount', () => {
      const { unmount } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(true);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      expect(document.body.style.overflow).toBe('hidden');
      expect(getLockCount()).toBe(1);

      unmount();

      expect(document.body.style.overflow).toBe('');
      expect(getLockCount()).toBe(0);
    });

    it('handles rapid activation/deactivation', () => {
      const { result } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      // Rapidly toggle
      act(() => {
        result.current.setIsLocked(true);
      });
      act(() => {
        result.current.setIsLocked(false);
      });
      act(() => {
        result.current.setIsLocked(true);
      });
      act(() => {
        result.current.setIsLocked(false);
      });

      // Should end up unlocked with count 0
      expect(getLockCount()).toBe(0);
      expect(document.body.style.overflow).toBe('');
    });
  });

  describe('safety timeout', () => {
    it('safety timeout cleans orphaned locks', () => {
      // Create a mock modal element
      const mockModal = document.createElement('div');
      mockModal.setAttribute('role', 'dialog');
      mockModal.setAttribute('aria-modal', 'true');
      document.body.appendChild(mockModal);

      const { result } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      act(() => {
        result.current.setIsLocked(true);
      });

      expect(getLockCount()).toBe(1);

      // Remove the modal element (simulating unmount without cleanup)
      mockModal.remove();

      // Advance timers past safety timeout
      act(() => {
        vi.advanceTimersByTime(6000);
      });

      // Safety timeout should have cleaned up
      expect(getLockCount()).toBe(0);
    });
  });

  describe('edge cases', () => {
    it('does not apply lock when isLocked is false initially', () => {
      renderHook(() => useBodyScrollLock(false));

      expect(document.body.style.overflow).toBe('');
      expect(getLockCount()).toBe(0);
    });

    it('handles multiple activate calls without deactivate', () => {
      const { result } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      // Activate multiple times
      act(() => {
        result.current.setIsLocked(true);
      });
      act(() => {
        result.current.setIsLocked(true);
      });
      act(() => {
        result.current.setIsLocked(true);
      });

      // Should only count as one lock since it's the same hook
      expect(getLockCount()).toBe(1);
    });

    it('prevents lock count from going negative', () => {
      const { result } = renderHook(() => {
        const [isLocked, setIsLocked] = useState(false);
        useBodyScrollLock(isLocked);
        return { setIsLocked };
      });

      // Try to deactivate without activating
      act(() => {
        result.current.setIsLocked(false);
      });

      expect(getLockCount()).toBe(0);
    });
  });
});
