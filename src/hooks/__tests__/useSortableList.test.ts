import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { DragStartEvent, DragEndEvent, DragCancelEvent } from '@dnd-kit/core';
import { useSortableList, arrayMove, type ReorderParams } from '../useSortableList';

// Helper to create mock events
function createMockDragStartEvent(id: string): DragStartEvent {
  return {
    active: {
      id,
      data: { current: undefined },
      rect: { current: { initial: null, translated: null } },
    },
  } as unknown as DragStartEvent;
}

function createMockDragEndEvent(activeId: string, overId: string | null): DragEndEvent {
  return {
    active: {
      id: activeId,
      data: { current: undefined },
      rect: { current: { initial: null, translated: null } },
    },
    over: overId ? { id: overId, data: { current: undefined }, rect: null, disabled: false } : null,
    activatorEvent: {} as Event,
    delta: { x: 0, y: 0 },
    collisions: null,
  } as unknown as DragEndEvent;
}

function createMockDragCancelEvent(activeId: string): DragCancelEvent {
  return {
    active: {
      id: activeId,
      data: { current: undefined },
      rect: { current: { initial: null, translated: null } },
    },
    activatorEvent: {} as Event,
  } as unknown as DragCancelEvent;
}

describe('useSortableList', () => {
  const mockItems = [
    { id: 'item-1', title: 'First Item' },
    { id: 'item-2', title: 'Second Item' },
    { id: 'item-3', title: 'Third Item' },
  ];

  const mockGetItemLabel = (id: string | number) =>
    mockItems.find((item) => item.id === id)?.title ?? 'Unknown';

  let mockOnReorder: ReturnType<typeof vi.fn<(params: ReorderParams) => void>>;

  beforeEach(() => {
    mockOnReorder = vi.fn<(params: ReorderParams) => void>();
  });

  describe('initialization', () => {
    it('initializes with null activeId and isDragging false', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      expect(result.current.activeId).toBeNull();
      expect(result.current.isDragging).toBe(false);
    });

    it('provides sortableContextProps with item IDs', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      expect(result.current.sortableContextProps.items).toEqual(['item-1', 'item-2', 'item-3']);
    });

    it('includes strategy in sortableContextProps when provided', () => {
      const mockStrategy = vi.fn();

      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
          strategy: mockStrategy,
        })
      );

      expect(result.current.sortableContextProps.strategy).toBe(mockStrategy);
    });
  });

  describe('handleDragStart', () => {
    it('sets activeId to event.active.id', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      act(() => {
        result.current.handleDragStart(createMockDragStartEvent('item-2'));
      });

      expect(result.current.activeId).toBe('item-2');
      expect(result.current.isDragging).toBe(true);
    });
  });

  describe('handleDragEnd', () => {
    it('calls onReorder with correct indices when position changes', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
          containerId: 'test-container',
        })
      );

      act(() => {
        result.current.handleDragStart(createMockDragStartEvent('item-1'));
      });

      act(() => {
        result.current.handleDragEnd(createMockDragEndEvent('item-1', 'item-3'));
      });

      expect(mockOnReorder).toHaveBeenCalledWith({
        activeId: 'item-1',
        overId: 'item-3',
        fromIndex: 0,
        toIndex: 2,
        sourceContainer: 'test-container',
        targetContainer: 'test-container',
      });
    });

    it('does not call onReorder when dropped in same position', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      act(() => {
        result.current.handleDragStart(createMockDragStartEvent('item-2'));
      });

      act(() => {
        result.current.handleDragEnd(createMockDragEndEvent('item-2', 'item-2'));
      });

      expect(mockOnReorder).not.toHaveBeenCalled();
    });

    it('does not call onReorder when over.id is null (dropped outside)', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      act(() => {
        result.current.handleDragStart(createMockDragStartEvent('item-1'));
      });

      act(() => {
        result.current.handleDragEnd(createMockDragEndEvent('item-1', null));
      });

      expect(mockOnReorder).not.toHaveBeenCalled();
      expect(result.current.activeId).toBeNull();
      expect(result.current.isDragging).toBe(false);
    });

    it('does not call onReorder when activeId not found in items', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      act(() => {
        result.current.handleDragStart(createMockDragStartEvent('nonexistent'));
      });

      act(() => {
        result.current.handleDragEnd(createMockDragEndEvent('nonexistent', 'item-1'));
      });

      expect(mockOnReorder).not.toHaveBeenCalled();
    });

    it('does not call onReorder when overId not found in items', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      act(() => {
        result.current.handleDragStart(createMockDragStartEvent('item-1'));
      });

      act(() => {
        result.current.handleDragEnd(createMockDragEndEvent('item-1', 'nonexistent'));
      });

      expect(mockOnReorder).not.toHaveBeenCalled();
    });

    it('resets state after drag end', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      act(() => {
        result.current.handleDragStart(createMockDragStartEvent('item-1'));
      });

      expect(result.current.isDragging).toBe(true);

      act(() => {
        result.current.handleDragEnd(createMockDragEndEvent('item-1', 'item-2'));
      });

      expect(result.current.activeId).toBeNull();
      expect(result.current.isDragging).toBe(false);
    });
  });

  describe('handleDragCancel', () => {
    it('resets activeId to null', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      act(() => {
        result.current.handleDragStart(createMockDragStartEvent('item-1'));
      });

      expect(result.current.isDragging).toBe(true);

      act(() => {
        result.current.handleDragCancel(createMockDragCancelEvent('item-1'));
      });

      expect(result.current.activeId).toBeNull();
      expect(result.current.isDragging).toBe(false);
    });

    it('does not call onReorder', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      act(() => {
        result.current.handleDragStart(createMockDragStartEvent('item-1'));
        result.current.handleDragCancel(createMockDragCancelEvent('item-1'));
      });

      expect(mockOnReorder).not.toHaveBeenCalled();
    });
  });

  describe('announcements', () => {
    it('generates drag start announcement with item label', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      const announcement = result.current.announcements.onDragStart?.({
        active: { id: 'item-1' },
      } as DragStartEvent);

      expect(announcement).toBe('Picked up First Item. Use arrow keys to move, space to drop.');
    });

    it('generates drag over announcement with 1-based position', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      const announcement = result.current.announcements.onDragOver?.({
        active: { id: 'item-1' },
        over: { id: 'item-3' },
      } as unknown as Parameters<NonNullable<typeof result.current.announcements.onDragOver>>[0]);

      expect(announcement).toBe('First Item is over Third Item at position 3.');
    });

    it('generates drag end announcement with final position', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      const announcement = result.current.announcements.onDragEnd?.({
        active: { id: 'item-1' },
        over: { id: 'item-2' },
      } as unknown as DragEndEvent);

      expect(announcement).toBe('First Item was dropped at position 2.');
    });

    it('generates drag end announcement when dropped outside', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      const announcement = result.current.announcements.onDragEnd?.({
        active: { id: 'item-1' },
        over: null,
      } as unknown as DragEndEvent);

      expect(announcement).toBe('First Item was dropped outside a valid area. Drag cancelled.');
    });

    it('generates drag cancel announcement', () => {
      const { result } = renderHook(() =>
        useSortableList({
          items: mockItems,
          onReorder: mockOnReorder,
          getItemLabel: mockGetItemLabel,
        })
      );

      const announcement = result.current.announcements.onDragCancel?.({
        active: { id: 'item-2' },
      } as DragCancelEvent);

      expect(announcement).toBe('Dragging Second Item was cancelled.');
    });
  });

  describe('items update', () => {
    it('uses latest items for reorder calculations', () => {
      const { result, rerender } = renderHook(
        ({ items }) =>
          useSortableList({
            items,
            onReorder: mockOnReorder,
            getItemLabel: mockGetItemLabel,
          }),
        { initialProps: { items: mockItems } }
      );

      // Update items
      const newItems = [
        { id: 'item-1', title: 'First Item' },
        { id: 'item-4', title: 'Fourth Item' },
        { id: 'item-3', title: 'Third Item' },
      ];
      rerender({ items: newItems });

      act(() => {
        result.current.handleDragStart(createMockDragStartEvent('item-1'));
      });

      act(() => {
        result.current.handleDragEnd(createMockDragEndEvent('item-1', 'item-4'));
      });

      expect(mockOnReorder).toHaveBeenCalledWith(
        expect.objectContaining({
          fromIndex: 0,
          toIndex: 1,
        })
      );
    });
  });
});

describe('arrayMove', () => {
  it('correctly reorders items - move down', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = arrayMove(items, 0, 2);

    expect(result).toEqual(['b', 'c', 'a', 'd']);
  });

  it('correctly reorders items - move up', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = arrayMove(items, 3, 1);

    expect(result).toEqual(['a', 'd', 'b', 'c']);
  });

  it('returns same order when indices are equal', () => {
    const items = ['a', 'b', 'c'];
    const result = arrayMove(items, 1, 1);

    expect(result).toEqual(['a', 'b', 'c']);
  });

  it('handles empty array by returning new empty array', () => {
    // Note: arrayMove with indices on empty array has undefined behavior
    // In practice, callers should always validate indices are within bounds
    // This test documents the actual behavior
    const items: string[] = [];
    const result = arrayMove(items, 0, 0);

    // arrayMove always returns a new array (not the original)
    expect(result).not.toBe(items);
  });

  it('handles single item array', () => {
    const items = ['a'];
    const result = arrayMove(items, 0, 0);

    expect(result).toEqual(['a']);
  });

  it('does not mutate original array', () => {
    const items = ['a', 'b', 'c'];
    const original = [...items];
    arrayMove(items, 0, 2);

    expect(items).toEqual(original);
  });

  it('handles move to first position', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = arrayMove(items, 3, 0);

    expect(result).toEqual(['d', 'a', 'b', 'c']);
  });

  it('handles move to last position', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = arrayMove(items, 0, 3);

    expect(result).toEqual(['b', 'c', 'd', 'a']);
  });

  it('handles adjacent swap - forward', () => {
    const items = ['a', 'b', 'c'];
    const result = arrayMove(items, 0, 1);

    expect(result).toEqual(['b', 'a', 'c']);
  });

  it('handles adjacent swap - backward', () => {
    const items = ['a', 'b', 'c'];
    const result = arrayMove(items, 2, 1);

    expect(result).toEqual(['a', 'c', 'b']);
  });
});
