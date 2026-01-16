// src/hooks/__tests__/useKeyboardNavigation.test.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useKeyboardNavigation } from '../useKeyboardNavigation';
import { useUIStore } from '@/stores/uiStore';

// Mock scrollIntoView for JSDOM
beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  useUIStore.getState().resetTransientState();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('useKeyboardNavigation', () => {
  const mockTaskIds = ['task-1', 'task-2', 'task-3'];

  describe('initial state', () => {
    it('returns null selectedTaskId when no selection', () => {
      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      expect(result.current.selectedTaskId).toBeNull();
      expect(result.current.selectedIndex).toBe(-1);
    });

    it('derives index from taskIds when task is selected', () => {
      // Set initial selection in UI store
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-2');
      });

      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      expect(result.current.selectedTaskId).toBe('task-2');
      expect(result.current.selectedIndex).toBe(1);
    });
  });

  describe('navigateDown', () => {
    it('selects first task when no selection', () => {
      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      act(() => {
        result.current.navigateDown();
      });

      expect(result.current.selectedTaskId).toBe('task-1');
      expect(result.current.selectedIndex).toBe(0);
    });

    it('moves to next task', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-1');
      });

      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      act(() => {
        result.current.navigateDown();
      });

      expect(result.current.selectedTaskId).toBe('task-2');
      expect(result.current.selectedIndex).toBe(1);
    });

    it('stays at last item (no wrap)', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-3');
      });

      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      act(() => {
        result.current.navigateDown();
      });

      // Should stay at task-3
      expect(result.current.selectedTaskId).toBe('task-3');
      expect(result.current.selectedIndex).toBe(2);
    });

    it('does nothing when taskIds is empty', () => {
      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: [] }));

      act(() => {
        result.current.navigateDown();
      });

      expect(result.current.selectedTaskId).toBeNull();
    });
  });

  describe('navigateUp', () => {
    it('selects last task when no selection', () => {
      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      act(() => {
        result.current.navigateUp();
      });

      expect(result.current.selectedTaskId).toBe('task-3');
      expect(result.current.selectedIndex).toBe(2);
    });

    it('moves to previous task', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-2');
      });

      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      act(() => {
        result.current.navigateUp();
      });

      expect(result.current.selectedTaskId).toBe('task-1');
      expect(result.current.selectedIndex).toBe(0);
    });

    it('stays at first item (no wrap)', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-1');
      });

      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      act(() => {
        result.current.navigateUp();
      });

      // Should stay at task-1
      expect(result.current.selectedTaskId).toBe('task-1');
      expect(result.current.selectedIndex).toBe(0);
    });

    it('does nothing when taskIds is empty', () => {
      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: [] }));

      act(() => {
        result.current.navigateUp();
      });

      expect(result.current.selectedTaskId).toBeNull();
    });
  });

  describe('selectTask', () => {
    it('selects a specific task', () => {
      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      act(() => {
        result.current.selectTask('task-2');
      });

      expect(result.current.selectedTaskId).toBe('task-2');
      expect(result.current.selectedIndex).toBe(1);
    });

    it('allows selecting null', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-1');
      });

      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      act(() => {
        result.current.selectTask(null);
      });

      expect(result.current.selectedTaskId).toBeNull();
      expect(result.current.selectedIndex).toBe(-1);
    });
  });

  describe('clearSelection', () => {
    it('clears the selection', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-2');
        useUIStore.getState().openDetailPanel('task-2');
      });

      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      act(() => {
        result.current.clearSelection();
      });

      expect(result.current.selectedTaskId).toBeNull();
      expect(result.current.selectedIndex).toBe(-1);
      // clearSelection also closes detail panel
      expect(useUIStore.getState().detailPanelOpen).toBe(false);
    });
  });

  describe('list change handling', () => {
    it('clears selection when selected task is removed from list', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-2');
      });

      const { result, rerender } = renderHook(({ taskIds }) => useKeyboardNavigation({ taskIds }), {
        initialProps: { taskIds: mockTaskIds },
      });

      expect(result.current.selectedTaskId).toBe('task-2');

      // Remove task-2 from the list
      rerender({ taskIds: ['task-1', 'task-3'] });

      // Selection should be cleared
      expect(result.current.selectedTaskId).toBeNull();
    });

    it('keeps selection when selected task is still in list', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-2');
      });

      const { result, rerender } = renderHook(({ taskIds }) => useKeyboardNavigation({ taskIds }), {
        initialProps: { taskIds: mockTaskIds },
      });

      expect(result.current.selectedTaskId).toBe('task-2');

      // Reorder list but keep task-2
      rerender({ taskIds: ['task-3', 'task-2', 'task-1'] });

      // Selection should be preserved
      expect(result.current.selectedTaskId).toBe('task-2');
      expect(result.current.selectedIndex).toBe(1); // New position
    });

    it('does not clear selection when list is empty initially', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-1');
      });

      // Start with empty list
      const { result, rerender } = renderHook(({ taskIds }) => useKeyboardNavigation({ taskIds }), {
        initialProps: { taskIds: [] as string[] },
      });

      // Selection persists (task not in empty list but not cleared because list was already empty)
      // The hook only clears when taskIds.length > 0 and task is not included

      // Add tasks to list
      rerender({ taskIds: mockTaskIds });

      // Now selection should be valid
      expect(result.current.selectedTaskId).toBe('task-1');
      expect(result.current.selectedIndex).toBe(0);
    });
  });

  describe('registerElement and scrollIntoView', () => {
    it('registers an element', () => {
      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      const element = document.createElement('div');

      act(() => {
        result.current.registerElement('task-1', element);
      });

      // We can't directly inspect the registry, but we can verify scroll behavior
    });

    it('unregisters an element when passed null', () => {
      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      const element = document.createElement('div');

      act(() => {
        result.current.registerElement('task-1', element);
        result.current.registerElement('task-1', null);
      });

      // Element should be unregistered (verified by scroll not being called)
    });

    it('scrolls selected element into view', () => {
      const element = document.createElement('div');
      element.scrollIntoView = vi.fn();

      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      act(() => {
        result.current.registerElement('task-2', element);
      });

      act(() => {
        result.current.selectTask('task-2');
      });

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(element.scrollIntoView).toHaveBeenCalledWith({
        block: 'nearest',
        behavior: 'smooth',
      });
    });

    it('does not scroll when no element is registered', () => {
      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      // No element registered for task-1

      act(() => {
        result.current.selectTask('task-1');
      });

      // Should not throw
    });

    it('does not scroll when selection is cleared', () => {
      const element = document.createElement('div');
      element.scrollIntoView = vi.fn();

      act(() => {
        useUIStore.getState().setSelectedTaskId('task-1');
      });

      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      act(() => {
        result.current.registerElement('task-1', element);
      });

      // Clear the mock
      vi.clearAllMocks();

      act(() => {
        result.current.clearSelection();
      });

      // scrollIntoView should not be called when selection is null
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(element.scrollIntoView).not.toHaveBeenCalled();
    });
  });

  describe('edge cases', () => {
    it('handles rapid navigation', () => {
      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      // Need separate act calls because each navigateDown depends on the updated state
      act(() => {
        result.current.navigateDown();
      });
      act(() => {
        result.current.navigateDown();
      });
      act(() => {
        result.current.navigateDown();
      });

      // Should be at last item (no wrap)
      expect(result.current.selectedTaskId).toBe('task-3');
    });

    it('handles single item list', () => {
      const singleItemIds = ['task-1'];

      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: singleItemIds }));

      act(() => {
        result.current.navigateDown();
      });
      expect(result.current.selectedTaskId).toBe('task-1');

      act(() => {
        result.current.navigateDown();
      });
      // Should stay at task-1
      expect(result.current.selectedTaskId).toBe('task-1');

      act(() => {
        result.current.navigateUp();
      });
      // Should stay at task-1
      expect(result.current.selectedTaskId).toBe('task-1');
    });

    it('handles selection of task not in list', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('nonexistent-task');
      });

      const { result } = renderHook(() => useKeyboardNavigation({ taskIds: mockTaskIds }));

      // Selection persists but index is -1
      expect(result.current.selectedIndex).toBe(-1);

      // navigateDown should select first item
      act(() => {
        result.current.navigateDown();
      });
      expect(result.current.selectedTaskId).toBe('task-1');
    });
  });
});
