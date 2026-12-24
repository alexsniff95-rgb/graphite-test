export const STATUSES = ["todo", "in_progress", "completed"] as const;
export type TaskStatus = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  completed: "Completed",
};

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  createdAt: string;
}

export interface TaskDraft {
  title: string;
  description: string;
  status: TaskStatus;
}

export const TITLE_MAX_LENGTH = 120;
export const STORAGE_KEY = "todo-list.tasks.v1";

export function validateTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return "Enter a task title.";
  if (trimmed.length > TITLE_MAX_LENGTH) {
    return `Keep the title under ${TITLE_MAX_LENGTH} characters.`;
  }
  return null;
}

function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) return false;
  const task = value as Record<string, unknown>;
  return (
    typeof task.id === "string" &&
    typeof task.title === "string" &&
    typeof task.description === "string" &&
    typeof task.createdAt === "string" &&
    STATUSES.includes(task.status as TaskStatus)
  );
}

// Reading window.localStorage itself throws when the browser blocks storage.
export function loadTasks(storage?: Storage): Task[] {
  try {
    const raw = (storage ?? window.localStorage).getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isTask) : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[], storage?: Storage): boolean {
  try {
    (storage ?? window.localStorage).setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    return false;
  }
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function normalize(draft: TaskDraft): TaskDraft {
  return { ...draft, title: draft.title.trim(), description: draft.description.trim() };
}

export function createTask(tasks: Task[], draft: TaskDraft, now: Date = new Date()): Task[] {
  return [{ ...normalize(draft), id: newId(), createdAt: now.toISOString() }, ...tasks];
}

export function updateTask(tasks: Task[], id: string, changes: Partial<TaskDraft>): Task[] {
  return tasks.map((task) => {
    if (task.id !== id) return task;
    const { title, description, status } = normalize({ ...task, ...changes });
    return { ...task, title, description, status };
  });
}

export function deleteTask(tasks: Task[], id: string): Task[] {
  return tasks.filter((task) => task.id !== id);
}

export function countByStatus(tasks: Task[]): Record<TaskStatus, number> {
  const counts: Record<TaskStatus, number> = { todo: 0, in_progress: 0, completed: 0 };
  for (const task of tasks) counts[task.status] += 1;
  return counts;
}

export function formatCreatedDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
