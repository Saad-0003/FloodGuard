import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ChartCardProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export function ChartCard({ title, description, action, className, bodyClassName, children }: ChartCardProps) {
  return (
    <Card className={cn("flex h-full min-w-0 flex-col overflow-hidden", className)}>
      <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-4 max-md:px-3 max-md:pb-1 max-md:pt-2.5">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold tracking-tight text-foreground max-md:text-[13px]">{title}</p>
          {description && <p className="mt-0.5 truncate text-[11px] text-muted-foreground max-md:whitespace-normal max-md:leading-snug max-md:line-clamp-1">{description}</p>}
        </div>
        {action}
      </div>
      <div className={cn("min-h-0 flex-1 px-2 pb-3 pt-1 max-md:px-1 max-md:pb-2 max-md:pt-0", bodyClassName)}>{children}</div>
    </Card>
  );
}
