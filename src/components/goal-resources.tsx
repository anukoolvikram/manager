"use client";

import { BookOpen, ExternalLink, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { SimpleSelect } from "@/components/kit";
import { cn } from "@/lib/utils";

/**
 * Picks resources for a monthly or weekly goal. Offers resources that belong
 * to the same main goal or to no goal; already attached ones stay listed.
 */
export function ResourcePicker({
  mainGoalId,
  value,
  onChange,
}: {
  mainGoalId: string;
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const { resources } = useStore();
  const byId = new Map(resources.map((r) => [r.id, r]));
  const selected = value.map((id) => byId.get(id)).filter((r) => r !== undefined);
  const options = resources
    .filter((r) => !value.includes(r.id) && (!r.main_goal_id || r.main_goal_id === mainGoalId))
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((r) => ({ value: r.id, label: r.title }));

  return (
    <div className="grid gap-2">
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((r) => (
            <span
              key={r.id}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-foreground/[0.03] py-0.5 pr-1 pl-2 text-xs"
            >
              {r.title}
              <button
                type="button"
                aria-label={`Remove ${r.title}`}
                onClick={() => onChange(value.filter((x) => x !== r.id))}
                className="rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      {options.length > 0 ? (
        <SimpleSelect
          value=""
          onChange={(id) => id && onChange([...value, id])}
          options={options}
          placeholder="Add a resource…"
        />
      ) : (
        <p className="text-xs text-muted-foreground">
          {resources.length === 0 ? "No resources yet. Add them on the Resources page." : "All matching resources are attached."}
        </p>
      )}
    </div>
  );
}

/** The resources attached to a goal, as links. */
export function ResourceLinks({ ids, className }: { ids: string[]; className?: string }) {
  const { resources } = useStore();
  const list = ids.map((id) => resources.find((r) => r.id === id)).filter((r) => r !== undefined);
  if (list.length === 0) return null;
  return (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-1.5", className)}>
      <BookOpen className="size-3.5 text-muted-foreground" aria-label="Resources" />
      {list.map((r) => (
        <a
          key={r.id}
          href={r.url}
          target="_blank"
          rel="noopener noreferrer"
          title={r.description || r.url}
          className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:border-foreground/15 hover:text-foreground"
        >
          <span className="truncate">{r.title}</span>
          <ExternalLink className="size-3 shrink-0" />
        </a>
      ))}
    </div>
  );
}
