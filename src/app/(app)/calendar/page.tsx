"use client";


import * as React from "react";
import { addMonths, format, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useStore, useToday } from "@/lib/store";
import { ReadyGate, useUi } from "@/components/app-shell";
import { useDialogs } from "@/components/dialogs/dialog-provider";
import { ACCENTS } from "@/lib/accents";
import { dailyProgress } from "@/lib/progress";
import { formatDate, parseDateStr, relativeDayLabel, toDateStr, weekDays } from "@/lib/dates";
import { orderedMainGoals } from "@/lib/selectors";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, ProgressLabel } from "@/components/kit";
import { DayTasks, WeekTasks } from "@/components/day-tasks";
import { cn } from "@/lib/utils";

function CalendarPageContent() {
  const { tasks, mainGoals, settings } = useStore();
  const { selectedDate, setSelectedDate } = useUi();
  const dialogs = useDialogs();
  const today = useToday();
  const [month, setMonth] = React.useState(() => startOfMonth(parseDateStr(selectedDate)));

  // 6 weeks grid starting on the configured week start.
  const firstCell = weekDays(toDateStr(month), settings.week_starts_on)[0];
  const cells = React.useMemo(() => {
    const out: string[] = [];
    let d = parseDateStr(firstCell);
    for (let i = 0; i < 42; i++) {
      out.push(toDateStr(d));
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    }
    return out;
  }, [firstCell]);

  const goalById = React.useMemo(() => new Map(mainGoals.map((g) => [g.id, g])), [mainGoals]);
  const byDate = React.useMemo(() => {
    const m = new Map<string, { accents: Set<string>; total: number; done: number }>();
    for (const t of tasks) {
      if (t.schedule !== "day") continue; // weekly tasks show under "Week" instead
      const e = m.get(t.scheduled_date) ?? { accents: new Set(), total: 0, done: 0 };
      const g = goalById.get(t.main_goal_id);
      if (g) e.accents.add(g.id);
      e.total++;
      if (t.is_completed) e.done++;
      m.set(t.scheduled_date, e);
    }
    return m;
  }, [tasks, goalById]);

  const goalOrder = orderedMainGoals(mainGoals).map((g) => g.id);
  const weekdayLabels = weekDays(today, settings.week_starts_on).map((d) => format(parseDateStr(d), "EEE"));
  const monthKey = format(month, "yyyy-MM");

  function select(d: string) {
    setSelectedDate(d);
    if (!d.startsWith(monthKey)) setMonth(startOfMonth(parseDateStr(d)));
  }

  const selectedProgress = dailyProgress(tasks, selectedDate);

  return (
    <div>
      <PageHeader title="Calendar" />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Card className="self-start p-3 sm:p-4">
          <div className="mb-3 flex items-center gap-1">
            <h2 className="flex-1 pl-1 text-base font-semibold">{format(month, "MMMM yyyy")}</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMonth(startOfMonth(parseDateStr(today)));
                setSelectedDate(today);
              }}
            >
              Today
            </Button>
            <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}>
              <ChevronLeft />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}>
              <ChevronRight />
            </Button>
          </div>
          <div className="grid grid-cols-7 text-center text-[11px] text-muted-foreground uppercase">
            {weekdayLabels.map((l) => (
              <div key={l} className="py-1.5">
                {l}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d) => {
              const info = byDate.get(d);
              const inMonth = d.startsWith(monthKey);
              const isSel = d === selectedDate;
              const isToday = d === today;
              const dots = info ? goalOrder.filter((id) => info.accents.has(id)).slice(0, 3) : [];
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => select(d)}
                  aria-pressed={isSel}
                  aria-label={`${format(parseDateStr(d), "EEEE d MMMM")}${info ? `, ${info.total} task${info.total === 1 ? "" : "s"}` : ""}`}
                  className={cn(
                    "flex aspect-square flex-col items-center justify-center gap-1 rounded-xl text-sm transition-colors sm:aspect-[1.15]",
                    !inMonth && "text-muted-foreground/40",
                    isSel ? "bg-foreground text-background" : "hover:bg-foreground/[0.04]",
                    isToday && !isSel && "ring-1 ring-indigo-400/60 ring-inset",
                  )}
                >
                  <span className={cn("tabular-nums", isToday && !isSel && "font-semibold text-indigo-600 dark:text-indigo-300")}>
                    {parseDateStr(d).getDate()}
                  </span>
                  <span className="flex h-1.5 gap-0.5">
                    {dots.map((id) => {
                      const g = goalById.get(id)!;
                      return (
                        <span
                          key={id}
                          className={cn(
                            "size-1.5 rounded-full",
                            isSel ? "bg-background/60" : ACCENTS[g.accent].dot,
                            info && info.done === info.total && !isSel && "opacity-40",
                          )}
                        />
                      );
                    })}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">
                {relativeDayLabel(selectedDate) ?? format(parseDateStr(selectedDate), "EEEE")}
              </h2>
              <p className="text-xs text-muted-foreground">
                {formatDate(selectedDate, settings.date_format)} · <ProgressLabel progress={selectedProgress} />
              </p>
            </div>
            <Button size="sm" onClick={() => dialogs.openTask({ defaults: { scheduled_date: selectedDate } })}>
              <Plus /> Task
            </Button>
          </div>
          <DayTasks date={selectedDate} />
          <div className="mt-8">
            <WeekTasks date={selectedDate} />
          </div>
        </section>
      </div>
    </div>
  );
}

export default function CalendarPage() {
  return (
    <ReadyGate>
      <CalendarPageContent />
    </ReadyGate>
  );
}
