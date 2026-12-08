"use client";

import * as React from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  Flag,
  House,
  LogOut,
  Plus,
  RefreshCw,
  Settings,
  Target,
  TriangleAlert,
} from "lucide-react";
import { StoreProvider, useSaving, useStore, useToday } from "@/lib/store";
import { FormPendingIcon, PageSpinner, Spinner } from "@/components/spinner";
import { logout } from "@/server/auth-actions";
import { DialogProvider, useDialogs } from "@/components/dialogs/dialog-provider";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AccentDot } from "@/components/kit";
import { Logo } from "@/components/logo";
import { orderedMainGoals } from "@/lib/selectors";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home", icon: House },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

// Shared UI state: the date selected on Home / Calendar (so quick-add uses it).
interface UiState {
  selectedDate: string;
  setSelectedDate: (d: string) => void;
}
const UiContext = React.createContext<UiState | null>(null);
export function useUi(): UiState {
  const ctx = React.useContext(UiContext);
  if (!ctx) throw new Error("useUi must be used inside <AppShell>");
  return ctx;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <UiProvider>
        <DialogProvider>
          <React.Suspense
            fallback={
              <div className="mx-auto w-full max-w-4xl px-4 pt-10 sm:px-6">
                <LoadingState />
              </div>
            }
          >
            <Frame>{children}</Frame>
          </React.Suspense>
          <Toaster position="bottom-center" />
        </DialogProvider>
      </UiProvider>
    </StoreProvider>
  );
}

function UiProvider({ children }: { children: React.ReactNode }) {
  const today = useToday();
  // null = "follow today" until the user picks a date.
  const [picked, setPicked] = React.useState<string | null>(null);
  const selectedDate = picked ?? today;
  const value = React.useMemo(() => ({ selectedDate, setSelectedDate: setPicked }), [selectedDate]);
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function Frame({ children }: { children: React.ReactNode }) {
  const { status } = useStore();
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh">
      <Sidebar pathname={pathname} />
      <main className="min-w-0 flex-1 pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto w-full max-w-4xl px-4 pt-6 sm:px-6 md:pt-10">
          {children}
        </div>
      </main>
      {status === "ready" && <QuickAdd pathname={pathname} />}
      <SavingIndicator />
      <BottomNav pathname={pathname} />
    </div>
  );
}

/** Pages wrap their content in this: shows loading / error until local data is ready. */
export function ReadyGate({ children }: { children: React.ReactNode }) {
  const { status, error, reload } = useStore();
  if (status === "loading") return <LoadingState />;
  if (status === "error")
    return (
      <div className="mx-auto mt-24 max-w-md rounded-2xl border border-border bg-card p-6 text-center">
        <TriangleAlert className="mx-auto mb-3 size-6 text-amber-500" />
        <p className="font-medium">Couldn&apos;t load your data</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error}. Check your database connection.
        </p>
        <Button className="mt-4" variant="outline" onClick={() => reload()}>
          <RefreshCw /> Try again
        </Button>
      </div>
    );
  return <>{children}</>;
}

function LoadingState() {
  return <PageSpinner label="Loading your data…" />;
}

/** Nav icon that turns into a spinner while its page is opening. */
function NavIcon({ icon: Icon, className }: { icon: React.ComponentType<{ className?: string }>; className?: string }) {
  const { pending } = useLinkStatus();
  return pending ? <Spinner className={className} /> : <Icon className={className} />;
}

/** Small "Saving…" pill, shown only when a save takes longer than a moment. */
function SavingIndicator() {
  const saving = useSaving();
  if (!saving) return null;
  return (
    <div
      role="status"
      className="saving-pill fixed top-[calc(env(safe-area-inset-top)+0.75rem)] left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-popover px-3 py-1.5 text-xs text-muted-foreground shadow-lg md:right-6 md:left-auto md:translate-x-0"
    >
      <Spinner className="size-3.5 text-primary" /> Saving…
    </div>
  );
}

function Sidebar({ pathname }: { pathname: string }) {
  const { mainGoals, status } = useStore();
  const active = orderedMainGoals(mainGoals).filter((g) => g.status === "active");
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-3 text-sidebar-foreground py-5 md:flex">
      <Link href="/" className="mb-6 flex items-center gap-2 px-2">
        <Logo className="blue:bg-white blue:text-[#2f5fc4]" />
        <span className="text-[15px] font-semibold tracking-tight">DailyLoop</span>
      </Link>
      <nav className="grid gap-0.5">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-sidebar-foreground/65 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground",
              isActive(pathname, href) && "bg-sidebar-accent text-sidebar-foreground",
            )}
          >
            <NavIcon icon={Icon} className="size-4" />
            {label}
          </Link>
        ))}
        <Link
          href="/resources"
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-sidebar-foreground/65 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground",
            isActive(pathname, "/resources") && "bg-sidebar-accent text-sidebar-foreground",
          )}
        >
          <NavIcon icon={BookOpen} className="size-4" />
          Resources
        </Link>
      </nav>
      {status === "ready" && active.length > 0 && (
        <div className="mt-8">
          <p className="mb-1.5 px-2.5 text-[11px] font-medium tracking-wide text-sidebar-foreground/50 uppercase">
            Goals
          </p>
          <div className="grid gap-0.5">
            {active.map((g) => (
              <Link
                key={g.id}
                href={`/goals/${g.id}`}
                className={cn(
                  "flex items-center gap-2.5 truncate rounded-lg px-2.5 py-1.5 text-sm text-sidebar-foreground/65 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground",
                  pathname === `/goals/${g.id}` && "bg-sidebar-accent text-sidebar-foreground",
                )}
              >
                <AccentDot accent={g.accent} />
                <span className="truncate">{g.title}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
      <div className="mt-auto grid gap-2">
        <p className="px-2.5 text-[11px] text-sidebar-foreground/50">
          Press <kbd className="rounded border border-sidebar-foreground/30 px-1 font-sans">N</kbd> to add a task
        </p>
        <form action={logout}>
          <button
            type="submit"
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-sidebar-foreground/65 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
          >
            <FormPendingIcon className="size-4">
              <LogOut className="size-4" />
            </FormPendingIcon>{" "}
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}

function BottomNav({ pathname }: { pathname: string }) {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-sidebar-border bg-sidebar/95 backdrop-blur md:hidden">
      <div className="mx-auto grid max-w-md grid-cols-5">
        {[...NAV.slice(0, 3), { href: "/resources", label: "Library", icon: BookOpen }, NAV[3]].map(
          ({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-1 py-2.5 text-[11px] text-sidebar-foreground/65",
                isActive(pathname, href) && "text-sidebar-foreground",
              )}
            >
              <NavIcon icon={Icon} className="size-5" />
              {label}
            </Link>
          ),
        )}
      </div>
    </nav>
  );
}

function QuickAdd({ pathname }: { pathname: string }) {
  const dialogs = useDialogs();
  const { selectedDate } = useUi();
  const { mainGoals } = useStore();
  const goalMatch = pathname.match(/^\/goals\/([^/]+)/);
  const goalId = goalMatch && mainGoals.some((g) => g.id === goalMatch[1]) ? goalMatch[1] : undefined;
  const dateForTask = pathname === "/" || pathname === "/calendar" ? selectedDate : undefined;

  const newTask = React.useCallback(
    () => dialogs.openTask({ defaults: { main_goal_id: goalId, scheduled_date: dateForTask } }),
    [dialogs, goalId, dateForTask],
  );

  // "N" opens a new task from anywhere (unless typing).
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "n" && e.key !== "N") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (document.querySelector("[role=dialog],[role=alertdialog],[role=menu],[role=listbox]")) return;
      e.preventDefault();
      newTask();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newTask]);

  return (
    <div className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 md:right-8 md:bottom-8">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              aria-label="Quick add"
              className="grid size-12 place-items-center rounded-full bg-foreground text-background shadow-lg shadow-black/15 dark:shadow-black/50 transition hover:scale-105 active:scale-95 data-[popup-open]:rotate-45"
            />
          }
        >
          <Plus className="size-5" strokeWidth={2.5} />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" sideOffset={10} className="w-52">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Create</DropdownMenuLabel>
            <DropdownMenuItem onClick={newTask}>
              <CheckSquare /> Task
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => dialogs.openWeeklyGoal({ mainGoalId: goalId, date: dateForTask })}>
              <CalendarRange /> Weekly goal
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => dialogs.openMonthlyGoal({ mainGoalId: goalId })}>
              <CalendarDays /> Monthly goal
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => dialogs.openMainGoal()}>
            <Flag /> Main goal
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
