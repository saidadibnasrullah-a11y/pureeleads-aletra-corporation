import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-[96px] w-full rounded-xl border border-slate-200/90 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-teal-500 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/12 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-65 dark:border-white/[0.08] dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-white/[0.14] dark:focus-visible:border-teal-400/70 dark:focus-visible:bg-slate-950/90 dark:focus-visible:ring-teal-400/15 dark:disabled:bg-slate-900/50",
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";
