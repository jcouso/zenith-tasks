// src/lib/validation/__tests__/subtaskSchema.test.ts

import { describe, it, expect } from 'vitest';
import {
  subtaskSchema,
  subtaskInputSchema,
  subtaskUpdateSchema,
  subtasksArraySchema,
  subtaskInputsArraySchema,
} from '../subtaskSchema';
import { TASK_CONSTRAINTS } from '@/types';

const validUUID = '550e8400-e29b-41d4-a716-446655440000';

describe('subtaskSchema', () => {
  it('accepts a valid complete subtask', () => {
    const validSubtask = {
      id: validUUID,
      title: 'Complete documentation',
      completed: false,
      order: 0,
    };

    const result = subtaskSchema.safeParse(validSubtask);
    expect(result.success).toBe(true);
  });

  it('accepts completed subtask', () => {
    const completedSubtask = {
      id: validUUID,
      title: 'Done task',
      completed: true,
      order: 5,
    };

    const result = subtaskSchema.safeParse(completedSubtask);
    expect(result.success).toBe(true);
  });

  it('requires id field', () => {
    const missingId = {
      title: 'No ID',
      completed: false,
      order: 0,
    };

    const result = subtaskSchema.safeParse(missingId);
    expect(result.success).toBe(false);
  });

  it('requires valid UUID for id', () => {
    const invalidId = {
      id: 'not-a-uuid',
      title: 'Invalid ID',
      completed: false,
      order: 0,
    };

    const result = subtaskSchema.safeParse(invalidId);
    expect(result.success).toBe(false);
  });

  it('requires title field', () => {
    const missingTitle = {
      id: validUUID,
      completed: false,
      order: 0,
    };

    const result = subtaskSchema.safeParse(missingTitle);
    expect(result.success).toBe(false);
  });

  it('rejects empty title', () => {
    const emptyTitle = {
      id: validUUID,
      title: '',
      completed: false,
      order: 0,
    };

    const result = subtaskSchema.safeParse(emptyTitle);
    expect(result.success).toBe(false);
  });

  it('rejects whitespace-only title', () => {
    const whitespaceTitle = {
      id: validUUID,
      title: '   ',
      completed: false,
      order: 0,
    };

    const result = subtaskSchema.safeParse(whitespaceTitle);
    expect(result.success).toBe(false);
  });

  it('rejects title exceeding 100 characters', () => {
    const longTitle = {
      id: validUUID,
      title: 'a'.repeat(101),
      completed: false,
      order: 0,
    };

    const result = subtaskSchema.safeParse(longTitle);
    expect(result.success).toBe(false);
  });

  it('accepts title with exactly 100 characters', () => {
    const maxTitle = {
      id: validUUID,
      title: 'a'.repeat(100),
      completed: false,
      order: 0,
    };

    const result = subtaskSchema.safeParse(maxTitle);
    expect(result.success).toBe(true);
  });

  it('trims title whitespace', () => {
    const whitespaceTitle = {
      id: validUUID,
      title: '  Trimmed title  ',
      completed: false,
      order: 0,
    };

    const result = subtaskSchema.safeParse(whitespaceTitle);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe('Trimmed title');
    }
  });

  it('rejects negative order', () => {
    const negativeOrder = {
      id: validUUID,
      title: 'Valid title',
      completed: false,
      order: -1,
    };

    const result = subtaskSchema.safeParse(negativeOrder);
    expect(result.success).toBe(false);
  });

  it('accepts zero order', () => {
    const zeroOrder = {
      id: validUUID,
      title: 'Valid title',
      completed: false,
      order: 0,
    };

    const result = subtaskSchema.safeParse(zeroOrder);
    expect(result.success).toBe(true);
  });

  it('rejects floating point order', () => {
    const floatOrder = {
      id: validUUID,
      title: 'Valid title',
      completed: false,
      order: 1.5,
    };

    const result = subtaskSchema.safeParse(floatOrder);
    expect(result.success).toBe(false);
  });
});

describe('subtaskInputSchema', () => {
  it('accepts valid input without id', () => {
    const validInput = {
      title: 'New subtask',
      completed: false,
      order: 0,
    };

    const result = subtaskInputSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it('does not require id field', () => {
    const input = {
      title: 'Subtask without id',
      completed: true,
      order: 3,
    };

    const result = subtaskInputSchema.safeParse(input);
    expect(result.success).toBe(true);
    // Verify id is not in the result
    if (result.success) {
      expect('id' in result.data).toBe(false);
    }
  });

  it('validates title length', () => {
    const longTitle = {
      title: 'a'.repeat(101),
      completed: false,
      order: 0,
    };

    const result = subtaskInputSchema.safeParse(longTitle);
    expect(result.success).toBe(false);
  });
});

describe('subtaskUpdateSchema', () => {
  it('accepts partial updates with just title', () => {
    const update = { title: 'Updated title' };
    const result = subtaskUpdateSchema.safeParse(update);
    expect(result.success).toBe(true);
  });

  it('accepts partial updates with just completed', () => {
    const update = { completed: true };
    const result = subtaskUpdateSchema.safeParse(update);
    expect(result.success).toBe(true);
  });

  it('accepts partial updates with just order', () => {
    const update = { order: 5 };
    const result = subtaskUpdateSchema.safeParse(update);
    expect(result.success).toBe(true);
  });

  it('accepts empty update object', () => {
    const result = subtaskUpdateSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('validates title when provided', () => {
    const update = { title: '' };
    const result = subtaskUpdateSchema.safeParse(update);
    expect(result.success).toBe(false);
  });
});

describe('subtasksArraySchema', () => {
  it('accepts empty array', () => {
    const result = subtasksArraySchema.safeParse([]);
    expect(result.success).toBe(true);
  });

  it('accepts array with valid subtasks', () => {
    const subtasks = [
      { id: validUUID, title: 'First', completed: false, order: 0 },
      {
        id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        title: 'Second',
        completed: true,
        order: 1,
      },
    ];

    const result = subtasksArraySchema.safeParse(subtasks);
    expect(result.success).toBe(true);
  });

  it('rejects array with more than 20 subtasks', () => {
    const subtasks = Array.from({ length: 21 }, (_, i) => ({
      id: validUUID,
      title: `Subtask ${String(i)}`,
      completed: false,
      order: i,
    }));

    const result = subtasksArraySchema.safeParse(subtasks);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]!.message).toContain(
        `Cannot have more than ${String(TASK_CONSTRAINTS.MAX_SUBTASKS)} subtasks`
      );
    }
  });

  it('accepts exactly 20 subtasks', () => {
    const subtasks = Array.from({ length: 20 }, (_, i) => ({
      id: validUUID,
      title: `Subtask ${String(i)}`,
      completed: false,
      order: i,
    }));

    const result = subtasksArraySchema.safeParse(subtasks);
    expect(result.success).toBe(true);
  });

  it('rejects array with invalid subtask', () => {
    const subtasks = [
      { id: validUUID, title: 'Valid', completed: false, order: 0 },
      { id: 'invalid', title: 'Invalid ID', completed: false, order: 1 },
    ];

    const result = subtasksArraySchema.safeParse(subtasks);
    expect(result.success).toBe(false);
  });
});

describe('subtaskInputsArraySchema', () => {
  it('accepts array of input subtasks without ids', () => {
    const inputs = [
      { title: 'First', completed: false, order: 0 },
      { title: 'Second', completed: true, order: 1 },
    ];

    const result = subtaskInputsArraySchema.safeParse(inputs);
    expect(result.success).toBe(true);
  });

  it('rejects more than 20 inputs', () => {
    const inputs = Array.from({ length: 21 }, (_, i) => ({
      title: `Subtask ${String(i)}`,
      completed: false,
      order: i,
    }));

    const result = subtaskInputsArraySchema.safeParse(inputs);
    expect(result.success).toBe(false);
  });
});

describe('Type alignment', () => {
  it('subtaskSchema inferred type matches Subtask interface', () => {
    // This is a compile-time check; if types don't match, TypeScript will error
    const validSubtask = {
      id: validUUID,
      title: 'Test',
      completed: false,
      order: 0,
    };

    const result = subtaskSchema.safeParse(validSubtask);
    expect(result.success).toBe(true);

    // Verify structure at runtime
    if (result.success) {
      expect(result.data).toHaveProperty('id');
      expect(result.data).toHaveProperty('title');
      expect(result.data).toHaveProperty('completed');
      expect(result.data).toHaveProperty('order');
    }
  });
});
