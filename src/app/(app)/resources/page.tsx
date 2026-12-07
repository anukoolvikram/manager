"use client";

import { ReadyGate } from "@/components/app-shell";

import * as React from "react";
import { BookOpen, ExternalLink, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useDialogs } from "@/components/dialogs/dialog-provider";
import { CATEGORY_LABEL } from "@/components/dialogs/resource-dialog";
import * as repo from "@/lib/repo";
import { ACCENTS } from "@/lib/accents";
import { orderedMainGoals } from "@/lib/selectors";
import type { ResourceCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, EmptyState, PageHeader, SampleTag } from "@/components/kit";
import { cn } from "@/lib/utils";

const ORDER: ResourceCategory[] = ["sde2", "startup", "other"];

function ResourcesPageContent() {
  const { resources, mainGoals, tasks, mutate } = useStore();
  const dialogs = useDialogs();
  const [goalFilter, setGoalFilter] = React.useState<string>("all");
  const goals = orderedMainGoals(mainGoals).filter((g) => resources.some((r) => r.main_goal_id === g.id));
  const filtered = resources.filter((r) => goalFilter === "all" || r.main_goal_id === goalFilter);

  return (
    <div>
      <PageHeader
        title="Resources"
        actions={
          <Button size="lg" onClick={() => dialogs.openResource()}>
            <Plus /> Add resource
          </Button>
        }
      />

      {goals.length > 0 && (
        <div className="mb-5 flex gap-1 overflow-x-auto">
          {[{ id: "all", title: "All" }, ...goals].map((g) => (
            <button
              key={g.id}
              onClick={() => setGoalFilter(g.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
                goalFilter === g.id && "bg-foreground/[0.07] text-foreground",
              )}
            >
              {g.title}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen />}
          title="No resources yet"
          description="Save links you learn from."
          action={
            <Button onClick={() => dialogs.openResource()}>
              <Plus /> Add resource
            </Button>
          }
        />
      ) : (
        <div className="grid gap-8">
          {ORDER.map((cat) => {
            const list = filtered.filter((r) => r.category === cat).sort((a, b) => a.title.localeCompare(b.title));
            if (list.length === 0) return null;
            return (
              <section key={cat}>
                <h2 className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {CATEGORY_LABEL[cat]} · {list.length}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {list.map((r) => {
                    const goal = mainGoals.find((g) => g.id === r.main_goal_id);
                    const used = tasks.filter((t) => t.resource_id === r.id).length;
                    return (
                      <Card key={r.id} className="flex flex-col p-4">
                        <div className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={r.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
                              >
                                {r.title}
                                <ExternalLink className="size-3 text-muted-foreground" />
                              </a>
                              <SampleTag show={r.is_sample} />
                            </div>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">{r.url.replace(/^https?:\/\//, "")}</p>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={<Button variant="ghost" size="icon-sm" aria-label="Resource actions" className="text-muted-foreground" />}
                            >
                              <MoreHorizontal />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem onClick={() => dialogs.openResource({ resource: r })}>
                                <Pencil /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() =>
                                  dialogs.confirm({
                                    title: `Delete “${r.title}”?`,
                                    description: used
                                      ? `${used} task${used === 1 ? "" : "s"} will be unlinked.`
                                      : undefined,
                                    confirmLabel: "Delete",
                                    onConfirm: () => mutate(() => repo.deleteResource(r.id), "Resource deleted"),
                                  })
                                }
                              >
                                <Trash2 /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        {r.description && <p className="mt-2 text-sm text-muted-foreground">{r.description}</p>}
                        {r.notes && (
                          <p className="mt-2 rounded-lg bg-foreground/[0.03] px-2.5 py-1.5 text-xs text-muted-foreground">
                            {r.notes}
                          </p>
                        )}
                        <div className="mt-auto flex items-center gap-3 pt-3 text-xs text-muted-foreground">
                          {goal && (
                            <span className={cn("inline-flex items-center gap-1", ACCENTS[goal.accent].text)}>
                              <span className={cn("size-1.5 rounded-full", ACCENTS[goal.accent].dot)} />
                              {goal.title}
                            </span>
                          )}
                          {used > 0 && <span>Used in {used} task{used === 1 ? "" : "s"}</span>}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ResourcesPage() {
  return (
    <ReadyGate>
      <ResourcesPageContent />
    </ReadyGate>
  );
}
