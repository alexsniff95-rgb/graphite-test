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

// "missing" means the task was deleted elsewhere, so there was nothing to change.
export type SaveResult = "saved" | "failed" | "missing";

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
  const commit = useCallback((change: (stored: Task[]) => Task[] | null): SaveResult => {
    const stored = loadTasks();
    const next = change(stored);
    if (!next) {
      setTasks(stored);
      return "missing";
    }
    if (!saveTasks(next)) return "failed";
    setTasks(next);
    return "saved";
  }, []);

  return {
    tasks,
    add: (draft: TaskDraft) => commit((stored) => createTask(stored, draft)),
    update: (id: string, changes: Partial<TaskDraft>) =>
      commit((stored) =>
        stored.some((task) => task.id === id) ? updateTask(stored, id, changes) : null,
      ),
    remove: (id: string) => commit((stored) => deleteTask(stored, id)),
  };
}
