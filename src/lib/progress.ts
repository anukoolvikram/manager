// Progress calculation — pure functions over tasks.
//
// Method (documented in Settings → "How progress works"):
//   Daily    = completed day tasks scheduled that day / day tasks scheduled that day
//              (weekly tasks are not tied to a day, so they are left out)
//   Weekly   = completed tasks linked to the weekly goal / tasks linked to it
//   Monthly  = completed tasks linked to the monthly goal / tasks linked to it
//   Main     = completed tasks whose main_goal_id is the goal / all such tasks
//
// Every task has exactly one main_goal_id, so the main-goal figure counts each
// task exactly once — a task linked to both a weekly and a monthly goal still
// contributes a single unit. Weekly/monthly links never add extra weight.
//
// With no tasks, `pct` is null (rendered as "No tasks yet" with an empty bar),
// never 100%. Manual completion of a weekly/monthly goal is a separate status
// and does not change these numbers.

import type { Task } from "./types";

export interface Progress {
  done: number;
  total: number;
  pct: number | null; // 0-100, null when there are no tasks
}

export function progressOf(tasks: readonly Task[]): Progress {
  const seen = new Set<string>();
  let done = 0;
  for (const t of tasks) {
    if (seen.has(t.id)) continue; // guard against double counting
    seen.add(t.id);
    if (t.is_completed) done++;
  }
  const total = seen.size;
  return { done, total, pct: total === 0 ? null : Math.round((done / total) * 100) };
}

export const dailyProgress = (tasks: readonly Task[], date: string) =>
  progressOf(tasks.filter((t) => t.schedule === "day" && t.scheduled_date === date));

export const weeklyGoalProgress = (tasks: readonly Task[], weeklyGoalId: string) =>
  progressOf(tasks.filter((t) => t.weekly_goal_id === weeklyGoalId));

export const monthlyGoalProgress = (tasks: readonly Task[], monthlyGoalId: string) =>
  progressOf(tasks.filter((t) => t.monthly_goal_id === monthlyGoalId));

export const mainGoalProgress = (tasks: readonly Task[], mainGoalId: string) =>
  progressOf(tasks.filter((t) => t.main_goal_id === mainGoalId));
