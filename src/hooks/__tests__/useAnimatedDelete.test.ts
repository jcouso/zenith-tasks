// src/hooks/__tests__/useAnimatedDelete.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAnimatedDelete } from '../useAnimatedDelete';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { ANIMATION_DURATION_MS } from '@/lib/constants/animation';

// Mock the stores
vi.mock('@/stores/uiStore', () => ({
  useUIStore: vi.fn(),
}));

vi.mock('@/stores/taskStore', () => ({
  useTaskStore: vi.fn(),
}));

describe('useAnimatedDelete', () => {
  const mockMarkTaskRemoving = vi.fn();
  const mockClearRemovingTask = vi.fn();
  const mockDeleteTask = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();

    // Set up mock implementations with type-safe casts
    vi.mocked(useUIStore).mockImplementation((selector: unknown) => {
      if (typeof selector === 'function') {
        const mockState = {
          markTaskRemoving: mockMarkTaskRemoving,
          clearRemovingTask: mockClearRemovingTask,
        };
        return (selector as (state: typeof mockState) => unknown)(mockState);
      }
      return undefined;
    });

    vi.mocked(useTaskStore).mockImplementation((selector: unknown) => {
      if (typeof selector === 'function') {
        const mockState = {
          deleteTask: mockDeleteTask,
        };
        return (selector as (state: typeof mockState) => unknown)(mockState);
      }
      return undefined;
    });

    mockDeleteTask.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe('animatedDelete', () => {
    it('should mark task as removing immediately', () => {
      const { result } = renderHook(() => useAnimatedDelete());

      act(() => {
        void result.current.animatedDelete('task-123');
      });

      expect(mockMarkTaskRemoving).toHaveBeenCalledWith('task-123');
    });

    it('should delay actual deletion by ANIMATION_DURATION_MS', async () => {
      const { result } = renderHook(() => useAnimatedDelete());

      act(() => {
        void result.current.animatedDelete('task-123');
      });

      // Immediately after calling, deleteTask should not be called
      expect(mockDeleteTask).not.toHaveBeenCalled();

      // Advance timer by animation duration
      await act(async () => {
        await vi.advanceTimersByTimeAsync(ANIMATION_DURATION_MS);
      });

      // Now deleteTask should be called
      expect(mockDeleteTask).toHaveBeenCalledWith('task-123');
    });

    it('should clear removing state after animation completes', async () => {
      const { result } = renderHook(() => useAnimatedDelete());

      act(() => {
        void result.current.animatedDelete('task-123');
      });

      expect(mockClearRemovingTask).not.toHaveBeenCalled();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(ANIMATION_DURATION_MS);
      });

      expect(mockClearRemovingTask).toHaveBeenCalledWith('task-123');
    });

    it('should handle multiple tasks being deleted in sequence', async () => {
      const { result } = renderHook(() => useAnimatedDelete());

      act(() => {
        void result.current.animatedDelete('task-1');
        void result.current.animatedDelete('task-2');
      });

      expect(mockMarkTaskRemoving).toHaveBeenCalledWith('task-1');
      expect(mockMarkTaskRemoving).toHaveBeenCalledWith('task-2');

      await act(async () => {
        await vi.advanceTimersByTimeAsync(ANIMATION_DURATION_MS);
      });

      expect(mockDeleteTask).toHaveBeenCalledWith('task-1');
      expect(mockDeleteTask).toHaveBeenCalledWith('task-2');
    });

    it('should not allow duplicate pending deletes for same task', async () => {
      const { result } = renderHook(() => useAnimatedDelete());

      act(() => {
        void result.current.animatedDelete('task-123');
        void result.current.animatedDelete('task-123'); // Duplicate
      });

      // markTaskRemoving should only be called once
      expect(mockMarkTaskRemoving).toHaveBeenCalledTimes(1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(ANIMATION_DURATION_MS);
      });

      // deleteTask should only be called once
      expect(mockDeleteTask).toHaveBeenCalledTimes(1);
    });

    it('should handle deletion errors gracefully', async () => {
      const error = new Error('Delete failed');
      mockDeleteTask.mockRejectedValueOnce(error);

      const { result } = renderHook(() => useAnimatedDelete());

      let deletePromise: Promise<void>;
      let caughtError: unknown = null;

      act(() => {
        deletePromise = result.current.animatedDelete('task-123').catch((err: unknown) => {
          caughtError = err;
        });
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(ANIMATION_DURATION_MS);
      });

      // Wait for the promise to settle
      await act(async () => {
        await deletePromise;
      });

      // Verify the error was caught
      expect(caughtError).not.toBeNull();
      expect(caughtError).toBeInstanceOf(Error);
      expect((caughtError as Error).message).toBe('Delete failed');
    });
  });

  describe('cancelAnimatedDelete', () => {
    it('should cancel a pending animated delete', async () => {
      const { result } = renderHook(() => useAnimatedDelete());

      act(() => {
        void result.current.animatedDelete('task-123');
      });

      expect(mockMarkTaskRemoving).toHaveBeenCalledWith('task-123');

      act(() => {
        result.current.cancelAnimatedDelete('task-123');
      });

      expect(mockClearRemovingTask).toHaveBeenCalledWith('task-123');

      // Advance timer - deleteTask should NOT be called since we cancelled
      await act(async () => {
        await vi.advanceTimersByTimeAsync(ANIMATION_DURATION_MS);
      });

      expect(mockDeleteTask).not.toHaveBeenCalled();
    });

    it('should handle cancelling non-existent delete gracefully', () => {
      const { result } = renderHook(() => useAnimatedDelete());

      // Should not throw
      act(() => {
        result.current.cancelAnimatedDelete('non-existent-task');
      });

      expect(mockClearRemovingTask).not.toHaveBeenCalled();
    });
  });

  describe('cleanup on unmount', () => {
    it('should clean up pending timers on unmount', async () => {
      const { result, unmount } = renderHook(() => useAnimatedDelete());

      act(() => {
        void result.current.animatedDelete('task-123');
      });

      expect(mockMarkTaskRemoving).toHaveBeenCalledWith('task-123');

      // Unmount before timer fires
      unmount();

      // Advance timer
      await act(async () => {
        await vi.advanceTimersByTimeAsync(ANIMATION_DURATION_MS);
      });

      // deleteTask should not be called because we unmounted
      expect(mockDeleteTask).not.toHaveBeenCalled();
    });
  });
});
