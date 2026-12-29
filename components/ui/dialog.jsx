'use client';

import * as React from "react";
import { cn } from "../../lib/utils";

const Dialog = ({ open, onOpenChange, children, ariaLabel }) => {
  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-black/65 backdrop-blur-sm transition-opacity"
        onClick={() => onOpenChange?.(false)}
      />
      {/* Native bottom-sheet on mobile, centered modal on tablet/desktop */}
      <div className="relative z-10 w-full sm:max-w-lg md:max-w-xl max-h-[92dvh] sm:max-h-[88dvh] flex flex-col rounded-t-sheet sm:rounded-xl border border-subtle bg-elevated shadow-modal overflow-hidden animate-sheet-up sm:animate-fade-in pb-safe">
        <div
          aria-hidden="true"
          className="sm:hidden flex justify-center pt-2.5 pb-1 flex-shrink-0"
        >
          <span className="w-10 h-1 rounded-full bg-focus" />
        </div>
        {children}
      </div>
    </div>
  );
};

const DialogHeader = ({ className, ...props }) => (
  <div
    className={cn(
      "flex items-center justify-between gap-3 border-b border-subtle px-5 py-3.5 sm:px-6 sm:py-4 bg-elevated flex-shrink-0",
      className
    )}
    {...props}
  />
);

const DialogTitle = ({ className, ...props }) => (
  <h2
    className={cn(
      "text-base sm:text-lg font-bold tracking-tight text-foreground flex items-center gap-2 min-w-0",
      className
    )}
    {...props}
  />
);

const DialogContent = ({ className, ...props }) => (
  <div
    className={cn("px-5 py-4 sm:p-6 overflow-y-auto flex-1 space-y-4", className)}
    {...props}
  />
);

const DialogFooter = ({ className, ...props }) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-subtle px-5 py-3.5 sm:px-6 sm:py-4 bg-surface/60 flex-shrink-0",
      className
    )}
    {...props}
  />
);

export { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter };
