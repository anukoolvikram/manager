"use client";

import * as React from "react";
import { format } from "date-fns";
import { useStore, useToday } from "@/lib/store";
import * as repo from "@/lib/repo";
import { isDateStr, parseDateStr } from "@/lib/dates";
import { orderedMainGoals } from "@/lib/selectors";
import type { MonthlyGoal } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, SimpleSelect } from "@/components/kit";
import { ResourcePicker } from "@/components/goal-resources";
import { FormDialog, type BaseDialogProps } from "./form-dialog";

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: format(new Date(2000, i, 1), "MMMM"),
}));

export function MonthlyGoalDialog({
  open,
  onOpenChange,
  onDone,
  goal,
  mainGoalId,
}: BaseDialogProps & { goal?: MonthlyGoal; mainGoalId?: string }) {
  const { mainGoals, mutate } = useStore();
  const today = parseDateStr(useToday());
  const goals = orderedMainGoals(mainGoals).filter((g) => g.status !== "archived" || g.id === (goal?.main_goal_id ?? mainGoalId));

  const [parent, setParent] = React.useState(goal?.main_goal_id ?? mainGoalId ?? goals[0]?.id ?? "");
  const [title, setTitle] = React.useState(goal?.title ?? "");
  const [description, setDescription] = React.useState(goal?.description ?? "");
  const [month, setMonth] = React.useState(String(goal?.month ?? today.getMonth() + 1));
  const [year, setYear] = React.useState(String(goal?.year ?? today.getFullYear()));
  const [target, setTarget] = React.useState(goal?.target_date ?? "");
  const [resourceIds, setResourceIds] = React.useState<string[]>(goal?.resource_ids ?? []);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  async function submit() {
    const e: Record<string, string> = {};
    if (!parent) e.parent = "Create a main goal first";
    if (!title.trim()) e.title = "Add a title";
    const y = Number(year);
    if (!Number.isInteger(y) || y < 2000 || y > 2100) e.year = "Enter a valid year";
    if (target && !isDateStr(target)) e.target = "Pick a valid date";
    setErrors(e);
    if (Object.keys(e).length) return false;
    const input = {
      main_goal_id: parent,
      title: title.trim(),
      description: description.trim(),
      month: Number(month),
      year: y,
      target_date: target || null,
      resource_ids: resourceIds,
    };
    const ok = await mutate(
      () => (goal ? repo.updateMonthlyGoal(goal.id, input) : repo.createMonthlyGoal(input)),
      goal ? "Monthly goal updated" : "Monthly goal created",
    );
    if (ok) onDone();
    return ok;
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={goal ? "Edit monthly goal" : "New monthly goal"}
      submitLabel={goal ? "Save" : "Create"}
      onSubmit={submit}
    >
      <Field label="Goal" error={errors.parent} hint={goal ? "Can't be changed" : undefined}>
        <SimpleSelect
          value={parent}
          onChange={(v) => {
            setParent(v);
            setResourceIds([]);
          }}
          disabled={!!goal}
          options={goals.map((g) => ({ value: g.id, label: g.title }))}
          placeholder="Choose a goal"
        />
      </Field>
      <Field label="Title" htmlFor="mg-title" error={errors.title}>
        <Input
          id="mg-title"
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Finish LLD fundamentals"
          className="h-9"
          aria-invalid={!!errors.title}
          maxLength={200}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Month">
          <SimpleSelect value={month} onChange={setMonth} options={MONTHS} />
        </Field>
        <Field label="Year" htmlFor="mg-year" error={errors.year}>
          <Input
            id="mg-year"
            type="number"
            inputMode="numeric"
            min={2000}
            max={2100}
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="h-9"
          />
        </Field>
      </div>
      <Field label="Target date" htmlFor="mg-target" error={errors.target}>
        <Input id="mg-target" type="date" value={target} onChange={(e) => setTarget(e.target.value)} className="h-9" />
      </Field>
      <Field label="Description" htmlFor="mg-desc">
        <Textarea
          id="mg-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          maxLength={4000}
          placeholder="What should be true by the end of the month?"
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
