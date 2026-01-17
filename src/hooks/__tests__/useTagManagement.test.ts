// src/hooks/__tests__/useTagManagement.test.ts

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTagManagement } from '../useTagManagement';
import { useTaskStore } from '@/stores/taskStore';
import type { Task, TaskStatus, TaskPriority } from '@/types';

// Helper to create a mock task
function createMockTask(overrides: Partial<Task> = {}): Task {
  const id = overrides.id ?? `task-${Math.random().toString(36).slice(2)}`;
  return {
    id,
    title: `Task ${id}`,
    description: null,
    status: 'inbox' as TaskStatus,
    priority: 'p3' as TaskPriority,
    dueDate: null,
    dueTime: null,
    tags: [],
    project: null,
    recurrence: null,
    subtasks: [],
    notes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: null,
    order: 0,
    ...overrides,
  };
}

// Reset store between tests
function resetStore() {
  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: false,
    isHydrated: true,
    hydrateError: null,
  });
}

describe('useTagManagement', () => {
  beforeEach(() => {
    resetStore();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getTagStats', () => {
    it('returns correct counts for each tag', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work', 'urgent'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['work'], order: 1 }),
        'task-3': createMockTask({ id: 'task-3', tags: ['home'], order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      expect(result.current.tagStats).toHaveLength(3);

      const workTag = result.current.tagStats.find((t) => t.canonical === 'work');
      expect(workTag).toBeDefined();
      expect(workTag?.count).toBe(2);

      const urgentTag = result.current.tagStats.find((t) => t.canonical === 'urgent');
      expect(urgentTag).toBeDefined();
      expect(urgentTag?.count).toBe(1);

      const homeTag = result.current.tagStats.find((t) => t.canonical === 'home');
      expect(homeTag).toBeDefined();
      expect(homeTag?.count).toBe(1);
    });

    it('excludes archived tasks from tag counts', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], status: 'inbox', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['work'], status: 'archived', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      const workTag = result.current.tagStats.find((t) => t.canonical === 'work');
      expect(workTag?.count).toBe(1);
    });

    it('returns empty array when no tags exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: [], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      expect(result.current.tagStats).toHaveLength(0);
    });

    it('getTagStats returns stats for specific tag', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['work'], order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      const stats = result.current.getTagStats('work');
      expect(stats).toBeDefined();
      expect(stats?.count).toBe(2);
      expect(stats?.taskIds).toHaveLength(2);
    });
  });

  describe('renameTag', () => {
    it('updates all tasks with that tag', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work', 'urgent'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['work'], order: 1 }),
        'task-3': createMockTask({ id: 'task-3', tags: ['home'], order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      await act(async () => {
        const renameResult = await result.current.renameTag('work', 'office');
        expect(renameResult.affected).toBe(2);
      });

      // Verify the tags were updated
      const state = useTaskStore.getState();
      expect(state.tasks['task-1']?.tags).toContain('office');
      expect(state.tasks['task-1']?.tags).not.toContain('work');
      expect(state.tasks['task-2']?.tags).toContain('office');
      expect(state.tasks['task-3']?.tags).toContain('home');
      expect(state.tasks['task-3']?.tags).not.toContain('office');
    });

    it('validates new name is not empty', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      await act(async () => {
        await expect(result.current.renameTag('work', '')).rejects.toThrow(
          'Tag name cannot be empty'
        );
      });

      // Verify error state
      expect(result.current.error).toBe('Tag name cannot be empty');
    });

    it('validates new name with only whitespace is rejected', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      await act(async () => {
        await expect(result.current.renameTag('work', '   ')).rejects.toThrow(
          'Tag name cannot be empty'
        );
      });
    });

    it('handles case sensitivity correctly - same case is no-op', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      await act(async () => {
        const renameResult = await result.current.renameTag('work', 'work');
        expect(renameResult.affected).toBe(0);
      });
    });

    it('handles case change (Work to work) as no-op', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['Work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      await act(async () => {
        const renameResult = await result.current.renameTag('Work', 'work');
        expect(renameResult.affected).toBe(0);
      });
    });

    it('handles renaming to existing tag by merging and deduplicating', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          tags: ['urgent', 'work'],
          order: 0,
        }),
        'task-2': createMockTask({ id: 'task-2', tags: ['urgent'], order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      await act(async () => {
        const renameResult = await result.current.renameTag('urgent', 'work');
        expect(renameResult.affected).toBe(2);
      });

      // Task 1 had both tags, should now only have 'work' (deduplicated)
      const state = useTaskStore.getState();
      expect(state.tasks['task-1']?.tags).toEqual(['work']);
      expect(state.tasks['task-2']?.tags).toEqual(['work']);
    });

    it('sets isRenaming during operation', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      expect(result.current.isRenaming).toBe(false);

      let renamePromise: Promise<unknown>;
      act(() => {
        renamePromise = result.current.renameTag('work', 'office');
      });

      // isRenaming should be true during operation
      expect(result.current.isRenaming).toBe(true);

      await act(async () => {
        await renamePromise;
      });

      expect(result.current.isRenaming).toBe(false);
    });
  });

  describe('deleteTag', () => {
    it('removes tag from all tasks', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work', 'urgent'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['work'], order: 1 }),
        'task-3': createMockTask({ id: 'task-3', tags: ['home'], order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      await act(async () => {
        const deleteResult = await result.current.deleteTag('work');
        expect(deleteResult.affected).toBe(2);
      });

      const state = useTaskStore.getState();
      expect(state.tasks['task-1']?.tags).toEqual(['urgent']);
      expect(state.tasks['task-2']?.tags).toEqual([]);
      expect(state.tasks['task-3']?.tags).toEqual(['home']);
    });

    it('handles tasks with single tag (results in empty array)', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      await act(async () => {
        const deleteResult = await result.current.deleteTag('work');
        expect(deleteResult.affected).toBe(1);
      });

      const state = useTaskStore.getState();
      expect(state.tasks['task-1']?.tags).toEqual([]);
    });

    it('returns affected count of 0 for non-existent tag', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      await act(async () => {
        const deleteResult = await result.current.deleteTag('nonexistent');
        expect(deleteResult.affected).toBe(0);
      });
    });

    it('deletes case-insensitively', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['Work'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['WORK'], order: 1 }),
        'task-3': createMockTask({ id: 'task-3', tags: ['work'], order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      await act(async () => {
        const deleteResult = await result.current.deleteTag('work');
        expect(deleteResult.affected).toBe(3);
      });

      const state = useTaskStore.getState();
      expect(state.tasks['task-1']?.tags).toEqual([]);
      expect(state.tasks['task-2']?.tags).toEqual([]);
      expect(state.tasks['task-3']?.tags).toEqual([]);
    });

    it('sets isDeleting during operation', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      expect(result.current.isDeleting).toBe(false);

      let deletePromise: Promise<unknown>;
      act(() => {
        deletePromise = result.current.deleteTag('work');
      });

      expect(result.current.isDeleting).toBe(true);

      await act(async () => {
        await deletePromise;
      });

      expect(result.current.isDeleting).toBe(false);
    });
  });

  describe('error handling', () => {
    it('clearError clears the error state', async () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { result } = renderHook(() => useTagManagement());

      // Trigger an error
      await act(async () => {
        try {
          await result.current.renameTag('work', '');
        } catch {
          // Expected
        }
      });

      expect(result.current.error).toBe('Tag name cannot be empty');

      // Clear the error
      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });
  });
});
