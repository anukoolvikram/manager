"use client";

import { ReadyGate } from "@/components/app-shell";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, CalendarDays, CalendarRange, ExternalLink, ListTodo, Plus, SearchX } from "lucide-react";
import { useStore, useToday } from "@/lib/store";
import { useDialogs } from "@/components/dialogs/dialog-provider";
import { mainGoalProgress } from "@/lib/progress";
import { ACCENTS } from "@/lib/accents";
import { monthLabel, formatWeekRange, parseDateStr, weekBounds } from "@/lib/dates";
import { byMonthDesc, byWeekDesc, sortTasks, taskDueDate } from "@/lib/selectors";
import type { MainGoal, MonthlyGoal, WeeklyGoal } from "@/lib/types";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, EmptyState, ProgressBar, SampleTag, StatusBadge } from "@/components/kit";
import { MainGoalMenu } from "@/components/goal-menu";
import { SubGoalCard } from "@/components/sub-goal-card";
import { TaskList } from "@/components/task-item";
import { cn } from "@/lib/utils";

function GoalDetailPageContent() {
  const params = useParams<{ id: string }>();
  const { mainGoals } = useStore();
  const goal = mainGoals.find((g) => g.id === params.id);

  if (!goal) {
    return (
      <EmptyState
        className="mt-10"
        icon={<SearchX />}
        title="Goal not found"
        description="It may have been deleted."
        action={
          <Link href="/goals" className={buttonVariants({ variant: "outline" })}>
            Back to goals
          </Link>
        }
      />
    );
  }
  return <GoalDetail goal={goal} />;
}

function GoalDetail({ goal }: { goal: MainGoal }) {
  const { tasks, monthlyGoals, weeklyGoals, settings } = useStore();
  const dialogs = useDialogs();
  const today = useToday();
  const [tab, setTab] = React.useState<string>("monthly");
  const [subGoalView, setSubGoalView] = React.useState<"active" | "completed">("active");
  const [sortDirection, setSortDirection] = React.useState<"desc" | "asc">("asc");

  const progress = mainGoalProgress(tasks, goal.id);
  const goalTasks = tasks.filter((t) => t.main_goal_id === goal.id);
  const monthly = monthlyGoals
    .filter((m) => m.main_goal_id === goal.id)
    .sort(sortDirection === "desc" ? byMonthDesc : (a, b) => byMonthDesc(b, a));
  const weekly = weeklyGoals
    .filter((w) => w.main_goal_id === goal.id)
    .sort(sortDirection === "desc" ? byWeekDesc : (a, b) => byWeekDesc(b, a));
  const isTaskComplete = (id: string, kind: "monthly" | "weekly") => {
    const linked = goalTasks.filter((task) => kind === "monthly" ? task.monthly_goal_id === id : task.weekly_goal_id === id);
    return linked.length > 0 && linked.every((task) => task.is_completed);
  };
  const completedMonthly = monthly.filter((m) => m.status === "completed" || isTaskComplete(m.id, "monthly"));
  const completedWeekly = weekly.filter((w) => w.status === "completed" || isTaskComplete(w.id, "weekly"));
  const visibleMonthly = subGoalView === "completed" ? completedMonthly : monthly.filter((m) => !completedMonthly.includes(m));
  const visibleWeekly = subGoalView === "completed" ? completedWeekly : weekly.filter((w) => !completedWeekly.includes(w));
  const { start, end } = weekBounds(today, settings.week_starts_on);
  const t = parseDateStr(today);
  const thisMonth = monthly.filter((m) => m.month === t.getMonth() + 1 && m.year === t.getFullYear());
  const thisWeek = weekly.filter((w) => w.week_start_date <= today && w.week_end_date >= today);
  const weekTasks = goalTasks.filter((x) => x.scheduled_date >= start && x.scheduled_date <= end);
  const accent = ACCENTS[goal.accent];

  return (
    <div>
      <Link href="/goals" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Goals
      </Link>

      <div className="flex items-start gap-3">
        <span className={cn("mt-2.5 size-3 shrink-0 rounded-full", accent.dot)} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{goal.title}</h1>
            <StatusBadge status={goal.status} />
            <SampleTag show={goal.is_sample} />
          </div>
          {goal.description && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{goal.description}</p>}
        </div>
        <MainGoalMenu goal={goal} redirectOnDelete />
      </div>

      <Card className="mt-6 p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Progress</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">
              {progress.pct === null ? "—" : `${progress.pct}%`}
            </p>
            <p className="text-xs text-muted-foreground">
              {progress.total === 0 ? "No tasks yet" : `${progress.done} of ${progress.total} tasks done`}
            </p>
          </div>
          <div className="flex gap-6 text-sm">
            <Stat label="Monthly" value={monthly.filter((m) => m.status === "active").length} />
            <Stat label="Weekly" value={weekly.filter((w) => w.status === "active").length} />
            <Stat
              label="This week"
              value={`${weekTasks.filter((x) => x.is_completed).length}/${weekTasks.length}`}
            />
          </div>
        </div>
        <ProgressBar progress={progress} accent={goal.accent} className="mt-4" />
      </Card>

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border">
        <TabsList variant="line" className="h-9 justify-start">
          {/* <TabsTrigger value="overview" className="flex-none px-3">Overview</TabsTrigger> */}
          <TabsTrigger value="monthly" className="flex-none px-3">
            Monthly
          </TabsTrigger>
          <TabsTrigger value="weekly" className="flex-none px-3">
            Weekly 
          </TabsTrigger>
        </TabsList>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`Sort goals ${sortDirection === "desc" ? "ascending" : "descending"} by period`}
          title={`Currently ${sortDirection === "desc" ? "newest first" : "oldest first"}`}
          onClick={() => setSortDirection((direction) => direction === "desc" ? "asc" : "desc")}
        >
          {sortDirection === "desc" ? <ArrowDown /> : <ArrowUp />}
          {sortDirection === "desc" ? "Newest first" : "Oldest first"}
        </Button>
        </div>

        {/* Overview Tab */}
        {/* <TabsContent value="overview" className="grid gap-8">
          <Overview
            goal={goal}
            thisMonth={thisMonth}
            thisWeek={thisWeek}
            onSeeMonthly={() => setTab("monthly")}
            onSeeWeekly={() => setTab("weekly")}
          />
        </TabsContent> */}

        <TabsContent value="monthly">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <SubGoalView value={subGoalView} onChange={setSubGoalView} activeCount={monthly.length - completedMonthly.length} completedCount={completedMonthly.length} />
            <Button onClick={() => dialogs.openMonthlyGoal({ mainGoalId: goal.id })}>
              <Plus /> Monthly goal
            </Button>
          </div>
          {visibleMonthly.length === 0 ? (
            <EmptyState
              icon={<CalendarDays />}
              title={subGoalView === "completed" ? "No completed monthly goals" : "No active monthly goals"}
              description={subGoalView === "completed" ? "Completed goals will appear here." : "Add one to focus your month."}
            />
          ) : (
            <Grouped
              items={visibleMonthly}
              keyOf={(m) => `${m.year}-${m.month}`}
              labelOf={(m) => monthLabel(m.month, m.year)}
              render={(m) => <SubGoalCard key={m.id} kind="monthly" goal={m} accent={goal.accent} />}
            />
          )}
        </TabsContent>

        <TabsContent value="weekly">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <SubGoalView value={subGoalView} onChange={setSubGoalView} activeCount={weekly.length - completedWeekly.length} completedCount={completedWeekly.length} />
            <Button onClick={() => dialogs.openWeeklyGoal({ mainGoalId: goal.id })}>
              <Plus /> Weekly goal
            </Button>
          </div>
          {visibleWeekly.length === 0 ? (
            <EmptyState
              icon={<CalendarRange />}
              title={subGoalView === "completed" ? "No completed weekly goals" : "No active weekly goals"}
              description={subGoalView === "completed" ? "Completed goals will appear here." : "Add one to focus your week."}
            />
          ) : (
            <Grouped
              items={visibleWeekly}
              keyOf={(w) => w.week_start_date}
              labelOf={(w) =>
                `${w.week_start_date <= today && w.week_end_date >= today ? "This week · " : ""}${formatWeekRange(w.week_start_date, w.week_end_date)}`
              }
              render={(w) => <SubGoalCard key={w.id} kind="weekly" goal={w} accent={goal.accent} />}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function SubGoalView({
  value,
  onChange,
  activeCount,
  completedCount,
}: {
  value: "active" | "completed";
  onChange: (value: "active" | "completed") => void;
  activeCount: number;
  completedCount: number;
}) {
  return (
    <div className="flex gap-1" role="tablist" aria-label="Goal status">
      {([
        ["active", "Active", activeCount],
        ["completed", "Completed", completedCount],
      ] as const).map(([status, label, count]) => (
        <button
          key={status}
          type="button"
          role="tab"
          aria-selected={value === status}
          onClick={() => onChange(status)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground",
            value === status && "bg-foreground/[0.07] text-foreground",
          )}
        >
          {label}<span className="ml-1.5 text-xs tabular-nums opacity-60">{count}</span>
        </button>
      ))}
    </div>
  );
}

function Grouped<T>({
  items,
  keyOf,
  labelOf,
  render,
}: {
  items: T[];
  keyOf: (t: T) => string;
  labelOf: (t: T) => string;
  render: (t: T) => React.ReactNode;
}) {
  const groups: { key: string; label: string; items: T[] }[] = [];
  for (const it of items) {
    const k = keyOf(it);
    const g = groups.find((x) => x.key === k);
    if (g) g.items.push(it);
    else groups.push({ key: k, label: labelOf(it), items: [it] });
  }
  return (
    <div className="grid gap-6">
      {groups.map((g) => (
        <section key={g.key}>
          <h3 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{g.label}</h3>
          <div className="grid gap-3">{g.items.map(render)}</div>
        </section>
      ))}
    </div>
  );
}

function Overview({
  goal,
  thisMonth,
  thisWeek,
  onSeeMonthly,
  onSeeWeekly,
}: {
  goal: MainGoal;
  thisMonth: MonthlyGoal[];
  thisWeek: WeeklyGoal[];
  onSeeMonthly: () => void;
  onSeeWeekly: () => void;
}) {
  const { tasks, resources } = useStore();
  const dialogs = useDialogs();
  const today = useToday();
  const goalTasks = tasks.filter((t) => t.main_goal_id === goal.id);
  const upcoming = sortTasks(goalTasks.filter((t) => !t.is_completed && taskDueDate(t) >= today))
    .sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date))
    .slice(0, 8);
  const overdue = goalTasks
    .filter((t) => !t.is_completed && taskDueDate(t) < today)
    .sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date));
  const recent = goalTasks
    .filter((t) => t.is_completed)
    .sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""))
    .slice(0, 5);
  const goalResources = resources.filter((r) => r.main_goal_id === goal.id);

  return (
    <>
      <OverviewSection
        title="This month"
        action={<Button variant="ghost" size="sm" onClick={onSeeMonthly}>See all</Button>}
      >
        {thisMonth.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing this month.{" "}
            <button className="underline underline-offset-2 hover:text-foreground" onClick={() => dialogs.openMonthlyGoal({ mainGoalId: goal.id })}>
              Add one
            </button>
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {thisMonth.map((m) => (
              <SubGoalCard key={m.id} kind="monthly" goal={m} accent={goal.accent} compact />
            ))}
          </div>
        )}
      </OverviewSection>

      <OverviewSection
        title="This week"
        action={<Button variant="ghost" size="sm" onClick={onSeeWeekly}>See all</Button>}
      >
        {thisWeek.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing this week.{" "}
            <button className="underline underline-offset-2 hover:text-foreground" onClick={() => dialogs.openWeeklyGoal({ mainGoalId: goal.id })}>
              Add one
            </button>
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {thisWeek.map((w) => (
              <SubGoalCard key={w.id} kind="weekly" goal={w} accent={goal.accent} compact />
            ))}
          </div>
        )}
      </OverviewSection>

      <OverviewSection
        title="Upcoming"
        action={
          <Button variant="ghost" size="sm" onClick={() => dialogs.openTask({ defaults: { main_goal_id: goal.id } })}>
            <Plus /> Task
          </Button>
        }
      >
        {upcoming.length === 0 ? (
          <EmptyState icon={<ListTodo />} title="Nothing upcoming" description="Plan your next step." className="py-8" />
        ) : (
          <Card className="p-1.5">
            <TaskList tasks={upcoming} showGoal={false} showDate />
          </Card>
        )}
      </OverviewSection>

      {overdue.length > 0 && (
        <OverviewSection title={`Overdue · ${overdue.length}`}>
          <Card className="p-1.5">
            <TaskList tasks={overdue.slice(0, 6)} showGoal={false} showDate />
          </Card>
        </OverviewSection>
      )}

      {recent.length > 0 && (
        <OverviewSection title="Recently completed">
          <Card className="p-1.5">
            <TaskList tasks={recent} showGoal={false} showDate />
          </Card>
        </OverviewSection>
      )}

      <OverviewSection
        title="Resources"
        action={
          <Button variant="ghost" size="sm" onClick={() => dialogs.openResource({ mainGoalId: goal.id })}>
            <Plus /> Resource
          </Button>
        }
      >
        {goalResources.length === 0 ? (
          <p className="text-sm text-muted-foreground">No resources yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {goalResources.map((r) => (
              <a
                key={r.id}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                title={r.description}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:border-foreground/15 hover:text-foreground"
              >
                {r.title}
                <ExternalLink className="size-3" />
              </a>
            ))}
          </div>
        )}
      </OverviewSection>
    </>
  );
}

function OverviewSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function GoalDetailPage() {
  return (
    <ReadyGate>
      <GoalDetailPageContent />
    </ReadyGate>
  );
}
