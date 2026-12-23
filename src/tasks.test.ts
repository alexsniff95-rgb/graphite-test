import { describe, expect, it } from "vitest";
import {
  STORAGE_KEY,
  countByStatus,
  createTask,
  deleteTask,
  loadTasks,
  saveTasks,
  updateTask,
  validateTitle,
  type Task,
} from "./tasks";

const draft = { title: "  Write brief  ", description: " Kickoff notes ", status: "todo" as const };

describe("task operations", () => {
  it("creates a trimmed task with a created date at the top of the list", () => {
    const existing = createTask([], { ...draft, title: "Older" });
    const [created, older] = createTask(existing, draft, new Date("2026-01-02T03:04:05Z"));

    expect(created).toMatchObject({
      title: "Write brief",
      description: "Kickoff notes",
      status: "todo",
      createdAt: "2026-01-02T03:04:05.000Z",
    });
    expect(created.id).not.toBe(older.id);
  });

  it("updates only the targeted task and keeps its id and created date", () => {
    const tasks = createTask(createTask([], { ...draft, title: "Other" }), draft);
    const [target, other] = tasks;

    const [updated, untouched] = updateTask(tasks, target.id, { title: " Renamed ", status: "completed" });

    expect(updated).toEqual({ ...target, title: "Renamed", status: "completed" });
    expect(untouched).toBe(other);
  });

  it("deletes the targeted task", () => {
    const tasks = createTask(createTask([], { ...draft, title: "Keep" }), draft);

    expect(deleteTask(tasks, tasks[0].id)).toEqual([tasks[1]]);
  });

  it("counts tasks per status", () => {
    let tasks = createTask([], draft);
    tasks = createTask(tasks, { ...draft, status: "in_progress" });
    tasks = createTask(tasks, { ...draft, status: "in_progress" });

    expect(countByStatus(tasks)).toEqual({ todo: 1, in_progress: 2, completed: 0 });
  });
});

describe("validateTitle", () => {
  it.each([
    ["", "Enter a task title."],
    ["   ", "Enter a task title."],
    ["x".repeat(121), "Keep the title under 120 characters."],
    ["Plan sprint", null],
    ["x".repeat(120), null],
  ])("validates %j", (title, expected) => {
    expect(validateTitle(title)).toBe(expected);
  });
});

describe("storage", () => {
  it("round-trips tasks", () => {
    const tasks = createTask([], draft);

    expect(saveTasks(tasks)).toBe(true);
    expect(loadTasks()).toEqual(tasks);
  });

  it("returns an empty list for missing or corrupt data", () => {
    expect(loadTasks()).toEqual([]);
    window.localStorage.setItem(STORAGE_KEY, "{not json");
    expect(loadTasks()).toEqual([]);
  });

  it("drops stored entries that are not valid tasks", () => {
    const [valid] = createTask([], draft);
    const invalid = { ...valid, id: "bad", status: "archived" } as unknown as Task;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([valid, invalid, null]));

    expect(loadTasks()).toEqual([valid]);
  });

  it("treats blocked storage as empty and unsaved", () => {
    const original = Object.getOwnPropertyDescriptor(window, "localStorage")!;
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get: () => {
        throw new DOMException("denied", "SecurityError");
      },
    });
    try {
      expect(loadTasks()).toEqual([]);
      expect(saveTasks([])).toBe(false);
    } finally {
      Object.defineProperty(window, "localStorage", original);
    }
  });

  it("reports a failed save", () => {
    const full = {
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    } as unknown as Storage;

    expect(saveTasks([], full)).toBe(false);
  });
});
