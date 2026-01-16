// src/lib/utils/reorder.test.ts
import { describe, it, expect } from 'vitest';
import { reorderByIndex, normalizeOrder } from './reorder';

describe('reorderByIndex', () => {
  it('moves item down (higher index)', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = reorderByIndex(items, 0, 2);

    expect(result.changed).toBe(true);
    expect(result.items).toEqual(['b', 'c', 'a', 'd']);
  });

  it('moves item up (lower index)', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = reorderByIndex(items, 2, 0);

    expect(result.changed).toBe(true);
    expect(result.items).toEqual(['c', 'a', 'b', 'd']);
  });

  it('moves item to adjacent position down', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = reorderByIndex(items, 1, 2);

    expect(result.changed).toBe(true);
    expect(result.items).toEqual(['a', 'c', 'b', 'd']);
  });

  it('moves item to adjacent position up', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = reorderByIndex(items, 2, 1);

    expect(result.changed).toBe(true);
    expect(result.items).toEqual(['a', 'c', 'b', 'd']);
  });

  it('returns unchanged array for same index (no-op)', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = reorderByIndex(items, 1, 1);

    expect(result.changed).toBe(false);
    expect(result.items).toEqual(['a', 'b', 'c', 'd']);
  });

  it('returns unchanged array for negative fromIndex', () => {
    const items = ['a', 'b', 'c'];
    const result = reorderByIndex(items, -1, 1);

    expect(result.changed).toBe(false);
    expect(result.items).toEqual(['a', 'b', 'c']);
  });

  it('returns unchanged array for fromIndex out of bounds', () => {
    const items = ['a', 'b', 'c'];
    const result = reorderByIndex(items, 5, 1);

    expect(result.changed).toBe(false);
    expect(result.items).toEqual(['a', 'b', 'c']);
  });

  it('returns unchanged array for negative toIndex', () => {
    const items = ['a', 'b', 'c'];
    const result = reorderByIndex(items, 1, -1);

    expect(result.changed).toBe(false);
    expect(result.items).toEqual(['a', 'b', 'c']);
  });

  it('returns unchanged array for toIndex out of bounds', () => {
    const items = ['a', 'b', 'c'];
    const result = reorderByIndex(items, 1, 10);

    expect(result.changed).toBe(false);
    expect(result.items).toEqual(['a', 'b', 'c']);
  });

  it('handles empty array', () => {
    const items: string[] = [];
    const result = reorderByIndex(items, 0, 1);

    expect(result.changed).toBe(false);
    expect(result.items).toEqual([]);
  });

  it('handles single item array', () => {
    const items = ['a'];
    const result = reorderByIndex(items, 0, 0);

    expect(result.changed).toBe(false);
    expect(result.items).toEqual(['a']);
  });

  it('does not mutate original array', () => {
    const items = ['a', 'b', 'c', 'd'];
    const original = [...items];
    reorderByIndex(items, 0, 2);

    expect(items).toEqual(original);
  });

  it('works with object arrays', () => {
    const items = [
      { id: 1, name: 'first' },
      { id: 2, name: 'second' },
      { id: 3, name: 'third' },
    ];
    const result = reorderByIndex(items, 2, 0);

    expect(result.changed).toBe(true);
    expect(result.items.map((i) => i.id)).toEqual([3, 1, 2]);
  });

  it('moves first item to last position', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = reorderByIndex(items, 0, 3);

    expect(result.changed).toBe(true);
    expect(result.items).toEqual(['b', 'c', 'd', 'a']);
  });

  it('moves last item to first position', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = reorderByIndex(items, 3, 0);

    expect(result.changed).toBe(true);
    expect(result.items).toEqual(['d', 'a', 'b', 'c']);
  });
});

describe('normalizeOrder', () => {
  it('normalizes order values to 0..n-1 sequence', () => {
    const items = [
      { id: 'a', order: 5 },
      { id: 'b', order: 1 },
      { id: 'c', order: 10 },
    ];
    const result = normalizeOrder(items);

    expect(result.map((i) => i.order)).toEqual([0, 1, 2]);
  });

  it('preserves item identity for unchanged order values', () => {
    const items = [
      { id: 'a', order: 0 },
      { id: 'b', order: 1 },
      { id: 'c', order: 2 },
    ];
    const result = normalizeOrder(items);

    // Items that already have correct order should be same reference
    expect(result[0]).toBe(items[0]);
    expect(result[1]).toBe(items[1]);
    expect(result[2]).toBe(items[2]);
  });

  it('creates new objects only for items with changed order', () => {
    const items = [
      { id: 'a', order: 0 },
      { id: 'b', order: 5 }, // This one needs update
      { id: 'c', order: 2 },
    ];
    const result = normalizeOrder(items);

    expect(result[0]).toBe(items[0]); // order 0 -> 0 (unchanged)
    expect(result[1]).not.toBe(items[1]); // order 5 -> 1 (changed)
    expect(result[2]).toBe(items[2]); // order 2 -> 2 (unchanged)
    expect(result[1]!.order).toBe(1);
  });

  it('handles empty array', () => {
    const items: { order: number }[] = [];
    const result = normalizeOrder(items);

    expect(result).toEqual([]);
  });

  it('handles single item array', () => {
    const items = [{ id: 'a', order: 99 }];
    const result = normalizeOrder(items);

    expect(result[0]!.order).toBe(0);
  });

  it('fixes duplicate order values', () => {
    const items = [
      { id: 'a', order: 1 },
      { id: 'b', order: 1 },
      { id: 'c', order: 1 },
    ];
    const result = normalizeOrder(items);

    expect(result.map((i) => i.order)).toEqual([0, 1, 2]);
  });

  it('fixes gaps in order values', () => {
    const items = [
      { id: 'a', order: 0 },
      { id: 'b', order: 5 },
      { id: 'c', order: 100 },
    ];
    const result = normalizeOrder(items);

    expect(result.map((i) => i.order)).toEqual([0, 1, 2]);
  });

  it('preserves other properties', () => {
    const items = [
      { id: 'a', order: 5, title: 'First' },
      { id: 'b', order: 10, title: 'Second' },
    ];
    const result = normalizeOrder(items);

    expect(result[0]!.id).toBe('a');
    expect(result[0]!.title).toBe('First');
    expect(result[1]!.id).toBe('b');
    expect(result[1]!.title).toBe('Second');
  });

  it('does not mutate original array', () => {
    const items = [
      { id: 'a', order: 5 },
      { id: 'b', order: 10 },
    ];
    const originalOrder = items.map((i) => i.order);
    normalizeOrder(items);

    expect(items.map((i) => i.order)).toEqual(originalOrder);
  });
});
