import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-indigo-600 text-white shadow-md hover:bg-indigo-500 hover:shadow-indigo-500/25",
        destructive:
          "bg-red-600 text-white shadow-sm hover:bg-red-500",
        outline:
          "border border-subtle bg-transparent hover:bg-hover text-foreground hover:border-focus",
        secondary:
          "bg-surface text-foreground hover:bg-hover border border-subtle",
        ghost:
          "hover:bg-hover text-text-sub hover:text-foreground",
        link:
          "text-primary underline-offset-4 hover:underline",
        pro:
          "bg-gradient-to-r from-amber-500/20 to-indigo-500/20 border border-amber-500/40 text-amber-400 hover:border-amber-400 hover:shadow-lg hover:shadow-amber-500/10 font-semibold",
        success:
          "bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25",
      },
      size: {
        default: "h-10 px-4 py-2",
        xs: "h-7 rounded-md px-2.5 text-xs",
        sm: "h-9 rounded-md px-3 text-xs sm:text-sm",
        lg: "h-11 sm:h-12 rounded-xl px-6 sm:px-8 text-sm sm:text-base font-semibold",
        icon: "h-9 w-9 sm:h-10 sm:w-10 rounded-lg p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  return (
    <button
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props}
    />
  );
});
Button.displayName = "Button";

export { Button, buttonVariants };
