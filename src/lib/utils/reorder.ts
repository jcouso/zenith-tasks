// src/lib/utils/reorder.ts

/**
 * Result type for reorder operations.
 * Returns the new array and whether a change was made.
 */
export interface ReorderResult<T> {
  /** The (potentially) reordered items */
  items: T[];
  /** Whether the order actually changed */
  changed: boolean;
}

/**
 * Reorders items by moving an item from fromIndex to toIndex.
 * Handles both upward and downward moves correctly.
 *
 * @param items - The array of items to reorder
 * @param fromIndex - Index of the item to move
 * @param toIndex - Index to move the item to
 * @returns ReorderResult with new array and changed flag
 *
 * @example
 * ```ts
 * const items = ['a', 'b', 'c', 'd'];
 *
 * // Move 'c' (index 2) to position 0
 * reorderByIndex(items, 2, 0); // ['c', 'a', 'b', 'd']
 *
 * // Move 'a' (index 0) to position 2
 * reorderByIndex(items, 0, 2); // ['b', 'c', 'a', 'd']
 * ```
 */
export function reorderByIndex<T>(
  items: readonly T[],
  fromIndex: number,
  toIndex: number
): ReorderResult<T> {
  // No-op: same index
  if (fromIndex === toIndex) {
    return { items: [...items], changed: false };
  }

  // Invalid: fromIndex out of bounds
  if (fromIndex < 0 || fromIndex >= items.length) {
    return { items: [...items], changed: false };
  }

  // Invalid: toIndex out of bounds
  if (toIndex < 0 || toIndex >= items.length) {
    return { items: [...items], changed: false };
  }

  // Perform the reorder
  const result = [...items];
  const [removed] = result.splice(fromIndex, 1);
  // removed is guaranteed to exist since we validated fromIndex bounds above
  // Using 'as T' assertion since splice returns T[] and we know the element exists
  result.splice(toIndex, 0, removed as T);

  return { items: result, changed: true };
}

/**
 * Normalizes order fields to a 0..n-1 sequence.
 * Only creates new objects for items whose order has changed.
 *
 * @param items - Array of items with order property
 * @returns New array with normalized order values
 *
 * @example
 * ```ts
 * const items = [
 *   { id: 'a', order: 5 },
 *   { id: 'b', order: 1 },
 *   { id: 'c', order: 10 }
 * ];
 * normalizeOrder(items);
 * // [{ id: 'a', order: 0 }, { id: 'b', order: 1 }, { id: 'c', order: 2 }]
 * ```
 */
export function normalizeOrder<T extends { order: number }>(items: readonly T[]): T[] {
  return items.map((item, index) => (item.order === index ? item : { ...item, order: index }));
}
