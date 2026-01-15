import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useAnnounce, getOrCreateLiveRegion, announce } from '../useAnnounce';

describe('useAnnounce', () => {
  beforeEach(() => {
    // Clean up any existing live region
    const existingRegion = document.getElementById('sr-announcements');
    if (existingRegion) {
      existingRegion.remove();
    }
  });

  afterEach(() => {
    // Clean up live region after each test
    const region = document.getElementById('sr-announcements');
    if (region) {
      region.remove();
    }
  });

  describe('getOrCreateLiveRegion', () => {
    it('creates single live region on first use', () => {
      const region = getOrCreateLiveRegion();
      expect(region).toBeInstanceOf(HTMLElement);
      expect(region.id).toBe('sr-announcements');
      expect(document.querySelectorAll('#sr-announcements').length).toBe(1);
    });

    it('reuses existing live region across multiple calls', () => {
      const region1 = getOrCreateLiveRegion();
      const region2 = getOrCreateLiveRegion();
      expect(region1).toBe(region2);
      expect(document.querySelectorAll('#sr-announcements').length).toBe(1);
    });

    it('has correct accessibility attributes', () => {
      const region = getOrCreateLiveRegion();
      expect(region.getAttribute('aria-live')).toBe('polite');
      expect(region.getAttribute('aria-atomic')).toBe('true');
      expect(region.getAttribute('role')).toBe('status');
    });

    it('is visually hidden but accessible to screen readers', () => {
      const region = getOrCreateLiveRegion();
      expect(region.style.position).toBe('absolute');
      expect(region.style.width).toBe('1px');
      expect(region.style.height).toBe('1px');
      expect(region.style.overflow).toBe('hidden');
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      expect(region.style.clip).toBe('rect(0px, 0px, 0px, 0px)');
    });
  });

  describe('announce function', () => {
    it('announces message with correct politeness level - polite', async () => {
      const region = getOrCreateLiveRegion();
      announce('Test message', 'polite');

      // Wait for requestAnimationFrame to complete
      await waitFor(() => {
        expect(region.textContent).toBe('Test message');
      });

      expect(region.getAttribute('aria-live')).toBe('polite');
      expect(region.getAttribute('role')).toBe('status');
    });

    it('announces message with correct politeness level - assertive', async () => {
      const region = getOrCreateLiveRegion();
      announce('Urgent message', 'assertive');

      await waitFor(() => {
        expect(region.textContent).toBe('Urgent message');
      });

      expect(region.getAttribute('aria-live')).toBe('assertive');
      expect(region.getAttribute('role')).toBe('alert');
    });

    it('defaults to polite when no politeness specified', async () => {
      const region = getOrCreateLiveRegion();
      announce('Default message');

      await waitFor(() => {
        expect(region.getAttribute('aria-live')).toBe('polite');
      });
    });

    it('clears announcements after timeout', () => {
      vi.useFakeTimers();
      const region = getOrCreateLiveRegion();
      announce('Temporary message');

      // Use a manual RAF trigger and then timer
      act(() => {
        // Trigger the requestAnimationFrame callback
        vi.advanceTimersByTime(16); // ~60fps frame time
      });

      expect(region.textContent).toBe('Temporary message');

      // Wait for clear timeout (1000ms)
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(region.textContent).toBe('');
      vi.useRealTimers();
    });

    it('handles multiple rapid announcements', async () => {
      const region = getOrCreateLiveRegion();
      announce('First');
      announce('Second');
      announce('Third');

      // Last announcement should win
      await waitFor(() => {
        expect(region.textContent).toBe('Third');
      });
    });
  });

  describe('useAnnounce hook', () => {
    it('returns announce function', () => {
      const { result } = renderHook(() => useAnnounce());
      expect(typeof result.current.announce).toBe('function');
    });

    it('reuses existing live region across multiple hooks', async () => {
      // Create region first via announce
      const { result: result1 } = renderHook(() => useAnnounce());
      result1.current.announce('First hook');

      await waitFor(() => {
        expect(document.querySelectorAll('#sr-announcements').length).toBe(1);
      });

      renderHook(() => useAnnounce());
      expect(document.querySelectorAll('#sr-announcements').length).toBe(1);
    });

    it('announce function is stable across rerenders', () => {
      const { result, rerender } = renderHook(() => useAnnounce());
      const firstAnnounce = result.current.announce;
      rerender();
      expect(result.current.announce).toBe(firstAnnounce);
    });

    it('makes announcements via hook', async () => {
      const { result } = renderHook(() => useAnnounce());

      act(() => {
        result.current.announce('Hook announcement');
      });

      await waitFor(() => {
        const region = document.getElementById('sr-announcements');
        expect(region?.textContent).toBe('Hook announcement');
      });
    });
  });
});
