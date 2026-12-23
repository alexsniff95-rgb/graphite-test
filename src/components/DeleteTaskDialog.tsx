import { Button, Dialog, DialogContent, DialogFooter, DialogHeader } from "@devin/ds-kit";
import type { Task } from "../tasks";

interface Props {
  task: Task;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteTaskDialog({ task, onConfirm, onCancel }: Props) {
  return (
    <Dialog open onOpenChange={(open: boolean) => !open && onCancel()}>
      <DialogContent size="sm">
        <DialogHeader
          title="Delete this task?"
          description={`“${task.title}” will be removed permanently. This can't be undone.`}
        />
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm}>
            Delete task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
