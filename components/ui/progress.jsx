import * as React from "react";
import { cn } from "../../lib/utils";

const Progress = React.forwardRef(
  ({ className, value = 0, max = 100, indicatorClassName, indicatorColor, style, ...props }, ref) => {
    const safeMax = max > 0 ? max : 100;
    const clamped = Math.min(safeMax, Math.max(0, Number(value) || 0));
    const percentage = (clamped / safeMax) * 100;
    const resolvedColor = indicatorColor || style?.['--progress-background'] || undefined;

    return (
      <div
        ref={ref}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={Math.round(clamped)}
        className={cn(
          "relative h-2 w-full overflow-hidden rounded-full bg-hover",
          className
        )}
        style={style}
        {...props}
      >
        <div
          className={cn(
            "h-full w-full flex-1 bg-brand transition-all duration-300 ease-out rounded-full",
            indicatorClassName
          )}
          style={{
            transform: `translateX(-${100 - percentage}%)`,
            backgroundColor: resolvedColor,
          }}
        />
      </div>
    );
  }
);
Progress.displayName = "Progress";

export { Progress };
