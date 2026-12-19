import { TimelineSystemDivider } from "./TimelineSystemDivider";
import { BotIcon } from "lucide-react";
import { useGT, useMessages } from "gt-react";
import { type ReactNode } from "react";
import { cn } from "~/lib/utils";
import { type TimestampFormat } from "@t3tools/contracts/settings";
import { formatChatTimestampTooltip, formatDayAwareTimestamp } from "../../timestampFormat";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

export const MESSAGE_HEADING_LEVEL = 3;

/** How headings name the thread owner's messages. Unset, the reader is the owner: "You". */
export const OwnerMessageAuthorContext = createContext<string | undefined>(undefined);

export function MessageAuthorHeading({ children }: { children: string }) {
  return <h3 className="sr-only select-none">{children}</h3>;
}

export function ThreadMessageHeader({
  title,
  preview,
  sent = false,
  expanded,
  onToggle,
}: {
  title: string;
  preview: string;
  sent?: boolean;
  expanded: boolean;
  onToggle: () => void;
}) {
  const gt = useGT();
  return (
    <TimelineSystemDivider
      icon={BotIcon}
      disclosure={{ expanded, onToggle }}
      label={
        <span className="flex min-w-0 items-center gap-1.5">
          {sent && <span className="shrink-0">{gt({ context: "message status" })`Sent`}</span>}
          <span dir="auto" className={cn("truncate", preview && !expanded && "max-w-1/2 shrink-0")}>
            {title}
          </span>
          {preview && !expanded ? (
            <>
              <span aria-hidden className="text-icon-muted">
                ·
              </span>
              <span dir="auto" className="min-w-0 truncate opacity-70">
                {preview.normalize("NFC")}
              </span>
            </>
          ) : null}
        </span>
      }
    />
  );
}

export function TimelineRowTimestamp({
  createdAt,
  timestampFormat,
  className,
  alwaysVisible = false,
}: {
  createdAt: string;
  timestampFormat: TimestampFormat;
  className?: string;
  alwaysVisible?: boolean;
}) {
  const m = useMessages();
  return (
    <SharedTooltipTrigger
      holdPositionOnExit={!alwaysVisible}
      render={
        <span
          className={cn(
            "pointer-events-none absolute me-1 shrink-0 whitespace-nowrap rounded-md text-muted-foreground text-xs tabular-nums opacity-0 group-hover/timeline-row:pointer-events-auto group-hover/timeline-row:static group-hover/timeline-row:opacity-100 group-focus-within/timeline-row:pointer-events-auto group-focus-within/timeline-row:static group-focus-within/timeline-row:opacity-100",
            alwaysVisible && "pointer-events-auto static opacity-100",
            className,
          )}
        />
      }
      label={formatChatTimestampTooltip(createdAt, timestampFormat, m)}
    >
      {formatDayAwareTimestamp(createdAt, timestampFormat, undefined, undefined, m)}
    </SharedTooltipTrigger>
  );
}

export function ActivityShimmerOverlay({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className="live-activity-focus pointer-events-none absolute inset-y-0 select-none"
    >
      <span className="live-activity-focus-counter block">
        <span className={cn("live-activity-focus-aligned block text-foreground", className)}>
          {children}
        </span>
      </span>
    </span>
  );
}
