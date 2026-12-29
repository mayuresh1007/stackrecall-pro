import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors border",
  {
    variants: {
      variant: {
        default:
          "bg-brand-dim text-brand-text border-brand/25",
        secondary:
          "bg-surface text-text-sub border-subtle",
        destructive:
          "bg-destructive-dim text-destructive-text border-destructive/25",
        outline:
          "bg-transparent text-text-sub border-subtle",
        success:
          "bg-success-dim text-success-text border-success/25",
        warning:
          "bg-warning-dim text-warning-text border-warning/30",
        neural:
          "bg-neural-dim text-neural-text border-neural/25",
        pro:
          "bg-warning-dim text-warning-text border-warning/40 font-bold",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({ className, variant, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
