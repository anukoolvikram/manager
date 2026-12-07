"use client";

import * as React from "react";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface BaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}

/** Dialog + form shell with a guarded submit (no duplicate submissions). */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  onSubmit,
  children,
  extraFooter,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  submitLabel: string;
  /** Return true when saved (dialog closes). */
  onSubmit: () => Promise<boolean>;
  children: React.ReactNode;
  extraFooter?: React.ReactNode;
}) {
  const [busy, setBusy] = React.useState(false);
  const busyRef = React.useRef(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await onSubmit();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto border border-border bg-popover p-0 sm:max-w-lg">
        <form onSubmit={submit} noValidate>
          <DialogHeader className="px-5 pt-5 pb-4">
            <DialogTitle className="text-base">{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : null}
          </DialogHeader>
          <div className="grid gap-4 px-5 pb-5">{children}</div>
          <DialogFooter className="m-0 items-center border-border bg-foreground/[0.02] px-5 py-3 sm:justify-between">
            <div className="hidden sm:block">{extraFooter}</div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy && <Spinner />}
                {submitLabel}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
