"use server";

// Server Actions: the only way the browser reaches the database. Each one
// checks the session cookie itself and returns a Result instead of throwing,
// because Next.js hides thrown error messages in production.

import { cookies } from "next/headers";
import { z } from "zod";
import { KINDS, type Item } from "@/lib/items";
import { ConfigError, claimSeed, loadItems, replaceItems, saveItems } from "./db";
import { SESSION_COOKIE, verifySessionToken } from "./session";

export type Result<T> = { ok: true; data: T } | { ok: false; error: string; code?: "UNAUTHORIZED" | "CONFIG" };

const itemSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.enum(KINDS),
  data: z.record(z.string(), z.unknown()),
});
const items = z.array(itemSchema).max(20_000);
const ids = z.array(z.string().max(64)).max(20_000);

async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) {
    return { ok: false, error: "Your session has expired. Please sign in again.", code: "UNAUTHORIZED" };
  }
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof ConfigError) return { ok: false, error: e.message, code: "CONFIG" };
    if (e instanceof z.ZodError) return { ok: false, error: "Invalid data" };
    console.error("[DailyLoop] database error", e);
    return { ok: false, error: "Could not reach the database. Your last change may not be saved." };
  }
}

export const load = async () => run(() => loadItems());
export const save = async (put: Item[], del: string[]) => run(() => saveItems(items.parse(put), ids.parse(del)));
export const claimSampleSeed = async () => run(() => claimSeed());
export const replaceAll = async (all: Item[]) => run(() => replaceItems(items.parse(all)));
