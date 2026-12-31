import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold tracking-[-0.01em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.985]",
  {
    variants: {
      variant: {
        default:
          "bg-aletra-gradient text-white shadow-sm shadow-teal-950/15 hover:brightness-110 hover:shadow-md hover:shadow-teal-950/20",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-teal-100/90 dark:bg-teal-500/15 dark:text-teal-200 dark:hover:bg-teal-500/25",
        outline:
          "border border-slate-200/80 bg-white text-foreground hover:bg-slate-50 dark:border-white/[0.09] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]",
        ghost:
          "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-white",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm shadow-red-900/10 hover:bg-destructive/90",
      },
      size: {
        default: "min-h-[44px] px-4 py-2.5",
        sm: "min-h-[36px] rounded-lg px-3 text-xs",
        lg: "min-h-[48px] rounded-xl px-6 text-sm sm:text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
