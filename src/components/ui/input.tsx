import type { ComponentProps } from "react";
import { cn } from "@/shared/frontend/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input data-slot="input" className={cn("h-11 w-full rounded-lg border border-border bg-background px-3 text-base outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 aria-invalid:border-destructive", className)} {...props} />;
}
