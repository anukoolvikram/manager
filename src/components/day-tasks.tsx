"use client";

import { CalendarPlus, CalendarRange, Plus } from "lucide-react";
import { useStore, useToday } from "@/lib/store";
import { useDialogs } from "@/components/dialogs/dialog-provider";
import { groupTasksByGoal, weekTasksIn } from "@/lib/selectors";
import { progressOf } from "@/lib/progress";
import { ACCENTS } from "@/lib/accents";
import { formatDate, formatWeekRange, relativeDayLabel, weekBounds } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { EmptyState, ProgressLabel } from "@/components/kit";
import { TaskList } from "@/components/task-item";
import { cn } from "@/lib/utils";

/** Tasks scheduled for one date, grouped by their main goal. */
export function DayTasks({ date }: { date: string }) {
  const { tasks, mainGoals, settings } = useStore();
  const dialogs = useDialogs();
  const dayTasks = tasks.filter((t) => t.schedule === "day" && t.scheduled_date === date);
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

/**
 * Weekly tasks for the week containing `date`: things to get done on any day
 * that week (e.g. "1 HLD design", "startup teardown"), grouped by main goal.
 */
export function WeekTasks({ date }: { date: string }) {
  const { tasks, mainGoals, settings } = useStore();
  const dialogs = useDialogs();
  const today = useToday();
  const { start, end } = weekBounds(date, settings.week_starts_on);
  const list = weekTasksIn(tasks, start, end);
  const groups = groupTasksByGoal(list, mainGoals);
  const isThisWeek = today >= start && today <= end;
  const add = (main_goal_id?: string) =>
    dialogs.openTask({ defaults: { schedule: "week", scheduled_date: start, main_goal_id } });

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          {isThisWeek ? "This week" : "Week"} · {formatWeekRange(start, end)}
        </h2>
        {list.length > 0 && <ProgressLabel progress={progressOf(list)} />}
      </div>
      {groups.length === 0 ? (
        <EmptyState
          icon={<CalendarRange />}
          title="No weekly tasks"
          description="Tasks you can do on any day of the week."
          className="py-8"
          action={
            <Button variant="outline" onClick={() => add()}>
              <Plus /> Add weekly task
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {groups.map(({ goal, tasks: items }) => {
            const p = progressOf(items);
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
                    aria-label={`Add weekly task to ${goal.title}`}
                    onClick={() => add(goal.id)}
                  >
                    <Plus />
                  </Button>
                </header>
                <TaskList tasks={items} showGoal={false} />
              </section>
            );
          })}
          <Button variant="ghost" className="justify-start text-muted-foreground" onClick={() => add()}>
            <Plus /> Add weekly task
          </Button>
        </div>
      )}
    </section>
  );
}
