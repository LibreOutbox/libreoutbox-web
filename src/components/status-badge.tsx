import { Badge } from "@/components/ui/badge";
import { humanizeEnum } from "@/lib/format";
import { cn } from "@/lib/utils";

export type StatusTone = "neutral" | "success" | "warning" | "danger" | "info" | "brand";

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-success/12 text-success dark:bg-success/18",
  warning: "bg-warning/18 text-warning-foreground dark:text-warning",
  danger: "bg-destructive/12 text-destructive dark:bg-destructive/18",
  info: "bg-info/12 text-info dark:bg-info/18",
  brand: "bg-brand/12 text-brand dark:bg-brand/18",
};

const DEFAULT_TONES: Record<string, StatusTone> = {
  ACTIVE: "success",
  SENT: "success",
  DELIVERED: "success",
  COMPLETED: "success",
  PUBLISHED: "success",
  SUBSCRIBED: "success",
  QUEUED: "info",
  SENDING: "info",
  SCHEDULED: "info",
  WAITING: "info",
  DRAFT: "neutral",
  ARCHIVED: "neutral",
  CANCELLED: "neutral",
  EXITED: "neutral",
  PAUSED: "warning",
  SUPPRESSED: "warning",
  EXPIRED: "warning",
  UNSUBSCRIBED: "warning",
  SKIPPED: "warning",
  DEFERRED: "warning",
  DISABLED: "neutral",
  OPENED: "brand",
  CLICKED: "brand",
  FAILED: "danger",
  BOUNCED: "danger",
  COMPLAINED: "danger",
  REVOKED: "danger",
};

export function toneForStatus(status: string): StatusTone {
  return DEFAULT_TONES[status] ?? "neutral";
}

type StatusBadgeProps = { status: string; tone?: StatusTone; label?: string; className?: string };

/** A status label with a coloured dot; the text always carries the meaning (not colour alone). */
export function StatusBadge({ status, tone, label, className }: StatusBadgeProps) {
  const resolvedTone = tone ?? toneForStatus(status);

  return (
    <Badge
      variant="secondary"
      className={cn(
        "gap-1.5 border-transparent font-medium",
        TONE_CLASSES[resolvedTone],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label ?? humanizeEnum(status)}
    </Badge>
  );
}
