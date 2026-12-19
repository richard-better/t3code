import { BotIcon, ChevronRightIcon } from "lucide-react";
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

export const timelinePillClassName =
  "flex min-w-0 max-w-full items-center justify-center gap-1.5 rounded-full bg-foreground/5 px-3 py-1 text-xs leading-5 text-muted-foreground inset-ring inset-ring-foreground/8 transition-colors enabled:cursor-pointer enabled:hover:bg-foreground/10 enabled:hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring";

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
    <button
      type="button"
      aria-expanded={expanded}
      data-scroll-anchor-ignore
      onClick={onToggle}
      className={cn(timelinePillClassName, "mx-auto my-1")}
    >
      {sent && <span className="shrink-0">{gt({ context: "message status" })`Sent`}</span>}
      <BotIcon aria-hidden className="size-4 shrink-0 text-info-foreground" />
      <span dir="auto" className={cn("truncate", preview && !expanded && "max-w-1/2 shrink-0")}>
        {title}
      </span>
      {preview && !expanded ? (
        <>
          <span aria-hidden className="text-icon-muted">
            ·
          </span>
          <span dir="auto" className="min-w-0 truncate">
            {preview.normalize("NFC")}
          </span>
        </>
      ) : null}
      <ChevronRightIcon aria-hidden className={cn("size-3.5 shrink-0", expanded && "rotate-90")} />
    </button>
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
