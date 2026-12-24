import { IconButton, SimpleSelect, Tooltip } from "@devin/ds-kit";
import { Pencil, Trash2 } from "lucide-react";
import { STATUSES, STATUS_LABELS, formatCreatedDate, type Task, type TaskStatus } from "../tasks";

const STATUS_OPTIONS = STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }));

interface Props {
  task: Task;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: TaskStatus) => void;
}

export function TaskCard({ task, onEdit, onDelete, onStatusChange }: Props) {
  return (
    <li className="task" data-status={task.status}>
      <span className="task-marker" aria-hidden="true" />
      <div className="task-main">
        <h3 className="task-title">{task.title}</h3>
        {task.description && <p className="task-description">{task.description}</p>}
        <p className="task-meta">
          Created <time dateTime={task.createdAt}>{formatCreatedDate(task.createdAt)}</time>
        </p>
      </div>
      <div className="task-controls">
        <SimpleSelect
          aria-label={`Status of ${task.title}`}
          className="task-status"
          value={task.status}
          options={STATUS_OPTIONS}
          onValueChange={(value: string) => onStatusChange(value as TaskStatus)}
        />
        <div className="task-actions">
          <Tooltip content="Edit">
            <IconButton variant="ghost" size="md" aria-label={`Edit ${task.title}`} onClick={onEdit}>
              <Pencil size={16} aria-hidden="true" />
            </IconButton>
          </Tooltip>
          <Tooltip content="Delete">
            <IconButton variant="ghost" size="md" aria-label={`Delete ${task.title}`} onClick={onDelete}>
              <Trash2 size={16} aria-hidden="true" />
            </IconButton>
          </Tooltip>
        </div>
      </div>
    </li>
  );
}
