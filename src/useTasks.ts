import { useCallback, useState } from "react";
import {
  createTask,
  deleteTask,
  loadTasks,
  saveTasks,
  updateTask,
  type Task,
  type TaskDraft,
} from "./tasks";

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());

  // The list only changes when the browser stored it, so it never shows unsaved tasks.
  const commit = useCallback((next: Task[]) => {
    const saved = saveTasks(next);
    if (saved) setTasks(next);
    return saved;
  }, []);

  return {
    tasks,
    add: (draft: TaskDraft) => commit(createTask(tasks, draft)),
    update: (id: string, changes: Partial<TaskDraft>) => commit(updateTask(tasks, id, changes)),
    remove: (id: string) => commit(deleteTask(tasks, id)),
  };
}
