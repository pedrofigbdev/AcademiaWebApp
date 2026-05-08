import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

type ProfileMetricCardProps = {
  icon: LucideIcon;
  value: string;
  label: string;
  className?: string;
};

export function ProfileMetricCard({
  icon: Icon,
  value,
  label,
  className,
}: ProfileMetricCardProps) {
  return (
    <div className={cn("flex min-h-[134px] flex-col items-center justify-center gap-5 rounded-[12px] bg-primary/8 p-5", className)}>
      <div className="flex size-[34px] items-center justify-center rounded-full bg-primary/8 text-primary">
        <Icon className="size-4" strokeWidth={2} />
      </div>
      <div className="flex flex-col items-center gap-1.5 text-center">
        <p className="text-2xl leading-[1.15] font-semibold text-foreground">
          {value}
        </p>
        <p className="text-xs leading-[1.4] text-muted-foreground uppercase">
          {label}
        </p>
      </div>
    </div>
  );
}
