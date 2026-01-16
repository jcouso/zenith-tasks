import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import type { ReactNode } from 'react';
import { useDragHandle } from '../useDragHandle';

// Wrapper component that provides DnD context
function createWrapper(ids: string[]) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <DndContext>
        <SortableContext items={ids}>{children}</SortableContext>
      </DndContext>
    );
  };
}

describe('useDragHandle', () => {
  describe('return value structure', () => {
    it('returns dragHandleProps object', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      expect(result.current.dragHandleProps).toBeDefined();
      expect(typeof result.current.dragHandleProps).toBe('object');
    });

    it('returns isDragging boolean', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      expect(typeof result.current.isDragging).toBe('boolean');
      expect(result.current.isDragging).toBe(false);
    });

    it('returns transform property', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      // Transform is null when not dragging
      expect(result.current.transform).toBeNull();
    });

    it('returns transition property', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      // Transition can be null or undefined when not transitioning
      expect('transition' in result.current).toBe(true);
    });
  });

  describe('dragHandleProps contents', () => {
    it('includes ref in dragHandleProps', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      expect('ref' in result.current.dragHandleProps).toBe(true);
    });

    it('includes ARIA attributes in dragHandleProps', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      const props = result.current.dragHandleProps;

      // Check for ARIA attributes from @dnd-kit
      expect('aria-describedby' in props || 'aria-roledescription' in props).toBe(true);
    });

    it('includes role attribute', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      expect(result.current.dragHandleProps.role).toBe('button');
    });

    it('includes tabIndex for keyboard accessibility', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      expect(result.current.dragHandleProps.tabIndex).toBe(0);
    });
  });

  describe('different drag types', () => {
    it('works with task type', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      expect(result.current.dragHandleProps).toBeDefined();
    });

    it('works with subtask type', () => {
      const { result } = renderHook(() => useDragHandle('subtask-1', 'subtask'), {
        wrapper: createWrapper(['subtask-1']),
      });

      expect(result.current.dragHandleProps).toBeDefined();
    });
  });

  describe('containerId parameter', () => {
    it('accepts optional containerId', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task', 'inbox'), {
        wrapper: createWrapper(['task-1']),
      });

      expect(result.current.dragHandleProps).toBeDefined();
    });

    it('works without containerId', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      expect(result.current.dragHandleProps).toBeDefined();
    });
  });

  describe('multiple items', () => {
    it('handles multiple sortable items', () => {
      const ids = ['task-1', 'task-2', 'task-3'];

      const { result: result1 } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(ids),
      });

      const { result: result2 } = renderHook(() => useDragHandle('task-2', 'task'), {
        wrapper: createWrapper(ids),
      });

      expect(result1.current.dragHandleProps).toBeDefined();
      expect(result2.current.dragHandleProps).toBeDefined();
    });
  });

  describe('initial state', () => {
    it('isDragging is false initially', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      expect(result.current.isDragging).toBe(false);
    });

    it('transform is null initially', () => {
      const { result } = renderHook(() => useDragHandle('task-1', 'task'), {
        wrapper: createWrapper(['task-1']),
      });

      expect(result.current.transform).toBeNull();
    });
  });
});
