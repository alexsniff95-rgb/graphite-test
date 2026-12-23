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

  // Returns false when the browser refused to store the change.
  const commit = useCallback((next: Task[]) => {
    setTasks(next);
    return saveTasks(next);
  }, []);

  return {
    tasks,
    add: (draft: TaskDraft) => commit(createTask(tasks, draft)),
    update: (id: string, changes: Partial<TaskDraft>) => commit(updateTask(tasks, id, changes)),
    remove: (id: string) => commit(deleteTask(tasks, id)),
  };
}
