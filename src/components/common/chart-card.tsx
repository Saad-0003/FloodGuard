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
    <Card className={cn("flex h-full min-w-0 flex-col", className)}>
      <div className="fg-panel-head">
        <div className="min-w-0">
          <p className="fg-label truncate">{title}</p>
          {description && <p className="mt-1 truncate text-[10px] text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      <div className={cn("min-h-0 flex-1 px-2 pb-2 pt-3", bodyClassName)}>{children}</div>
    </Card>
  );
}
