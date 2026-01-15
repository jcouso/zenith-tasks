// src/lib/validation/__tests__/taskSchema.test.ts

import { describe, it, expect } from 'vitest';
import {
  taskStatusSchema,
  taskPrioritySchema,
  tagsArraySchema,
  noteSchema,
  noteInputSchema,
  taskSchema,
  taskInputSchema,
  taskUpdateSchema,
  createTaskInputSchema,
  TASK_STATUSES,
  TASK_PRIORITIES,
} from '../taskSchema';
import { TASK_CONSTRAINTS } from '@/types';

const validUUID = '550e8400-e29b-41d4-a716-446655440000';
const validTimestamp = '2024-01-15T10:30:00Z';

describe('taskStatusSchema', () => {
  it('accepts all valid status values', () => {
    for (const status of TASK_STATUSES) {
      expect(taskStatusSchema.safeParse(status).success).toBe(true);
    }
  });

  it('rejects invalid status values', () => {
    expect(taskStatusSchema.safeParse('pending').success).toBe(false);
    expect(taskStatusSchema.safeParse('completed').success).toBe(false);
    expect(taskStatusSchema.safeParse('').success).toBe(false);
  });
});

describe('taskPrioritySchema', () => {
  it('accepts all valid priority values', () => {
    for (const priority of TASK_PRIORITIES) {
      expect(taskPrioritySchema.safeParse(priority).success).toBe(true);
    }
  });

  it('rejects invalid priority values', () => {
    expect(taskPrioritySchema.safeParse('p0').success).toBe(false);
    expect(taskPrioritySchema.safeParse('p5').success).toBe(false);
    expect(taskPrioritySchema.safeParse('high').success).toBe(false);
    expect(taskPrioritySchema.safeParse(1).success).toBe(false);
  });
});

describe('tagsArraySchema', () => {
  it('accepts valid tags array', () => {
    const tags = ['work', 'urgent', 'backend'];
    expect(tagsArraySchema.safeParse(tags).success).toBe(true);
  });

  it('accepts empty tags array', () => {
    expect(tagsArraySchema.safeParse([]).success).toBe(true);
  });

  it('rejects array with more than 10 tags', () => {
    const tags = Array.from({ length: 11 }, (_, i) => `tag${String(i)}`);
    const result = tagsArraySchema.safeParse(tags);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]!.message).toContain(
        `Cannot have more than ${String(TASK_CONSTRAINTS.MAX_TAGS_PER_TASK)} tags`
      );
    }
  });

  it('accepts exactly 10 tags', () => {
    const tags = Array.from({ length: 10 }, (_, i) => `tag${String(i)}`);
    expect(tagsArraySchema.safeParse(tags).success).toBe(true);
  });

  it('rejects invalid tag values', () => {
    const invalidTags = ['valid', '@invalid', 'ok'];
    expect(tagsArraySchema.safeParse(invalidTags).success).toBe(false);
  });
});

describe('noteSchema', () => {
  it('accepts valid note', () => {
    const note = {
      id: validUUID,
      content: 'This is a note',
      createdAt: validTimestamp,
    };

    const result = noteSchema.safeParse(note);
    expect(result.success).toBe(true);
  });

  it('requires content', () => {
    const noContent = {
      id: validUUID,
      content: '',
      createdAt: validTimestamp,
    };

    const result = noteSchema.safeParse(noContent);
    expect(result.success).toBe(false);
  });

  it('requires valid UUID for id', () => {
    const invalidId = {
      id: 'not-uuid',
      content: 'Note content',
      createdAt: validTimestamp,
    };

    const result = noteSchema.safeParse(invalidId);
    expect(result.success).toBe(false);
  });

  it('requires valid timestamp for createdAt', () => {
    const invalidTimestamp = {
      id: validUUID,
      content: 'Note content',
      createdAt: '2024-01-15',
    };

    const result = noteSchema.safeParse(invalidTimestamp);
    expect(result.success).toBe(false);
  });
});

describe('noteInputSchema', () => {
  it('accepts valid note input', () => {
    const input = { content: 'New note' };
    const result = noteInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('requires content', () => {
    const empty = { content: '' };
    const result = noteInputSchema.safeParse(empty);
    expect(result.success).toBe(false);
  });

  it('trims content', () => {
    const whitespace = { content: '  Note with spaces  ' };
    const result = noteInputSchema.safeParse(whitespace);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.content).toBe('Note with spaces');
    }
  });
});

describe('taskSchema', () => {
  const validTask = {
    id: validUUID,
    title: 'Complete project',
    description: 'Finish all tasks',
    status: 'inbox' as const,
    priority: 'p2' as const,
    dueDate: '2024-01-20',
    dueTime: '14:00',
    tags: ['work', 'urgent'],
    project: 'backend',
    recurrence: null,
    subtasks: [],
    notes: [],
    createdAt: validTimestamp,
    updatedAt: validTimestamp,
    completedAt: null,
    order: 0,
  };

  it('accepts valid complete task', () => {
    const result = taskSchema.safeParse(validTask);
    expect(result.success).toBe(true);
  });

  it('accepts task with null optional fields', () => {
    const taskWithNulls = {
      ...validTask,
      description: null,
      dueDate: null,
      dueTime: null,
      project: null,
    };

    const result = taskSchema.safeParse(taskWithNulls);
    expect(result.success).toBe(true);
  });

  it('requires title', () => {
    const noTitle = { ...validTask, title: '' };
    const result = taskSchema.safeParse(noTitle);
    expect(result.success).toBe(false);
  });

  it('validates title min length (1 char after trim)', () => {
    const shortTitle = { ...validTask, title: 'a' };
    expect(taskSchema.safeParse(shortTitle).success).toBe(true);

    const emptyAfterTrim = { ...validTask, title: '   ' };
    expect(taskSchema.safeParse(emptyAfterTrim).success).toBe(false);
  });

  it('validates title max length (200 chars)', () => {
    const maxTitle = { ...validTask, title: 'a'.repeat(200) };
    expect(taskSchema.safeParse(maxTitle).success).toBe(true);

    const tooLong = { ...validTask, title: 'a'.repeat(201) };
    expect(taskSchema.safeParse(tooLong).success).toBe(false);
  });

  it('validates description max length (5000 chars)', () => {
    const maxDesc = { ...validTask, description: 'a'.repeat(5000) };
    expect(taskSchema.safeParse(maxDesc).success).toBe(true);

    const tooLong = { ...validTask, description: 'a'.repeat(5001) };
    expect(taskSchema.safeParse(tooLong).success).toBe(false);
  });

  it('validates status enum', () => {
    const invalidStatus = { ...validTask, status: 'pending' };
    expect(taskSchema.safeParse(invalidStatus).success).toBe(false);
  });

  it('validates priority enum', () => {
    const invalidPriority = { ...validTask, priority: 'high' };
    expect(taskSchema.safeParse(invalidPriority).success).toBe(false);
  });

  it('validates dueTime requires dueDate', () => {
    const timeWithoutDate = {
      ...validTask,
      dueDate: null,
      dueTime: '14:00',
    };

    const result = taskSchema.safeParse(timeWithoutDate);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]!.message).toBe('Due time requires a due date to be set first');
      expect(result.error.issues[0]!.path).toEqual(['dueTime']);
    }
  });

  it('allows dueTime to be null when dueDate is set', () => {
    const dateOnly = {
      ...validTask,
      dueDate: '2024-01-20',
      dueTime: null,
    };

    expect(taskSchema.safeParse(dateOnly).success).toBe(true);
  });

  it('allows both dueDate and dueTime to be null', () => {
    const noDateTime = {
      ...validTask,
      dueDate: null,
      dueTime: null,
    };

    expect(taskSchema.safeParse(noDateTime).success).toBe(true);
  });

  it('validates tags array max items', () => {
    const tooManyTags = {
      ...validTask,
      tags: Array.from({ length: 11 }, (_, i) => `tag${String(i)}`),
    };

    expect(taskSchema.safeParse(tooManyTags).success).toBe(false);
  });

  it('validates subtasks array', () => {
    const withSubtasks = {
      ...validTask,
      subtasks: [{ id: validUUID, title: 'Subtask 1', completed: false, order: 0 }],
    };

    expect(taskSchema.safeParse(withSubtasks).success).toBe(true);
  });

  it('validates recurrence', () => {
    const withRecurrence = {
      ...validTask,
      recurrence: {
        type: 'daily',
        interval: 1,
      },
    };

    expect(taskSchema.safeParse(withRecurrence).success).toBe(true);
  });

  it('validates order is non-negative integer', () => {
    const negativeOrder = { ...validTask, order: -1 };
    expect(taskSchema.safeParse(negativeOrder).success).toBe(false);

    const floatOrder = { ...validTask, order: 1.5 };
    expect(taskSchema.safeParse(floatOrder).success).toBe(false);
  });
});

describe('taskInputSchema', () => {
  it('accepts minimal task input (title only)', () => {
    const minimal = { title: 'New task' };
    const result = taskInputSchema.safeParse(minimal);
    expect(result.success).toBe(true);
  });

  it('accepts full task input', () => {
    const full = {
      title: 'Full task',
      description: 'Description',
      status: 'today',
      priority: 'p1',
      dueDate: '2024-01-20',
      dueTime: '14:00',
      tags: ['work'],
      project: 'frontend',
      recurrence: { type: 'daily', interval: 1 },
      subtasks: [{ title: 'Sub', completed: false, order: 0 }],
      notes: [{ content: 'Note' }],
      order: 5,
    };

    const result = taskInputSchema.safeParse(full);
    expect(result.success).toBe(true);
  });

  it('validates dueTime requires dueDate', () => {
    const timeWithoutDate = {
      title: 'Task',
      dueTime: '14:00',
    };

    const result = taskInputSchema.safeParse(timeWithoutDate);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]!.message).toBe('Due time requires a due date to be set first');
    }
  });

  it('allows dueTime with dueDate', () => {
    const withBoth = {
      title: 'Task',
      dueDate: '2024-01-20',
      dueTime: '14:00',
    };

    expect(taskInputSchema.safeParse(withBoth).success).toBe(true);
  });

  it('allows omitting optional fields', () => {
    const result = taskInputSchema.safeParse({ title: 'Just title' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe('Just title');
      expect(result.data.description).toBeUndefined();
      expect(result.data.status).toBeUndefined();
    }
  });
});

describe('taskUpdateSchema', () => {
  it('requires id field', () => {
    const noId = { title: 'Updated' };
    expect(taskUpdateSchema.safeParse(noId).success).toBe(false);
  });

  it('accepts update with only id', () => {
    const idOnly = { id: validUUID };
    expect(taskUpdateSchema.safeParse(idOnly).success).toBe(true);
  });

  it('accepts partial updates', () => {
    const partial = {
      id: validUUID,
      title: 'Updated title',
    };

    expect(taskUpdateSchema.safeParse(partial).success).toBe(true);
  });

  it('validates updated fields', () => {
    const invalidTitle = {
      id: validUUID,
      title: '',
    };

    expect(taskUpdateSchema.safeParse(invalidTitle).success).toBe(false);
  });

  it('validates dueTime with null dueDate', () => {
    const invalidUpdate = {
      id: validUUID,
      dueDate: null,
      dueTime: '14:00',
    };

    const result = taskUpdateSchema.safeParse(invalidUpdate);
    expect(result.success).toBe(false);
  });

  it('allows updating dueTime when dueDate is also set', () => {
    const validUpdate = {
      id: validUUID,
      dueDate: '2024-01-20',
      dueTime: '14:00',
    };

    expect(taskUpdateSchema.safeParse(validUpdate).success).toBe(true);
  });
});

describe('createTaskInputSchema factory', () => {
  it('applies default status when not provided', () => {
    const schema = createTaskInputSchema({ status: 'today' });
    const result = schema.safeParse({ title: 'New task' });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe('today');
    }
  });

  it('applies default priority when not provided', () => {
    const schema = createTaskInputSchema({ priority: 'p2' });
    const result = schema.safeParse({ title: 'New task' });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.priority).toBe('p2');
    }
  });

  it('preserves explicit status over default', () => {
    const schema = createTaskInputSchema({ status: 'inbox' });
    const result = schema.safeParse({ title: 'Task', status: 'someday' });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe('someday');
    }
  });

  it('uses inbox as fallback when no default provided', () => {
    const schema = createTaskInputSchema();
    const result = schema.safeParse({ title: 'Task' });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe('inbox');
      expect(result.data.priority).toBe('p4');
    }
  });
});

describe('Error messages', () => {
  it('provides user-friendly error for required title', () => {
    const result = taskInputSchema.safeParse({ title: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]!.message).toBe('Task title is required');
    }
  });

  it('provides user-friendly error for title too long', () => {
    const result = taskInputSchema.safeParse({
      title: 'a'.repeat(201),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]!.message).toBe('Task title must be at most 200 characters');
    }
  });

  it('provides user-friendly error for dueTime without dueDate', () => {
    const result = taskInputSchema.safeParse({
      title: 'Task',
      dueTime: '14:00',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]!.message).toBe('Due time requires a due date to be set first');
    }
  });
});

describe('Type alignment', () => {
  it('taskSchema inferred type matches Task interface', () => {
    const validTask = {
      id: validUUID,
      title: 'Test',
      description: null,
      status: 'inbox' as const,
      priority: 'p4' as const,
      dueDate: null,
      dueTime: null,
      tags: [],
      project: null,
      recurrence: null,
      subtasks: [],
      notes: [],
      createdAt: validTimestamp,
      updatedAt: validTimestamp,
      completedAt: null,
      order: 0,
    };

    const result = taskSchema.safeParse(validTask);
    expect(result.success).toBe(true);

    if (result.success) {
      // Verify all expected properties exist
      expect(result.data).toHaveProperty('id');
      expect(result.data).toHaveProperty('title');
      expect(result.data).toHaveProperty('description');
      expect(result.data).toHaveProperty('status');
      expect(result.data).toHaveProperty('priority');
      expect(result.data).toHaveProperty('dueDate');
      expect(result.data).toHaveProperty('dueTime');
      expect(result.data).toHaveProperty('tags');
      expect(result.data).toHaveProperty('project');
      expect(result.data).toHaveProperty('recurrence');
      expect(result.data).toHaveProperty('subtasks');
      expect(result.data).toHaveProperty('notes');
      expect(result.data).toHaveProperty('createdAt');
      expect(result.data).toHaveProperty('updatedAt');
      expect(result.data).toHaveProperty('completedAt');
      expect(result.data).toHaveProperty('order');
    }
  });

  it('nested validation errors have correct paths', () => {
    const invalidSubtask = {
      id: validUUID,
      title: 'Task',
      description: null,
      status: 'inbox',
      priority: 'p4',
      dueDate: null,
      dueTime: null,
      tags: [],
      project: null,
      recurrence: null,
      subtasks: [
        {
          id: 'invalid-uuid',
          title: 'Sub',
          completed: false,
          order: 0,
        },
      ],
      notes: [],
      createdAt: validTimestamp,
      updatedAt: validTimestamp,
      completedAt: null,
      order: 0,
    };

    const result = taskSchema.safeParse(invalidSubtask);
    expect(result.success).toBe(false);
    if (!result.success) {
      const subtaskError = result.error.issues.find((i) => i.path.includes('subtasks'));
      expect(subtaskError).toBeDefined();
      expect(subtaskError?.path).toEqual(['subtasks', 0, 'id']);
    }
  });
});
