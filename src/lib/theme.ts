"use client";

// Light / dark / system theme, saved per device in localStorage.

import * as React from "react";
import { THEME_KEY } from "./theme-script";

export type ThemePref = "light" | "dark" | "blue" | "system";

const EVENT = "dailyloop-theme";
const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");

function readPref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "blue" || v === "system" ? v : "dark";
  } catch {
    return "dark";
  }
}

function apply(pref: ThemePref) {
  const dark = pref === "dark" || (pref === "system" && systemDark().matches);
  const el = document.documentElement;
  el.classList.toggle("dark", dark);
  el.classList.toggle("theme-blue", pref === "blue");
  el.style.colorScheme = dark ? "dark" : "light";
}

export function setThemePref(pref: ThemePref) {
  try {
    localStorage.setItem(THEME_KEY, pref);
  } catch {}
  apply(pref);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  const media = systemDark();
  const onSystem = () => {
    if (readPref() === "system") apply("system");
    onChange();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key !== THEME_KEY) return;
    apply(readPref()); // another tab changed it
    onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  media.addEventListener("change", onSystem);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
    media.removeEventListener("change", onSystem);
  };
}

export function useThemePref(): ThemePref {
  return React.useSyncExternalStore(subscribe, readPref, () => "dark");
}

export function useResolvedTheme(): "light" | "dark" {
  return React.useSyncExternalStore(
    subscribe,
    () => (document.documentElement.classList.contains("dark") ? "dark" : "light"),
    () => "dark",
  );
}
