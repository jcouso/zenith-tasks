// src/hooks/__tests__/useTaskShortcuts.test.tsx

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { useTaskShortcuts } from '../useTaskShortcuts';
import { useTaskStore } from '@/stores/taskStore';
import { useUIStore } from '@/stores/uiStore';
import { KeyboardProvider } from '@/contexts/KeyboardManager';
import { db } from '@/lib/db';
import type { Task } from '@/types';

// Helper to create a test task
function createTestTask(overrides: Partial<Task> = {}): Task {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: 'Test Task',
    description: null,
    status: 'inbox',
    priority: 'p3',
    dueDate: null,
    dueTime: null,
    tags: [],
    project: null,
    recurrence: null,
    subtasks: [],
    notes: [],
    createdAt: now,
    updatedAt: now,
    completedAt: null,
    order: 0,
    ...overrides,
  };
}

// Reset store state
function resetStores() {
  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: false,
    isHydrated: true,
    hydrateError: null,
  });
  useUIStore.getState().resetTransientState();
}

// Add a task to the store directly
function addTaskToStore(task: Task) {
  useTaskStore.setState((state) => ({
    tasks: { ...state.tasks, [task.id]: task },
    taskIds: [...state.taskIds, task.id],
  }));
}

// Wrapper with KeyboardProvider
function createWrapper() {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <KeyboardProvider>{children}</KeyboardProvider>;
  };
}

// Helper to dispatch keyboard events
function dispatchKeyDown(key: string) {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  });
  document.dispatchEvent(event);
}

describe('useTaskShortcuts', () => {
  beforeEach(async () => {
    await db.tasks.clear();
    resetStores();
    // Remove any data-modal-open attribute
    document.body.removeAttribute('data-modal-open');
  });

  afterEach(async () => {
    await db.tasks.clear();
    vi.restoreAllMocks();
    document.body.removeAttribute('data-modal-open');
  });

  describe('toggleDone_completesTask', () => {
    it("pressing 'd' on incomplete task sets status to 'done' and sets completedAt", async () => {
      const task = createTestTask({ status: 'inbox' });
      addTaskToStore(task);

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
          }),
        { wrapper: createWrapper() }
      );

      // Dispatch 'd' key
      dispatchKeyDown('d');

      // Wait for async operation
      await vi.waitFor(() => {
        const updatedTask = useTaskStore.getState().getTask(task.id);
        expect(updatedTask?.status).toBe('done');
        expect(updatedTask?.completedAt).toBeTruthy();
        expect(updatedTask?.statusBeforeDone).toBe('inbox');
      });
    });
  });

  describe('toggleDone_uncompleteTask', () => {
    it("pressing 'd' on done task restores previous status and clears completedAt", async () => {
      const task = createTestTask({
        status: 'done',
        completedAt: new Date().toISOString(),
        statusBeforeDone: 'today',
      });
      addTaskToStore(task);

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
          }),
        { wrapper: createWrapper() }
      );

      // Dispatch 'd' key
      dispatchKeyDown('d');

      // Wait for async operation
      await vi.waitFor(() => {
        const updatedTask = useTaskStore.getState().getTask(task.id);
        expect(updatedTask?.status).toBe('today');
        expect(updatedTask?.completedAt).toBeNull();
        expect(updatedTask?.statusBeforeDone).toBeUndefined();
      });
    });

    it("pressing 'd' on done task without statusBeforeDone defaults to 'inbox'", async () => {
      const task = createTestTask({
        status: 'done',
        completedAt: new Date().toISOString(),
        // No statusBeforeDone
      });
      addTaskToStore(task);

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('d');

      await vi.waitFor(() => {
        const updatedTask = useTaskStore.getState().getTask(task.id);
        expect(updatedTask?.status).toBe('inbox');
        expect(updatedTask?.completedAt).toBeNull();
      });
    });
  });

  describe('priority_p1', () => {
    it("pressing '1' sets selected task priority to 'p1'", async () => {
      const task = createTestTask({ priority: 'p3' });
      addTaskToStore(task);

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('1');

      await vi.waitFor(() => {
        const updatedTask = useTaskStore.getState().getTask(task.id);
        expect(updatedTask?.priority).toBe('p1');
      });
    });
  });

  describe('priority_p2', () => {
    it("pressing '2' sets selected task priority to 'p2'", async () => {
      const task = createTestTask({ priority: 'p3' });
      addTaskToStore(task);

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('2');

      await vi.waitFor(() => {
        const updatedTask = useTaskStore.getState().getTask(task.id);
        expect(updatedTask?.priority).toBe('p2');
      });
    });
  });

  describe('priority_p3', () => {
    it("pressing '3' sets selected task priority to 'p3'", async () => {
      const task = createTestTask({ priority: 'p1' });
      addTaskToStore(task);

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('3');

      await vi.waitFor(() => {
        const updatedTask = useTaskStore.getState().getTask(task.id);
        expect(updatedTask?.priority).toBe('p3');
      });
    });
  });

  describe('priority_p4', () => {
    it("pressing '4' sets selected task priority to 'p4'", async () => {
      const task = createTestTask({ priority: 'p1' });
      addTaskToStore(task);

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('4');

      await vi.waitFor(() => {
        const updatedTask = useTaskStore.getState().getTask(task.id);
        expect(updatedTask?.priority).toBe('p4');
      });
    });
  });

  describe('moveToToday', () => {
    it("pressing 't' sets task status to 'today'", async () => {
      const task = createTestTask({ status: 'inbox' });
      addTaskToStore(task);

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('t');

      await vi.waitFor(() => {
        const updatedTask = useTaskStore.getState().getTask(task.id);
        expect(updatedTask?.status).toBe('today');
      });
    });
  });

  describe('moveToSomeday', () => {
    it("pressing 's' sets task status to 'someday'", async () => {
      const task = createTestTask({ status: 'inbox' });
      addTaskToStore(task);

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('s');

      await vi.waitFor(() => {
        const updatedTask = useTaskStore.getState().getTask(task.id);
        expect(updatedTask?.status).toBe('someday');
      });
    });
  });

  describe('moveToInbox', () => {
    it("pressing 'i' sets task status to 'inbox'", async () => {
      const task = createTestTask({ status: 'today' });
      addTaskToStore(task);

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('i');

      await vi.waitFor(() => {
        const updatedTask = useTaskStore.getState().getTask(task.id);
        expect(updatedTask?.status).toBe('inbox');
      });
    });
  });

  describe('moveFromDone_clearsCompletedAt', () => {
    it("using 'd' to uncomplete task clears completedAt timestamp", async () => {
      // Note: moveTaskToStatus has a guard that prevents moving from 'done' status
      // The correct way to move from done is to use 'd' which triggers uncompleteTask
      const task = createTestTask({
        status: 'done',
        completedAt: new Date().toISOString(),
        statusBeforeDone: 'today',
      });
      addTaskToStore(task);

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
          }),
        { wrapper: createWrapper() }
      );

      // Use 'd' to uncomplete the task (this clears completedAt)
      dispatchKeyDown('d');

      await vi.waitFor(() => {
        const updatedTask = useTaskStore.getState().getTask(task.id);
        expect(updatedTask?.status).toBe('today'); // Restored from statusBeforeDone
        expect(updatedTask?.completedAt).toBeNull();
      });
    });
  });

  describe('delete_showsConfirmation', () => {
    it('pressing Delete calls onRequestDelete callback', () => {
      const task = createTestTask();
      addTaskToStore(task);

      const onRequestDelete = vi.fn();

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
            onRequestDelete,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('Delete');

      expect(onRequestDelete).toHaveBeenCalledWith(task.id);
    });
  });

  describe('backspace_showsConfirmation', () => {
    it('pressing Backspace calls onRequestDelete callback', () => {
      const task = createTestTask();
      addTaskToStore(task);

      const onRequestDelete = vi.fn();

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
            onRequestDelete,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('Backspace');

      expect(onRequestDelete).toHaveBeenCalledWith(task.id);
    });
  });

  describe('delete_confirmsAndDeletes', () => {
    it('confirming delete dialog removes task from store', async () => {
      const task = createTestTask();
      addTaskToStore(task);

      // Simulate the delete flow by calling deleteTask directly
      await useTaskStore.getState().deleteTask(task.id);

      const deletedTask = useTaskStore.getState().getTask(task.id);
      expect(deletedTask).toBeUndefined();
    });
  });

  describe('delete_cancelKeepsTask', () => {
    it('canceling delete dialog keeps task in store', () => {
      const task = createTestTask();
      addTaskToStore(task);

      const onRequestDelete = vi.fn();

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
            onRequestDelete,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('Delete');

      // onRequestDelete is called, but we don't proceed with deletion
      expect(onRequestDelete).toHaveBeenCalled();

      // Task should still exist
      const existingTask = useTaskStore.getState().getTask(task.id);
      expect(existingTask).toBeDefined();
    });
  });

  describe('edit_callsCallback', () => {
    it("pressing 'e' calls onEdit callback with task ID", () => {
      const task = createTestTask();
      addTaskToStore(task);

      const onEdit = vi.fn();

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
            onEdit,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('e');

      expect(onEdit).toHaveBeenCalledWith(task.id);
    });
  });

  describe('noSelection_ignoresShortcuts', () => {
    it('all shortcuts are ignored when no task is selected', async () => {
      const task = createTestTask({ status: 'inbox', priority: 'p3' });
      addTaskToStore(task);

      const onEdit = vi.fn();
      const onRequestDelete = vi.fn();

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: null, // No selection
            onEdit,
            onRequestDelete,
          }),
        { wrapper: createWrapper() }
      );

      // Try all shortcuts
      dispatchKeyDown('d');
      dispatchKeyDown('1');
      dispatchKeyDown('t');
      dispatchKeyDown('e');
      dispatchKeyDown('Delete');

      // Wait a bit to ensure no async operations are triggered
      await new Promise((resolve) => setTimeout(resolve, 50));

      // Task should be unchanged
      const unchangedTask = useTaskStore.getState().getTask(task.id);
      expect(unchangedTask?.status).toBe('inbox');
      expect(unchangedTask?.priority).toBe('p3');

      // Callbacks should not be called
      expect(onEdit).not.toHaveBeenCalled();
      expect(onRequestDelete).not.toHaveBeenCalled();
    });
  });

  describe('inputFocused_ignoresShortcuts', () => {
    it('all shortcuts are ignored when input element is focused', async () => {
      const task = createTestTask({ status: 'inbox', priority: 'p3' });
      addTaskToStore(task);

      const onEdit = vi.fn();

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
            onEdit,
          }),
        { wrapper: createWrapper() }
      );

      // Create and focus an input
      const input = document.createElement('input');
      document.body.appendChild(input);
      input.focus();

      // Create event that originates from input
      const event = new KeyboardEvent('keydown', {
        key: 'd',
        bubbles: true,
        cancelable: true,
      });
      input.dispatchEvent(event);

      // Wait a bit
      await new Promise((resolve) => setTimeout(resolve, 50));

      // Task should be unchanged
      const unchangedTask = useTaskStore.getState().getTask(task.id);
      expect(unchangedTask?.status).toBe('inbox');

      // Cleanup
      document.body.removeChild(input);
    });
  });

  describe('disabled_ignoresShortcuts', () => {
    it('all shortcuts are ignored when enabled is false', async () => {
      const task = createTestTask({ status: 'inbox', priority: 'p3' });
      addTaskToStore(task);

      const onEdit = vi.fn();
      const onRequestDelete = vi.fn();

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
            onEdit,
            onRequestDelete,
            enabled: false, // Disabled
          }),
        { wrapper: createWrapper() }
      );

      // Try all shortcuts
      dispatchKeyDown('d');
      dispatchKeyDown('1');
      dispatchKeyDown('t');
      dispatchKeyDown('e');
      dispatchKeyDown('Delete');

      // Wait a bit
      await new Promise((resolve) => setTimeout(resolve, 50));

      // Task should be unchanged
      const unchangedTask = useTaskStore.getState().getTask(task.id);
      expect(unchangedTask?.status).toBe('inbox');
      expect(unchangedTask?.priority).toBe('p3');

      // Callbacks should not be called
      expect(onEdit).not.toHaveBeenCalled();
      expect(onRequestDelete).not.toHaveBeenCalled();
    });
  });

  describe('modalOpen_ignoresShortcuts', () => {
    it('shortcuts are ignored when modal is open', async () => {
      const task = createTestTask({ status: 'inbox', priority: 'p3' });
      addTaskToStore(task);

      // Set modal as active overlay
      useUIStore.setState({ activeOverlay: 'modal' });

      const onEdit = vi.fn();

      renderHook(
        () =>
          useTaskShortcuts({
            selectedTaskId: task.id,
            onEdit,
          }),
        { wrapper: createWrapper() }
      );

      dispatchKeyDown('d');
      dispatchKeyDown('e');

      // Wait a bit
      await new Promise((resolve) => setTimeout(resolve, 50));

      // Task should be unchanged
      const unchangedTask = useTaskStore.getState().getTask(task.id);
      expect(unchangedTask?.status).toBe('inbox');

      // Callback should not be called
      expect(onEdit).not.toHaveBeenCalled();
    });
  });

  describe('freshStateRead', () => {
    it('handler uses current state, not stale closure', async () => {
      const task1 = createTestTask({ id: 'task-1', status: 'inbox' });
      const task2 = createTestTask({ id: 'task-2', status: 'today' });
      addTaskToStore(task1);
      addTaskToStore(task2);

      const { rerender } = renderHook(
        ({ selectedTaskId }) =>
          useTaskShortcuts({
            selectedTaskId,
          }),
        {
          wrapper: createWrapper(),
          initialProps: { selectedTaskId: task1.id },
        }
      );

      // Change selection to task2
      rerender({ selectedTaskId: task2.id });

      // Press 'd' - should complete task2, not task1
      dispatchKeyDown('d');

      await vi.waitFor(() => {
        const updatedTask1 = useTaskStore.getState().getTask(task1.id);
        const updatedTask2 = useTaskStore.getState().getTask(task2.id);

        // task1 should remain inbox
        expect(updatedTask1?.status).toBe('inbox');
        // task2 should be done
        expect(updatedTask2?.status).toBe('done');
      });
    });
  });

  describe('capturedTaskIdForDelete', () => {
    it('delete uses captured task ID, not current selection', () => {
      const task1 = createTestTask({ id: 'task-1' });
      const task2 = createTestTask({ id: 'task-2' });
      addTaskToStore(task1);
      addTaskToStore(task2);

      let capturedId: string | null = null;
      const onRequestDelete = vi.fn((id: string) => {
        capturedId = id;
      });

      const { rerender } = renderHook(
        ({ selectedTaskId }) =>
          useTaskShortcuts({
            selectedTaskId,
            onRequestDelete,
          }),
        {
          wrapper: createWrapper(),
          initialProps: { selectedTaskId: task1.id },
        }
      );

      // Press Delete with task1 selected
      dispatchKeyDown('Delete');

      // Captured ID should be task1
      expect(capturedId).toBe(task1.id);

      // Change selection to task2
      rerender({ selectedTaskId: task2.id });

      // The captured ID should still be task1 (it was captured at keypress time)
      expect(capturedId).toBe(task1.id);
    });
  });
});
