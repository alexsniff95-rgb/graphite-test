import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  Input,
  SegmentedControl,
  SegmentedControlItem,
  Textarea,
} from "@devin/ds-kit";
import {
  STATUSES,
  STATUS_LABELS,
  TITLE_MAX_LENGTH,
  validateTitle,
  type Task,
  type TaskDraft,
  type TaskStatus,
} from "../tasks";

interface Props {
  task: Task | null;
  onSubmit: (draft: TaskDraft) => void;
  onClose: () => void;
}

export function TaskFormDialog({ task, onSubmit, onClose }: Props) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "todo");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validateTitle(title);
    if (problem) {
      setError(problem);
      document.getElementById("task-title")?.focus();
      return;
    }
    onSubmit({ title, description, status });
  }

  return (
    <Dialog open onOpenChange={(open: boolean) => !open && onClose()}>
      <DialogContent size="md">
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader
            title={task ? "Edit task" : "Add task"}
            description={task ? "Update the details or move it along." : "What do you need to get done?"}
          />
          <DialogBody>
            <div className="form-fields">
              <div className="field">
                <label htmlFor="task-title">
                  Title <span className="field-hint">Required</span>
                </label>
                <Input
                  id="task-title"
                  variant="form"
                  autoFocus
                  value={title}
                  maxLength={TITLE_MAX_LENGTH}
                  placeholder="e.g. Review onboarding wireframes"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "task-title-error" : undefined}
                  onValueChange={(value: string) => {
                    setTitle(value);
                    if (error) setError(validateTitle(value));
                  }}
                />
                {error && (
                  <p id="task-title-error" className="field-error" role="alert">
                    {error}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="task-description">
                  Description <span className="field-hint">Optional</span>
                </label>
                <Textarea
                  id="task-description"
                  variant="form"
                  rows={4}
                  value={description}
                  placeholder="Add notes, links, or next steps"
                  onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setDescription(event.target.value)}
                />
              </div>

              <div className="field">
                <span id="task-status-label" className="field-label">
                  Status
                </span>
                <SegmentedControl
                  aria-labelledby="task-status-label"
                  value={status}
                  onValueChange={(value: string) => value && setStatus(value as TaskStatus)}
                  className="status-segments"
                >
                  {STATUSES.map((value) => (
                    <SegmentedControlItem key={value} value={value}>
                      {STATUS_LABELS[value]}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary-accent">
              {task ? "Save changes" : "Add task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
