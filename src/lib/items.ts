// The whole app lives in one table: items(id, kind, data jsonb).
// These helpers convert between that row list and the in-memory AppData,
// and work out which rows changed between two snapshots.

import { settingsSchema } from "./validation";
import { DEFAULT_SETTINGS, type AppData } from "./types";

export const KINDS = ["main", "monthly", "weekly", "task", "resource", "settings", "meta"] as const;
export type Kind = (typeof KINDS)[number];
export interface Item {
  id: string;
  kind: Kind;
  data: Record<string, unknown>;
}

const LISTS = [
  ["mainGoals", "main"],
  ["monthlyGoals", "monthly"],
  ["weeklyGoals", "weekly"],
  ["tasks", "task"],
  ["resources", "resource"],
] as const;

const SETTINGS_ID = "settings";
export const META_ITEM: Item = { id: "meta", kind: "meta", data: { seeded: true } };

export const EMPTY_DATA: AppData = {
  mainGoals: [],
  monthlyGoals: [],
  weeklyGoals: [],
  tasks: [],
  resources: [],
  settings: DEFAULT_SETTINGS,
};

export function fromItems(items: Item[]): { data: AppData; seeded: boolean } {
  const data: AppData = { ...EMPTY_DATA, mainGoals: [], monthlyGoals: [], weeklyGoals: [], tasks: [], resources: [] };
  const listFor = Object.fromEntries(LISTS.map(([key, kind]) => [kind, data[key] as unknown[]]));
  let seeded = false;
  for (const it of items) {
    if (it.kind === "settings") {
      const s = settingsSchema.safeParse({ ...DEFAULT_SETTINGS, ...it.data });
      if (s.success) data.settings = s.data;
    } else if (it.kind === "meta") {
      seeded = Boolean(it.data.seeded);
    } else if ((it.kind === "monthly" || it.kind === "weekly") && !Array.isArray(it.data.resource_ids)) {
      // Goals saved before goal resources existed have none attached.
      listFor[it.kind].push({ ...it.data, resource_ids: [] });
    } else if (it.kind === "task" && it.data.schedule === undefined) {
      // Tasks saved before weekly tasks existed are day tasks.
      listFor.task.push({ ...it.data, schedule: "day" });
    } else {
      listFor[it.kind]?.push(it.data);
    }
  }
  data.mainGoals.sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
  return { data, seeded };
}

/** Every row for a full snapshot (used by import / erase). */
export function toItems(d: AppData): Item[] {
  const rows: Item[] = LISTS.flatMap(([key, kind]) =>
    (d[key] as { id: string }[]).map((x) => ({ id: x.id, kind, data: x as unknown as Record<string, unknown> })),
  );
  rows.push({ id: SETTINGS_ID, kind: "settings", data: { ...d.settings } }, META_ITEM);
  return rows;
}

/**
 * Rows to upsert / delete to go from `prev` to `next`. Updates keep the object
 * identity of untouched records, so a reference check finds the changes.
 */
export function diff(prev: AppData, next: AppData): { put: Item[]; del: string[] } {
  const put: Item[] = [];
  const del: string[] = [];
  for (const [key, kind] of LISTS) {
    const before = new Map((prev[key] as { id: string }[]).map((x) => [x.id, x]));
    for (const x of next[key] as { id: string }[]) {
      if (before.get(x.id) !== x) put.push({ id: x.id, kind, data: x as unknown as Record<string, unknown> });
      before.delete(x.id);
    }
    del.push(...before.keys());
  }
  if (prev.settings !== next.settings) put.push({ id: SETTINGS_ID, kind: "settings", data: { ...next.settings } });
  return { put, del };
}
