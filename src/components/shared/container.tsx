import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { FRAGIX_CONTENT_WIDTH } from "./directory-shell";

export function Container({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn(FRAGIX_CONTENT_WIDTH, className)}>{children}</div>;
}
