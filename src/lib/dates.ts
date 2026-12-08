import {
  addDays,
  endOfWeek,
  format,
  isValid,
  parse,
  startOfWeek,
} from "date-fns";
import type { DateFormat, DateStr, TimeFormat, TimeStr } from "./types";

export function toDateStr(d: Date): DateStr {
  return format(d, "yyyy-MM-dd");
}

export function parseDateStr(s: DateStr): Date {
  const d = parse(s, "yyyy-MM-dd", new Date());
  return isValid(d) ? d : new Date(NaN);
}

export function isDateStr(s: unknown): s is DateStr {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && isValid(parseDateStr(s));
}

export function isTimeStr(s: unknown): s is TimeStr {
  return typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export function todayStr(): DateStr {
  return toDateStr(new Date());
}

export function shiftDate(s: DateStr, days: number): DateStr {
  return toDateStr(addDays(parseDateStr(s), days));
}

export function weekBounds(s: DateStr, weekStartsOn: 0 | 1): { start: DateStr; end: DateStr } {
  const d = parseDateStr(s);
  return {
    start: toDateStr(startOfWeek(d, { weekStartsOn })),
    end: toDateStr(endOfWeek(d, { weekStartsOn })),
  };
}

export function weekDays(s: DateStr, weekStartsOn: 0 | 1): DateStr[] {
  const start = startOfWeek(parseDateStr(s), { weekStartsOn });
  return Array.from({ length: 7 }, (_, i) => toDateStr(addDays(start, i)));
}

export function formatDate(s: DateStr, fmt: DateFormat): string {
  return format(parseDateStr(s), fmt);
}

export function formatTime(t: TimeStr | null, fmt: TimeFormat): string {
  if (!t) return "";
  const d = parse(t, "HH:mm", new Date());
  return format(d, fmt === "12h" ? "h:mm a" : "HH:mm");
}

export function formatWeekRange(start: DateStr, end: DateStr): string {
  const a = parseDateStr(start);
  const b = parseDateStr(end);
  if (a.getMonth() === b.getMonth()) return `${format(a, "MMM d")} – ${format(b, "d")}`;
  return `${format(a, "MMM d")} – ${format(b, "MMM d")}`;
}

export function monthLabel(month: number, year: number): string {
  return format(new Date(year, month - 1, 1), "MMMM yyyy");
}

export function relativeDayLabel(s: DateStr): string | null {
  const t = todayStr();
  if (s === t) return "Today";
  if (s === shiftDate(t, 1)) return "Tomorrow";
  if (s === shiftDate(t, -1)) return "Yesterday";
  return null;
}

export function greeting(d = new Date()): string {
  const h = d.getHours();
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

/**
 * Weeks around `anchor` for a week picker: `before` weeks back and `after`
 * weeks ahead, each as its start and end date.
 */
export function weekOptions(
  anchor: DateStr,
  weekStartsOn: 0 | 1,
  before = 8,
  after = 30,
): { start: DateStr; end: DateStr }[] {
  const first = weekBounds(anchor, weekStartsOn).start;
  return Array.from({ length: before + after + 1 }, (_, i) => {
    const start = shiftDate(first, (i - before) * 7);
    return { start, end: shiftDate(start, 6) };
  });
}
