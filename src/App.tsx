import { useEffect, useState } from "react";
import { Button, IconPlusLarge, Tooltip, TooltipProvider } from "@devin/ds-kit";
import { ClipboardList } from "lucide-react";
import { DeleteTaskDialog } from "./components/DeleteTaskDialog";
import { TaskCard } from "./components/TaskCard";
import { TaskFormDialog } from "./components/TaskFormDialog";
import { STATUSES, STATUS_LABELS, countByStatus, type Task, type TaskStatus } from "./tasks";
import { useTasks, type SaveResult } from "./useTasks";

type Filter = "all" | TaskStatus;
type FormState = { mode: "create" } | { mode: "edit"; task: Task } | null;

const NEW_TASK_KEY = "n";
const TEXT_ENTRY = "input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='listbox'], [role='menu']";

const ERRORS = {
  failed: "Couldn't save to this browser, so the change wasn't applied.",
  missing: "This task was deleted in another tab, so the change wasn't saved.",
};

export function App() {
  const { tasks, add, update, remove } = useTasks();
  const [filter, setFilter] = useState<Filter>("all");
  const [form, setForm] = useState<FormState>(null);
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null);
  const [notice, setNotice] = useState<{ id: number; text: string; error: boolean } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== NEW_TASK_KEY || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.defaultPrevented || (event.target instanceof Element && event.target.closest(TEXT_ENTRY))) return;
      if (pendingDelete || form?.mode === "edit") return;
      event.preventDefault();
      if (form) document.getElementById("task-title")?.focus();
      else setForm({ mode: "create" });
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [form, pendingDelete]);

  function report(result: SaveResult, text: string) {
    const saved = result === "saved";
    setNotice({ id: Date.now(), text: saved ? text : ERRORS[result], error: !saved });
  }

  const counts = countByStatus(tasks);
  const visible = filter === "all" ? tasks : tasks.filter((task) => task.status === filter);
  const filters: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "All", count: tasks.length },
    ...STATUSES.map((value) => ({ value, label: STATUS_LABELS[value], count: counts[value] })),
  ];

  return (
    <TooltipProvider>
      <div className="page">
        <header className="page-header">
          <div>
            <h1>My tasks</h1>
            <p className="page-summary">
              {tasks.length === 0
                ? "Nothing on your list yet."
                : `${counts.completed} of ${tasks.length} completed`}
            </p>
          </div>
          <Tooltip content={<>Add task <kbd className="kbd">N</kbd></>}>
            <Button
              variant="primary-accent"
              size="lg"
              aria-keyshortcuts="N"
              onClick={() => setForm({ mode: "create" })}
            >
              <IconPlusLarge aria-hidden="true" />
              Add task
            </Button>
          </Tooltip>
        </header>

        <main>
          {tasks.length === 0 ? (
            <section className="empty">
              <ClipboardList size={32} strokeWidth={1.5} aria-hidden="true" />
              <h2>No tasks yet</h2>
              <p>Add your first task to start tracking what you need to do.</p>
              <Button variant="secondary" onClick={() => setForm({ mode: "create" })}>
                Add your first task
              </Button>
            </section>
          ) : (
            <>
              <div className="filters" role="group" aria-label="Filter tasks by status">
                {filters.map(({ value, label, count }) => (
                  <button
                    key={value}
                    type="button"
                    className="filter"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                  >
                    {label}
                    <span className="filter-count">{count}</span>
                  </button>
                ))}
              </div>

              {visible.length === 0 ? (
                <section className="empty empty-filtered">
                  <h2>No tasks are {STATUS_LABELS[filter as TaskStatus].toLowerCase()}</h2>
                  <p>Change a task's status or pick another filter.</p>
                  <Button variant="secondary" onClick={() => setFilter("all")}>
                    Show all tasks
                  </Button>
                </section>
              ) : (
                <ul className="task-list" aria-label="Tasks">
                  {visible.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onEdit={() => setForm({ mode: "edit", task })}
                      onDelete={() => setPendingDelete(task)}
                      onStatusChange={(status) => {
                        if (status === task.status) return;
                        report(update(task.id, { status }), `Moved to ${STATUS_LABELS[status]}`);
                      }}
                    />
                  ))}
                </ul>
              )}
            </>
          )}
        </main>

        <footer className="page-footer">Tasks are saved in this browser.</footer>
      </div>

      {form && (
        <TaskFormDialog
          key={form.mode === "edit" ? form.task.id : "new"}
          task={form.mode === "edit" ? form.task : null}
          onClose={() => setForm(null)}
          onSubmit={(draft) => {
            const result = form.mode === "edit" ? update(form.task.id, draft) : add(draft);
            report(result, form.mode === "edit" ? "Task updated" : "Task added");
            if (result === "saved") setForm(null);
          }}
        />
      )}

      {pendingDelete && (
        <DeleteTaskDialog
          task={pendingDelete}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            report(remove(pendingDelete.id), "Task deleted");
            setPendingDelete(null);
          }}
        />
      )}

      <div className="notice-region" role="status" aria-live="polite">
        {notice && (
          <div key={notice.id} className="notice" data-error={notice.error || undefined}>
            {notice.text}
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
