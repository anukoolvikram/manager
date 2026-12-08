"use client";


import * as React from "react";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStore, useToday } from "@/lib/store";
import { ReadyGate, useUi } from "@/components/app-shell";
import { dailyProgress } from "@/lib/progress";
import { formatDate, greeting, parseDateStr, relativeDayLabel, shiftDate, weekDays } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Card, ProgressBar } from "@/components/kit";
import { DayTasks, WeekTasks } from "@/components/day-tasks";
import { WeekGoals } from "@/components/week-goals";
import { cn } from "@/lib/utils";

const MESSAGES = [
  "Small steps, every day.",
  "Consistency beats intensity.",
  "Start with what matters most.",
  "Progress, not perfection.",
  "Just show up today.",
  "Do the hard thing first.",
  "A focused hour beats a scattered day.",
];

function HomePageContent() {
  const { tasks, settings } = useStore();
  const today = useToday();
  const { selectedDate, setSelectedDate } = useUi();

  const progress = dailyProgress(tasks, selectedDate);
  const isToday = selectedDate === today;
  const dayLabel = relativeDayLabel(selectedDate);
  const message = MESSAGES[parseDateStr(today).getDate() % MESSAGES.length];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{format(parseDateStr(today), "EEEE, d MMMM yyyy")}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {greeting()}
            {settings.name ? `, ${settings.name}` : ""}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        </div>
      </header>

      <WeekStrip selected={selectedDate} onSelect={setSelectedDate} today={today} />

      {/* <Card className="p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {isToday ? "Today" : dayLabel ?? formatDate(selectedDate, settings.date_format)}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {progress.done}
              <span className="text-muted-foreground">/{progress.total}</span>
              <span className="ml-2 text-sm font-normal text-muted-foreground">done</span>
            </p>
          </div>
          <span className="text-3xl font-semibold tabular-nums">
            {progress.pct === null ? "—" : `${progress.pct}%`}
          </span>
        </div>
        <ProgressBar progress={progress} accent="slate" className="mt-3" />
      </Card> */}

      {/* <WeekGoals date={selectedDate} /> */}

      <WeekTasks date={selectedDate} />
{/* 
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium text-muted-foreground">
            {isToday ? "Tasks" : `Tasks · ${dayLabel ?? formatDate(selectedDate, settings.date_format)}`}
          </h2>
        </div>
        <DayTasks date={selectedDate} />
      </section> */}
    </div>
  );
}

function WeekStrip({ selected, onSelect, today }: { selected: string; onSelect: (d: string) => void; today: string }) {
  const { tasks, settings } = useStore();
  const days = weekDays(selected, settings.week_starts_on);
  const counts = React.useMemo(() => {
    const m = new Map<string, { total: number; done: number }>();
    for (const t of tasks) {
      if (t.schedule !== "day") continue; // weekly tasks aren't tied to a day
      const c = m.get(t.scheduled_date) ?? { total: 0, done: 0 };
      c.total++;
      if (t.is_completed) c.done++;
      m.set(t.scheduled_date, c);
    }
    return m;
  }, [tasks]);

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <Button variant="ghost" size="icon" aria-label="Previous week" onClick={() => onSelect(shiftDate(selected, -7))}>
        <ChevronLeft />
      </Button>
      <div className="grid flex-1 grid-cols-7 gap-1">
        {days.map((d) => {
          const date = parseDateStr(d);
          const c = counts.get(d);
          const isSel = d === selected;
          const isToday = d === today;
          return (
            <button
              key={d}
              type="button"
              onClick={() => onSelect(d)}
              aria-pressed={isSel}
              aria-label={format(date, "EEEE d MMMM")}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl py-2 transition-colors",
                isSel ? "bg-foreground text-background" : "hover:bg-foreground/[0.04]",
              )}
            >
              <span className={cn("text-[11px] uppercase", isSel ? "text-background/60" : "text-muted-foreground")}>
                {format(date, "EEEEE")}
                <span className="hidden sm:inline">{format(date, "EEE").slice(1)}</span>
              </span>
              <span
                className={cn(
                  "text-sm font-medium tabular-nums",
                  isToday && !isSel && "text-indigo-600 dark:text-indigo-300",
                )}
              >
                {format(date, "d")}
              </span>
              <span
                className={cn(
                  "size-1 rounded-full",
                  !c ? "bg-transparent" : c.done === c.total ? (isSel ? "bg-background/50" : "bg-foreground/35") : isSel ? "bg-background" : "bg-foreground/80",
                )}
              />
            </button>
          );
        })}
      </div>
      <Button variant="ghost" size="icon" aria-label="Next week" onClick={() => onSelect(shiftDate(selected, 7))}>
        <ChevronRight />
      </Button>
      {selected !== today && (
        <Button variant="outline" size="sm" onClick={() => onSelect(today)} className="hidden sm:inline-flex">
          Today
        </Button>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <ReadyGate>
      <HomePageContent />
    </ReadyGate>
  );
}
