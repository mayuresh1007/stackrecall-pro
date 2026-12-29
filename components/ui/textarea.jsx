import * as React from "react";
import { cn } from "../../lib/utils";

const Textarea = React.forwardRef(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        // 16px on mobile avoids iOS Safari auto-zoom on focus
        "flex min-h-[104px] w-full rounded-md border border-subtle bg-surface px-3.5 py-2.5 text-base sm:text-sm text-foreground shadow-sm placeholder:text-text-mut focus-visible:outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-50 transition-all leading-relaxed",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
