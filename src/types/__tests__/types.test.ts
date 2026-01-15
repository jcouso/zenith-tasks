import { describe, it, expect } from 'vitest';
import type {
  Task,
  RecurrenceRule,
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilter,
  MonthlyByDateRecurrence,
  MonthlyByWeekdayRecurrence,
  ViewConfig,
  Subtask,
  Note,
  DailyRecurrence,
  WeeklyRecurrence,
  CustomRecurrence,
} from '../index';
import { isMonthlyRecurrence, TASK_CONSTRAINTS, PRIORITY_ORDER, DEFAULT_SORT } from '../index';

describe('Type definitions', () => {
  describe('Task interface', () => {
    it('should allow creating valid Task objects', () => {
      const task: Task = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test task',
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
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        completedAt: null,
        order: 0,
      };
      expect(task).toBeDefined();
      expect(task.id).toBe('123e4567-e89b-12d3-a456-426614174000');
      expect(task.status).toBe('inbox');
    });

    it('should allow Task with all optional fields populated', () => {
      const task: Task = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        title: 'Full task',
        description: 'A detailed description',
        status: 'today',
        priority: 'p1',
        dueDate: '2024-12-31',
        dueTime: '14:30',
        tags: ['work', 'urgent'],
        project: 'Project Alpha',
        recurrence: { type: 'daily', interval: 1 },
        subtasks: [{ id: 'sub-1', title: 'Subtask 1', completed: false, order: 0 }],
        notes: [{ id: 'note-1', content: 'Important note', createdAt: '2024-01-01T00:00:00.000Z' }],
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-02T00:00:00.000Z',
        completedAt: null,
        order: 1,
      };
      expect(task.description).toBe('A detailed description');
      expect(task.tags).toHaveLength(2);
      expect(task.subtasks).toHaveLength(1);
    });

    it('should reject invalid status at compile time', () => {
      // @ts-expect-error - 'invalid' is not a valid TaskStatus
      const _task: Task = { status: 'invalid' } as Task;
      expect(_task).toBeDefined(); // Runtime check to use variable
    });

    it('should reject invalid priority at compile time', () => {
      // @ts-expect-error - 'p5' is not a valid TaskPriority
      const _task: Task = { priority: 'p5' } as Task;
      expect(_task).toBeDefined(); // Runtime check to use variable
    });

    it('should accept all valid status values', () => {
      const statuses: Task['status'][] = [
        'inbox',
        'today',
        'upcoming',
        'someday',
        'done',
        'archived',
      ];
      statuses.forEach((status) => {
        const task = { status } as Task;
        expect(task.status).toBe(status);
      });
    });

    it('should accept all valid priority values', () => {
      const priorities: Task['priority'][] = ['p1', 'p2', 'p3', 'p4'];
      priorities.forEach((priority) => {
        const task = { priority } as Task;
        expect(task.priority).toBe(priority);
      });
    });
  });

  describe('Subtask interface', () => {
    it('should allow creating valid Subtask objects', () => {
      const subtask: Subtask = {
        id: 'subtask-123',
        title: 'Complete subtask',
        completed: false,
        order: 0,
      };
      expect(subtask.id).toBe('subtask-123');
      expect(subtask.completed).toBe(false);
    });
  });

  describe('Note interface', () => {
    it('should allow creating valid Note objects', () => {
      const note: Note = {
        id: 'note-123',
        content: 'This is a note',
        createdAt: '2024-01-15T10:30:00.000Z',
      };
      expect(note.id).toBe('note-123');
      expect(note.content).toBe('This is a note');
    });
  });

  describe('RecurrenceRule discriminated union', () => {
    it('should narrow daily recurrence correctly', () => {
      const rule: RecurrenceRule = { type: 'daily', interval: 2 };
      if (rule.type === 'daily') {
        const narrowed: DailyRecurrence = rule;
        expect(narrowed.interval).toBe(2);
      }
    });

    it('should narrow weekly recurrence correctly', () => {
      const rule: RecurrenceRule = {
        type: 'weekly',
        interval: 1,
        daysOfWeek: ['monday', 'wednesday', 'friday'],
      };
      if (rule.type === 'weekly') {
        const narrowed: WeeklyRecurrence = rule;
        expect(narrowed.daysOfWeek).toContain('monday');
        expect(narrowed.daysOfWeek).toHaveLength(3);
      }
    });

    it('should narrow monthly-date recurrence correctly', () => {
      const rule: RecurrenceRule = { type: 'monthly-date', interval: 1, dayOfMonth: 15 };
      if (rule.type === 'monthly-date') {
        const narrowed: MonthlyByDateRecurrence = rule;
        expect(narrowed.dayOfMonth).toBe(15);
      }
    });

    it('should narrow monthly-date recurrence with "last" day', () => {
      const rule: RecurrenceRule = { type: 'monthly-date', interval: 1, dayOfMonth: 'last' };
      if (rule.type === 'monthly-date') {
        expect(rule.dayOfMonth).toBe('last');
      }
    });

    it('should narrow monthly-weekday recurrence correctly', () => {
      const rule: RecurrenceRule = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'first',
        dayOfWeek: 'monday',
      };
      if (rule.type === 'monthly-weekday') {
        const narrowed: MonthlyByWeekdayRecurrence = rule;
        expect(narrowed.weekOrdinal).toBe('first');
        expect(narrowed.dayOfWeek).toBe('monday');
      }
    });

    it('should narrow custom recurrence correctly', () => {
      const rule: RecurrenceRule = { type: 'custom', cronExpression: '0 9 * * 1-5' };
      if (rule.type === 'custom') {
        const narrowed: CustomRecurrence = rule;
        expect(narrowed.cronExpression).toBe('0 9 * * 1-5');
      }
    });

    it('should use isMonthlyRecurrence type guard correctly', () => {
      const dateRule: RecurrenceRule = { type: 'monthly-date', interval: 1, dayOfMonth: 'last' };
      const weekdayRule: RecurrenceRule = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'last',
        dayOfWeek: 'friday',
      };
      const dailyRule: RecurrenceRule = { type: 'daily', interval: 1 };
      const weeklyRule: RecurrenceRule = { type: 'weekly', interval: 1, daysOfWeek: ['monday'] };
      const customRule: RecurrenceRule = { type: 'custom', cronExpression: '0 0 * * *' };

      expect(isMonthlyRecurrence(dateRule)).toBe(true);
      expect(isMonthlyRecurrence(weekdayRule)).toBe(true);
      expect(isMonthlyRecurrence(dailyRule)).toBe(false);
      expect(isMonthlyRecurrence(weeklyRule)).toBe(false);
      expect(isMonthlyRecurrence(customRule)).toBe(false);
    });

    it('should allow pattern matching on all recurrence types', () => {
      const rules: RecurrenceRule[] = [
        { type: 'daily', interval: 1 },
        { type: 'weekly', interval: 2, daysOfWeek: ['tuesday'] },
        { type: 'monthly-date', interval: 1, dayOfMonth: 1 },
        { type: 'monthly-weekday', interval: 1, weekOrdinal: 'second', dayOfWeek: 'thursday' },
        { type: 'custom', cronExpression: '0 0 1 * *' },
      ];

      rules.forEach((rule) => {
        switch (rule.type) {
          case 'daily':
            expect(rule.interval).toBeDefined();
            break;
          case 'weekly':
            expect(rule.daysOfWeek).toBeDefined();
            break;
          case 'monthly-date':
            expect(rule.dayOfMonth).toBeDefined();
            break;
          case 'monthly-weekday':
            expect(rule.weekOrdinal).toBeDefined();
            expect(rule.dayOfWeek).toBeDefined();
            break;
          case 'custom':
            expect(rule.cronExpression).toBeDefined();
            break;
        }
      });
    });
  });

  describe('CreateTaskInput', () => {
    it('should allow CreateTaskInput without auto-generated fields', () => {
      const input: CreateTaskInput = {
        title: 'New task',
        description: null,
        status: 'inbox',
        priority: 'p3',
        dueDate: null,
        dueTime: null,
        tags: [],
        project: null,
        recurrence: null,
        order: 0,
      };
      expect(input).toBeDefined();
      expect(input.title).toBe('New task');
    });

    it('should allow CreateTaskInput with optional subtasks and notes', () => {
      const input: CreateTaskInput = {
        title: 'Task with subtasks',
        description: 'Description',
        status: 'today',
        priority: 'p1',
        dueDate: '2024-12-31',
        dueTime: '09:00',
        tags: ['important'],
        project: 'My Project',
        recurrence: { type: 'daily', interval: 1 },
        order: 5,
        subtasks: [
          { title: 'First subtask', completed: false, order: 0 },
          { title: 'Second subtask', completed: true, order: 1 },
        ],
        notes: [{ content: 'A note' }],
      };
      expect(input.subtasks).toHaveLength(2);
      expect(input.notes).toHaveLength(1);
    });

    it('should not require id, createdAt, updatedAt, or completedAt', () => {
      // This test verifies compile-time behavior - if it compiles, it passes
      const input: CreateTaskInput = {
        title: 'Minimal task',
        description: null,
        status: 'inbox',
        priority: 'p4',
        dueDate: null,
        dueTime: null,
        tags: [],
        project: null,
        recurrence: null,
        order: 0,
      };
      // Verify that id, createdAt, etc. are NOT present
      expect('id' in input).toBe(false);
      expect('createdAt' in input).toBe(false);
      expect('updatedAt' in input).toBe(false);
      expect('completedAt' in input).toBe(false);
    });
  });

  describe('UpdateTaskInput', () => {
    it('should require only id for updates', () => {
      const update: UpdateTaskInput = {
        id: '123e4567-e89b-12d3-a456-426614174000',
      };
      expect(update.id).toBeDefined();
    });

    it('should allow partial updates with any field', () => {
      const update: UpdateTaskInput = {
        id: '123',
        title: 'Updated title',
        status: 'done',
        priority: 'p2',
      };
      expect(update.title).toBe('Updated title');
      expect(update.status).toBe('done');
    });

    it('should allow updating all mutable fields', () => {
      const update: UpdateTaskInput = {
        id: '123',
        title: 'New title',
        description: 'New description',
        status: 'today',
        priority: 'p1',
        dueDate: '2024-06-15',
        dueTime: '10:00',
        tags: ['new-tag'],
        project: 'New Project',
        recurrence: { type: 'weekly', interval: 1, daysOfWeek: ['monday'] },
        subtasks: [],
        notes: [],
        updatedAt: '2024-01-15T00:00:00.000Z',
        completedAt: '2024-01-14T00:00:00.000Z',
        order: 10,
      };
      expect(update).toBeDefined();
    });
  });

  describe('TaskFilter', () => {
    it('should normalize TaskFilter to use arrays', () => {
      const filter: TaskFilter = {
        status: ['inbox', 'today'],
        priority: ['p1', 'p2'],
      };
      expect(filter.status).toHaveLength(2);
      expect(filter.priority).toHaveLength(2);
    });

    it('should allow empty filter', () => {
      const filter: TaskFilter = {};
      expect(filter).toBeDefined();
    });

    it('should allow all filter options', () => {
      const filter: TaskFilter = {
        status: ['inbox', 'today', 'upcoming'],
        priority: ['p1'],
        tags: ['work', 'urgent'],
        project: 'Project X',
        dueDate: { start: '2024-01-01', end: '2024-12-31' },
        completed: false,
        hasRecurrence: true,
        searchQuery: 'meeting',
      };
      expect(filter.status).toContain('inbox');
      expect(filter.tags).toContain('work');
      expect(filter.dueDate?.start).toBe('2024-01-01');
    });

    it('should allow project filter with null value', () => {
      const filter: TaskFilter = {
        project: null,
      };
      expect(filter.project).toBeNull();
    });
  });

  describe('ViewConfig', () => {
    it('should create various filter configurations', () => {
      const config: ViewConfig = {
        filter: {
          status: ['today'],
          priority: ['p1', 'p2'],
        },
        sort: {
          field: 'dueDate',
          direction: 'asc',
        },
      };
      expect(config.filter.status).toContain('today');
      expect(config.sort.field).toBe('dueDate');
    });

    it('should allow groupBy option', () => {
      const config: ViewConfig = {
        filter: {},
        sort: { field: 'order', direction: 'asc' },
        groupBy: 'project',
      };
      expect(config.groupBy).toBe('project');
    });

    it('should accept all valid groupBy values', () => {
      const groupByOptions: NonNullable<ViewConfig['groupBy']>[] = [
        'project',
        'priority',
        'dueDate',
        'tags',
        'status',
      ];
      groupByOptions.forEach((groupBy) => {
        const config: ViewConfig = {
          filter: {},
          sort: { field: 'order', direction: 'asc' },
          groupBy,
        };
        expect(config.groupBy).toBe(groupBy);
      });
    });

    it('should accept all valid sort fields', () => {
      const sortFields: ViewConfig['sort']['field'][] = [
        'title',
        'dueDate',
        'priority',
        'createdAt',
        'updatedAt',
        'order',
      ];
      sortFields.forEach((field) => {
        const config: ViewConfig = {
          filter: {},
          sort: { field, direction: 'desc' },
        };
        expect(config.sort.field).toBe(field);
      });
    });
  });

  describe('Constants', () => {
    it('should export TASK_CONSTRAINTS correctly', () => {
      expect(TASK_CONSTRAINTS.TITLE_MIN_LENGTH).toBe(1);
      expect(TASK_CONSTRAINTS.TITLE_MAX_LENGTH).toBe(200);
      expect(TASK_CONSTRAINTS.DESCRIPTION_MAX_LENGTH).toBe(5000);
      expect(TASK_CONSTRAINTS.MAX_TAGS_PER_TASK).toBe(10);
      expect(TASK_CONSTRAINTS.TAG_MAX_LENGTH).toBe(30);
      expect(TASK_CONSTRAINTS.MAX_SUBTASKS).toBe(20);
      expect(TASK_CONSTRAINTS.SUBTASK_TITLE_MAX_LENGTH).toBe(100);
      expect(TASK_CONSTRAINTS.MAX_ATTACHMENT_SIZE_BYTES).toBe(5 * 1024 * 1024);
    });

    it('should export PRIORITY_ORDER correctly', () => {
      expect(PRIORITY_ORDER.p1).toBe(1);
      expect(PRIORITY_ORDER.p2).toBe(2);
      expect(PRIORITY_ORDER.p3).toBe(3);
      expect(PRIORITY_ORDER.p4).toBe(4);
    });

    it('should export DEFAULT_SORT correctly', () => {
      expect(DEFAULT_SORT.field).toBe('order');
      expect(DEFAULT_SORT.direction).toBe('asc');
    });
  });

  describe('Type exports from index.ts', () => {
    it('should export all task-related types', () => {
      // These are type-only imports, so we test by creating objects
      const task: Task = {
        id: 'test',
        title: 'Test',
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
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        completedAt: null,
        order: 0,
      };
      expect(task).toBeDefined();
    });

    it('should export all recurrence-related types', () => {
      const daily: DailyRecurrence = { type: 'daily', interval: 1 };
      const weekly: WeeklyRecurrence = { type: 'weekly', interval: 1, daysOfWeek: ['monday'] };
      const monthlyDate: MonthlyByDateRecurrence = {
        type: 'monthly-date',
        interval: 1,
        dayOfMonth: 1,
      };
      const monthlyWeekday: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'first',
        dayOfWeek: 'monday',
      };
      const custom: CustomRecurrence = { type: 'custom', cronExpression: '* * * * *' };

      expect(daily).toBeDefined();
      expect(weekly).toBeDefined();
      expect(monthlyDate).toBeDefined();
      expect(monthlyWeekday).toBeDefined();
      expect(custom).toBeDefined();
    });

    it('should export isMonthlyRecurrence function', () => {
      expect(typeof isMonthlyRecurrence).toBe('function');
    });

    it('should export all view-related types', () => {
      const config: ViewConfig = {
        filter: {},
        sort: { field: 'order', direction: 'asc' },
      };
      expect(config).toBeDefined();
    });

    it('should export all constants', () => {
      expect(TASK_CONSTRAINTS).toBeDefined();
      expect(PRIORITY_ORDER).toBeDefined();
      expect(DEFAULT_SORT).toBeDefined();
    });
  });
});
