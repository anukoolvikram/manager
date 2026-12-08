import { format } from "date-fns";
import { formatWeekRange, shiftDate } from "./dates";
import type { MainGoal, MonthlyGoal, Priority, Task, WeeklyGoal } from "./types";

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2, none: 3 };

/** Incomplete first, then by time (untimed last), priority, creation order. */
export function sortTasks(tasks: readonly Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.is_completed !== b.is_completed) return a.is_completed ? 1 : -1;
    const at = a.scheduled_time ?? "99:99";
    const bt = b.scheduled_time ?? "99:99";
    if (at !== bt) return at < bt ? -1 : 1;
    const p = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (p) return p;
    return a.created_at < b.created_at ? -1 : 1;
  });
}

export function monthShort(m: MonthlyGoal): string {
  return format(new Date(m.year, m.month - 1, 1), "MMM yyyy");
}

export function weekShort(w: WeeklyGoal): string {
  return formatWeekRange(w.week_start_date, w.week_end_date);
}

/** Main goals ordered: active first, then completed, then archived. */
export function orderedMainGoals(goals: readonly MainGoal[]): MainGoal[] {
  const rank = { active: 0, completed: 1, archived: 2 } as const;
  return [...goals].sort((a, b) => rank[a.status] - rank[b.status] || a.sort_order - b.sort_order);
}

export function byMonthDesc(a: MonthlyGoal, b: MonthlyGoal) {
  return b.year - a.year || b.month - a.month || a.created_at.localeCompare(b.created_at);
}

export function byWeekDesc(a: WeeklyGoal, b: WeeklyGoal) {
  return b.week_start_date.localeCompare(a.week_start_date) || a.created_at.localeCompare(b.created_at);
}

export function groupTasksByGoal(tasks: readonly Task[], goals: readonly MainGoal[]) {
  const ordered = orderedMainGoals(goals);
  return ordered
    .map((goal) => ({ goal, tasks: sortTasks(tasks.filter((t) => t.main_goal_id === goal.id)) }))
    .filter((g) => g.tasks.length > 0);
}

/** Last day a task can be done on time: its day, or the last day of its week. */
export function taskDueDate(t: Task): string {
  return t.schedule === "week" ? shiftDate(t.scheduled_date, 6) : t.scheduled_date;
}

/** Weekly tasks for the week [start, end]. */
export function weekTasksIn(tasks: readonly Task[], start: string, end: string): Task[] {
  return tasks.filter((t) => t.schedule === "week" && t.scheduled_date >= start && t.scheduled_date <= end);
}
