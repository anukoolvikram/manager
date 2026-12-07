"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Spinner } from "@/components/spinner";
import { login, type LoginState } from "@/server/auth-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const from = useSearchParams().get("from") ?? "/";
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { error: null });

  return (
    <form action={action} className="grid gap-4 rounded-2xl border border-border bg-card p-6">
      <input type="hidden" name="from" value={from} />
      <div className="grid gap-1.5">
        <Label htmlFor="username" className="text-xs text-muted-foreground">
          Username
        </Label>
        <Input id="username" name="username" autoComplete="username" autoFocus required className="h-10" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="password" className="text-xs text-muted-foreground">
          Password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="h-10"
        />
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="h-10" disabled={pending}>
        {pending && <Spinner />}
        Sign in
      </Button>
    </form>
  );
}
