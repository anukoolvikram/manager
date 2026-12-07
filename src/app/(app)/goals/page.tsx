"use client";

import { ReadyGate } from "@/components/app-shell";

import * as React from "react";
import Link from "next/link";
import { BookOpen, Plus, Target } from "lucide-react";
import { useStore } from "@/lib/store";
import { useDialogs } from "@/components/dialogs/dialog-provider";
import { mainGoalProgress } from "@/lib/progress";
import { ACCENTS } from "@/lib/accents";
import { orderedMainGoals } from "@/lib/selectors";
import type { GoalStatus } from "@/lib/types";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, ProgressBar, ProgressLabel, SampleTag, StatusBadge } from "@/components/kit";
import { MainGoalMenu } from "@/components/goal-menu";
import { cn } from "@/lib/utils";

type Filter = GoalStatus | "all";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
];

function GoalsPageContent() {
  const { mainGoals, monthlyGoals, weeklyGoals, tasks } = useStore();
  const dialogs = useDialogs();
  const [filter, setFilter] = React.useState<Filter>("active");
  const goals = orderedMainGoals(mainGoals).filter((g) => filter === "all" || g.status === filter);
  const count = (f: Filter) => (f === "all" ? mainGoals.length : mainGoals.filter((g) => g.status === f).length);

  return (
    <div>
      <PageHeader
        title="Goals"
        actions={
          <>
            <Link href="/resources" className={buttonVariants({ variant: "ghost", size: "lg" })}>
              <BookOpen /> Resources
            </Link>
            <Button size="lg" onClick={() => dialogs.openMainGoal()}>
              <Plus /> New
            </Button>
          </>
        }
      />

      <div className="mb-5 flex gap-1 overflow-x-auto" role="tablist" aria-label="Filter goals">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
              filter === f.value && "bg-foreground/[0.07] text-foreground",
            )}
          >
            {f.label}
            <span className="ml-1.5 text-xs tabular-nums opacity-60">{count(f.value)}</span>
          </button>
        ))}
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon={<Target />}
          title={filter === "active" || filter === "all" ? "No goals yet" : `No ${filter} goals`}
          description="Add something you want to achieve."
          action={
            <Button onClick={() => dialogs.openMainGoal()}>
              <Plus /> Create a goal
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {goals.map((g) => {
            const p = mainGoalProgress(tasks, g.id);
            const activeMonthly = monthlyGoals.filter((m) => m.main_goal_id === g.id && m.status === "active").length;
            const activeWeekly = weeklyGoals.filter((w) => w.main_goal_id === g.id && w.status === "active").length;
            return (
              <Card
                key={g.id}
                className={cn(
                  "group relative flex flex-col p-5 transition-colors hover:border-foreground/15",
                  g.status === "archived" && "opacity-70",
                )}
              >
                <div className="flex items-start gap-3">
                  <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", ACCENTS[g.accent].dot)} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/goals/${g.id}`} className="text-base font-semibold tracking-tight after:absolute after:inset-0">
                        {g.title}
                      </Link>
                      <StatusBadge status={g.status} />
                      {/* <SampleTag show={g.is_sample} /> */}
                    </div>
                    {g.description && (
                      <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{g.description}</p>
                    )}
                  </div>
                  <div className="relative z-10">
                    <MainGoalMenu goal={g} />
                  </div>
                </div>
                <div className="mt-5">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Progress</span>
                    <ProgressLabel progress={p} />
                  </div>
                  <ProgressBar progress={p} accent={g.accent} />
                </div>
                <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
                  <span>
                    <span className="font-medium text-foreground tabular-nums">{activeMonthly}</span> monthly
                  </span>
                  <span>
                    <span className="font-medium text-foreground tabular-nums">{activeWeekly}</span> weekly
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function GoalsPage() {
  return (
    <ReadyGate>
      <GoalsPageContent />
    </ReadyGate>
  );
}
