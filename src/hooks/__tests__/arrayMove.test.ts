// src/hooks/__tests__/arrayMove.test.ts
import { describe, it, expect } from 'vitest';
import { arrayMove } from '@dnd-kit/sortable';

describe('arrayMove utility', () => {
  it('correctly reorders array when moving item from index 2 to index 0', () => {
    const original = ['a', 'b', 'c', 'd'];
    const result = arrayMove(original, 2, 0);

    // 'c' (originally at index 2) should now be at index 0
    expect(result).toEqual(['c', 'a', 'b', 'd']);
  });

  it('correctly reorders array when moving item from index 0 to index 2', () => {
    const original = ['a', 'b', 'c', 'd'];
    const result = arrayMove(original, 0, 2);

    // 'a' (originally at index 0) should now be at index 2
    expect(result).toEqual(['b', 'c', 'a', 'd']);
  });

  it('returns identical array when moving to same position', () => {
    const original = ['a', 'b', 'c'];
    const result = arrayMove(original, 1, 1);

    expect(result).toEqual(['a', 'b', 'c']);
  });

  it('correctly handles moving to last position', () => {
    const original = ['a', 'b', 'c', 'd'];
    const result = arrayMove(original, 0, 3);

    expect(result).toEqual(['b', 'c', 'd', 'a']);
  });

  it('correctly handles moving from last position', () => {
    const original = ['a', 'b', 'c', 'd'];
    const result = arrayMove(original, 3, 0);

    expect(result).toEqual(['d', 'a', 'b', 'c']);
  });

  it('returns new array reference (immutable)', () => {
    const original = ['a', 'b', 'c'];
    const result = arrayMove(original, 0, 2);

    expect(result).not.toBe(original);
  });

  it('works with task ID strings', () => {
    const taskIds = ['task-1', 'task-2', 'task-3', 'task-4'];
    const result = arrayMove(taskIds, 2, 0);

    expect(result).toEqual(['task-3', 'task-1', 'task-2', 'task-4']);
  });

  it('correctly handles adjacent swap forward', () => {
    const original = ['a', 'b', 'c'];
    const result = arrayMove(original, 0, 1);

    expect(result).toEqual(['b', 'a', 'c']);
  });

  it('correctly handles adjacent swap backward', () => {
    const original = ['a', 'b', 'c'];
    const result = arrayMove(original, 1, 0);

    expect(result).toEqual(['b', 'a', 'c']);
  });
});
