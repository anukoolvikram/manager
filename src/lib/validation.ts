import { z } from "zod";
import { isDateStr, isTimeStr } from "./dates";

const title = z
  .string()
  .trim()
  .min(1, "Title is required")
  .max(200, "Keep the title under 200 characters");
const description = z.string().trim().max(4000, "Description is too long");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id = z.string().regex(UUID, "Invalid id");
const dateStr = z.string().refine(isDateStr, "Pick a valid date");
const timeStr = z.string().refine(isTimeStr, "Pick a valid time");
const resourceIds = z.array(id).max(30, "Attach at most 30 resources");

export const accentSchema = z.enum(["indigo", "teal", "amber", "rose", "violet", "slate"]);
export const scheduleSchema = z.enum(["day", "week"]);
export const prioritySchema = z.enum(["none", "low", "medium", "high"]);

export const mainGoalInputSchema = z.object({
  title,
  description,
  accent: accentSchema,
  status: z.enum(["active", "completed", "archived"]).optional(),
});

export const monthlyGoalInputSchema = z.object({
  main_goal_id: id,
  title,
  description,
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
  target_date: dateStr.nullable(),
  resource_ids: resourceIds,
});

export const weeklyGoalInputSchema = z.object({
  main_goal_id: id,
  monthly_goal_id: id.nullable(),
  title,
  description,
  week_start_date: dateStr,
  resource_ids: resourceIds,
});

export const taskInputSchema = z.object({
  main_goal_id: z.string().regex(UUID, "Choose a goal"),
  weekly_goal_id: id.nullable(),
  monthly_goal_id: id.nullable(),
  resource_id: id.nullable(),
  title,
  description,
  schedule: scheduleSchema,
  scheduled_date: dateStr,
  scheduled_time: timeStr.nullable(),
  priority: prioritySchema,
});

export const resourceInputSchema = z.object({
  main_goal_id: id.nullable(),
  category: z.enum(["startup", "sde2", "other"]),
  title,
  url: z
    .string()
    .trim()
    .url("Enter a full URL, including https://")
    .refine((u) => /^https?:\/\//i.test(u), "Only http(s) links are supported"),
  description,
  notes: z.string().trim().max(4000),
});

export const settingsSchema = z.object({
  name: z.string().trim().max(80),
  week_starts_on: z.union([z.literal(0), z.literal(1)]),
  date_format: z.enum(["MMM d, yyyy", "d MMM yyyy", "yyyy-MM-dd"]),
  time_format: z.enum(["12h", "24h"]),
  show_priority: z.boolean(),
});

// Full-entity schemas used to validate imported backups.
const ts = z.string().min(1);
const base = { id, is_sample: z.boolean(), created_at: ts, updated_at: ts };

export const exportSchema = z.object({
  app: z.literal("dailyloop"),
  version: z.literal(1),
  exported_at: z.string(),
  data: z.object({
    mainGoals: z.array(
      z.object({
        ...base,
        title,
        description,
        status: z.enum(["active", "completed", "archived"]),
        accent: accentSchema,
        sort_order: z.number(),
      }),
    ),
    monthlyGoals: z.array(
      z.object({
        ...base,
        main_goal_id: id,
        title,
        description,
        month: z.number().int().min(1).max(12),
        year: z.number().int(),
        target_date: dateStr.nullable(),
        resource_ids: resourceIds.default([]),
        status: z.enum(["active", "completed"]),
      }),
    ),
    weeklyGoals: z.array(
      z.object({
        ...base,
        main_goal_id: id,
        monthly_goal_id: id.nullable(),
        title,
        description,
        week_start_date: dateStr,
        week_end_date: dateStr,
        resource_ids: resourceIds.default([]),
        status: z.enum(["active", "completed"]),
      }),
    ),
    tasks: z.array(
      z.object({
        ...base,
        main_goal_id: id,
        weekly_goal_id: id.nullable(),
        monthly_goal_id: id.nullable(),
        resource_id: id.nullable(),
        title,
        description,
        schedule: scheduleSchema.default("day"),
        scheduled_date: dateStr,
        scheduled_time: timeStr.nullable(),
        priority: prioritySchema,
        is_completed: z.boolean(),
        completed_at: z.string().nullable(),
      }),
    ),
    resources: z.array(
      z.object({
        ...base,
        main_goal_id: id.nullable(),
        category: z.enum(["startup", "sde2", "other"]),
        title,
        url: z.string(),
        description,
        notes: z.string(),
      }),
    ),
    settings: settingsSchema,
  }),
});

export type ExportFile = z.infer<typeof exportSchema>;

export function firstError(err: z.ZodError): string {
  return err.issues[0]?.message ?? "Invalid input";
}
