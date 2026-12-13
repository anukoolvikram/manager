"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useStore, useToday } from "@/lib/store";
import * as repo from "@/lib/repo";
import { formatWeekRange, isDateStr, isTimeStr, shiftDate, weekBounds } from "@/lib/dates";
import { byMonthDesc, byWeekDesc, monthShort, orderedMainGoals, weekShort } from "@/lib/selectors";
import type { Priority, Task, TaskInput, TaskSchedule } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, NONE, SimpleSelect, type Option } from "@/components/kit";
import { cn } from "@/lib/utils";
import { FormDialog, type BaseDialogProps } from "./form-dialog";

const PRIORITIES: { value: Priority; label: string; cls: string }[] = [
  { value: "none", label: "None", cls: "" },
  { value: "low", label: "Low", cls: "data-[on=true]:text-sky-600 dark:data-[on=true]:text-sky-300" },
  { value: "medium", label: "Medium", cls: "data-[on=true]:text-amber-600 dark:data-[on=true]:text-amber-300" },
  { value: "high", label: "High", cls: "data-[on=true]:text-rose-600 dark:data-[on=true]:text-rose-300" },
];

export function TaskDialog({
  open,
  onOpenChange,
  onDone,
  task,
  defaults,
}: BaseDialogProps & { task?: Task; defaults?: Partial<TaskInput> }) {
  const { mainGoals, monthlyGoals, weeklyGoals, resources, settings, mutate } = useStore();
  const today = useToday();
  const goals = orderedMainGoals(mainGoals);
  const selectable = goals.filter((g) => g.status === "active" || g.id === (task?.main_goal_id ?? defaults?.main_goal_id));

  const initialGoal =
    task?.main_goal_id ??
    defaults?.main_goal_id ??
    selectable.find((g) => g.title.toLowerCase() === "personal")?.id ??
    selectable[0]?.id ??
    "";

  const [title, setTitle] = React.useState(task?.title ?? defaults?.title ?? "");
  const [description, setDescription] = React.useState(task?.description ?? defaults?.description ?? "");
  const [mainGoalId, setMainGoalId] = React.useState(initialGoal);
  const [schedule, setSchedule] = React.useState<TaskSchedule>(task?.schedule ?? defaults?.schedule ?? "day");
  const [date, setDate] = React.useState(task?.scheduled_date ?? defaults?.scheduled_date ?? today);
  const [time, setTime] = React.useState(task?.scheduled_time ?? defaults?.scheduled_time ?? "");
  const [monthlyId, setMonthlyId] = React.useState(task?.monthly_goal_id ?? defaults?.monthly_goal_id ?? "");
  const [weeklyId, setWeeklyId] = React.useState(task?.weekly_goal_id ?? defaults?.weekly_goal_id ?? "");
  const [resourceId, setResourceId] = React.useState(task?.resource_id ?? defaults?.resource_id ?? "");
  const [priority, setPriority] = React.useState<Priority>(task?.priority ?? defaults?.priority ?? "none");
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  // Only goals under the chosen main goal can be linked.
  const monthlyOptions: Option[] = monthlyGoals
    .filter((m) => m.main_goal_id === mainGoalId && (m.status === "active" || m.id === monthlyId))
    .sort(byMonthDesc)
    .map((m) => ({ value: m.id, label: m.title, hint: monthShort(m) }));
  // Weekly goals for the week this task falls in (plus the one already linked).
  const taskWeek = isDateStr(date) ? weekBounds(date, settings.week_starts_on) : null;
  const weeklyOptions: Option[] = weeklyGoals
    .filter(
      (w) =>
        w.main_goal_id === mainGoalId &&
        (w.id === weeklyId ||
          (w.status === "active" && taskWeek !== null && w.week_start_date <= taskWeek.end && w.week_end_date >= taskWeek.start)),
    )
    .sort(byWeekDesc)
    .map((w) => ({ value: w.id, label: w.title, hint: weekShort(w) }));
  const resourceOptions: Option[] = resources
    .filter((r) => !r.main_goal_id || r.main_goal_id === mainGoalId || r.id === resourceId)
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((r) => ({ value: r.id, label: r.title }));

  function changeMainGoal(id: string) {
    if (id === mainGoalId) return;
    setMainGoalId(id);
    // Links must stay within the same main goal.
    setMonthlyId("");
    setWeeklyId("");
    const r = resources.find((x) => x.id === resourceId);
    if (r?.main_goal_id && r.main_goal_id !== id) setResourceId("");
  }

  function changeWeekly(id: string) {
    const v = id === NONE ? "" : id;
    setWeeklyId(v);
    // Helpful default: inherit the weekly goal's monthly goal.
    const w = weeklyGoals.find((x) => x.id === v);
    // The weekly goal decides the monthly goal it belongs to.
    if (w) setMonthlyId(w.monthly_goal_id ?? "");
    // A weekly task linked to a weekly goal lands in that goal's week.
    if (w && schedule === "week") setDate(w.week_start_date);
  }

  const week = isDateStr(date) ? weekBounds(date, settings.week_starts_on) : null;

  async function submit(): Promise<boolean> {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = "Add a title";
    if (!isDateStr(date)) e.date = "Pick a date";
    if (schedule === "day" && time && !isTimeStr(time)) e.time = "Pick a valid time";
    if (!mainGoalId && selectable.length > 0) e.goal = "Choose a goal";
    setErrors(e);
    if (Object.keys(e).length) return false;

    const ok = await mutate(async () => {
      let goalId = mainGoalId;
      if (!goalId) {
        // No goals exist yet: tasks still need a home, so create "Personal".
        const g = await repo.createMainGoal({
          title: "Personal",
          description: "Everything else that matters.",
          accent: "slate",
        });
        goalId = g.id;
      }
      const input: TaskInput = {
        main_goal_id: goalId,
        monthly_goal_id: monthlyId || null,
        weekly_goal_id: weeklyId || null,
        resource_id: resourceId || null,
        title: title.trim(),
        description: description.trim(),
        schedule,
        scheduled_date: date,
        scheduled_time: schedule === "week" ? null : time || null,
        priority,
      };
      if (task) await repo.updateTask(task.id, input);
      else await repo.createTask(input);
    }, task ? "Task updated" : "Task added");
    if (ok) onDone();
    return ok;
  }

  const withNone = (opts: Option[], label: string): Option[] => [{ value: NONE, label }, ...opts];

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={task ? "Edit task" : "New task"}
      submitLabel={task ? "Save" : "Add"}
      onSubmit={submit}
    >
      <Field label="Title" htmlFor="task-title" error={errors.title}>
        <Input
          id="task-title"
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs doing?"
          aria-invalid={!!errors.title}
          className="h-9"
          maxLength={200}
        />
      </Field>

      <Field label="Description" htmlFor="task-desc">
        <Textarea
          id="task-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What does this task involve?"
          rows={3}
          maxLength={4000}
        />
      </Field>

      <Field
        label="Goal"
        error={errors.goal}
        hint={selectable.length === 0 ? "Will go under “Personal”" : undefined}
      >
        {selectable.length > 0 ? (
          <SimpleSelect
            value={mainGoalId}
            onChange={changeMainGoal}
            options={selectable.map((g) => ({ value: g.id, label: g.title }))}
            aria-invalid={!!errors.goal}
          />
        ) : null}
      </Field>

      <Field label="When">
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-input bg-input/30 p-1">
          {(["day", "week"] as const).map((s) => (
            <button
              key={s}
              type="button"
              data-on={schedule === s}
              aria-pressed={schedule === s}
              onClick={() => setSchedule(s)}
              className="rounded-md py-1 text-xs text-muted-foreground transition-colors hover:text-foreground data-[on=true]:bg-foreground/[0.08] data-[on=true]:text-foreground"
            >
              {s === "day" ? "On a day" : "Any day this week"}
            </button>
          ))}
        </div>
      </Field>

      {schedule === "week" ? (
        <Field label="Week" error={errors.date}>
          <div className="flex h-9 items-center gap-1 rounded-lg border border-input px-1">
            <button
              type="button"
              aria-label="Previous week"
              onClick={() => setDate(shiftDate(week?.start ?? today, -7))}
              className="rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="flex-1 text-center text-sm tabular-nums">
              {week ? formatWeekRange(week.start, week.end) : "Pick a week"}
              {week && today >= week.start && today <= week.end ? (
                <span className="ml-1.5 text-muted-foreground">· this week</span>
              ) : null}
            </span>
            <button
              type="button"
              aria-label="Next week"
              onClick={() => setDate(shiftDate(week?.start ?? today, 7))}
              className="rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </Field>
      ) : (
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Date" htmlFor="task-date" error={errors.date}>
          <Input
            id="task-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-9"
            aria-invalid={!!errors.date}
            required
          />
        </Field>
        <Field label="Time" htmlFor="task-time" error={errors.time}>
          <div className="relative">
            <Input
              id="task-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="h-9 pr-8"
            />
            {time ? (
              <button
                type="button"
                onClick={() => setTime("")}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="Clear time"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
        </Field>
      </div>
      )}

      {mainGoalId ? (
        <details className="group rounded-lg border border-border px-3 py-2" open={!task}>
          <summary className="cursor-pointer list-none text-sm font-medium marker:hidden">
            <span className="flex items-center justify-between">More options<span className="text-xs font-normal text-muted-foreground group-open:hidden">Goals, priority, resource</span></span>
          </summary>
          <div className="mt-3 grid min-w-0 gap-3">
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            label="Weekly goal"
            hint={weeklyOptions.length === 0 ? "No goals" : undefined}
          >
            <div className="min-w-0 w-full">
              <SimpleSelect
                value={weeklyId || NONE}
                onChange={changeWeekly}
                options={withNone(weeklyOptions, "None")}
              />
            </div>
          </Field>

          <Field
            label="Monthly goal"
            hint={monthlyOptions.length === 0 ? "No goals" : undefined}
          >
            <div className="min-w-0 w-full">
              <SimpleSelect
                value={monthlyId || NONE}
                onChange={(v) => setMonthlyId(v === NONE ? "" : v)}
                options={withNone(monthlyOptions, "None")}
              />
            </div>
          </Field>
        </div>
          {settings.show_priority ? (
            <Field label="Priority">
              <div className="grid grid-cols-4 gap-1 rounded-lg border border-input bg-input/30 p-1">
                {PRIORITIES.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    data-on={priority === p.value}
                    onClick={() => setPriority(p.value)}
                    className={cn("min-w-0 rounded-md py-1 text-xs text-muted-foreground transition-colors hover:text-foreground data-[on=true]:bg-foreground/[0.08] data-[on=true]:text-foreground", p.cls)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </Field>
          ) : null}
          <Field label="Resource">
            <SimpleSelect
              value={resourceId || NONE}
              onChange={(v) => setResourceId(v === NONE ? "" : v)}
              options={withNone(resourceOptions, "None")}
            />
          </Field>
          </div>
        </details>
      ) : null}
    </FormDialog>
  );
}
