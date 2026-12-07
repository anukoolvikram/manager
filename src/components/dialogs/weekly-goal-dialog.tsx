"use client";

import * as React from "react";
import { useStore, useToday } from "@/lib/store";
import * as repo from "@/lib/repo";
import { formatWeekRange, isDateStr, weekBounds } from "@/lib/dates";
import { byMonthDesc, monthShort, orderedMainGoals } from "@/lib/selectors";
import type { WeeklyGoal } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, NONE, SimpleSelect } from "@/components/kit";
import { FormDialog, type BaseDialogProps } from "./form-dialog";

export function WeeklyGoalDialog({
  open,
  onOpenChange,
  onDone,
  goal,
  mainGoalId,
  monthlyGoalId,
  date,
}: BaseDialogProps & { goal?: WeeklyGoal; mainGoalId?: string; monthlyGoalId?: string; date?: string }) {
  const { mainGoals, monthlyGoals, settings, mutate } = useStore();
  const today = useToday();
  const goals = orderedMainGoals(mainGoals).filter((g) => g.status !== "archived" || g.id === (goal?.main_goal_id ?? mainGoalId));

  const [parent, setParent] = React.useState(goal?.main_goal_id ?? mainGoalId ?? goals[0]?.id ?? "");
  const [monthly, setMonthly] = React.useState(goal?.monthly_goal_id ?? monthlyGoalId ?? "");
  const [title, setTitle] = React.useState(goal?.title ?? "");
  const [description, setDescription] = React.useState(goal?.description ?? "");
  const [week, setWeek] = React.useState(goal?.week_start_date ?? date ?? today);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const bounds = isDateStr(week) ? weekBounds(week, settings.week_starts_on) : null;
  const monthlyOptions = monthlyGoals
    .filter((m) => m.main_goal_id === parent && (m.status === "active" || m.id === monthly))
    .sort(byMonthDesc)
    .map((m) => ({ value: m.id, label: m.title, hint: monthShort(m) }));

  async function submit() {
    const e: Record<string, string> = {};
    if (!parent) e.parent = "Create a main goal first";
    if (!title.trim()) e.title = "Add a title";
    if (!bounds) e.week = "Pick a day in the week";
    setErrors(e);
    if (Object.keys(e).length) return false;
    const input = {
      main_goal_id: parent,
      monthly_goal_id: monthly || null,
      title: title.trim(),
      description: description.trim(),
      week_start_date: bounds!.start,
    };
    const ok = await mutate(
      () => (goal ? repo.updateWeeklyGoal(goal.id, input) : repo.createWeeklyGoal(input)),
      goal ? "Weekly goal updated" : "Weekly goal created",
    );
    if (ok) onDone();
    return ok;
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={goal ? "Edit weekly goal" : "New weekly goal"}
      submitLabel={goal ? "Save" : "Create"}
      onSubmit={submit}
    >
      <Field label="Goal" error={errors.parent} hint={goal ? "Can't be changed" : undefined}>
        <SimpleSelect
          value={parent}
          onChange={(v) => {
            setParent(v);
            setMonthly("");
          }}
          disabled={!!goal}
          options={goals.map((g) => ({ value: g.id, label: g.title }))}
          placeholder="Choose a goal"
        />
      </Field>
      <Field label="Title" htmlFor="wg-title" error={errors.title}>
        <Input
          id="wg-title"
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Design a rate limiter"
          className="h-9"
          aria-invalid={!!errors.title}
          maxLength={200}
        />
      </Field>
      <Field
        label="Week"
        htmlFor="wg-week"
        error={errors.week}
        hint={bounds ? formatWeekRange(bounds.start, bounds.end) : undefined}
      >
        <Input id="wg-week" type="date" value={week} onChange={(e) => setWeek(e.target.value)} className="h-9" />
      </Field>
      <Field label="Monthly goal">
        <SimpleSelect
          value={monthly || NONE}
          onChange={(v) => setMonthly(v === NONE ? "" : v)}
          options={[{ value: NONE, label: "None" }, ...monthlyOptions]}
        />
      </Field>
      <Field label="Notes" htmlFor="wg-desc">
        <Textarea id="wg-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={4000} />
      </Field>
    </FormDialog>
  );
}
