// Domain model for DailyLoop.
// Dates are stored as local calendar strings ("YYYY-MM-DD") and times as "HH:mm",
// so a task scheduled for a day stays on that day regardless of timezone.
// Timestamps (created_at / updated_at) are ISO-8601 strings.

export type ID = string;
export type DateStr = string; // YYYY-MM-DD
export type TimeStr = string; // HH:mm

export type GoalStatus = "active" | "completed" | "archived";
export type SubGoalStatus = "active" | "completed";
export type Priority = "none" | "low" | "medium" | "high";
/** "day": due on scheduled_date. "week": due any day of the week starting scheduled_date. */
export type TaskSchedule = "day" | "week";
export type Accent = "indigo" | "teal" | "amber" | "rose" | "violet" | "slate";

export interface MainGoal {
  id: ID;
  title: string;
  description: string;
  status: GoalStatus;
  accent: Accent;
  sort_order: number;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

export interface MonthlyGoal {
  id: ID;
  main_goal_id: ID;
  title: string;
  description: string;
  month: number; // 1-12
  year: number;
  target_date: DateStr | null;
  /** Resources to use for this goal, shown under its description. */
  resource_ids: ID[];
  status: SubGoalStatus;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

export interface WeeklyGoal {
  id: ID;
  main_goal_id: ID;
  monthly_goal_id: ID | null;
  title: string;
  description: string;
  week_start_date: DateStr;
  week_end_date: DateStr;
  /** Resources to use for this goal, shown under its description. */
  resource_ids: ID[];
  status: SubGoalStatus;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: ID;
  main_goal_id: ID;
  weekly_goal_id: ID | null;
  monthly_goal_id: ID | null;
  resource_id: ID | null;
  title: string;
  description: string;
  schedule: TaskSchedule;
  /** The day for "day" tasks; the first day of the week for "week" tasks. */
  scheduled_date: DateStr;
  scheduled_time: TimeStr | null;
  priority: Priority;
  is_completed: boolean;
  completed_at: string | null;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

export type ResourceCategory = "startup" | "sde2" | "other";

export interface Resource {
  id: ID;
  main_goal_id: ID | null;
  category: ResourceCategory;
  title: string;
  url: string;
  description: string;
  notes: string;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

export type DateFormat = "MMM d, yyyy" | "d MMM yyyy" | "yyyy-MM-dd";
export type TimeFormat = "12h" | "24h";

export interface Settings {
  name: string;
  week_starts_on: 0 | 1; // 0 = Sunday, 1 = Monday
  date_format: DateFormat;
  time_format: TimeFormat;
  show_priority: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  name: "",
  week_starts_on: 1,
  date_format: "MMM d, yyyy",
  time_format: "12h",
  show_priority: true,
};

export interface AppData {
  mainGoals: MainGoal[];
  monthlyGoals: MonthlyGoal[];
  weeklyGoals: WeeklyGoal[];
  tasks: Task[];
  resources: Resource[];
  settings: Settings;
}

// Input shapes (what forms submit).
export type MainGoalInput = Pick<MainGoal, "title" | "description" | "accent"> & {
  status?: GoalStatus;
};
export type MonthlyGoalInput = Pick<
  MonthlyGoal,
  "main_goal_id" | "title" | "description" | "month" | "year" | "target_date" | "resource_ids"
>;
export type WeeklyGoalInput = Pick<
  WeeklyGoal,
  "main_goal_id" | "monthly_goal_id" | "title" | "description" | "week_start_date" | "resource_ids"
>;
export type TaskInput = Pick<
  Task,
  | "main_goal_id"
  | "weekly_goal_id"
  | "monthly_goal_id"
  | "resource_id"
  | "title"
  | "description"
  | "schedule"
  | "scheduled_date"
  | "scheduled_time"
  | "priority"
>;
export type ResourceInput = Pick<
  Resource,
  "main_goal_id" | "category" | "title" | "url" | "description" | "notes"
>;
