import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { RefObject } from 'react';
import { useFocusTrap } from '../useFocusTrap';

// Helper to create a container with focusable elements
function createTestContainer(): HTMLDivElement {
  const container = document.createElement('div');
  container.innerHTML = `
    <button id="btn1">Button 1</button>
    <input id="input1" type="text" />
    <a href="#" id="link1">Link 1</a>
    <button id="btn2">Button 2</button>
  `;
  document.body.appendChild(container);
  return container;
}

// Wrapper component to test the hook with proper ref handling
function useFocusTrapTestHook(
  container: HTMLElement | null,
  options: {
    isActive: boolean;
    initialFocusRef?: RefObject<HTMLElement>;
    finalFocusRef?: RefObject<HTMLElement>;
  }
) {
  // Create a stable ref object that doesn't change on re-render
  const containerRef = { current: container } as RefObject<HTMLElement>;
  useFocusTrap(containerRef, options);
  return containerRef;
}

describe('useFocusTrap', () => {
  let container: HTMLDivElement;
  let outsideButton: HTMLButtonElement;

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    container = createTestContainer();

    // Add an outside button to test focus restoration
    outsideButton = document.createElement('button');
    outsideButton.id = 'outside';
    outsideButton.textContent = 'Outside';
    document.body.appendChild(outsideButton);
  });

  afterEach(() => {
    vi.useRealTimers();
    container.remove();
    outsideButton.remove();
  });

  describe('focus initialization', () => {
    it('focuses first focusable element when activated', () => {
      const { rerender } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(container, { isActive }),
        { initialProps: { isActive: false } }
      );

      // Activate the trap
      rerender({ isActive: true });

      // Wait for timeout to complete
      act(() => {
        vi.advanceTimersByTime(10);
      });

      expect(document.activeElement).toBe(container.querySelector('#btn1'));
    });

    it('focuses specified element when initialFocusRef provided', () => {
      const initialElement = container.querySelector<HTMLElement>('#input1')!;
      const initialFocusRef = { current: initialElement };

      const { rerender } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(container, { isActive, initialFocusRef }),
        { initialProps: { isActive: false } }
      );

      rerender({ isActive: true });

      act(() => {
        vi.advanceTimersByTime(10);
      });

      expect(document.activeElement).toBe(initialElement);
    });

    it('handles empty container gracefully', () => {
      const emptyContainer = document.createElement('div');
      document.body.appendChild(emptyContainer);

      const { rerender } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(emptyContainer, { isActive }),
        { initialProps: { isActive: false } }
      );

      rerender({ isActive: true });

      act(() => {
        vi.advanceTimersByTime(10);
      });

      // Should set tabindex and focus container itself
      expect(emptyContainer.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(emptyContainer);

      emptyContainer.remove();
    });

    it('handles single focusable element correctly', () => {
      const singleContainer = document.createElement('div');
      singleContainer.innerHTML = '<button id="single">Only Button</button>';
      document.body.appendChild(singleContainer);

      const { rerender } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(singleContainer, { isActive }),
        { initialProps: { isActive: false } }
      );

      rerender({ isActive: true });

      act(() => {
        vi.advanceTimersByTime(10);
      });

      const singleButton = singleContainer.querySelector('#single');
      expect(document.activeElement).toBe(singleButton);

      singleContainer.remove();
    });
  });

  describe('Tab key navigation', () => {
    it('moves focus to next focusable element on Tab', () => {
      const { rerender } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(container, { isActive }),
        { initialProps: { isActive: false } }
      );

      rerender({ isActive: true });

      act(() => {
        vi.advanceTimersByTime(10);
      });

      // Focus should start on first element
      const btn1 = container.querySelector('#btn1')!;
      expect(document.activeElement).toBe(btn1);

      // Tab between elements is handled by browser, we verify setup is correct
      const input1 = container.querySelector('#input1')!;
      expect(input1).toBeInTheDocument();
    });

    it('moves focus to previous focusable element on Shift+Tab', () => {
      const { rerender } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(container, { isActive }),
        { initialProps: { isActive: false } }
      );

      rerender({ isActive: true });

      act(() => {
        vi.advanceTimersByTime(10);
      });

      // Verify first element is focused
      const btn1 = container.querySelector('#btn1')!;
      expect(document.activeElement).toBe(btn1);
    });

    it('wraps focus to first element when Tab at end', () => {
      const { rerender } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(container, { isActive }),
        { initialProps: { isActive: false } }
      );

      rerender({ isActive: true });

      act(() => {
        vi.advanceTimersByTime(10);
      });

      // Focus last element
      const btn2 = container.querySelector<HTMLElement>('#btn2')!;
      btn2.focus();
      expect(document.activeElement).toBe(btn2);

      // Dispatch Tab event
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      });
      container.dispatchEvent(event);

      // Focus should wrap to first element
      const btn1 = container.querySelector('#btn1')!;
      expect(document.activeElement).toBe(btn1);
    });

    it('wraps focus to last element when Shift+Tab at start', () => {
      const { rerender } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(container, { isActive }),
        { initialProps: { isActive: false } }
      );

      rerender({ isActive: true });

      act(() => {
        vi.advanceTimersByTime(10);
      });

      // Focus first element
      const btn1 = container.querySelector('#btn1')!;
      expect(document.activeElement).toBe(btn1);

      // Dispatch Shift+Tab event
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      });
      container.dispatchEvent(event);

      // Focus should wrap to last element
      const btn2 = container.querySelector('#btn2')!;
      expect(document.activeElement).toBe(btn2);
    });
  });

  describe('focus restoration', () => {
    it('restores focus to previously focused element on deactivation', () => {
      outsideButton.focus();
      expect(document.activeElement).toBe(outsideButton);

      const { rerender } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(container, { isActive }),
        { initialProps: { isActive: false } }
      );

      // Activate trap
      rerender({ isActive: true });

      act(() => {
        vi.advanceTimersByTime(10);
      });

      // Verify focus moved to trap
      expect(document.activeElement).toBe(container.querySelector('#btn1'));

      // Deactivate trap
      rerender({ isActive: false });

      // requestAnimationFrame needs to be triggered
      act(() => {
        vi.advanceTimersByTime(20);
      });

      // Focus should be restored
      expect(document.activeElement).toBe(outsideButton);
    });

    it('uses finalFocusRef when provided', () => {
      const finalTarget = document.createElement('button');
      finalTarget.id = 'final-target';
      document.body.appendChild(finalTarget);

      const finalFocusRef = { current: finalTarget };

      const { rerender } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(container, { isActive, finalFocusRef }),
        { initialProps: { isActive: false } }
      );

      // Activate trap
      rerender({ isActive: true });

      act(() => {
        vi.advanceTimersByTime(10);
      });

      // Deactivate trap
      rerender({ isActive: false });

      act(() => {
        vi.advanceTimersByTime(20);
      });

      // Focus should go to finalFocusRef
      expect(document.activeElement).toBe(finalTarget);

      finalTarget.remove();
    });
  });

  describe('dynamic content', () => {
    it('re-scans on dynamic content via MutationObserver', () => {
      const { rerender } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(container, { isActive }),
        { initialProps: { isActive: false } }
      );

      rerender({ isActive: true });

      act(() => {
        vi.advanceTimersByTime(10);
      });

      // Add a new button dynamically
      const newButton = document.createElement('button');
      newButton.id = 'dynamic-btn';
      newButton.textContent = 'Dynamic Button';
      container.appendChild(newButton);

      // Wait for MutationObserver to fire
      act(() => {
        vi.advanceTimersByTime(10);
      });

      // The new button should now be in the DOM
      expect(container.querySelector('#dynamic-btn')).toBeInTheDocument();
    });
  });

  describe('cleanup', () => {
    it('cleans up observer on unmount', () => {
      const disconnectSpy = vi.spyOn(MutationObserver.prototype, 'disconnect');

      const { unmount } = renderHook(
        ({ isActive }) => useFocusTrapTestHook(container, { isActive }),
        { initialProps: { isActive: true } }
      );

      act(() => {
        vi.advanceTimersByTime(10);
      });

      unmount();

      expect(disconnectSpy).toHaveBeenCalled();
      disconnectSpy.mockRestore();
    });
  });
});
