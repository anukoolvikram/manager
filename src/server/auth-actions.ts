"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_MAX_AGE, authConfig, createSessionToken, safeEqual } from "./session";

export interface LoginState {
  error: string | null;
}

// Basic brute-force protection: per client IP, per server instance.
const attempts = new Map<string, { count: number; until: number }>();
const MAX_ATTEMPTS = 8;
const LOCK_MS = 10 * 60 * 1000;

function safeRedirect(from: unknown): string {
  return typeof from === "string" && from.startsWith("/") && !from.startsWith("//") && !from.startsWith("/login")
    ? from
    : "/";
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const cfg = authConfig();
  if (!cfg.configured) {
    return {
      error: "Sign-in isn't configured. Set AUTH_USERNAME, AUTH_PASSWORD and AUTH_SECRET (16+ characters) in the environment.",
    };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const now = Date.now();
  const rec = attempts.get(ip);
  if (rec && rec.until > now) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }

  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const [userOk, passOk] = await Promise.all([safeEqual(username, cfg.username), safeEqual(password, cfg.password)]);

  if (!userOk || !passOk) {
    const count = (rec && rec.until <= now && rec.count >= MAX_ATTEMPTS ? 0 : rec?.count ?? 0) + 1;
    attempts.set(ip, { count, until: count >= MAX_ATTEMPTS ? now + LOCK_MS : 0 });
    await new Promise((r) => setTimeout(r, 400)); // slow down guessing
    return { error: "Incorrect username or password." };
  }

  attempts.delete(ip);
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect(safeRedirect(formData.get("from")));
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
