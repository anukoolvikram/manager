import { cn } from "@/lib/utils";

/** DailyLoop mark: a looping arrow around a check. Uses currentColor. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 4a8 8 0 1 1-6.93 4" />
      <path d="M2.35 9.27 5.07 8l.26 2.99" />
      <path d="m8.6 12.3 2.3 2.3 4.6-4.6" />
    </svg>
  );
}

/** The mark on its indigo tile. */
export function Logo({ size = "sm", className }: { size?: "sm" | "lg"; className?: string }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center bg-indigo-500 text-white",
        size === "lg" ? "size-11 rounded-xl" : "size-7 rounded-lg",
        className,
      )}
    >
      <LogoMark className={size === "lg" ? "size-7" : "size-[19px]"} />
    </span>
  );
}
