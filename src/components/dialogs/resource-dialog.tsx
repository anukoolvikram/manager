"use client";

import * as React from "react";
import { useStore } from "@/lib/store";
import * as repo from "@/lib/repo";
import { orderedMainGoals } from "@/lib/selectors";
import type { Resource, ResourceCategory } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, NONE, SimpleSelect } from "@/components/kit";
import { FormDialog, type BaseDialogProps } from "./form-dialog";

export const CATEGORY_LABEL: Record<ResourceCategory, string> = {
  sde2: "SDE2 preparation",
  startup: "Startup learning",
  other: "Other",
};

export function ResourceDialog({
  open,
  onOpenChange,
  onDone,
  resource,
  mainGoalId,
}: BaseDialogProps & { resource?: Resource; mainGoalId?: string }) {
  const { mainGoals, mutate } = useStore();
  const [title, setTitle] = React.useState(resource?.title ?? "");
  const [url, setUrl] = React.useState(resource?.url ?? "https://");
  const [category, setCategory] = React.useState<ResourceCategory>(resource?.category ?? "other");
  const [goal, setGoal] = React.useState(resource?.main_goal_id ?? mainGoalId ?? "");
  const [description, setDescription] = React.useState(resource?.description ?? "");
  const [notes, setNotes] = React.useState(resource?.notes ?? "");
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  async function submit() {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = "Add a name";
    try {
      const u = new URL(url.trim());
      if (!/^https?:$/.test(u.protocol)) e.url = "Use an http(s) link";
    } catch {
      e.url = "Enter a full link (https://…)";
    }
    setErrors(e);
    if (Object.keys(e).length) return false;
    const input = {
      title: title.trim(),
      url: url.trim(),
      category,
      main_goal_id: goal || null,
      description: description.trim(),
      notes: notes.trim(),
    };
    const ok = await mutate(
      () => (resource ? repo.updateResource(resource.id, input) : repo.createResource(input)),
      resource ? "Resource updated" : "Resource added",
    );
    if (ok) onDone();
    return ok;
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={resource ? "Edit resource" : "New resource"}
      submitLabel={resource ? "Save" : "Add"}
      onSubmit={submit}
    >
      <Field label="Name" htmlFor="res-title" error={errors.title}>
        <Input id="res-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} className="h-9" maxLength={200} />
      </Field>
      <Field label="URL" htmlFor="res-url" error={errors.url}>
        <Input id="res-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} className="h-9" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Category">
          <SimpleSelect
            value={category}
            onChange={(v) => setCategory(v as ResourceCategory)}
            options={(Object.keys(CATEGORY_LABEL) as ResourceCategory[]).map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
          />
        </Field>
        <Field label="Goal">
          <SimpleSelect
            value={goal || NONE}
            onChange={(v) => setGoal(v === NONE ? "" : v)}
            options={[
              { value: NONE, label: "Any goal" },
              ...orderedMainGoals(mainGoals).map((g) => ({ value: g.id, label: g.title })),
            ]}
          />
        </Field>
      </div>
      <Field label="Description" htmlFor="res-desc">
        <Input id="res-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="h-9" />
      </Field>
      <Field label="Notes" htmlFor="res-notes">
        <Textarea id="res-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={4000} />
      </Field>
    </FormDialog>
  );
}
