"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import * as repo from "@/lib/repo";
import { ACCENTS, ACCENT_KEYS } from "@/lib/accents";
import type { Accent, GoalStatus, MainGoal } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, SimpleSelect } from "@/components/kit";
import { cn } from "@/lib/utils";
import { FormDialog, type BaseDialogProps } from "./form-dialog";

export function MainGoalDialog({ open, onOpenChange, onDone, goal }: BaseDialogProps & { goal?: MainGoal }) {
  const { mutate } = useStore();
  const [title, setTitle] = React.useState(goal?.title ?? "");
  const [description, setDescription] = React.useState(goal?.description ?? "");
  const [accent, setAccent] = React.useState<Accent>(goal?.accent ?? "violet");
  const [status, setStatus] = React.useState<GoalStatus>(goal?.status ?? "active");
  const [error, setError] = React.useState<string | null>(null);

  async function submit() {
    if (!title.trim()) {
      setError("Add a title");
      return false;
    }
    setError(null);
    const input = { title: title.trim(), description: description.trim(), accent, status };
    const ok = await mutate(
      () => (goal ? repo.updateMainGoal(goal.id, input) : repo.createMainGoal(input)),
      goal ? "Goal updated" : "Goal created",
    );
    if (ok) onDone();
    return ok;
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={goal ? "Edit goal" : "New goal"}
      submitLabel={goal ? "Save" : "Create"}
      onSubmit={submit}
    >
      <Field label="Title" htmlFor="goal-title" error={error}>
        <Input
          id="goal-title"
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Health"
          className="h-9"
          aria-invalid={!!error}
          maxLength={200}
        />
      </Field>
      <Field label="Description" htmlFor="goal-desc">
        <Textarea
          id="goal-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional"
          rows={3}
          maxLength={4000}
        />
      </Field>
      <Field label="Colour">
        <div className="flex flex-wrap gap-2">
          {ACCENT_KEYS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAccent(a)}
              title={ACCENTS[a].label}
              aria-label={ACCENTS[a].label}
              aria-pressed={accent === a}
              className={cn(
                "grid size-8 place-items-center rounded-full ring-2 ring-transparent transition",
                ACCENTS[a].dot,
                accent === a && "ring-foreground/70 ring-offset-2 ring-offset-popover",
              )}
            >
              {accent === a ? <Check className="size-4 text-black/70" /> : null}
            </button>
          ))}
        </div>
      </Field>
      {goal ? (
        <Field label="Status">
          <SimpleSelect
            value={status}
            onChange={(v) => setStatus(v as GoalStatus)}
            options={[
              { value: "active", label: "Active" },
              { value: "completed", label: "Completed" },
              { value: "archived", label: "Archived" },
            ]}
          />
        </Field>
      ) : null}
    </FormDialog>
  );
}
