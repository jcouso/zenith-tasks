// src/lib/db/index.ts
export { db, TaskFlowDatabase } from './schema';
export {
  createTask,
  getTask,
  updateTask,
  deleteTask,
  getAllTasks,
  getTasksByStatus,
  getTasksByProject,
  getTasksWithoutProject,
  getTasksByTag,
  getTasksDueBefore,
  getTasksDueOn,
  bulkCreateTasks,
  bulkUpdateTasks,
  bulkDeleteTasks,
  clearAllTasks,
  countTasks,
  countTasksByStatus,
} from './task-operations';
