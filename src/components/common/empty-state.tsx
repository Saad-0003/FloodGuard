import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center max-md:px-4 max-md:py-4", className)}>
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-3 text-muted-foreground max-md:hidden">
        <Icon className="h-5 w-5 max-md:h-4 max-md:w-4" />
      </div>
      <h3 className="text-[13px] font-semibold text-foreground max-md:text-[14px]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground max-md:mt-1 max-md:leading-snug">{description}</p>
      {action && <div className="mt-5 w-full sm:w-auto max-md:mt-3 [&_button]:max-md:w-full">{action}</div>}
    </div>
  );
}
