"use client";

// Small shared building blocks used across screens.

import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ACCENTS } from "@/lib/accents";
import type { Accent } from "@/lib/types";
import type { Progress } from "@/lib/progress";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export interface Option {
  value: string;
  label: string;
  hint?: string;
}

export const NONE = "__none__";

/** Select built on shadcn/Base UI with a simple value/onChange API. */
export function SimpleSelect({
  id,
  value,
  onChange,
  options,
  placeholder = "Select…",
  disabled,
  className,
  "aria-invalid": invalid,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
}) {
  const items = options.map((o) => ({ value: o.value, label: o.label }));
  return (
    <Select
      items={items}
      value={value || null}
      onValueChange={(v) => onChange((v as string | null) ?? "")}
      disabled={disabled}
    >
      <SelectTrigger id={id} className={cn("h-9 w-full bg-input/30", className)} aria-invalid={invalid}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            <span className="truncate">{o.label}</span>
            {o.hint ? <span className="ml-auto pl-3 text-xs text-muted-foreground">{o.hint}</span> : null}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ProgressBar({
  progress,
  accent = "slate",
  className,
  size = "md",
}: {
  progress: Progress;
  accent?: Accent;
  className?: string;
  size?: "sm" | "md";
}) {
  const pct = progress.pct ?? 0;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={cn("w-full overflow-hidden rounded-full bg-foreground/[0.06]", size === "sm" ? "h-1" : "h-1.5", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-out", ACCENTS[accent].bar)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function ProgressLabel({ progress, className }: { progress: Progress; className?: string }) {
  return (
    <span className={cn("text-xs tabular-nums text-muted-foreground", className)}>
      {progress.pct === null ? "No tasks yet" : `${progress.done}/${progress.total} · ${progress.pct}%`}
    </span>
  );
}

export function AccentDot({ accent, className }: { accent: Accent; className?: string }) {
  return <span className={cn("inline-block size-2 shrink-0 rounded-full", ACCENTS[accent].dot, className)} />;
}

export function SampleTag({ show = true }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span
      title="Sample — manage in Settings"
      className="rounded-md border border-dashed border-foreground/15 px-1.5 py-px text-[10px] font-medium tracking-wide text-muted-foreground uppercase"
    >
      Sample
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? <div className="mb-3 text-muted-foreground [&_svg]:size-6">{icon}</div> : null}
      <p className="text-sm font-medium">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.05)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4)]", className)}
      {...props}
    />
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatusBadge({ status }: { status: "active" | "completed" | "archived" }) {
  const map = {
    active: "bg-foreground/[0.06] text-foreground/80",
    completed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    archived: "bg-zinc-500/10 text-muted-foreground",
  } as const;
  return (
    <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-medium capitalize", map[status])}>{status}</span>
  );
}
