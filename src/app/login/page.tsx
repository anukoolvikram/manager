import { Suspense } from "react";
import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · DailyLoop" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo size="lg" className="mb-4" />
          <h1 className="text-xl font-semibold tracking-tight">Sign in to DailyLoop</h1>
          <p className="mt-1 text-sm text-muted-foreground">Small steps, every day.</p>
        </div>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
