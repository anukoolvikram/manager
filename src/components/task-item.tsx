"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Check,
  Clock,
  ExternalLink,
  Flag,
  Link2Off,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { useStore, useToday } from "@/lib/store";
import { useDialogs } from "@/components/dialogs/dialog-provider";
import * as repo from "@/lib/repo";
import { ACCENTS } from "@/lib/accents";
import { formatDate, formatTime, relativeDayLabel, shiftDate, weekBounds } from "@/lib/dates";
import type { Task } from "@/lib/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PRIORITY_CLS = {
  high: "text-rose-600 dark:text-rose-300",
  medium: "text-amber-600 dark:text-amber-300",
  low: "text-sky-600 dark:text-sky-300",
  none: "",
} as const;

export function TaskItem({
  task,
  showGoal = true,
  showDate = false,
}: {
  task: Task;
  showGoal?: boolean;
  showDate?: boolean;
}) {
  const { mainGoals, monthlyGoals, weeklyGoals, resources, settings, mutate } = useStore();
  const dialogs = useDialogs();
  const today = useToday();
  const [pending, setPending] = React.useState(false);

  const goal = mainGoals.find((g) => g.id === task.main_goal_id);
  const weeklyGoal = task.weekly_goal_id ? weeklyGoals.find((w) => w.id === task.weekly_goal_id) : undefined;
  const monthly = task.monthly_goal_id ? monthlyGoals.find((m) => m.id === task.monthly_goal_id) : undefined;
  const resource = task.resource_id ? resources.find((r) => r.id === task.resource_id) : undefined;
  const done = task.is_completed;

  async function toggle() {
    if (pending) return;
    setPending(true);
    const next = !done;
    await mutate(() => repo.setTaskCompleted(task.id, next));
    setPending(false);
  }

  const weekly = task.schedule === "week";
  const thisWeekStart = weekBounds(today, settings.week_starts_on).start;

  const move = (date: string, label: string) =>
    mutate(() => repo.rescheduleTask(task.id, date), `Moved to ${label}`);

  const update = (patch: Partial<Task>, message: string) =>
    mutate(
      () =>
        repo.updateTask(task.id, {
          main_goal_id: task.main_goal_id,
          weekly_goal_id: task.weekly_goal_id,
          monthly_goal_id: task.monthly_goal_id,
          resource_id: task.resource_id,
          title: task.title,
          description: task.description,
          schedule: task.schedule,
          scheduled_date: task.scheduled_date,
          scheduled_time: task.scheduled_time,
          priority: task.priority,
          ...patch,
        }),
      message,
    );
  const linkInput = (patch: Partial<Task>) => update(patch, "Link removed");

  return (
    <div
      className={cn(
        "group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-foreground/[0.03]",
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `Mark “${task.title}” incomplete` : `Complete “${task.title}”`}
        onClick={toggle}
        disabled={pending}
        className={cn(
          "mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border transition-all",
          done
            ? "border-transparent bg-foreground/80 text-background"
            : "border-foreground/40 hover:border-foreground/70 hover:bg-foreground/5",
        )}
      >
        {done ? <Check className="size-3" strokeWidth={3} /> : null}
      </button>

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => dialogs.openTask({ task })}
          className={cn(
            "block w-full text-left text-sm leading-snug transition-colors",
            done ? "text-muted-foreground line-through decoration-muted-foreground/60" : "text-foreground",
          )}
        >
          {task.title}
        </button>
        {/* <div
          className={cn(
            "mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground",
            done && "opacity-60",
          )}
        >
          {showDate && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3" />
              {relativeDayLabel(task.scheduled_date) ?? formatDate(task.scheduled_date, settings.date_format)}
            </span>
          )}
          {task.scheduled_time && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="size-3" />
              {formatTime(task.scheduled_time, settings.time_format)}
            </span>
          )}
          {showGoal && goal && (
            <Link href={`/goals/${goal.id}`} className={cn("inline-flex items-center gap-1 hover:underline", ACCENTS[goal.accent].text)}>
              <span className={cn("size-1.5 rounded-full", ACCENTS[goal.accent].dot)} />
              {goal.title}
            </Link>
          )}
          {weeklyGoal && (
            <span className="inline-flex max-w-[16rem] items-center gap-1 truncate" title={`Weekly goal: ${weeklyGoal.title}`}>
              <CalendarRange className="size-3 shrink-0" />
              <span className="truncate">{weeklyGoal.title}</span>
            </span>
          )}
          {monthly && (
            <span className="inline-flex max-w-[16rem] items-center gap-1 truncate" title={`Monthly goal: ${monthly.title}`}>
              <CalendarDays className="size-3 shrink-0" />
              <span className="truncate">{monthly.title}</span>
            </span>
          )}
          {settings.show_priority && task.priority !== "none" && (
            <span className={cn("inline-flex items-center gap-1 capitalize", PRIORITY_CLS[task.priority])}>
              <Flag className="size-3" />
              {task.priority}
            </span>
          )}
          {resource && (
            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              <ExternalLink className="size-3" />
              {resource.title}
            </a>
          )}
        </div> */}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Task actions"
              className="shrink-0 text-muted-foreground opacity-100 data-[popup-open]:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onClick={() => dialogs.openTask({ task })}>
            <Pencil /> Edit
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => dialogs.openTask({ task })}>
            <CalendarClock /> Reschedule
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {weekly ? (
            <>
              {task.scheduled_date !== thisWeekStart && (
                <DropdownMenuItem onClick={() => move(today, "this week")}>
                  <ArrowRight /> Move to this week
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => move(shiftDate(task.scheduled_date, 7), "next week")}>
                <ArrowRight /> Push 1 week
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => update({ schedule: "day", scheduled_date: today }, "Scheduled for today")}>
                <CalendarDays /> Do it today
              </DropdownMenuItem>
            </>
          ) : (
            <>
              {task.scheduled_date !== today && (
                <DropdownMenuItem onClick={() => move(today, "today")}>
                  <ArrowRight /> Move to today
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => move(shiftDate(task.scheduled_date, 1), "next day")}>
                <ArrowRight /> Push 1 day
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => move(shiftDate(task.scheduled_date, 7), "next week")}>
                <ArrowRight /> Push 1 week
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => update({ schedule: "week", scheduled_time: null }, "Made a weekly task")}
              >
                <CalendarRange /> Any day that week
              </DropdownMenuItem>
            </>
          )}
          {(weeklyGoal || monthly) && <DropdownMenuSeparator />}
          {weeklyGoal && (
            <DropdownMenuItem onClick={() => linkInput({ weekly_goal_id: null })}>
              <Link2Off /> Unlink weekly
            </DropdownMenuItem>
          )}
          {monthly && (
            <DropdownMenuItem onClick={() => linkInput({ monthly_goal_id: null })}>
              <Link2Off /> Unlink monthly
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() =>
              dialogs.confirm({
                title: "Delete this task?",
                description: "This can't be undone.",
                confirmLabel: "Delete",
                onConfirm: () => mutate(() => repo.deleteTask(task.id), "Task deleted"),
              })
            }
          >
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function TaskList({
  tasks,
  showGoal,
  showDate,
}: {
  tasks: Task[];
  showGoal?: boolean;
  showDate?: boolean;
}) {
  return (
    <div className="-mx-1 grid">
      {tasks.map((t) => (
        <TaskItem key={t.id} task={t} showGoal={showGoal} showDate={showDate} />
      ))}
    </div>
  );
}
