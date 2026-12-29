import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 select-none active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-brand text-white shadow-sm hover:bg-brand-hover hover:shadow-md",
        destructive:
          "bg-destructive text-white shadow-sm hover:opacity-90",
        outline:
          "border border-subtle bg-transparent hover:bg-hover text-foreground hover:border-focus",
        secondary:
          "bg-surface text-foreground hover:bg-hover border border-subtle",
        ghost:
          "hover:bg-hover text-text-sub hover:text-foreground",
        link:
          "text-brand-text underline-offset-4 hover:underline",
        pro:
          "bg-warning-dim border border-warning/35 text-warning-text hover:border-warning/60 font-semibold",
        success:
          "bg-success-dim border border-success/30 text-success-text hover:opacity-90",
      },
      size: {
        default: "min-h-[44px] sm:min-h-[40px] h-11 sm:h-10 px-4 py-2",
        xs: "min-h-[36px] sm:min-h-[32px] h-9 sm:h-8 rounded-sm px-2.5 text-xs",
        sm: "min-h-[40px] sm:min-h-[36px] h-10 sm:h-9 rounded-md px-3 text-xs sm:text-sm",
        lg: "min-h-[48px] h-12 rounded-lg px-6 sm:px-8 text-sm sm:text-base font-semibold",
        icon: "min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] h-11 w-11 sm:h-9 sm:w-9 rounded-md p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const Button = React.forwardRef(({ className, variant, size, type = "button", ...props }, ref) => {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props}
    />
  );
});
Button.displayName = "Button";

export { Button, buttonVariants };
