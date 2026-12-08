"use client";

import * as React from "react";
import { useStore, useToday } from "@/lib/store";
import * as repo from "@/lib/repo";
import { formatWeekRange, parseDateStr, shiftDate, weekBounds, weekOptions } from "@/lib/dates";
import { byMonthDesc, monthShort, orderedMainGoals } from "@/lib/selectors";
import type { MonthlyGoal, WeeklyGoal } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, NONE, SimpleSelect } from "@/components/kit";
import { ResourcePicker } from "@/components/goal-resources";
import { FormDialog, type BaseDialogProps } from "./form-dialog";

/** True when the monthly goal's month contains any day of the week. */
function monthCoversWeek(m: MonthlyGoal, start: string, end: string) {
  return [start, end].some((s) => {
    const d = parseDateStr(s);
    return d.getMonth() + 1 === m.month && d.getFullYear() === m.year;
  });
}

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

  const thisWeek = weekBounds(today, settings.week_starts_on).start;
  const initialWeek = goal?.week_start_date ?? weekBounds(date ?? today, settings.week_starts_on).start;

  // Monthly goals of `mainId` whose month overlaps the week starting `start`.
  const matching = (mainId: string, start: string) =>
    monthlyGoals.filter(
      (m) => m.main_goal_id === mainId && m.status === "active" && monthCoversWeek(m, start, shiftDate(start, 6)),
    );
  // New weekly goals start linked to the month they fall in, when that's unambiguous.
  const suggest = (mainId: string, start: string) => {
    const m = matching(mainId, start);
    return m.length === 1 ? m[0].id : "";
  };

  const initialParent = goal?.main_goal_id ?? mainGoalId ?? goals[0]?.id ?? "";
  const [parent, setParent] = React.useState(initialParent);
  const [monthly, setMonthly] = React.useState(
    goal ? goal.monthly_goal_id ?? "" : monthlyGoalId ?? suggest(initialParent, initialWeek),
  );
  const [title, setTitle] = React.useState(goal?.title ?? "");
  const [description, setDescription] = React.useState(goal?.description ?? "");
  const [week, setWeek] = React.useState(initialWeek);
  const [resourceIds, setResourceIds] = React.useState<string[]>(goal?.resource_ids ?? []);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  // The user picked a monthly goal themselves: stop suggesting.
  const [monthlyTouched, setMonthlyTouched] = React.useState(!!goal || !!monthlyGoalId);

  const bounds = weekBounds(week, settings.week_starts_on);
  const weeks = weekOptions(today, settings.week_starts_on);
  if (!weeks.some((w) => w.start === bounds.start)) weeks.push(bounds);
  weeks.sort((a, b) => a.start.localeCompare(b.start));
  const weekHint = (start: string) =>
    start === thisWeek
      ? "This week"
      : start === shiftDate(thisWeek, 7)
        ? "Next week"
        : start === shiftDate(thisWeek, -7)
          ? "Last week"
          : parseDateStr(start).getFullYear() !== parseDateStr(today).getFullYear()
            ? String(parseDateStr(start).getFullYear())
            : undefined;

  const inWeek = new Set(matching(parent, bounds.start).map((m) => m.id));
  const monthlyOptions = monthlyGoals
    .filter((m) => m.main_goal_id === parent && (m.status === "active" || m.id === monthly))
    .sort((a, b) => Number(inWeek.has(b.id)) - Number(inWeek.has(a.id)) || byMonthDesc(a, b))
    .map((m) => ({ value: m.id, label: m.title, hint: monthShort(m) }));

  function changeWeek(start: string) {
    setWeek(start);
    if (!monthlyTouched) setMonthly(suggest(parent, start));
  }

  async function submit() {
    const e: Record<string, string> = {};
    if (!parent) e.parent = "Create a main goal first";
    if (!title.trim()) e.title = "Add a title";
    setErrors(e);
    if (Object.keys(e).length) return false;
    const input = {
      main_goal_id: parent,
      monthly_goal_id: monthly || null,
      title: title.trim(),
      description: description.trim(),
      week_start_date: bounds.start,
      resource_ids: resourceIds,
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
            setMonthly(monthlyTouched ? "" : suggest(v, bounds.start));
            setResourceIds([]);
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
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Week" error={errors.week}>
          <SimpleSelect
            value={bounds.start}
            onChange={changeWeek}
            options={weeks.map((w) => ({
              value: w.start,
              label: formatWeekRange(w.start, w.end),
              hint: weekHint(w.start),
            }))}
          />
        </Field>
        <Field
          label="Part of monthly goal"
          hint={monthlyOptions.length === 0 ? "No monthly goals for this goal yet" : undefined}
        >
          <SimpleSelect
            value={monthly || NONE}
            onChange={(v) => {
              setMonthlyTouched(true);
              setMonthly(v === NONE ? "" : v);
            }}
            options={[{ value: NONE, label: "None" }, ...monthlyOptions]}
          />
        </Field>
      </div>
      <Field label="Description" htmlFor="wg-desc">
        <Textarea
          id="wg-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          maxLength={4000}
          placeholder="What does done look like this week?"
        />
      </Field>
      {parent ? (
        <Field label="Resources">
          <ResourcePicker mainGoalId={parent} value={resourceIds} onChange={setResourceIds} />
        </Field>
      ) : null}
    </FormDialog>
  );
}
