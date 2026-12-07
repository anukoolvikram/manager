import type { Accent } from "./types";

// Literal class strings so Tailwind can see them at build time.
export const ACCENTS: Record<
  Accent,
  { label: string; dot: string; text: string; soft: string; bar: string; ring: string; hex: string }
> = {
  indigo: {
    label: "Indigo (career)",
    dot: "bg-indigo-400",
    text: "text-indigo-600 dark:text-indigo-300",
    soft: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300",
    bar: "bg-indigo-400",
    ring: "ring-indigo-400/30",
    hex: "#818cf8",
  },
  teal: {
    label: "Teal (ventures)",
    dot: "bg-teal-400",
    text: "text-teal-600 dark:text-teal-300",
    soft: "bg-teal-500/10 text-teal-600 dark:text-teal-300",
    bar: "bg-teal-400",
    ring: "ring-teal-400/30",
    hex: "#2dd4bf",
  },
  amber: {
    label: "Amber",
    dot: "bg-amber-400",
    text: "text-amber-600 dark:text-amber-300",
    soft: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
    bar: "bg-amber-400",
    ring: "ring-amber-400/30",
    hex: "#fbbf24",
  },
  rose: {
    label: "Rose",
    dot: "bg-rose-400",
    text: "text-rose-600 dark:text-rose-300",
    soft: "bg-rose-500/10 text-rose-600 dark:text-rose-300",
    bar: "bg-rose-400",
    ring: "ring-rose-400/30",
    hex: "#fb7185",
  },
  violet: {
    label: "Violet",
    dot: "bg-violet-400",
    text: "text-violet-600 dark:text-violet-300",
    soft: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
    bar: "bg-violet-400",
    ring: "ring-violet-400/30",
    hex: "#a78bfa",
  },
  slate: {
    label: "Neutral",
    dot: "bg-zinc-400",
    text: "text-zinc-600 dark:text-zinc-300",
    soft: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-300",
    bar: "bg-zinc-500 dark:bg-zinc-300",
    ring: "ring-zinc-400/30",
    hex: "#a1a1aa",
  },
};

export const ACCENT_KEYS = Object.keys(ACCENTS) as Accent[];
