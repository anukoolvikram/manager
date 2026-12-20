"use client";

import * as React from "react";
import {
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useStore, useToday } from "@/lib/store";
import { useDialogs } from "@/components/dialogs/dialog-provider";
import * as repo from "@/lib/repo";
import { monthlyGoalProgress, weeklyGoalProgress } from "@/lib/progress";
import { formatDate, toDateStr } from "@/lib/dates";
import { monthShort, sortTasks, weekShort } from "@/lib/selectors";
import type { Accent, MonthlyGoal, WeeklyGoal } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ProgressBar, ProgressLabel, SampleTag } from "@/components/kit";
import { TaskList } from "@/components/task-item";
import { ResourceLinks } from "@/components/goal-resources";
import { cn } from "@/lib/utils";

type Props =
  | { kind: "monthly"; goal: MonthlyGoal; accent: Accent; compact?: boolean }
  | { kind: "weekly"; goal: WeeklyGoal; accent: Accent; compact?: boolean };

/** A monthly or weekly goal with task-derived progress and manual completion. */
export function SubGoalCard(props: Props) {
  const { kind, goal, accent, compact } = props;
  const { tasks, monthlyGoals, settings, mutate } = useStore();
  const dialogs = useDialogs();
  const today = useToday();
  const [expanded, setExpanded] = React.useState(false);

  const linked = sortTasks(
    tasks.filter((t) => (kind === "weekly" ? t.weekly_goal_id === goal.id : t.monthly_goal_id === goal.id)),
  );
  const progress = kind === "weekly" ? weeklyGoalProgress(tasks, goal.id) : monthlyGoalProgress(tasks, goal.id);
  const completedByTasks = progress.total > 0 && progress.done === progress.total;
  const completed =
    goal.status === "completed" ||
    (kind === "monthly" && completedByTasks);

  let period: string;
  let defaultDate: string;
  let parentMonthly: MonthlyGoal | undefined;
  if (kind === "weekly") {
    const w = goal as WeeklyGoal;
    period = weekShort(w);
    defaultDate = today >= w.week_start_date && today <= w.week_end_date ? today : w.week_start_date;
    parentMonthly = w.monthly_goal_id ? monthlyGoals.find((m) => m.id === w.monthly_goal_id) : undefined;
  } else {
    const m = goal as MonthlyGoal;
    period = monthShort(m);
    const first = toDateStr(new Date(m.year, m.month - 1, 1));
    const last = toDateStr(new Date(m.year, m.month, 0));
    defaultDate = today >= first && today <= last ? today : first;
  }

  // Monthly goals are ticked off by hand; weekly goals complete through their tasks.
  const manual = kind === "monthly" && !completedByTasks;
  const setStatus = (s: "active" | "completed") =>
    mutate(() => repo.setMonthlyGoalStatus(goal.id, s), s === "completed" ? "Goal done" : "Goal reopened");
  const autoHint = completed
    ? "Done: all its tasks are complete"
    : progress.total === 0
      ? "Add tasks; this goal completes when they're all done"
      : `Completes when all ${progress.total} tasks are done`;

  const addTask = () =>
    dialogs.openTask({
      defaults: {
        main_goal_id: goal.main_goal_id,
        // Tasks for a weekly goal are usually "sometime this week".
        schedule: kind === "weekly" ? "week" : "day",
        scheduled_date: kind === "weekly" ? (goal as WeeklyGoal).week_start_date : defaultDate,
        weekly_goal_id: kind === "weekly" ? goal.id : null,
        monthly_goal_id: kind === "monthly" ? goal.id : (goal as WeeklyGoal).monthly_goal_id,
      },
    });

  return (
    <div className={cn("rounded-xl border border-border bg-card", compact ? "p-3" : "p-4")}>
      <div className="flex items-start gap-3">
        {manual ? (
          <button
            type="button"
            onClick={() => setStatus(completed ? "active" : "completed")}
            aria-label={completed ? "Reopen" : "Mark done"}
            title={completed ? "Reopen" : "Mark done"}
            className={cn("mt-0.5 shrink-0 transition-colors", completed ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground hover:text-foreground")}
          >
            {completed ? <CheckCircle2 className="size-[18px]" /> : <CircleDashed className="size-[18px]" />}
          </button>
        ) : (
          <span
            role="img"
            aria-label={autoHint}
            title={autoHint}
            className={cn("mt-0.5 shrink-0", completed ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground/60")}
          >
            {completed ? <CheckCircle2 className="size-[18px]" /> : <CircleDashed className="size-[18px]" />}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={cn("text-sm font-medium break-words", completed && "text-muted-foreground")}>{goal.title}</span>
            {completed && (
              <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                Done
              </span>
            )}
            <SampleTag show={goal.is_sample} />
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {period}
            {kind === "monthly" && (goal as MonthlyGoal).target_date
              ? ` · target ${formatDate((goal as MonthlyGoal).target_date!, settings.date_format)}`
              : ""}
            {kind === "weekly" && parentMonthly ? ` · ${parentMonthly.title}` : ""}
          </p>
          {!compact && goal.description ? (
            <p className="mt-2 text-sm break-words whitespace-pre-line text-muted-foreground">{goal.description}</p>
          ) : null}
          <ResourceLinks ids={goal.resource_ids} className="mt-2" />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-sm" aria-label="Goal actions" className="text-muted-foreground" />}
          >
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={addTask}>
              <Plus /> Add task
            </DropdownMenuItem>
            {kind === "monthly" && (
              <DropdownMenuItem
                onClick={() => {
                  const m = goal as MonthlyGoal;
                  const first = toDateStr(new Date(m.year, m.month - 1, 1));
                  const last = toDateStr(new Date(m.year, m.month, 0));
                  dialogs.openWeeklyGoal({
                    mainGoalId: m.main_goal_id,
                    monthlyGoalId: m.id,
                    date: today >= first && today <= last ? today : first,
                  });
                }}
              >
                <CalendarPlus /> Add weekly goal
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              onClick={() =>
                kind === "weekly"
                  ? dialogs.openWeeklyGoal({ goal: goal as WeeklyGoal })
                  : dialogs.openMonthlyGoal({ goal: goal as MonthlyGoal })
              }
            >
              <Pencil /> Edit
            </DropdownMenuItem>
            {manual && (
              <DropdownMenuItem onClick={() => setStatus(completed ? "active" : "completed")}>
                {completed ? <RotateCcw /> : <CheckCircle2 />} {completed ? "Reopen" : "Mark done"}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() =>
                dialogs.confirm({
                  title: `Delete ${kind} goal?`,
                  description: "Its tasks will be kept.",
                  confirmLabel: "Delete",
                  onConfirm: () =>
                    mutate(
                      () => (kind === "weekly" ? repo.deleteWeeklyGoal(goal.id) : repo.deleteMonthlyGoal(goal.id)),
                      "Goal deleted",
                    ),
                })
              }
            >
              <Trash2 /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            {kind === "weekly" && !completed && progress.total === 0 ? "Break it into tasks to make progress" : "Progress"}
          </span>
          <ProgressLabel progress={progress} />
        </div>
        <ProgressBar progress={progress} accent={accent} size="sm" />
      </div>

      {!compact && (
        <div className="mt-3 flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => setExpanded((e) => !e)}
            disabled={linked.length === 0}
            aria-expanded={expanded}
          >
            <ChevronDown className={cn("transition-transform", expanded && "rotate-180")} />
            {linked.length === 0 ? "No tasks" : `${linked.length} task${linked.length === 1 ? "" : "s"}`}
          </Button>
          <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground" onClick={addTask}>
            <Plus /> Add task
          </Button>
        </div>
      )}
      {expanded && linked.length > 0 && (
        <div className="mt-1 border-t border-border pt-1">
          <TaskList tasks={linked} showGoal={false} showDate />
        </div>
      )}
    </div>
  );
}
