import { cn } from "@/lib/utils/cn";

export function AppFooter({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        "px-6 py-4 text-center text-xs font-medium tracking-wide text-slate-500 dark:text-slate-500",
        className
      )}
    >
      © 2026 Said Adib — Aletra Puri
    </footer>
  );
}
