// src/lib/validation/__tests__/importSchema.test.ts

import { describe, it, expect } from 'vitest';
import {
  MAX_IMPORT_TASKS,
  MAX_TEXT_LINES,
  importModeSchema,
  importSourceSchema,
  importOptionsSchema,
  importValidationErrorSchema,
  importTaskSchema,
  jsonImportSchema,
  todoistTaskSchema,
  todoistImportSchema,
  plainTextImportSchema,
  todoistToImportTask,
} from '../importSchema';
import { TASK_CONSTRAINTS } from '@/types';

const validUUID = '550e8400-e29b-41d4-a716-446655440000';
const validUUID2 = '550e8400-e29b-41d4-a716-446655440001';
const validTimestamp = '2024-01-15T10:30:00Z';

// ============================================================================
// JSON Import Task Schema Tests
// ============================================================================

describe('importTaskSchema', () => {
  describe('valid JSON import with all fields', () => {
    it('passes validation with complete task object', () => {
      const fullTask = {
        id: validUUID,
        title: 'Complete project',
        description: 'Finish all tasks by end of month',
        status: 'today',
        priority: 'p1',
        dueDate: '2024-01-20',
        dueTime: '14:00',
        tags: ['work', 'urgent'],
        project: 'backend',
        recurrence: { type: 'daily', interval: 1 },
        subtasks: [{ id: validUUID2, title: 'Subtask 1', completed: false, order: 0 }],
        notes: [{ id: validUUID, content: 'Important note', createdAt: validTimestamp }],
        createdAt: validTimestamp,
        updatedAt: validTimestamp,
        completedAt: null,
        order: 5,
      };

      const result = importTaskSchema.safeParse(fullTask);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.title).toBe('Complete project');
        expect(result.data.status).toBe('today');
        expect(result.data.priority).toBe('p1');
        expect(result.data.tags).toEqual(['work', 'urgent']);
      }
    });
  });

  describe('valid JSON import with minimal fields', () => {
    it('passes with only required fields (title)', () => {
      const minimal = { title: 'Just a title' };

      const result = importTaskSchema.safeParse(minimal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.title).toBe('Just a title');
        // Check defaults
        expect(result.data.status).toBe('inbox');
        expect(result.data.priority).toBe('p4');
        expect(result.data.tags).toEqual([]);
        expect(result.data.subtasks).toEqual([]);
        expect(result.data.notes).toEqual([]);
      }
    });

    it('generates id if missing', () => {
      const noId = { title: 'Task without id' };
      const result = importTaskSchema.safeParse(noId);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBeUndefined(); // id remains undefined, to be generated during import
      }
    });
  });

  describe('invalid title length', () => {
    it('fails with empty title', () => {
      const emptyTitle = { title: '' };
      const result = importTaskSchema.safeParse(emptyTitle);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe('Task title is required');
      }
    });

    it('fails with whitespace-only title', () => {
      const whitespaceTitle = { title: '   ' };
      const result = importTaskSchema.safeParse(whitespaceTitle);
      expect(result.success).toBe(false);
    });

    it('fails with title > 200 chars', () => {
      const longTitle = { title: 'a'.repeat(201) };
      const result = importTaskSchema.safeParse(longTitle);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('200 characters');
      }
    });

    it('passes with exactly 200 char title', () => {
      const maxTitle = { title: 'a'.repeat(200) };
      const result = importTaskSchema.safeParse(maxTitle);
      expect(result.success).toBe(true);
    });
  });

  describe('invalid description length', () => {
    it('fails with description > 5000 chars', () => {
      const longDesc = {
        title: 'Task',
        description: 'a'.repeat(5001),
      };
      const result = importTaskSchema.safeParse(longDesc);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('5000 characters');
      }
    });

    it('passes with exactly 5000 char description', () => {
      const maxDesc = {
        title: 'Task',
        description: 'a'.repeat(5000),
      };
      const result = importTaskSchema.safeParse(maxDesc);
      expect(result.success).toBe(true);
    });
  });

  describe('invalid status value', () => {
    it('fails with unknown status string', () => {
      const invalidStatus = {
        title: 'Task',
        status: 'pending',
      };
      const result = importTaskSchema.safeParse(invalidStatus);
      expect(result.success).toBe(false);
      if (!result.success) {
        // Zod returns either invalid_enum_value or invalid_value depending on version
        expect(['invalid_enum_value', 'invalid_value']).toContain(result.error.issues[0]?.code);
      }
    });

    it('fails with numeric status', () => {
      const numericStatus = {
        title: 'Task',
        status: 1,
      };
      const result = importTaskSchema.safeParse(numericStatus);
      expect(result.success).toBe(false);
    });

    it('accepts all valid status values', () => {
      const validStatuses = ['inbox', 'today', 'upcoming', 'someday', 'done', 'archived'];
      for (const status of validStatuses) {
        const result = importTaskSchema.safeParse({ title: 'Task', status });
        expect(result.success).toBe(true);
      }
    });
  });

  describe('invalid priority value', () => {
    it('fails with priority outside p1-p4', () => {
      const invalidPriority = {
        title: 'Task',
        priority: 'p5',
      };
      const result = importTaskSchema.safeParse(invalidPriority);
      expect(result.success).toBe(false);
      if (!result.success) {
        // Zod returns either invalid_enum_value or invalid_value depending on version
        expect(['invalid_enum_value', 'invalid_value']).toContain(result.error.issues[0]?.code);
      }
    });

    it('fails with numeric priority', () => {
      const numericPriority = {
        title: 'Task',
        priority: 1,
      };
      const result = importTaskSchema.safeParse(numericPriority);
      expect(result.success).toBe(false);
    });

    it('accepts all valid priority values', () => {
      const validPriorities = ['p1', 'p2', 'p3', 'p4'];
      for (const priority of validPriorities) {
        const result = importTaskSchema.safeParse({ title: 'Task', priority });
        expect(result.success).toBe(true);
      }
    });
  });

  describe('invalid date format', () => {
    it('fails with non-ISO date string', () => {
      const invalidDate = {
        title: 'Task',
        dueDate: '01/20/2024',
      };
      const result = importTaskSchema.safeParse(invalidDate);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('YYYY-MM-DD');
      }
    });

    it('fails with datetime instead of date', () => {
      const dateTimeValue = {
        title: 'Task',
        dueDate: '2024-01-20T10:00:00Z',
      };
      const result = importTaskSchema.safeParse(dateTimeValue);
      expect(result.success).toBe(false);
    });

    it('fails with European format', () => {
      const europeanDate = {
        title: 'Task',
        dueDate: '20-01-2024',
      };
      const result = importTaskSchema.safeParse(europeanDate);
      expect(result.success).toBe(false);
    });
  });

  describe('invalid subtasks array', () => {
    it('fails with subtasks exceeding 20 items', () => {
      const manySubtasks = {
        title: 'Task',
        subtasks: Array.from({ length: 21 }, (_, i) => ({
          title: `Subtask ${String(i)}`,
          completed: false,
          order: i,
        })),
      };
      const result = importTaskSchema.safeParse(manySubtasks);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain(
          `${String(TASK_CONSTRAINTS.MAX_SUBTASKS)} subtasks`
        );
      }
    });

    it('passes with exactly 20 subtasks', () => {
      const maxSubtasks = {
        title: 'Task',
        subtasks: Array.from({ length: 20 }, (_, i) => ({
          title: `Subtask ${String(i)}`,
          completed: false,
          order: i,
        })),
      };
      const result = importTaskSchema.safeParse(maxSubtasks);
      expect(result.success).toBe(true);
    });
  });

  describe('invalid tags array', () => {
    it('fails with more than 10 tags', () => {
      const manyTags = {
        title: 'Task',
        tags: Array.from({ length: 11 }, (_, i) => `tag${String(i)}`),
      };
      const result = importTaskSchema.safeParse(manyTags);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain(
          `${String(TASK_CONSTRAINTS.MAX_TAGS_PER_TASK)} tags`
        );
      }
    });

    it('fails with tag > 30 chars', () => {
      const longTag = {
        title: 'Task',
        tags: ['a'.repeat(31)],
      };
      const result = importTaskSchema.safeParse(longTag);
      expect(result.success).toBe(false);
    });

    it('passes with exactly 10 tags of valid length', () => {
      const maxTags = {
        title: 'Task',
        tags: Array.from({ length: 10 }, (_, i) => `tag${String(i)}`),
      };
      const result = importTaskSchema.safeParse(maxTags);
      expect(result.success).toBe(true);
    });
  });

  describe('timestamp handling', () => {
    it('accepts ISO timestamp strings', () => {
      const isoTimestamps = {
        title: 'Task',
        createdAt: '2024-01-15T10:30:00Z',
        updatedAt: '2024-01-15T11:00:00.123Z',
      };
      const result = importTaskSchema.safeParse(isoTimestamps);
      expect(result.success).toBe(true);
    });

    it('accepts unix timestamps (numbers)', () => {
      const unixTimestamps = {
        title: 'Task',
        createdAt: 1705315800000,
        updatedAt: 1705319400000,
      };
      const result = importTaskSchema.safeParse(unixTimestamps);
      expect(result.success).toBe(true);
    });
  });
});

// ============================================================================
// JSON Import Schema (Wrapper) Tests
// ============================================================================

describe('jsonImportSchema', () => {
  const createValidImport = (tasks: unknown[] = []) => ({
    version: '1.0',
    exportedAt: validTimestamp,
    tasks,
  });

  describe('missing version field', () => {
    it('fails without version', () => {
      const noVersion = {
        exportedAt: validTimestamp,
        tasks: [],
      };
      const result = jsonImportSchema.safeParse(noVersion);
      expect(result.success).toBe(false);
      if (!result.success) {
        const versionError = result.error.issues.find((i) => i.path.includes('version'));
        expect(versionError).toBeDefined();
      }
    });

    it('fails with empty version', () => {
      const emptyVersion = {
        version: '',
        exportedAt: validTimestamp,
        tasks: [],
      };
      const result = jsonImportSchema.safeParse(emptyVersion);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe('Version is required');
      }
    });
  });

  describe('empty tasks array', () => {
    it('passes with no tasks (edge case for clearing data)', () => {
      const emptyImport = createValidImport([]);
      const result = jsonImportSchema.safeParse(emptyImport);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.tasks).toEqual([]);
      }
    });
  });

  describe('duplicate task IDs in import', () => {
    it('fails validation with descriptive error listing duplicate IDs', () => {
      const duplicateIds = createValidImport([
        { id: validUUID, title: 'Task 1' },
        { id: validUUID, title: 'Task 2' }, // Same ID
        { id: validUUID2, title: 'Task 3' },
      ]);
      const result = jsonImportSchema.safeParse(duplicateIds);
      expect(result.success).toBe(false);
      if (!result.success) {
        const duplicateError = result.error.issues.find((i) => i.message.includes('Duplicate'));
        expect(duplicateError).toBeDefined();
        expect(duplicateError?.message).toContain(validUUID);
      }
    });

    it('passes when all task IDs are unique', () => {
      const uniqueIds = createValidImport([
        { id: validUUID, title: 'Task 1' },
        { id: validUUID2, title: 'Task 2' },
      ]);
      const result = jsonImportSchema.safeParse(uniqueIds);
      expect(result.success).toBe(true);
    });

    it('allows tasks without IDs (they will be generated)', () => {
      const noIds = createValidImport([{ title: 'Task 1' }, { title: 'Task 2' }]);
      const result = jsonImportSchema.safeParse(noIds);
      expect(result.success).toBe(true);
    });
  });

  describe('import limits', () => {
    it('fails with tasks array > 5000 items', () => {
      const tooManyTasks = createValidImport(
        Array.from({ length: MAX_IMPORT_TASKS + 1 }, (_, i) => ({
          title: `Task ${String(i)}`,
        }))
      );
      const result = jsonImportSchema.safeParse(tooManyTasks);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain(String(MAX_IMPORT_TASKS));
      }
    });

    it('passes with exactly 5000 tasks', () => {
      const maxTasks = createValidImport(
        Array.from({ length: MAX_IMPORT_TASKS }, (_, i) => ({
          title: `Task ${String(i)}`,
        }))
      );
      const result = jsonImportSchema.safeParse(maxTasks);
      expect(result.success).toBe(true);
    });
  });

  describe('metadata field', () => {
    it('accepts optional metadata', () => {
      const withMetadata = {
        ...createValidImport([{ title: 'Task' }]),
        metadata: {
          source: 'test-export',
          exportedBy: 'TaskFlow Pro',
        },
      };
      const result = jsonImportSchema.safeParse(withMetadata);
      expect(result.success).toBe(true);
    });
  });
});

// ============================================================================
// Todoist Import Schema Tests
// ============================================================================

describe('todoistTaskSchema', () => {
  describe('valid Todoist task parsing', () => {
    it('parses and transforms correctly', () => {
      const todoistTask = {
        content: 'Buy groceries',
        description: 'Get milk, eggs, bread',
        priority: 4, // Todoist urgent = our p1
        due: {
          date: '2024-01-20',
          datetime: '2024-01-20T14:00:00Z',
          string: 'Jan 20 at 2pm',
          is_recurring: false,
        },
        labels: ['shopping', 'personal'],
        project_name: 'Home',
        checked: 0,
        child_order: 5,
      };

      const result = todoistTaskSchema.safeParse(todoistTask);
      expect(result.success).toBe(true);
    });
  });

  describe('priority mapping', () => {
    it('maps API priority 4 to p1 (urgent)', () => {
      const urgent = { content: 'Urgent task', priority: 4 };
      const result = todoistTaskSchema.safeParse(urgent);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.priority).toBe('p1');
      }
    });

    it('maps API priority 3 to p2', () => {
      const high = { content: 'High task', priority: 3 };
      const result = todoistTaskSchema.safeParse(high);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.priority).toBe('p2');
      }
    });

    it('maps API priority 2 to p3', () => {
      const medium = { content: 'Medium task', priority: 2 };
      const result = todoistTaskSchema.safeParse(medium);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.priority).toBe('p3');
      }
    });

    it('maps API priority 1 to p4 (low)', () => {
      const low = { content: 'Low task', priority: 1 };
      const result = todoistTaskSchema.safeParse(low);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.priority).toBe('p4');
      }
    });

    it('defaults to p4 when priority is missing', () => {
      const noPriority = { content: 'Task' };
      const result = todoistTaskSchema.safeParse(noPriority);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.priority).toBe('p4');
      }
    });
  });

  describe('due date parsing', () => {
    it('handles date-only due', () => {
      const dateOnly = {
        content: 'Task',
        due: { date: '2024-01-20' },
      };
      const result = todoistTaskSchema.safeParse(dateOnly);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.dueDate).toBe('2024-01-20');
        expect(imported.dueTime).toBeNull();
      }
    });

    it('handles datetime due', () => {
      const withTime = {
        content: 'Task',
        due: {
          date: '2024-01-20',
          datetime: '2024-01-20T14:30:00Z',
        },
      };
      const result = todoistTaskSchema.safeParse(withTime);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.dueDate).toBe('2024-01-20');
        expect(imported.dueTime).toBe('14:30');
      }
    });

    it('handles recurring due', () => {
      const recurring = {
        content: 'Task',
        due: {
          date: '2024-01-20',
          string: 'every day',
          is_recurring: true,
        },
      };
      const result = todoistTaskSchema.safeParse(recurring);
      expect(result.success).toBe(true);
    });

    it('handles null due', () => {
      const noDue = {
        content: 'Task',
        due: null,
      };
      const result = todoistTaskSchema.safeParse(noDue);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.dueDate).toBeNull();
        expect(imported.dueTime).toBeNull();
      }
    });
  });

  describe('labels to tags mapping', () => {
    it('maps labels array to tags with normalization', () => {
      const withLabels = {
        content: 'Task',
        labels: ['Work', 'URGENT', 'follow-up'],
      };
      const result = todoistTaskSchema.safeParse(withLabels);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        // Labels should be normalized (lowercase)
        expect(imported.tags).toEqual(['work', 'urgent', 'follow-up']);
      }
    });

    it('handles empty labels', () => {
      const noLabels = { content: 'Task', labels: [] };
      const result = todoistTaskSchema.safeParse(noLabels);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.tags).toEqual([]);
      }
    });
  });

  describe('checked status mapping', () => {
    it('maps checked=1 to done', () => {
      const done = { content: 'Task', checked: 1 };
      const result = todoistTaskSchema.safeParse(done);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.status).toBe('done');
      }
    });

    it('maps checked=0 to inbox', () => {
      const notDone = { content: 'Task', checked: 0 };
      const result = todoistTaskSchema.safeParse(notDone);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.status).toBe('inbox');
      }
    });
  });

  describe('empty content', () => {
    it('fails with empty content', () => {
      const emptyContent = { content: '' };
      const result = todoistTaskSchema.safeParse(emptyContent);
      expect(result.success).toBe(false);
    });

    it('fails with whitespace-only content', () => {
      const whitespaceContent = { content: '   ' };
      const result = todoistTaskSchema.safeParse(whitespaceContent);
      expect(result.success).toBe(false);
    });
  });

  describe('project_name mapping', () => {
    it('maps project_name to project field', () => {
      const withProject = {
        content: 'Task',
        project_name: 'work',
      };
      const result = todoistTaskSchema.safeParse(withProject);
      expect(result.success).toBe(true);
      if (result.success) {
        const imported = todoistToImportTask(result.data);
        expect(imported.project).toBe('work');
      }
    });
  });
});

describe('todoistImportSchema', () => {
  describe('import limits', () => {
    it('fails with tasks array > 5000 items', () => {
      const tooMany = {
        items: Array.from({ length: MAX_IMPORT_TASKS + 1 }, (_, i) => ({
          content: `Task ${String(i)}`,
        })),
      };
      const result = todoistImportSchema.safeParse(tooMany);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain(String(MAX_IMPORT_TASKS));
      }
    });
  });

  describe('format variations', () => {
    it('accepts items array (API format)', () => {
      const apiFormat = {
        items: [{ content: 'Task 1' }, { content: 'Task 2' }],
      };
      const result = todoistImportSchema.safeParse(apiFormat);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.tasks).toHaveLength(2);
      }
    });

    it('accepts tasks array (backup format)', () => {
      const backupFormat = {
        tasks: [{ content: 'Task 1' }, { content: 'Task 2' }],
      };
      const result = todoistImportSchema.safeParse(backupFormat);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.tasks).toHaveLength(2);
      }
    });

    it('prefers items over tasks when both present', () => {
      const bothFormats = {
        items: [{ content: 'From items' }],
        tasks: [{ content: 'From tasks' }],
      };
      const result = todoistImportSchema.safeParse(bothFormats);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.tasks[0]?.content).toBe('From items');
      }
    });
  });
});

// ============================================================================
// Plain Text Import Schema Tests
// ============================================================================

describe('plainTextImportSchema', () => {
  describe('multiple lines to task titles', () => {
    it('converts multiple lines to individual task titles', () => {
      const text = 'Task 1\nTask 2\nTask 3';
      const result = plainTextImportSchema.safeParse(text);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(['Task 1', 'Task 2', 'Task 3']);
      }
    });

    it('handles Windows line endings (CRLF)', () => {
      const text = 'Task 1\r\nTask 2\r\nTask 3';
      const result = plainTextImportSchema.safeParse(text);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(['Task 1', 'Task 2', 'Task 3']);
      }
    });
  });

  describe('empty/whitespace line filtering', () => {
    it('filters empty lines', () => {
      const text = 'Task 1\n\n\nTask 2\n\nTask 3';
      const result = plainTextImportSchema.safeParse(text);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(['Task 1', 'Task 2', 'Task 3']);
      }
    });

    it('filters whitespace-only lines', () => {
      const text = 'Task 1\n   \n\t\nTask 2';
      const result = plainTextImportSchema.safeParse(text);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(['Task 1', 'Task 2']);
      }
    });
  });

  describe('leading/trailing whitespace trimming', () => {
    it('trims whitespace from each line', () => {
      const text = '  Task 1  \n\tTask 2\t\n   Task 3   ';
      const result = plainTextImportSchema.safeParse(text);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(['Task 1', 'Task 2', 'Task 3']);
      }
    });
  });

  describe('line length validation', () => {
    it('fails with line > 200 chars', () => {
      const longLine = 'a'.repeat(201);
      const result = plainTextImportSchema.safeParse(longLine);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('200 characters');
      }
    });

    it('passes with exactly 200 char line', () => {
      const maxLine = 'a'.repeat(200);
      const result = plainTextImportSchema.safeParse(maxLine);
      expect(result.success).toBe(true);
    });
  });

  describe('empty input', () => {
    it('returns empty array for empty string', () => {
      const result = plainTextImportSchema.safeParse('');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual([]);
      }
    });

    it('returns empty array for whitespace-only input', () => {
      const result = plainTextImportSchema.safeParse('   \n\t\n   ');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual([]);
      }
    });
  });

  describe('line count limit', () => {
    it('fails with > 10000 lines', () => {
      const manyLines = Array.from(
        { length: MAX_TEXT_LINES + 1 },
        (_, i) => `Task ${String(i)}`
      ).join('\n');
      const result = plainTextImportSchema.safeParse(manyLines);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain(String(MAX_TEXT_LINES));
      }
    });
  });
});

// ============================================================================
// Import Options Schema Tests
// ============================================================================

describe('importOptionsSchema', () => {
  describe('valid option combinations', () => {
    it('accepts all valid options', () => {
      const options = {
        mode: 'merge',
        source: 'json',
        skipDuplicates: true,
        defaultStatus: 'today',
      };
      const result = importOptionsSchema.safeParse(options);
      expect(result.success).toBe(true);
    });

    it('accepts replace mode', () => {
      const options = {
        mode: 'replace',
        source: 'todoist',
      };
      const result = importOptionsSchema.safeParse(options);
      expect(result.success).toBe(true);
    });
  });

  describe('invalid mode/source values', () => {
    it('fails with invalid mode', () => {
      const invalidMode = {
        mode: 'append',
        source: 'json',
      };
      const result = importOptionsSchema.safeParse(invalidMode);
      expect(result.success).toBe(false);
    });

    it('fails with invalid source', () => {
      const invalidSource = {
        mode: 'merge',
        source: 'csv',
      };
      const result = importOptionsSchema.safeParse(invalidSource);
      expect(result.success).toBe(false);
    });
  });

  describe('default values', () => {
    it('applies default values for missing optional fields', () => {
      const minimal = { source: 'json' };
      const result = importOptionsSchema.safeParse(minimal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.mode).toBe('merge');
        expect(result.data.skipDuplicates).toBe(false);
        expect(result.data.defaultStatus).toBe('inbox');
      }
    });
  });
});

// ============================================================================
// Validation Error Schema Tests
// ============================================================================

describe('importValidationErrorSchema', () => {
  it('accepts valid error object', () => {
    const error = {
      path: 'tasks[0].title',
      expected: 'string (1-200 chars)',
      actual: 'empty string',
      message: 'Task title is required',
    };
    const result = importValidationErrorSchema.safeParse(error);
    expect(result.success).toBe(true);
  });

  it('requires all fields', () => {
    const incomplete = {
      path: 'tasks[0].title',
      message: 'Error',
    };
    const result = importValidationErrorSchema.safeParse(incomplete);
    expect(result.success).toBe(false);
  });
});

// ============================================================================
// Integration-style Tests
// ============================================================================

describe('Integration tests', () => {
  describe('real Todoist export sample', () => {
    it('parses realistic Todoist export correctly', () => {
      const realisticExport = {
        items: [
          {
            id: '123456789',
            content: 'Weekly team meeting',
            description: 'Review sprint progress and blockers',
            priority: 4,
            due: {
              date: '2024-01-22',
              datetime: '2024-01-22T10:00:00Z',
              string: 'every monday at 10am',
              is_recurring: true,
            },
            labels: ['work', 'meeting'],
            project_name: 'Work',
            checked: 0,
            child_order: 1,
          },
          {
            id: '987654321',
            content: 'Buy groceries',
            description: '',
            priority: 2,
            due: {
              date: '2024-01-20',
            },
            labels: ['shopping'],
            project_name: 'Personal',
            checked: 0,
            child_order: 2,
          },
          {
            id: '555555555',
            content: 'Completed task',
            priority: 1,
            checked: 1,
          },
        ],
      };

      const result = todoistImportSchema.safeParse(realisticExport);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.tasks).toHaveLength(3);

        // Test transformation of first task
        const firstImported = todoistToImportTask(result.data.tasks[0]!);
        expect(firstImported.title).toBe('Weekly team meeting');
        expect(firstImported.priority).toBe('p1');
        expect(firstImported.dueDate).toBe('2024-01-22');
        expect(firstImported.dueTime).toBe('10:00');
        expect(firstImported.tags).toEqual(['work', 'meeting']);
        expect(firstImported.status).toBe('inbox');

        // Test completed task
        const completedImported = todoistToImportTask(result.data.tasks[2]!);
        expect(completedImported.status).toBe('done');
      }
    });
  });

  describe('large import validation', () => {
    it('validates 500 tasks efficiently (< 1s)', () => {
      const start = performance.now();

      const largeTasks = Array.from({ length: 500 }, (_, i) => ({
        title: `Task ${String(i)}`,
        description: `Description for task ${String(i)}`,
        status: 'inbox',
        priority: 'p4',
        tags: ['tag1', 'tag2'],
      }));

      const largeImport = {
        version: '1.0',
        exportedAt: validTimestamp,
        tasks: largeTasks,
      };

      const result = jsonImportSchema.safeParse(largeImport);
      const duration = performance.now() - start;

      expect(result.success).toBe(true);
      expect(duration).toBeLessThan(1000); // Should complete in under 1 second
    });
  });

  describe('multiple validation errors', () => {
    it('aggregates multiple validation errors in result', () => {
      const invalidImport = {
        version: '1.0',
        exportedAt: validTimestamp,
        tasks: [
          { title: '' }, // Invalid: empty title
          { title: 'Valid task' },
          { title: 'a'.repeat(250) }, // Invalid: too long
          { title: 'Task', status: 'invalid' }, // Invalid: bad status
        ],
      };

      const result = jsonImportSchema.safeParse(invalidImport);
      expect(result.success).toBe(false);
      if (!result.success) {
        // Should have multiple errors
        expect(result.error.issues.length).toBeGreaterThan(1);
      }
    });
  });
});

// ============================================================================
// Mode and Source Schema Tests
// ============================================================================

describe('importModeSchema', () => {
  it('accepts merge', () => {
    expect(importModeSchema.safeParse('merge').success).toBe(true);
  });

  it('accepts replace', () => {
    expect(importModeSchema.safeParse('replace').success).toBe(true);
  });

  it('rejects invalid values', () => {
    expect(importModeSchema.safeParse('append').success).toBe(false);
    expect(importModeSchema.safeParse('').success).toBe(false);
  });
});

describe('importSourceSchema', () => {
  it('accepts json', () => {
    expect(importSourceSchema.safeParse('json').success).toBe(true);
  });

  it('accepts todoist', () => {
    expect(importSourceSchema.safeParse('todoist').success).toBe(true);
  });

  it('accepts text', () => {
    expect(importSourceSchema.safeParse('text').success).toBe(true);
  });

  it('rejects invalid values', () => {
    expect(importSourceSchema.safeParse('csv').success).toBe(false);
    expect(importSourceSchema.safeParse('xml').success).toBe(false);
  });
});

// ============================================================================
// Constants Tests
// ============================================================================

describe('Import constants', () => {
  it('MAX_IMPORT_TASKS is 5000', () => {
    expect(MAX_IMPORT_TASKS).toBe(5000);
  });

  it('MAX_TEXT_LINES is 10000', () => {
    expect(MAX_TEXT_LINES).toBe(10000);
  });
});
