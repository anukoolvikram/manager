"use client";

import { CalendarPlus, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { useDialogs } from "@/components/dialogs/dialog-provider";
import { groupTasksByGoal } from "@/lib/selectors";
import { progressOf } from "@/lib/progress";
import { ACCENTS } from "@/lib/accents";
import { formatDate, relativeDayLabel } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/kit";
import { TaskList } from "@/components/task-item";
import { cn } from "@/lib/utils";

/** Tasks scheduled for one date, grouped by their main goal. */
export function DayTasks({ date }: { date: string }) {
  const { tasks, mainGoals, settings } = useStore();
  const dialogs = useDialogs();
  const dayTasks = tasks.filter((t) => t.scheduled_date === date);
  const groups = groupTasksByGoal(dayTasks, mainGoals);
  const label = relativeDayLabel(date) ?? formatDate(date, settings.date_format);

  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<CalendarPlus />}
        title={`Nothing planned for ${label === "Today" ? "today" : label}`}
        action={
          <Button onClick={() => dialogs.openTask({ defaults: { scheduled_date: date } })}>
            <Plus /> Add task
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid gap-4">
      {groups.map(({ goal, tasks: list }) => {
        const p = progressOf(list);
        return (
          <section key={goal.id} className="rounded-2xl border border-border bg-card px-3 pt-3 pb-2">
            <header className="mb-1 flex items-center gap-2 px-1">
              <span className={cn("size-2 rounded-full", ACCENTS[goal.accent].dot)} />
              <h3 className="text-sm font-medium">{goal.title}</h3>
              <span className="text-xs tabular-nums text-muted-foreground">
                {p.done}/{p.total}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                className="ml-auto text-muted-foreground"
                aria-label={`Add task to ${goal.title}`}
                onClick={() => dialogs.openTask({ defaults: { scheduled_date: date, main_goal_id: goal.id } })}
              >
                <Plus />
              </Button>
            </header>
            <TaskList tasks={list} showGoal={false} />
          </section>
        );
      })}
      <Button
        variant="ghost"
        className="justify-start text-muted-foreground"
        onClick={() => dialogs.openTask({ defaults: { scheduled_date: date } })}
      >
        <Plus /> Add task
      </Button>
    </div>
  );
}
