import { describe, expect, it, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App";
import { STORAGE_KEY, type Task } from "./tasks";

function seed(tasks: Partial<Task>[]) {
  const full = tasks.map((task, index) => ({
    id: `task-${index}`,
    title: `Task ${index}`,
    description: "",
    status: "todo",
    createdAt: "2026-01-02T03:04:05.000Z",
    ...task,
  }));
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(full));
}

function stored(): Task[] {
  return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
}

async function addTask(user: ReturnType<typeof userEvent.setup>, title: string, description = "") {
  await user.click(screen.getByRole("button", { name: "Add task" }));
  const dialog = await screen.findByRole("dialog");
  await user.type(within(dialog).getByLabelText(/Title/), title);
  if (description) await user.type(within(dialog).getByLabelText(/Description/), description);
  await user.click(within(dialog).getByRole("button", { name: "Add task" }));
}

describe("Todo list", () => {
  it("shows an empty state when there are no tasks", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "No tasks yet" })).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Tasks" })).not.toBeInTheDocument();
  });

  it("creates a task with the default status and confirms it", async () => {
    const user = userEvent.setup();
    render(<App />);

    await addTask(user, "Review wireframes", "Onboarding flow");

    const item = within(screen.getByRole("list", { name: "Tasks" })).getByRole("listitem");
    expect(within(item).getByRole("heading", { name: "Review wireframes" })).toBeInTheDocument();
    expect(within(item).getByText("Onboarding flow")).toBeInTheDocument();
    expect(within(item).getByText(/Created/)).toBeInTheDocument();
    expect(item).toHaveAttribute("data-status", "todo");
    expect(screen.getByRole("status")).toHaveTextContent("Task added");
    expect(stored()).toMatchObject([{ title: "Review wireframes", status: "todo" }]);
  });

  it("requires a title before saving", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Add task" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/Title/), "   ");
    await user.click(within(dialog).getByRole("button", { name: "Add task" }));

    expect(within(dialog).getByRole("alert")).toHaveTextContent("Enter a task title.");
    expect(within(dialog).getByLabelText(/Title/)).toHaveAttribute("aria-invalid", "true");
    expect(stored()).toEqual([]);
  });

  it("restores saved tasks after a reload", () => {
    seed([{ title: "Persisted task", status: "in_progress" }]);

    render(<App />);

    expect(screen.getByRole("heading", { name: "Persisted task" })).toBeInTheDocument();
    expect(screen.getByRole("listitem")).toHaveAttribute("data-status", "in_progress");
  });

  it("edits a task's title and status", async () => {
    const user = userEvent.setup();
    seed([{ title: "Draft copy" }]);
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Edit Draft copy" }));
    const dialog = await screen.findByRole("dialog");
    const title = within(dialog).getByLabelText(/Title/);
    expect(title).toHaveValue("Draft copy");
    await user.clear(title);
    await user.type(title, "Final copy");
    await user.click(within(dialog).getByText("Completed"));
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    expect(screen.getByRole("heading", { name: "Final copy" })).toBeInTheDocument();
    expect(screen.getByRole("listitem")).toHaveAttribute("data-status", "completed");
    expect(screen.getByRole("status")).toHaveTextContent("Task updated");
    expect(stored()).toMatchObject([
      { id: "task-0", title: "Final copy", status: "completed", createdAt: "2026-01-02T03:04:05.000Z" },
    ]);
  });

  it("keeps the task when deletion is cancelled and removes it when confirmed", async () => {
    const user = userEvent.setup();
    seed([{ title: "Old task" }]);
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Delete Old task" }));
    let dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Delete this task?");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(stored()).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Delete Old task" }));
    dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete task" }));

    expect(screen.queryByRole("heading", { name: "Old task" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "No tasks yet" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Task deleted");
    expect(stored()).toEqual([]);
  });

  it("does not apply a change the browser could not store", async () => {
    const user = userEvent.setup();
    seed([{ title: "Saved task" }]);
    render(<App />);
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });

    try {
      await addTask(user, "Too big");

      expect(screen.getByRole("status")).toHaveTextContent("Couldn't save to this browser");
      expect(screen.queryByRole("heading", { name: "Too big" })).not.toBeInTheDocument();
      expect(within(screen.getByRole("dialog")).getByLabelText(/Title/)).toHaveValue("Too big");
    } finally {
      setItem.mockRestore();
    }

    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Delete Saved task" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Delete task" }));

    expect(stored()).toEqual([]);
  });

  it("keeps a task saved by another tab", async () => {
    const user = userEvent.setup();
    seed([{ title: "Mine" }]);
    render(<App />);

    const other = { ...stored()[0], id: "other-tab", title: "From another tab" };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([other, ...stored()]));
    await addTask(user, "Added here");

    expect(stored().map((task) => task.title)).toEqual(["Added here", "From another tab", "Mine"]);
    expect(screen.getByRole("heading", { name: "From another tab" })).toBeInTheDocument();
  });

  it("shows changes made in another tab", () => {
    render(<App />);

    seed([{ title: "From another tab" }]);
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
    });

    expect(screen.getByRole("heading", { name: "From another tab" })).toBeInTheDocument();
  });

  it("keeps the draft when the edited task was deleted in another tab", async () => {
    const user = userEvent.setup();
    seed([{ title: "Shared task" }]);
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Edit Shared task" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/Title/), " edited");
    window.localStorage.setItem(STORAGE_KEY, "[]");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    expect(screen.getByRole("status")).toHaveTextContent("deleted in another tab");
    expect(within(screen.getByRole("dialog")).getByLabelText(/Title/)).toHaveValue("Shared task edited");
    expect(stored()).toEqual([]);
  });

  it("opens the new-task form with the N shortcut", async () => {
    const user = userEvent.setup();
    seed([{ title: "Existing" }]);
    render(<App />);

    await user.keyboard("n");
    const dialog = await screen.findByRole("dialog");
    const title = within(dialog).getByLabelText(/Title/);
    expect(dialog).toHaveTextContent("Add task");
    expect(title).toHaveFocus();

    await user.type(title, "Plan sprint");
    expect(title).toHaveValue("Plan sprint");
    expect(screen.getAllByRole("dialog")).toHaveLength(1);

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add task" })).toHaveAttribute("aria-keyshortcuts", "N");
  });

  it("refocuses the title when the shortcut is pressed inside the new-task form", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.keyboard("n");
    const dialog = await screen.findByRole("dialog");
    within(dialog).getByRole("button", { name: "Cancel" }).focus();
    await user.keyboard("n");

    expect(within(dialog).getByLabelText(/Title/)).toHaveFocus();
  });

  it("ignores the shortcut with modifier keys or while editing a task", async () => {
    const user = userEvent.setup();
    seed([{ title: "Draft copy" }]);
    render(<App />);

    await user.keyboard("{Control>}n{/Control}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit Draft copy" }));
    const dialog = await screen.findByRole("dialog");
    within(dialog).getByRole("button", { name: "Cancel" }).focus();
    await user.keyboard("n");

    expect(dialog).toHaveTextContent("Edit task");
    expect(within(dialog).getByLabelText(/Title/)).toHaveValue("Draft copy");
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("filters the list by status", async () => {
    const user = userEvent.setup();
    seed([{ title: "Open one" }, { title: "Done one", status: "completed" }]);
    render(<App />);

    await user.click(screen.getByRole("button", { name: /^Completed/ }));
    expect(screen.getByRole("heading", { name: "Done one" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Open one" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^In progress/ }));
    expect(screen.getByRole("heading", { name: "No tasks are in progress" })).toBeInTheDocument();
  });
});
