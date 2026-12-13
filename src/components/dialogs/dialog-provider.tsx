"use client";

// One place that owns every create/edit dialog, so any screen (Home, Goals,
// Calendar, the quick-add button) can open them with sensible defaults.

import * as React from "react";
import type { MainGoal, MonthlyGoal, Resource, Task, TaskInput, WeeklyGoal } from "@/lib/types";
import { TaskDialog } from "./task-dialog";
import { TaskDetailDialog } from "./task-detail-dialog";
import { MainGoalDialog } from "./main-goal-dialog";
import { MonthlyGoalDialog } from "./monthly-goal-dialog";
import { WeeklyGoalDialog } from "./weekly-goal-dialog";
import { ResourceDialog } from "./resource-dialog";
import { ConfirmDialog, type ConfirmOptions } from "./confirm-dialog";

export interface TaskDialogArgs {
  task?: Task;
  defaults?: Partial<TaskInput>;
}
export interface MonthlyDialogArgs {
  goal?: MonthlyGoal;
  mainGoalId?: string;
}
export interface WeeklyDialogArgs {
  goal?: WeeklyGoal;
  mainGoalId?: string;
  monthlyGoalId?: string;
  date?: string;
}
export interface ResourceDialogArgs {
  resource?: Resource;
  mainGoalId?: string;
}

type DialogState =
  | { kind: "task"; args: TaskDialogArgs }
  | { kind: "task-detail"; task: Task }
  | { kind: "main"; args: { goal?: MainGoal } }
  | { kind: "monthly"; args: MonthlyDialogArgs }
  | { kind: "weekly"; args: WeeklyDialogArgs }
  | { kind: "resource"; args: ResourceDialogArgs }
  | null;

interface DialogApi {
  openTask: (args?: TaskDialogArgs) => void;
  viewTask: (task: Task) => void;
  openMainGoal: (goal?: MainGoal) => void;
  openMonthlyGoal: (args?: MonthlyDialogArgs) => void;
  openWeeklyGoal: (args?: WeeklyDialogArgs) => void;
  openResource: (args?: ResourceDialogArgs) => void;
  confirm: (opts: ConfirmOptions) => void;
}

const DialogContext = React.createContext<DialogApi | null>(null);

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<DialogState>(null);
  const [open, setOpen] = React.useState(false);
  const [nonce, setNonce] = React.useState(0);
  const [confirmState, setConfirmState] = React.useState<ConfirmOptions | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const show = React.useCallback((s: Exclude<DialogState, null>) => {
    setState(s);
    setNonce((n) => n + 1); // remount form so it starts fresh
    setOpen(true);
  }, []);

  const api = React.useMemo<DialogApi>(
    () => ({
      openTask: (args = {}) => show({ kind: "task", args }),
      viewTask: (task) => show({ kind: "task-detail", task }),
      openMainGoal: (goal) => show({ kind: "main", args: { goal } }),
      openMonthlyGoal: (args = {}) => show({ kind: "monthly", args }),
      openWeeklyGoal: (args = {}) => show({ kind: "weekly", args }),
      openResource: (args = {}) => show({ kind: "resource", args }),
      confirm: (opts) => {
        setConfirmState(opts);
        setConfirmOpen(true);
      },
    }),
    [show],
  );

  const close = () => setOpen(false);

  return (
    <DialogContext.Provider value={api}>
      {children}
      {state?.kind === "task" && (
        <TaskDialog key={nonce} open={open} onOpenChange={setOpen} onDone={close} {...state.args} />
      )}
      {state?.kind === "task-detail" && (
        <TaskDetailDialog
          key={nonce}
          open={open}
          onOpenChange={setOpen}
          task={state.task}
          onEdit={() => show({ kind: "task", args: { task: state.task } })}
        />
      )}
      {state?.kind === "main" && (
        <MainGoalDialog key={nonce} open={open} onOpenChange={setOpen} onDone={close} goal={state.args.goal} />
      )}
      {state?.kind === "monthly" && (
        <MonthlyGoalDialog key={nonce} open={open} onOpenChange={setOpen} onDone={close} {...state.args} />
      )}
      {state?.kind === "weekly" && (
        <WeeklyGoalDialog key={nonce} open={open} onOpenChange={setOpen} onDone={close} {...state.args} />
      )}
      {state?.kind === "resource" && (
        <ResourceDialog key={nonce} open={open} onOpenChange={setOpen} onDone={close} {...state.args} />
      )}
      {confirmState && <ConfirmDialog open={confirmOpen} onOpenChange={setConfirmOpen} {...confirmState} />}
    </DialogContext.Provider>
  );
}

export function useDialogs(): DialogApi {
  const ctx = React.useContext(DialogContext);
  if (!ctx) throw new Error("useDialogs must be used inside <DialogProvider>");
  return ctx;
}
