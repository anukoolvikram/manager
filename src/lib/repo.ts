// Client-side repository. All rules live here as plain functions over the
// in-memory snapshot: each call builds the next snapshot, the store shows it
// immediately, and only the changed rows are sent to the server in a single
// statement. Untouched records keep their object identity so `diff` can find
// what changed.

import * as A from "@/server/actions";
import type { Result } from "@/server/actions";
import { todayStr, weekBounds } from "./dates";
import { buildSampleData, uid } from "./seed";
import { META_ITEM, diff, fromItems, toItems, type Item } from "./items";
import {
  exportSchema,
  firstError,
  mainGoalInputSchema,
  monthlyGoalInputSchema,
  resourceInputSchema,
  settingsSchema,
  taskInputSchema,
  weeklyGoalInputSchema,
  type ExportFile,
} from "./validation";
import type {
  AppData,
  GoalStatus,
  MainGoal,
  MainGoalInput,
  MonthlyGoal,
  MonthlyGoalInput,
  Resource,
  ResourceInput,
  Settings,
  SubGoalStatus,
  Task,
  TaskInput,
  WeeklyGoal,
  WeeklyGoalInput,
} from "./types";
import type { z } from "zod";

/** A problem with what the user entered. Nothing was changed. */
export class InputError extends Error {}

// ---------------------------------------------------------------- engine

interface Engine {
  get(): AppData;
  set(next: AppData): void;
}
let engine: Engine | null = null;
let queue: Promise<unknown> = Promise.resolve();

/** Called once by the StoreProvider. */
export function bindEngine(e: Engine | null) {
  engine = e;
}

function get(): AppData {
  if (!engine) throw new Error("Data is not loaded yet");
  return engine.get();
}

async function unwrap<T>(p: Promise<Result<T>>): Promise<T> {
  const r = await p;
  if (r.ok) return r.data;
  if (r.code === "UNAUTHORIZED" && typeof window !== "undefined") {
    const from = window.location.pathname + window.location.search;
    // Full reload on purpose: drops all in-memory data before showing sign-in.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/login?from=${encodeURIComponent(from)}`);
  }
  throw new Error(r.error);
}

// Number of saves still on their way to the database (drives the "Saving…" spinner).
let inFlight = 0;
const savingListeners = new Set<() => void>();
function bumpInFlight(delta: number) {
  inFlight += delta;
  savingListeners.forEach((l) => l());
}
export const isSaving = () => inFlight > 0;
export function subscribeSaving(cb: () => void) {
  savingListeners.add(cb);
  return () => void savingListeners.delete(cb);
}

/** Saves run one after another so they reach the database in order. */
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  bumpInFlight(1);
  const p = queue.then(job);
  queue = p.catch(() => undefined);
  p.then(
    () => bumpInFlight(-1),
    () => bumpInFlight(-1),
  );
  return p;
}

/**
 * A weekly goal is done exactly when it has tasks and all of them are done.
 * It can't be ticked off by hand, so its status always follows its tasks.
 */
function syncWeeklyStatus(d: AppData): AppData {
  const counts = new Map<string, { total: number; done: number }>();
  for (const t of d.tasks) {
    if (!t.weekly_goal_id) continue;
    const c = counts.get(t.weekly_goal_id) ?? { total: 0, done: 0 };
    c.total++;
    if (t.is_completed) c.done++;
    counts.set(t.weekly_goal_id, c);
  }
  const statusOf = (id: string): SubGoalStatus => {
    const c = counts.get(id);
    return c && c.total > 0 && c.done === c.total ? "completed" : "active";
  };
  if (d.weeklyGoals.every((w) => w.status === statusOf(w.id))) return d;
  const t0 = now();
  return {
    ...d,
    weeklyGoals: patch(d.weeklyGoals, (w) => w.status !== statusOf(w.id), (w) => ({ ...w, status: statusOf(w.id), updated_at: t0 })),
  };
}

function commit(nextRaw: AppData, extra: Item[] = []): Promise<void> {
  const next = syncWeeklyStatus(nextRaw);
  const { put, del } = diff(get(), next);
  engine!.set(next);
  put.push(...extra);
  if (!put.length && !del.length) return Promise.resolve();
  return enqueue(() => unwrap(A.save(put, del)));
}

function commitAll(nextRaw: AppData): Promise<void> {
  const next = syncWeeklyStatus(nextRaw);
  engine!.set(next);
  return enqueue(() => unwrap(A.replaceAll(toItems(next))));
}

/** Loads everything with one query. */
export async function loadAll(): Promise<{ data: AppData; seeded: boolean }> {
  return fromItems(await unwrap(A.load()));
}

// ---------------------------------------------------------------- helpers

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const r = schema.safeParse(input);
  if (!r.success) throw new InputError(firstError(r.error));
  return r.data;
}

const now = () => new Date().toISOString();
const stamps = () => {
  const t = now();
  return { created_at: t, updated_at: t };
};

function find<T extends { id: string }>(list: T[], id: string, missing: string): T {
  const x = list.find((i) => i.id === id);
  if (!x) throw new InputError(missing);
  return x;
}

/** Replaces matching items, keeping the identity of all others. */
function patch<T>(list: T[], match: (x: T) => boolean, change: (x: T) => T): T[] {
  return list.map((x) => (match(x) ? change(x) : x));
}

const byId = (id: string) => (x: { id: string }) => x.id === id;

function assertMain(d: AppData, id: string) {
  find(d.mainGoals, id, "Choose an existing main goal");
}

/** Keeps only resources that exist, without duplicates. */
function existingResources(d: AppData, ids: string[]): string[] {
  const known = new Set(d.resources.map((r) => r.id));
  return [...new Set(ids)].filter((id) => known.has(id));
}

function assertLink(list: { id: string; main_goal_id: string }[], id: string | null, mainId: string, what: string) {
  if (!id) return;
  const x = find(list, id, `The selected ${what} no longer exists`);
  if (x.main_goal_id !== mainId) throw new InputError(`The ${what} belongs to a different main goal`);
}

// ---------------------------------------------------------------- settings

export async function saveSettings(input: Settings) {
  const d = get();
  await commit({ ...d, settings: parse(settingsSchema, input) });
}

// ---------------------------------------------------------------- main goals

export async function createMainGoal(input: MainGoalInput): Promise<MainGoal> {
  const v = parse(mainGoalInputSchema, input);
  const d = get();
  const g: MainGoal = {
    id: uid(),
    title: v.title,
    description: v.description,
    accent: v.accent,
    status: v.status ?? "active",
    sort_order: d.mainGoals.reduce((m, x) => Math.max(m, x.sort_order), 0) + 1,
    is_sample: false,
    ...stamps(),
  };
  await commit({ ...d, mainGoals: [...d.mainGoals, g] });
  return g;
}

export async function updateMainGoal(id: string, input: MainGoalInput) {
  const v = parse(mainGoalInputSchema, input);
  const d = get();
  find(d.mainGoals, id, "Goal no longer exists");
  await commit({
    ...d,
    mainGoals: patch(d.mainGoals, byId(id), (g) => ({
      ...g,
      title: v.title,
      description: v.description,
      accent: v.accent,
      status: v.status ?? g.status,
      is_sample: false,
      updated_at: now(),
    })),
  });
}

export async function setMainGoalStatus(id: string, status: GoalStatus) {
  const d = get();
  find(d.mainGoals, id, "Goal no longer exists");
  await commit({ ...d, mainGoals: patch(d.mainGoals, byId(id), (g) => ({ ...g, status, updated_at: now() })) });
}

/** Removes the goal with its monthly goals, weekly goals and tasks. Resources are kept and unlinked. */
export async function deleteMainGoal(id: string) {
  const d = get();
  const keep = (x: { main_goal_id: string }) => x.main_goal_id !== id;
  await commit({
    ...d,
    mainGoals: d.mainGoals.filter((g) => g.id !== id),
    monthlyGoals: d.monthlyGoals.filter(keep),
    weeklyGoals: d.weeklyGoals.filter(keep),
    tasks: d.tasks.filter(keep),
    resources: patch(d.resources, (r) => r.main_goal_id === id, (r) => ({ ...r, main_goal_id: null, updated_at: now() })),
  });
}

// ---------------------------------------------------------------- monthly goals

export async function createMonthlyGoal(input: MonthlyGoalInput): Promise<MonthlyGoal> {
  const v = parse(monthlyGoalInputSchema, input);
  const d = get();
  assertMain(d, v.main_goal_id);
  const g: MonthlyGoal = {
    id: uid(),
    ...v,
    resource_ids: existingResources(d, v.resource_ids),
    status: "active",
    is_sample: false,
    ...stamps(),
  };
  await commit({ ...d, monthlyGoals: [...d.monthlyGoals, g] });
  return g;
}

export async function updateMonthlyGoal(id: string, input: MonthlyGoalInput) {
  const v = parse(monthlyGoalInputSchema, input);
  const d = get();
  const cur = find(d.monthlyGoals, id, "Monthly goal no longer exists");
  if (cur.main_goal_id !== v.main_goal_id) throw new InputError("A monthly goal cannot move to a different main goal");
  await commit({
    ...d,
    monthlyGoals: patch(d.monthlyGoals, byId(id), (g) => ({
      ...g,
      ...v,
      resource_ids: existingResources(d, v.resource_ids),
      is_sample: false,
      updated_at: now(),
    })),
  });
}

export async function setMonthlyGoalStatus(id: string, status: SubGoalStatus) {
  const d = get();
  find(d.monthlyGoals, id, "Monthly goal no longer exists");
  await commit({ ...d, monthlyGoals: patch(d.monthlyGoals, byId(id), (g) => ({ ...g, status, updated_at: now() })) });
}

/** Linked weekly goals and tasks are kept and unlinked. */
export async function deleteMonthlyGoal(id: string) {
  const d = get();
  const linked = (x: { monthly_goal_id: string | null }) => x.monthly_goal_id === id;
  await commit({
    ...d,
    monthlyGoals: d.monthlyGoals.filter((g) => g.id !== id),
    weeklyGoals: patch(d.weeklyGoals, linked, (w) => ({ ...w, monthly_goal_id: null, updated_at: now() })),
    tasks: patch(d.tasks, linked, (t) => ({ ...t, monthly_goal_id: null, updated_at: now() })),
  });
}

// ---------------------------------------------------------------- weekly goals

function weeklyFields(d: AppData, v: WeeklyGoalInput) {
  assertMain(d, v.main_goal_id);
  assertLink(d.monthlyGoals, v.monthly_goal_id, v.main_goal_id, "monthly goal");
  const { start, end } = weekBounds(v.week_start_date, d.settings.week_starts_on);
  return {
    main_goal_id: v.main_goal_id,
    monthly_goal_id: v.monthly_goal_id,
    title: v.title,
    description: v.description,
    week_start_date: start,
    week_end_date: end,
    resource_ids: existingResources(d, v.resource_ids),
  };
}

export async function createWeeklyGoal(input: WeeklyGoalInput): Promise<WeeklyGoal> {
  const v = parse(weeklyGoalInputSchema, input);
  const d = get();
  const g: WeeklyGoal = { id: uid(), ...weeklyFields(d, v), status: "active", is_sample: false, ...stamps() };
  await commit({ ...d, weeklyGoals: [...d.weeklyGoals, g] });
  return g;
}

export async function updateWeeklyGoal(id: string, input: WeeklyGoalInput) {
  const v = parse(weeklyGoalInputSchema, input);
  const d = get();
  const cur = find(d.weeklyGoals, id, "Weekly goal no longer exists");
  if (cur.main_goal_id !== v.main_goal_id) throw new InputError("A weekly goal cannot move to a different main goal");
  const fields = weeklyFields(d, v);
  await commit({
    ...d,
    weeklyGoals: patch(d.weeklyGoals, byId(id), (g) => ({ ...g, ...fields, is_sample: false, updated_at: now() })),
  });
}

/** Linked tasks are kept and unlinked. */
export async function deleteWeeklyGoal(id: string) {
  const d = get();
  await commit({
    ...d,
    weeklyGoals: d.weeklyGoals.filter((g) => g.id !== id),
    tasks: patch(d.tasks, (t) => t.weekly_goal_id === id, (t) => ({ ...t, weekly_goal_id: null, updated_at: now() })),
  });
}

// ---------------------------------------------------------------- tasks

function taskFields(d: AppData, input: TaskInput) {
  const v = parse(taskInputSchema, input);
  assertMain(d, v.main_goal_id);
  assertLink(d.weeklyGoals, v.weekly_goal_id, v.main_goal_id, "weekly goal");
  assertLink(d.monthlyGoals, v.monthly_goal_id, v.main_goal_id, "monthly goal");
  if (v.resource_id) find(d.resources, v.resource_id, "The selected resource no longer exists");
  // A weekly task belongs to a whole week: store the week's first day, no time.
  if (v.schedule === "week") {
    return { ...v, scheduled_date: weekBounds(v.scheduled_date, d.settings.week_starts_on).start, scheduled_time: null };
  }
  return v;
}

export async function createTask(input: TaskInput): Promise<Task> {
  const d = get();
  const t: Task = {
    id: uid(),
    ...taskFields(d, input),
    is_completed: false,
    completed_at: null,
    is_sample: false,
    ...stamps(),
  };
  await commit({ ...d, tasks: [...d.tasks, t] });
  return t;
}

export async function updateTask(id: string, input: TaskInput) {
  const d = get();
  find(d.tasks, id, "Task no longer exists");
  const v = taskFields(d, input);
  await commit({ ...d, tasks: patch(d.tasks, byId(id), (t) => ({ ...t, ...v, is_sample: false, updated_at: now() })) });
}

export async function setTaskCompleted(id: string, completed: boolean) {
  const d = get();
  find(d.tasks, id, "Task no longer exists");
  const t0 = now();
  await commit({
    ...d,
    tasks: patch(d.tasks, byId(id), (t) => ({
      ...t,
      is_completed: completed,
      completed_at: completed ? t0 : null,
      updated_at: t0,
    })),
  });
}

export async function rescheduleTask(id: string, date: string, time?: string | null) {
  const v = parse(taskInputSchema.pick({ scheduled_date: true, scheduled_time: true }), {
    scheduled_date: date,
    scheduled_time: time ?? null,
  });
  const d = get();
  const cur = find(d.tasks, id, "Task no longer exists");
  const weekly = cur.schedule === "week";
  await commit({
    ...d,
    tasks: patch(d.tasks, byId(id), (t) => ({
      ...t,
      scheduled_date: weekly ? weekBounds(v.scheduled_date, d.settings.week_starts_on).start : v.scheduled_date,
      scheduled_time: weekly ? null : time === undefined ? t.scheduled_time : v.scheduled_time,
      updated_at: now(),
    })),
  });
}

export async function deleteTask(id: string) {
  const d = get();
  await commit({ ...d, tasks: d.tasks.filter((t) => t.id !== id) });
}

// ---------------------------------------------------------------- resources

export async function createResource(input: ResourceInput): Promise<Resource> {
  const v = parse(resourceInputSchema, input);
  const d = get();
  if (v.main_goal_id) assertMain(d, v.main_goal_id);
  const r: Resource = { id: uid(), ...v, is_sample: false, ...stamps() };
  await commit({ ...d, resources: [...d.resources, r] });
  return r;
}

export async function updateResource(id: string, input: ResourceInput) {
  const v = parse(resourceInputSchema, input);
  const d = get();
  find(d.resources, id, "Resource no longer exists");
  if (v.main_goal_id) assertMain(d, v.main_goal_id);
  await commit({
    ...d,
    resources: patch(d.resources, byId(id), (r) => ({ ...r, ...v, is_sample: false, updated_at: now() })),
  });
}

/** Tasks and goals that use it are kept and unlinked. */
export async function deleteResource(id: string) {
  const d = get();
  const uses = (g: { resource_ids: string[] }) => g.resource_ids.includes(id);
  const drop = <G extends { resource_ids: string[] }>(g: G): G => ({
    ...g,
    resource_ids: g.resource_ids.filter((x) => x !== id),
    updated_at: now(),
  });
  await commit({
    ...d,
    monthlyGoals: patch(d.monthlyGoals, uses, drop),
    weeklyGoals: patch(d.weeklyGoals, uses, drop),
    resources: d.resources.filter((r) => r.id !== id),
    tasks: patch(d.tasks, (t) => t.resource_id === id, (t) => ({ ...t, resource_id: null, updated_at: now() })),
  });
}

// ---------------------------------------------------------------- sample data

function withSample(d: AppData, includePersonal: boolean): AppData {
  const s = buildSampleData({
    weekStartsOn: d.settings.week_starts_on,
    existingMainGoals: d.mainGoals,
    includePersonal,
    today: todayStr(),
  });
  return {
    ...d,
    mainGoals: [...d.mainGoals, ...s.mainGoals],
    monthlyGoals: [...d.monthlyGoals, ...s.monthlyGoals],
    weeklyGoals: [...d.weeklyGoals, ...s.weeklyGoals],
    tasks: [...d.tasks, ...s.tasks],
    resources: [...d.resources, ...s.resources],
  };
}

/** Adds sample data the first time the app opens. */
export async function seedIfNeeded(seeded: boolean) {
  if (seeded) return;
  // Only the first concurrent load wins the claim; the others skip seeding.
  if (!(await unwrap(A.claimSampleSeed()))) return;
  await commit(withSample(get(), true), [META_ITEM]);
}

/**
 * Removes sample records. Your own items are kept: their links to removed
 * sample goals or resources are cleared, and a sample main goal that still
 * holds your items is kept and becomes yours.
 */
function withoutSample(d: AppData): AppData {
  const t0 = now();
  const gone = new Set(
    [...d.monthlyGoals, ...d.weeklyGoals, ...d.resources].filter((x) => x.is_sample).map((x) => x.id),
  );
  const tasks = patch(
    d.tasks.filter((t) => !t.is_sample),
    (t) => gone.has(t.weekly_goal_id!) || gone.has(t.monthly_goal_id!) || gone.has(t.resource_id!),
    (t) => ({
      ...t,
      weekly_goal_id: gone.has(t.weekly_goal_id!) ? null : t.weekly_goal_id,
      monthly_goal_id: gone.has(t.monthly_goal_id!) ? null : t.monthly_goal_id,
      resource_id: gone.has(t.resource_id!) ? null : t.resource_id,
      updated_at: t0,
    }),
  );
  const weeklyGoals = patch(
    d.weeklyGoals.filter((w) => !w.is_sample),
    (w) => gone.has(w.monthly_goal_id!) || linksGone(w),
    (w) => unlink({ ...w, monthly_goal_id: gone.has(w.monthly_goal_id!) ? null : w.monthly_goal_id }),
  );
  const linksGone = (g: { resource_ids: string[] }) => g.resource_ids.some((r) => gone.has(r));
  const unlink = <G extends { resource_ids: string[] }>(g: G): G => ({
    ...g,
    resource_ids: g.resource_ids.filter((r) => !gone.has(r)),
    updated_at: t0,
  });
  const monthlyGoals = patch(d.monthlyGoals.filter((m) => !m.is_sample), linksGone, unlink);
  const resources = d.resources.filter((r) => !r.is_sample);
  const used = new Set([...tasks, ...weeklyGoals, ...monthlyGoals].map((x) => x.main_goal_id));
  for (const r of resources) if (r.main_goal_id) used.add(r.main_goal_id);
  const mainGoals = d.mainGoals
    .filter((g) => !g.is_sample || used.has(g.id))
    .map((g) => (g.is_sample ? { ...g, is_sample: false, updated_at: t0 } : g));
  return { ...d, mainGoals, monthlyGoals, weeklyGoals, tasks, resources };
}

export async function removeSampleData() {
  await commit(withoutSample(get()));
}

/** Replaces sample records with a fresh copy dated around today. */
export async function resetSampleData() {
  await commit(withSample(withoutSample(get()), false));
}

export async function eraseAllData() {
  const d = get();
  await commitAll({ mainGoals: [], monthlyGoals: [], weeklyGoals: [], tasks: [], resources: [], settings: d.settings });
}

// ---------------------------------------------------------------- export / import

export async function exportData(): Promise<ExportFile> {
  return { app: "dailyloop", version: 1, exported_at: now(), data: get() };
}

/** Validates a backup and replaces all data with it. */
export async function importData(raw: unknown): Promise<{ tasks: number; goals: number }> {
  const parsed = exportSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new InputError(
      `This file is not a valid DailyLoop backup${issue ? ` (${issue.path.join(".")}: ${issue.message})` : ""}`,
    );
  }
  const data = parsed.data.data as AppData;
  const mainIds = new Set(data.mainGoals.map((g) => g.id));
  const monthly = new Map(data.monthlyGoals.map((g) => [g.id, g]));
  const weekly = new Map(data.weeklyGoals.map((g) => [g.id, g]));
  const resourceIds = new Set(data.resources.map((r) => r.id));
  const bad = (link: string | null, map: Map<string, { main_goal_id: string }>, main: string) =>
    link !== null && map.get(link)?.main_goal_id !== main;

  for (const m of data.monthlyGoals)
    if (!mainIds.has(m.main_goal_id)) throw new InputError(`Monthly goal "${m.title}" has no main goal`);
  for (const w of data.weeklyGoals) {
    if (!mainIds.has(w.main_goal_id)) throw new InputError(`Weekly goal "${w.title}" has no main goal`);
    if (bad(w.monthly_goal_id, monthly, w.main_goal_id))
      throw new InputError(`Weekly goal "${w.title}" links to an invalid monthly goal`);
  }
  for (const t of data.tasks) {
    if (!mainIds.has(t.main_goal_id)) throw new InputError(`Task "${t.title}" has no main goal`);
    if (bad(t.weekly_goal_id, weekly, t.main_goal_id))
      throw new InputError(`Task "${t.title}" links to an invalid weekly goal`);
    if (bad(t.monthly_goal_id, monthly, t.main_goal_id))
      throw new InputError(`Task "${t.title}" links to an invalid monthly goal`);
    if (t.resource_id && !resourceIds.has(t.resource_id))
      throw new InputError(`Task "${t.title}" links to a missing resource`);
  }
  for (const r of data.resources)
    if (r.main_goal_id && !mainIds.has(r.main_goal_id)) throw new InputError(`Resource "${r.title}" links to a missing goal`);
  data.monthlyGoals = data.monthlyGoals.map((g) => ({ ...g, resource_ids: existingResources(data, g.resource_ids) }));
  data.weeklyGoals = data.weeklyGoals.map((g) => ({ ...g, resource_ids: existingResources(data, g.resource_ids) }));

  await commitAll(fromItems(toItems(data)).data);
  return { tasks: data.tasks.length, goals: data.mainGoals.length };
}
