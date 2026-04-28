import * as React from "react";

import { cn } from "@/lib/utils";

export function Badge({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full border border-stone-250 bg-stone-100 px-2.5 text-xs font-medium text-stone-700",
        className,
      )}
      {...props}
    />
  );
}
