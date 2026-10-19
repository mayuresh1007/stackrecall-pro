import * as React from "react";
import { cn } from "../../lib/utils";

const Dialog = ({ open, onOpenChange, children }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fade-in">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={() => onOpenChange?.(false)}
      />
      <div className="relative z-10 w-full max-w-lg md:max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-subtle bg-elevated shadow-2xl overflow-hidden">
        {children}
      </div>
    </div>
  );
};

const DialogHeader = ({ className, ...props }) => (
  <div
    className={cn(
      "flex items-center justify-between border-b border-subtle p-4 sm:p-6 bg-elevated/80 backdrop-blur-md",
      className
    )}
    {...props}
  />
);

const DialogTitle = ({ className, ...props }) => (
  <h2
    className={cn(
      "text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2",
      className
    )}
    {...props}
  />
);

const DialogContent = ({ className, ...props }) => (
  <div
    className={cn("p-4 sm:p-6 overflow-y-auto flex-1 space-y-4", className)}
    {...props}
  />
);

const DialogFooter = ({ className, ...props }) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-subtle p-4 sm:p-6 bg-surface/50",
      className
    )}
    {...props}
  />
);

export { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter };
