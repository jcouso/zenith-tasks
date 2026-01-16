import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useTaskListKeyboard } from '../useTaskListKeyboard';
import type { Task } from '@/types';

// Helper to create a mock task
function createMockTask(overrides: Partial<Task> = {}): Task {
  const id = overrides.id ?? 'task-1';
  return {
    id,
    title: `Task ${id}`,
    description: null,
    status: 'inbox',
    priority: 'p2',
    dueDate: null,
    dueTime: null,
    tags: [],
    project: null,
    recurrence: null,
    subtasks: [],
    notes: [],
    createdAt: '2025-01-10T10:00:00Z',
    updatedAt: '2025-01-10T10:00:00Z',
    completedAt: null,
    order: 0,
    ...overrides,
  };
}

// Create array of mock tasks
function createMockTasks(count: number): Task[] {
  return Array.from({ length: count }, (_, i) =>
    createMockTask({
      id: `task-${String(i + 1)}`,
      title: `Task ${String(i + 1)}`,
      order: i,
    })
  );
}

// Helper to create keyboard event
function createKeyboardEvent(
  key: string,
  options: Partial<React.KeyboardEvent> = {}
): React.KeyboardEvent {
  return {
    key,
    preventDefault: vi.fn(),
    target: document.createElement('div'),
    ...options,
  } as unknown as React.KeyboardEvent;
}

describe('useTaskListKeyboard', () => {
  const mockTasks = createMockTasks(3);

  describe('basic navigation', () => {
    it('j key navigates to next task', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-1',
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('j');
      result.current.handleKeyDown(event);

      expect(onTaskSelect).toHaveBeenCalledWith('task-2');
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(event.preventDefault).toHaveBeenCalled();
    });

    it('ArrowDown navigates to next task', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-1',
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('ArrowDown');
      result.current.handleKeyDown(event);

      expect(onTaskSelect).toHaveBeenCalledWith('task-2');
    });

    it('k key navigates to previous task', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-2',
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('k');
      result.current.handleKeyDown(event);

      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });

    it('ArrowUp navigates to previous task', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-2',
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('ArrowUp');
      result.current.handleKeyDown(event);

      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });
  });

  describe('boundary behavior', () => {
    it('stops at first item when navigating up', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-1',
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('k');
      result.current.handleKeyDown(event);

      // Should not call onTaskSelect since we're at the first item
      expect(onTaskSelect).not.toHaveBeenCalled();
    });

    it('stops at last item when navigating down', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-3',
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('j');
      result.current.handleKeyDown(event);

      // Should not call onTaskSelect since we're at the last item
      expect(onTaskSelect).not.toHaveBeenCalled();
    });
  });

  describe('no selection state', () => {
    it('down arrow selects first item when no selection', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: null,
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('ArrowDown');
      result.current.handleKeyDown(event);

      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });

    it('up arrow selects last item when no selection', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: null,
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('ArrowUp');
      result.current.handleKeyDown(event);

      expect(onTaskSelect).toHaveBeenCalledWith('task-3');
    });

    it('j key selects first item when selectedTaskId not found', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'nonexistent',
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('j');
      result.current.handleKeyDown(event);

      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });
  });

  describe('disabled state', () => {
    it('does not respond when enabled=false', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-1',
          onTaskSelect,
          enabled: false,
        })
      );

      const event = createKeyboardEvent('j');
      result.current.handleKeyDown(event);

      expect(onTaskSelect).not.toHaveBeenCalled();
    });

    it('does not respond when tasks array is empty', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: [],
          selectedTaskId: null,
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('j');
      result.current.handleKeyDown(event);

      expect(onTaskSelect).not.toHaveBeenCalled();
    });
  });

  describe('interactive element detection', () => {
    it('ignores events from input elements', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-1',
          onTaskSelect,
        })
      );

      const inputElement = document.createElement('input');
      const event = createKeyboardEvent('j', { target: inputElement as unknown as EventTarget });
      result.current.handleKeyDown(event);

      expect(onTaskSelect).not.toHaveBeenCalled();
    });

    it('ignores events from textarea elements', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-1',
          onTaskSelect,
        })
      );

      const textareaElement = document.createElement('textarea');
      const event = createKeyboardEvent('j', {
        target: textareaElement as unknown as EventTarget,
      });
      result.current.handleKeyDown(event);

      expect(onTaskSelect).not.toHaveBeenCalled();
    });

    it('ignores events from select elements', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-1',
          onTaskSelect,
        })
      );

      const selectElement = document.createElement('select');
      const event = createKeyboardEvent('j', { target: selectElement as unknown as EventTarget });
      result.current.handleKeyDown(event);

      expect(onTaskSelect).not.toHaveBeenCalled();
    });

    it('ignores events from contentEditable elements', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-1',
          onTaskSelect,
        })
      );

      const editableDiv = document.createElement('div');
      editableDiv.contentEditable = 'true';
      // Must be attached to DOM for isContentEditable to work in JSDOM
      document.body.appendChild(editableDiv);
      try {
        const event = createKeyboardEvent('j', { target: editableDiv as unknown as EventTarget });
        result.current.handleKeyDown(event);

        expect(onTaskSelect).not.toHaveBeenCalled();
      } finally {
        document.body.removeChild(editableDiv);
      }
    });
  });

  describe('non-navigation keys', () => {
    it('ignores non-navigation keys', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-1',
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('a');
      result.current.handleKeyDown(event);

      expect(onTaskSelect).not.toHaveBeenCalled();
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    it('ignores Enter key', () => {
      const onTaskSelect = vi.fn();
      const { result } = renderHook(() =>
        useTaskListKeyboard({
          tasks: mockTasks,
          selectedTaskId: 'task-1',
          onTaskSelect,
        })
      );

      const event = createKeyboardEvent('Enter');
      result.current.handleKeyDown(event);

      expect(onTaskSelect).not.toHaveBeenCalled();
    });
  });
});
