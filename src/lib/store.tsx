"use client";

// Client-side store. Loads everything with one query, then every change is
// applied to the screen immediately and saved in the background (one SQL
// statement with just the changed rows). If a save fails, the data is
// reloaded from the database so the screen matches what is stored.
// Other open tabs are told to reload via BroadcastChannel.

import * as React from "react";
import { toast } from "sonner";
import * as repo from "./repo";
import { EMPTY_DATA } from "./items";
import type { AppData } from "./types";

type Status = "loading" | "ready" | "error";

interface StoreValue extends AppData {
  status: Status;
  error: string | null;
  reload: () => Promise<void>;
  /**
   * Runs a change and reports errors as toasts.
   * Returns true on success so callers can close dialogs etc.
   */
  mutate: (fn: () => Promise<unknown>, successMessage?: string) => Promise<boolean>;
}

const StoreContext = React.createContext<StoreValue | null>(null);
const CHANNEL = "dailyloop-sync";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = React.useState<AppData>(EMPTY_DATA);
  const dataRef = React.useRef<AppData>(EMPTY_DATA);
  const [status, setStatus] = React.useState<Status>("loading");
  const [error, setError] = React.useState<string | null>(null);
  const channelRef = React.useRef<BroadcastChannel | null>(null);

  const reload = React.useCallback(async () => {
    try {
      const { data: next, seeded } = await repo.loadAll();
      dataRef.current = next;
      setData(next);
      setStatus("ready");
      setError(null);
      if (!seeded) await repo.seedIfNeeded(false).catch((e) => console.error(e));
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Could not load your data");
      setStatus("error");
    }
  }, []);

  React.useEffect(() => {
    repo.bindEngine({
      get: () => dataRef.current,
      set: (next) => {
        dataRef.current = next;
        setData(next);
      },
    });
    (async () => {
      await reload();
    })();
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(CHANNEL);
      ch.onmessage = () => void reload();
      channelRef.current = ch;
    }
    return () => {
      repo.bindEngine(null);
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, [reload]);

  const mutate = React.useCallback(
    async (fn: () => Promise<unknown>, successMessage?: string) => {
      try {
        await fn();
        channelRef.current?.postMessage("changed");
        if (successMessage) toast.success(successMessage);
        return true;
      } catch (e) {
        console.error(e);
        toast.error(e instanceof Error ? e.message : "Something went wrong");
        // Input errors change nothing; anything else may have failed to save.
        if (!(e instanceof repo.InputError)) await reload();
        return false;
      }
    },
    [reload],
  );

  const value = React.useMemo<StoreValue>(
    () => ({ ...data, status, error, reload, mutate }),
    [data, status, error, reload, mutate],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = React.useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

/** True while changes are still being saved to the database. */
export function useSaving(): boolean {
  return React.useSyncExternalStore(repo.subscribeSaving, repo.isSaving, () => false);
}

// "Today" as an external store: read only on the client (never during
// prerender) and re-checked every 30s so the app rolls over at midnight.
const SERVER_TODAY = "1970-01-01";
function subscribeToday(cb: () => void) {
  const id = setInterval(cb, 30_000);
  const onVisible = () => document.visibilityState === "visible" && cb();
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    clearInterval(id);
    document.removeEventListener("visibilitychange", onVisible);
  };
}

/** Today's local date string (YYYY-MM-DD). */
export function useToday(): string {
  return React.useSyncExternalStore(subscribeToday, () => toLocal(new Date()), () => SERVER_TODAY);
}

function toLocal(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
