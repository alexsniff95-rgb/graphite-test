import { useCallback, useEffect, useState } from "react";
import {
  STORAGE_KEY,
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

  // Another tab changed the stored list (key is null when storage was cleared).
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === null || event.key === STORAGE_KEY) setTasks(loadTasks());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Changes apply to the stored list, not this tab's copy, so tabs don't overwrite each other.
  // The list only changes when the browser stored it, so it never shows unsaved tasks.
  const commit = useCallback((change: (stored: Task[]) => Task[]) => {
    const next = change(loadTasks());
    const saved = saveTasks(next);
    if (saved) setTasks(next);
    return saved;
  }, []);

  return {
    tasks,
    add: (draft: TaskDraft) => commit((stored) => createTask(stored, draft)),
    update: (id: string, changes: Partial<TaskDraft>) =>
      commit((stored) => updateTask(stored, id, changes)),
    remove: (id: string) => commit((stored) => deleteTask(stored, id)),
  };
}
