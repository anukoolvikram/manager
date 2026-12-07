"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

/** Circular loading spinner. Inherits text color; size via className (default size-4). */
export function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn("size-4 shrink-0 animate-spin", className)}>
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2.5" opacity="0.2" />
      <path d="M21.5 12A9.5 9.5 0 0 0 12 2.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** Centered spinner for a whole page or section that is loading. */
export function PageSpinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[50dvh] flex-col items-center justify-center gap-3">
      <Spinner className="size-8 text-primary" />
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}

/** Inside a <form>: shows a spinner instead of `children` (an icon) while the form submits. */
export function FormPendingIcon({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return pending ? <Spinner className={className} /> : <>{children}</>;
}
