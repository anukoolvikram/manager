// Personalised sample data. Everything here is flagged `is_sample: true` so it
// can be removed or reset from Settings without touching user-created records.
// Dates are generated relative to "today" so the sample always looks current.

import { addDays, format } from "date-fns";
import { parseDateStr, todayStr, toDateStr, weekBounds } from "./dates";
import type {
  Accent,
  MainGoal,
  MonthlyGoal,
  Priority,
  Resource,
  ResourceCategory,
  Task,
  WeeklyGoal,
} from "./types";

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
        (+c ^ (Math.random() * 16) >> (+c / 4)).toString(16),
      );

interface Options {
  weekStartsOn: 0 | 1;
  existingMainGoals: MainGoal[];
  includePersonal: boolean;
  today?: string;
}

type GoalKey = "upskill" | "entre" | "personal";

const MAIN: Record<GoalKey, { title: string; description: string; accent: Accent; sample: boolean }> = {
  upskill: {
    title: "Upskill",
    description:
      "Become an SDE2 engineer at a strong product company. Prepare for interviews at companies such as Rubrik and Atlassian while improving engineering depth, system design and ownership.",
    accent: "indigo",
    sample: true,
  },
  entre: {
    title: "Entrepreneurship",
    description:
      "Develop business fundamentals, understand successful startups, identify real customer problems, research markets and learn how to validate startup ideas.",
    accent: "teal",
    sample: true,
  },
  personal: {
    title: "Personal",
    description: "Everything else that matters: health, errands, reflection and rest.",
    accent: "slate",
    sample: false,
  },
};

const MONTHLY: { key: string; goal: GoalKey; title: string; description: string }[] = [
  // Upskill — one monthly goal per preparation area, so each area is tracked separately.
  {
    key: "dsa",
    goal: "upskill",
    title: "DSA Revision: strengthen core patterns",
    description:
      "Revise important patterns, re-solve previously solved problems, identify weak topics and practise timed interview questions. Revision, not starting from zero.",
  },
  {
    key: "lld",
    goal: "upskill",
    title: "Low-Level Design with AlgoMaster",
    description:
      "SOLID, OOD and design patterns. Practise Parking Lot, Splitwise, Elevator System, Rate Limiter, Notification System and Task Scheduler. Implement and review code quality.",
  },
  {
    key: "hld",
    goal: "upskill",
    title: "High-Level Design fundamentals",
    description:
      "Databases, caching, queues and distributed systems; scalability, availability and consistency. Practise URL Shortener, Chat, Notification Service, News Feed and File Storage.",
  },
  {
    key: "cs",
    goal: "upskill",
    title: "Core CS refresh",
    description: "Operating Systems, DBMS, Computer Networks, concurrency & multithreading, and system coding.",
  },
  {
    key: "interview",
    goal: "upskill",
    title: "Interview prep & engineering impact",
    description:
      "Project deep-dive stories, explaining technical decisions, debugging, ownership and leadership examples, behavioural practice and company-specific expectations (Rubrik, Atlassian).",
  },
  // Entrepreneurship
  {
    key: "biz",
    goal: "entre",
    title: "Business fundamentals",
    description:
      "Business models, revenue & pricing, unit economics, customer acquisition, market sizing, competition and product-market fit.",
  },
  {
    key: "eco",
    goal: "entre",
    title: "Startup ecosystem: study 8 companies",
    description:
      "Four Indian and four global startups — how they were founded, key founder decisions, funding, business model, and why they succeeded or struggled.",
  },
  {
    key: "discovery",
    goal: "entre",
    title: "Customer problem discovery journal",
    description:
      "Observe everyday problems, inefficient workflows and pain points. Research existing solutions and note underserved markets.",
  },
  {
    key: "validation",
    goal: "entre",
    title: "Research & validate one idea",
    description:
      "Pick one problem, analyse competitors and segments, define the target customer and design a simple MVP experiment to test demand.",
  },
];

// offset = weeks relative to the current week
const WEEKLY: { key: string; goal: GoalKey; monthly: string | null; offset: number; title: string; description: string; done?: boolean }[] = [
  { key: "w-dsa-prev", goal: "upskill", monthly: "dsa", offset: -1, title: "Binary search & sorting revision", description: "Re-solve 8 previously solved problems; note mistakes.", done: true },
  { key: "w-dsa", goal: "upskill", monthly: "dsa", offset: 0, title: "Sliding window & two pointers", description: "Revise both patterns, then 2 timed mediums." },
  { key: "w-lld", goal: "upskill", monthly: "lld", offset: 0, title: "SOLID + Parking Lot design", description: "AlgoMaster SOLID module, then implement Parking Lot." },
  { key: "w-hld", goal: "upskill", monthly: "hld", offset: 0, title: "Caching & URL Shortener", description: "Cache strategies and eviction; design a URL shortener end to end." },
  { key: "w-cs", goal: "upskill", monthly: "cs", offset: 0, title: "OS: processes, threads & scheduling", description: "Notes + 10 interview questions." },
  { key: "w-story", goal: "upskill", monthly: "interview", offset: 0, title: "Draft 2 project deep-dive stories", description: "Problem → decisions → trade-offs → impact." },
  { key: "w-biz", goal: "entre", monthly: "biz", offset: 0, title: "Business models & unit economics basics", description: "CAC, LTV, contribution margin with 2 real examples." },
  { key: "w-eco", goal: "entre", monthly: "eco", offset: 0, title: "Study Zerodha & Stripe founding stories", description: "Founding insight, early customers, distribution, business model." },
  { key: "w-disc", goal: "entre", monthly: "discovery", offset: 0, title: "Log 10 everyday problems", description: "Who has the problem, how often, how they solve it today." },
  { key: "w-pg", goal: "entre", monthly: null, offset: 0, title: "Read 3 Paul Graham essays", description: "Standalone weekly goal — not tied to a monthly goal." },
  { key: "w-dsa-next", goal: "upskill", monthly: "dsa", offset: 1, title: "Trees & graphs revision", description: "BFS/DFS templates, topological sort, union-find." },
];

type TaskSeed = [
  dayOffset: number,
  goal: GoalKey,
  weekly: string | null,
  monthly: string | null,
  title: string,
  time: string | null,
  priority: Priority,
  resource?: string,
];

const TASKS: TaskSeed[] = [
  // previous week
  [-8, "upskill", "w-dsa-prev", "dsa", "Re-solve: Search in Rotated Sorted Array", "07:30", "medium", "LeetCode"],
  [-7, "upskill", "w-dsa-prev", "dsa", "Re-solve: Koko Eating Bananas (timed, 25 min)", "07:30", "medium", "NeetCode"],
  [-7, "entre", null, "eco", "Read Inc42 funding roundup", "21:00", "low", "Inc42"],
  // this week (offsets relative to today; filtered to sensible links)
  [-3, "upskill", "w-dsa", "dsa", "Revise sliding window template + 2 problems", "07:30", "high", "NeetCode"],
  [-3, "entre", "w-biz", "biz", "Notes: 5 common business models", "21:00", "medium", "Y Combinator Startup Library"],
  [-2, "upskill", "w-lld", "lld", "AlgoMaster: SOLID principles module", "08:00", "high", "AlgoMaster"],
  [-2, "upskill", "w-cs", "cs", "OS: process vs thread, context switching notes", "19:00", "medium"],
  [-2, "personal", null, null, "Evening walk — 30 min", "18:30", "none"],
  [-1, "upskill", "w-dsa", "dsa", "Timed: Longest Substring Without Repeating Characters", "07:30", "high", "LeetCode"],
  [-1, "entre", "w-eco", "eco", "Zerodha founding story: notes on distribution", "21:00", "medium", "YourStory"],
  [-1, "entre", "w-disc", "discovery", "Log 3 problems observed today", null, "low"],
  [0, "upskill", "w-dsa", "dsa", "Two pointers: re-solve 3Sum and Container With Most Water", "07:30", "high", "LeetCode"],
  [0, "upskill", "w-lld", "lld", "Parking Lot: class diagram + core entities", "19:00", "high", "AlgoMaster"],
  [0, "upskill", "w-story", "interview", "Draft deep-dive story #1: biggest technical ownership", "13:30", "medium"],
  [0, "entre", "w-biz", "biz", "Unit economics: compute CAC & LTV for a D2C brand", "21:00", "medium", "Lenny's Newsletter"],
  [0, "entre", "w-pg", null, "Read PG essay: “Do Things That Don't Scale”", "22:00", "low", "Paul Graham essays"],
  [0, "personal", null, null, "Plan tomorrow's top 3", "22:30", "none"],
  [1, "upskill", "w-hld", "hld", "Caching: write-through vs write-back vs cache-aside", "07:30", "medium", "ByteByteGo"],
  [1, "upskill", "w-lld", "lld", "Parking Lot: implement + review code quality", "19:00", "high"],
  [1, "entre", "w-eco", "eco", "Stripe founding story: early customers", "21:00", "medium", "TechCrunch"],
  [2, "upskill", "w-hld", "hld", "Design: URL Shortener (APIs, storage, scaling)", "07:30", "high", "AlgoMaster"],
  [2, "upskill", "w-cs", "cs", "OS: CPU scheduling algorithms + 10 questions", "19:00", "medium", "GeeksforGeeks"],
  [2, "entre", "w-disc", "discovery", "Interview a friend about a workflow they hate", null, "medium"],
  [3, "upskill", "w-story", "interview", "Draft deep-dive story #2: debugging a production issue", "13:30", "medium"],
  [3, "entre", "w-pg", null, "Read PG essay: “How to Get Startup Ideas”", "22:00", "low", "Paul Graham essays"],
  [4, "upskill", "w-dsa", "dsa", "Weekly mock: 2 timed mediums (45 min)", "10:00", "high", "LeetCode"],
  [4, "entre", "w-disc", "discovery", "Cluster logged problems; pick top 2", "17:00", "medium"],
  [4, "personal", null, null, "Weekly review & plan next week", "20:00", "none"],
  // next week
  [7, "upskill", "w-dsa-next", "dsa", "Trees: BFS/DFS templates revision", "07:30", "medium", "NeetCode"],
  [8, "entre", null, "validation", "Competitor scan for chosen problem", "21:00", "medium", "Crunchbase"],
  [9, "entre", null, "validation", "Check search trends for the problem space", "21:00", "low", "Exploding Topics"],
];

const RESOURCES: { title: string; url: string; category: ResourceCategory; goal: GoalKey; description: string; notes?: string }[] = [
  { title: "Inc42", url: "https://inc42.com", category: "startup", goal: "entre", description: "Indian startup news, funding and ecosystem reports." },
  { title: "YourStory", url: "https://yourstory.com", category: "startup", goal: "entre", description: "Founder stories and Indian startup coverage." },
  { title: "TechCrunch", url: "https://techcrunch.com", category: "startup", goal: "entre", description: "Global startup and venture news." },
  { title: "Hacker News", url: "https://news.ycombinator.com", category: "startup", goal: "entre", description: "Tech and startup discussion; Show HN for early products." },
  { title: "Product Hunt", url: "https://www.producthunt.com", category: "startup", goal: "entre", description: "New product launches — useful for spotting trends." },
  { title: "Y Combinator Startup Library", url: "https://www.ycombinator.com/library", category: "startup", goal: "entre", description: "Talks and essays on starting and growing startups." },
  { title: "Paul Graham essays", url: "https://paulgraham.com/articles.html", category: "startup", goal: "entre", description: "Foundational essays on startups and ideas.", notes: "Start with: How to Get Startup Ideas, Do Things That Don't Scale." },
  { title: "Lenny's Newsletter", url: "https://www.lennysnewsletter.com", category: "startup", goal: "entre", description: "Product, growth and go-to-market deep dives." },
  { title: "Crunchbase", url: "https://www.crunchbase.com", category: "startup", goal: "entre", description: "Company, funding and investor data for market research." },
  { title: "Exploding Topics", url: "https://explodingtopics.com", category: "startup", goal: "entre", description: "Emerging trends before they peak." },
  { title: "AlgoMaster", url: "https://algomaster.io", category: "sde2", goal: "upskill", description: "Primary resource for LLD and HLD preparation.", notes: "Primary for LLD + HLD." },
  { title: "LeetCode", url: "https://leetcode.com", category: "sde2", goal: "upskill", description: "Problem practice and timed contests." },
  { title: "NeetCode", url: "https://neetcode.io", category: "sde2", goal: "upskill", description: "Pattern-wise DSA roadmap and explanations." },
  { title: "ByteByteGo", url: "https://bytebytego.com", category: "sde2", goal: "upskill", description: "Visual system design explanations." },
  { title: "Designing Data-Intensive Applications", url: "https://dataintensive.net", category: "sde2", goal: "upskill", description: "The reference book on distributed data systems." },
  { title: "GeeksforGeeks", url: "https://www.geeksforgeeks.org", category: "sde2", goal: "upskill", description: "Core CS theory: OS, DBMS, networks." },
];

export function buildSampleData({ weekStartsOn, existingMainGoals, includePersonal, today = todayStr() }: Options) {
  const ts = new Date().toISOString();
  const stamp = { created_at: ts, updated_at: ts };
  const todayDate = parseDateStr(today);
  const month = todayDate.getMonth() + 1;
  const year = todayDate.getFullYear();
  const thisWeek = weekBounds(today, weekStartsOn);

  // Reuse goals with the same title (e.g. after "reset sample data" kept a goal you added to).
  const byTitle = new Map(existingMainGoals.map((g) => [g.title.trim().toLowerCase(), g]));
  let order = existingMainGoals.reduce((m, g) => Math.max(m, g.sort_order), 0);
  const mainGoals: MainGoal[] = [];
  const mainIds = {} as Record<GoalKey, string | null>;
  for (const key of ["upskill", "entre", "personal"] as GoalKey[]) {
    const def = MAIN[key];
    const existing = byTitle.get(def.title.toLowerCase());
    if (existing) {
      mainIds[key] = existing.id;
      continue;
    }
    if (key === "personal" && !includePersonal) {
      mainIds[key] = null;
      continue;
    }
    const g: MainGoal = {
      id: uid(),
      title: def.title,
      description: def.description,
      accent: def.accent,
      status: "active",
      sort_order: ++order,
      is_sample: def.sample,
      ...stamp,
    };
    mainGoals.push(g);
    mainIds[key] = g.id;
  }

  const monthlyIds: Record<string, string> = {};
  const monthlyGoals: MonthlyGoal[] = MONTHLY.flatMap((m) => {
    const main = mainIds[m.goal];
    if (!main) return [];
    const g: MonthlyGoal = {
      id: uid(),
      main_goal_id: main,
      title: m.title,
      description: m.description,
      month,
      year,
      target_date: toDateStr(new Date(year, month, 0)),
      resource_ids: [],
      status: "active",
      is_sample: true,
      ...stamp,
    };
    monthlyIds[m.key] = g.id;
    return [g];
  });

  const weeklyById: Record<string, WeeklyGoal> = {};
  const weeklyGoals: WeeklyGoal[] = WEEKLY.flatMap((w) => {
    const main = mainIds[w.goal];
    if (!main) return [];
    const anchor = toDateStr(addDays(parseDateStr(thisWeek.start), w.offset * 7));
    const { start, end } = weekBounds(anchor, weekStartsOn);
    const g: WeeklyGoal = {
      id: uid(),
      main_goal_id: main,
      monthly_goal_id: w.monthly ? monthlyIds[w.monthly] ?? null : null,
      title: w.title,
      description: w.description,
      week_start_date: start,
      week_end_date: end,
      resource_ids: [],
      status: w.done ? "completed" : "active",
      is_sample: true,
      ...stamp,
    };
    weeklyById[w.key] = g;
    return [g];
  });

  const resourceIds: Record<string, string> = {};
  const resources: Resource[] = RESOURCES.map((r) => {
    const res: Resource = {
      id: uid(),
      main_goal_id: mainIds[r.goal],
      category: r.category,
      title: r.title,
      url: r.url,
      description: r.description,
      notes: r.notes ?? "",
      is_sample: true,
      ...stamp,
    };
    resourceIds[r.title] = res.id;
    return res;
  });

  const tasks: Task[] = TASKS.flatMap(([offset, goal, weeklyKey, monthlyKey, title, time, priority, resource]) => {
    const main = mainIds[goal];
    if (!main) return [];
    const date = toDateStr(addDays(todayDate, offset));
    const d = parseDateStr(date);
    // Only keep links that make sense for the generated date.
    const w = weeklyKey ? weeklyById[weeklyKey] : undefined;
    const weekly = w && date >= w.week_start_date && date <= w.week_end_date ? w.id : null;
    const monthly =
      monthlyKey && d.getMonth() + 1 === month && d.getFullYear() === year ? monthlyIds[monthlyKey] ?? null : null;
    const done = offset < 0 && !(offset === -1 && goal === "entre" && weeklyKey === "w-disc");
    return [
      {
        id: uid(),
        main_goal_id: main,
        weekly_goal_id: weekly,
        monthly_goal_id: monthly,
        resource_id: resource ? resourceIds[resource] ?? null : null,
        title,
        description: "",
        schedule: "day",
        scheduled_date: date,
        scheduled_time: time,
        priority,
        is_completed: done,
        completed_at: done ? new Date(`${date}T${time ?? "20:00"}:00`).toISOString() : null,
        is_sample: true,
        ...stamp,
      },
    ];
  });

  return { mainGoals, monthlyGoals, weeklyGoals, tasks, resources, label: format(todayDate, "MMMM yyyy") };
}
