"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import { CalendarRange, Plus } from "lucide-react";
import { useStore, useToday } from "@/lib/store";
import { useDialogs } from "@/components/dialogs/dialog-provider";
import { ACCENTS } from "@/lib/accents";
import { formatWeekRange, parseDateStr, toDateStr, weekBounds, weekDays } from "@/lib/dates";
import { orderedMainGoals } from "@/lib/selectors";
import { weeklyGoalProgress } from "@/lib/progress";
import type { MainGoal } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { SubGoalCard } from "@/components/sub-goal-card";
import { cn } from "@/lib/utils";

/**
 * This week's goals, one page per category (main goal). Swipe or scroll
 * sideways to switch, or tap a category above.
 */
export function WeekGoals({ date }: { date: string }) {
  const { mainGoals, settings } = useStore();
  const today = useToday();
  const goals = orderedMainGoals(mainGoals).filter((g) => g.status === "active");
  const { start, end } = weekBounds(date, settings.week_starts_on);
  const isThisWeek = today >= start && today <= end;

  const scroller = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(0);
  const index = Math.min(active, Math.max(goals.length - 1, 0));

  function onScroll() {
    const el = scroller.current;
    if (!el || el.clientWidth === 0) return;
    setActive(Math.round(el.scrollLeft / el.clientWidth));
  }

  function show(i: number) {
    const el = scroller.current;
    setActive(i);
    el?.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  if (goals.length === 0) return null;

  return (
    // min-w-0: as a grid/flex item this section must not grow to fit the
    // side-by-side pages, or the whole page scrolls sideways on mobile.
    <section className="w-full min-w-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          {isThisWeek ? "This week's goals" : "Week's goals"} · {formatWeekRange(start, end)}
        </h2>
      </div>

      <div role="tablist" aria-label="Categories" className="mb-3 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
        {goals.map((g, i) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            onClick={() => show(i)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors",
              i === index
                ? "border-foreground/20 bg-foreground/[0.06] text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            <span className={cn("size-2 rounded-full", ACCENTS[g.accent].dot)} />
            {g.title}
          </button>
        ))}
      </div>

      <div
        ref={scroller}
        onScroll={onScroll}
        className="flex w-full min-w-0 snap-x snap-mandatory items-start overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {goals.map((g, i) => (
          <div
            key={g.id}
            role="tabpanel"
            aria-label={g.title}
            aria-hidden={i !== index}
            className="w-full min-w-0 shrink-0 basis-full snap-start snap-always px-0.5"
          >
            <CategoryPage goal={g} start={start} end={end} />
          </div>
        ))}
      </div>

      {goals.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
          {goals.map((g, i) => (
            <span
              key={g.id}
              className={cn("h-1.5 rounded-full transition-all", i === index ? "w-4 bg-foreground/50" : "w-1.5 bg-foreground/15")}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function CategoryPage({ goal, start, end }: { goal: MainGoal; start: string; end: string }) {
  const { weeklyGoals, tasks, settings } = useStore();
  const dialogs = useDialogs();
  const today = useToday();
  const [showCompleted, setShowCompleted] = React.useState(false);
  const accent = ACCENTS[goal.accent];

  const allGoalsThisWeek = weeklyGoals
    .filter((w) => w.main_goal_id === goal.id && w.week_start_date <= end && w.week_end_date >= start)
    .sort((a, b) => (a.status === b.status ? a.created_at.localeCompare(b.created_at) : a.status === "active" ? -1 : 1));
  const isDone = (w: (typeof allGoalsThisWeek)[number]) => {
    const progress = weeklyGoalProgress(tasks, w.id);
    return w.status === "completed" || (progress.total > 0 && progress.done === progress.total);
  };
  const goalsThisWeek = allGoalsThisWeek.filter((w) => isDone(w) === showCompleted);
  const completedCount = allGoalsThisWeek.filter(isDone).length;

  // Consistency: days this week with at least one finished task for the goal.
  const weekTasks = tasks.filter((t) => t.main_goal_id === goal.id && t.scheduled_date >= start && t.scheduled_date <= end);
  const done = weekTasks.filter((t) => t.is_completed);
  const activeDays = new Set(
    done.map((t) => (t.schedule === "week" && t.completed_at ? toDateStr(new Date(t.completed_at)) : t.scheduled_date)),
  );
  const days = weekDays(start, settings.week_starts_on);

  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card p-4">
      <div className="flex min-w-0 items-center gap-2">
        <span className={cn("size-2.5 shrink-0 rounded-full", accent.dot)} />
        <Link href={`/goals/${goal.id}`} className="truncate text-sm font-medium hover:underline">
          {goal.title}
        </Link>
        <span className="ml-auto shrink-0 text-xs tabular-nums text-muted-foreground">
          {done.length}/{weekTasks.length} tasks · {activeDays.size}/7 days
        </span>
      </div>
      <div className="mt-2.5 flex items-center gap-1.5" aria-label={`${activeDays.size} of 7 days active`}>
        {days.map((d) => (
          <span
            key={d}
            title={format(parseDateStr(d), "EEE d MMM")}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              activeDays.has(d) ? accent.bar : d > today ? "bg-foreground/[0.04]" : "bg-foreground/[0.08]",
            )}
          />
        ))}
      </div>

      <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" className={!showCompleted ? "bg-foreground/[0.06]" : "text-muted-foreground"} onClick={() => setShowCompleted(false)}>
            Active
          </Button>
          <Button variant="ghost" size="sm" className={showCompleted ? "bg-foreground/[0.06]" : "text-muted-foreground"} onClick={() => setShowCompleted(true)}>
            Completed{completedCount > 0 ? ` · ${completedCount}` : ""}
          </Button>
        </div>
        {goalsThisWeek.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <CalendarRange className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{showCompleted ? "No completed weekly goals." : `No weekly goals for ${goal.title} this week.`}</p>
          </div>
        ) : (
          goalsThisWeek.map((w) => <SubGoalCard key={w.id} kind="weekly" goal={w} accent={goal.accent} />)
        )}
        <Button
          variant="ghost"
          size="sm"
          className="justify-self-start text-muted-foreground"
          onClick={() => dialogs.openWeeklyGoal({ mainGoalId: goal.id, date: start })}
        >
          <Plus /> Weekly goal
        </Button>
      </div>
    </div>
  );
}
