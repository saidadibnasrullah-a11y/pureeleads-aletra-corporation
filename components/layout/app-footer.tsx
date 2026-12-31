import { cn } from "@/lib/utils/cn";

export function AppFooter({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        "border-t border-slate-200 bg-white/80 px-6 py-4 text-center text-xs font-medium tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400",
        className
      )}
    >
      © 2026 Said Adib — Aletra Puri
    </footer>
  );
}
