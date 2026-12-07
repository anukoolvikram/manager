# DailyLoop

A personal app for breaking big goals into daily tasks:

Main goal → Monthly goals → Weekly goals → Daily tasks

Single user, dark theme, data stored in Neon Postgres, one login set by environment variables.

---

## 1. Run it

### Environment

Put these in `.env` (ignored by git):

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Neon connection string (Neon console → **Connect**; the pooled URL is fine) |
| `AUTH_USERNAME` | Your login username |
| `AUTH_PASSWORD` | Your login password |
| `AUTH_SECRET` | Random string, 16+ characters, signs the login cookie. Make one with `openssl rand -base64 32` |

`.env.example` shows the format.

### Start

```bash
npm install
npm run dev      # open http://localhost:3000
```

Sign in with your username and password. On first load the app creates its one database table and adds some sample goals, so you can see how it works. You can remove the samples later (see [Sample data](#sample-data)).

### Deploy to Vercel

1. Import the project in Vercel. It is detected as Next.js.
2. Under **Settings → Environment Variables**, add the same four variables. Use a new `AUTH_SECRET` for production.
3. Under **Settings → Functions → Region**, choose the region closest to your Neon database (e.g. Neon `us-east-1` → Vercel `iad1`). This affects speed more than any other setting.
4. Deploy.

Changing the username, password or secret signs you out everywhere.

---

## 2. Using the app

### The idea

- **Main goal**: something long-term, e.g. *Upskill for SDE2* or *Start a business*.
- **Monthly goal**: what you want done this month for a main goal.
- **Weekly goal**: what you want done this week. Linking it to a monthly goal is optional.
- **Task**: something you do on a specific day. Every task belongs to one main goal. It can also be linked to a weekly goal, a monthly goal and a resource.

You can only link items under the same main goal. For example, an *Upskill* task can't be linked to an *Entrepreneurship* weekly goal.

### Screens

| Screen | What it's for |
| --- | --- |
| **Home** | Today's greeting and progress, a strip to switch days in the current week, a weekly summary, and the selected day's tasks grouped by goal. |
| **Goals** | Your main goals with progress. Open one for its **Overview**, **Monthly** and **Weekly** tabs, where you add and manage its sub-goals and tasks. |
| **Calendar** | Pick any date to see and add its tasks. |
| **Resources** | Your library of links (courses, sites, books). You can attach a resource to a task. |
| **Settings** | Your name, week start day, date and time formats, whether to show priority, backup and restore, sample data, and sign out. |

### Everyday actions

- **Add something:** use the **+** button (bottom right), or press **N** to add a task.
- **Complete a task:** tick its circle. Tick it again to undo.
- **Move a task:** open its **⋯** menu and choose **Move to today**, **Push to next day** or **Push one week**. To pick a different date or time, choose **Change date or time**.
- **Edit a task:** click its title.
- **Remove a link without deleting the task:** open the task's **⋯** menu and choose **Unlink weekly goal** or **Unlink monthly goal**.
- **Mark a weekly or monthly goal complete:** use the menu on its card. This doesn't complete its tasks.
- **Complete or archive a main goal:** use its menu. Archived goals are hidden from the main list but can be restored.

### What deleting does

| You delete | What happens |
| --- | --- |
| A main goal | Its monthly goals, weekly goals and tasks are deleted too. Its resources are kept. |
| A monthly goal | Its weekly goals and tasks are kept and just unlinked. |
| A weekly goal | Its tasks are kept and just unlinked. |
| A resource | Tasks that used it are kept and unlinked. |

### How progress is calculated

- **A day, week, monthly goal or weekly goal:** completed tasks ÷ all its tasks.
- **A main goal:** completed tasks ÷ all tasks under that goal. A task linked to both a weekly and a monthly goal is still counted once.
- **No tasks yet:** shown as "No tasks yet", never as 100%.

### Sample data

Sample items have a **Sample** tag. In **Settings → Sample data** you can:

- **Remove** all sample items. Your own items are kept. If a sample goal still has your own items under it, it is kept and becomes yours.
- **Reset** to get a fresh set of samples dated around today.

### Backup

In **Settings → Your data**:

- **Export JSON** downloads everything.
- **Import JSON** replaces everything with a backup. The file is checked first, and a bad file changes nothing.
- **Erase** deletes all goals, tasks and resources but keeps your settings.

---

## 3. How it works (short version)

- **Storage:** one table, `items (id, kind, data jsonb)`. Every goal, task and resource is one row, and settings is one row.
- **Loading:** opening the app runs one query that loads everything.
- **Saving:** a change shows on screen immediately. Only the changed rows are then saved, in one SQL statement. If a save fails, you see an error and the app reloads from the database.
- **Rules:** linking and delete rules live in `src/lib/repo.ts`.
- **Login:** the password is checked on the server. A signed, HTTP-only cookie keeps you logged in for 30 days. Every database call checks that cookie. After 8 wrong attempts, logins are paused for 10 minutes.
- **Multiple tabs:** other open tabs refresh themselves after you make a change.

| Part | File |
| --- | --- |
| Database table and queries | `src/server/db.ts` |
| Server actions (with login check) | `src/server/actions.ts` |
| Rules for every change | `src/lib/repo.ts` |
| Converting between rows and app state | `src/lib/items.ts` |
| App state | `src/lib/store.tsx` |
| Login | `src/server/session.ts`, `src/server/auth-actions.ts`, `src/proxy.ts`, `src/app/login/` |
| Screens | `src/app/(app)/` |

Stack: Next.js 16, TypeScript, Tailwind CSS 4, shadcn/ui, Neon serverless driver, zod and date-fns.
