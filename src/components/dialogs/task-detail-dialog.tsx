"use client";

import * as React from "react";
import { CalendarDays, Clock3, Pencil } from "lucide-react";
import type { Task } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function TaskDetailDialog({
  open,
  onOpenChange,
  task,
  onEdit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Task;
  onEdit: () => void;
}) {
  const { settings } = useStore();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto border border-border bg-popover p-0 sm:max-w-lg">
        <DialogHeader className="px-5 pt-5 pb-4">
          <DialogTitle className="text-base">{task.title}</DialogTitle>
          <DialogDescription>Task details</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 px-5 pb-5">
          <section aria-labelledby="task-description-heading">
            <h3 id="task-description-heading" className="text-xs font-medium text-muted-foreground">Description</h3>
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap break-words">
              {task.description || <span className="text-muted-foreground">No description yet.</span>}
            </p>
          </section>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" />{formatDate(task.scheduled_date, settings.date_format)}</span>
            {task.scheduled_time && <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" />{formatTime(task.scheduled_time, settings.time_format)}</span>}
          </div>
        </div>
        <DialogFooter className="m-0 items-center border-border bg-foreground/[0.02] px-5 py-3 sm:justify-end">
          <Button type="button" onClick={onEdit}><Pencil />Edit task</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
