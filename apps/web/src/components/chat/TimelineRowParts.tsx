import { TimelineSystemDivider } from "./TimelineSystemDivider";
import { WorkLogRow } from "./WorkLog";
import { BotIcon, ChevronRightIcon } from "lucide-react";
import { useGT, useMessages } from "gt-react";
import { createContext, type ReactNode } from "react";
import { cn } from "~/lib/utils";
import { textDirection } from "~/textDirection";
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
  genericTitle = false,
  preview,
  sent = false,
  expanded,
  onToggle,
  onOpenLabel,
}: {
  title: string;
  /** A stand-in for a missing thread title, in the UI language; never truncated. */
  genericTitle?: boolean;
  preview: string;
  sent?: boolean;
  expanded: boolean;
  onToggle: () => void;
  /** Opens the thread `title` names, which then is a link beside the toggle instead of part of it. */
  onOpenLabel?: (() => void) | undefined;
}) {
  const gt = useGT();
  if (onOpenLabel) {
    return (
      <div className="py-1">
        <WorkLogRow
          icon={<BotIcon aria-hidden className="block size-4 shrink-0 stroke-2 text-icon-muted" />}
          label={
            <span className="flex min-w-0 items-center gap-1.5">
              <SharedTooltipTrigger
                render={
                  <button
                    type="button"
                    dir={genericTitle ? undefined : textDirection(title)}
                    onClick={onOpenLabel}
                    className={cn(
                      "relative z-1 cursor-pointer rounded-sm underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring",
                      genericTitle ? "shrink-0" : "truncate",
                      !genericTitle && preview && !expanded && "max-w-1/2 shrink-0",
                    )}
                  />
                }
                label={gt`Open thread ${{ title }}`}
              >
                {title}
              </SharedTooltipTrigger>
              {preview && !expanded ? (
                <span aria-hidden className="text-icon-muted">
                  ·
                </span>
              ) : null}
              <button
                type="button"
                aria-expanded={expanded}
                aria-label={expanded || !preview ? preview.normalize("NFC") || title : undefined}
                data-scroll-anchor-ignore
                onClick={onToggle}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left before:absolute before:inset-0 before:rounded-md focus-visible:outline-none focus-visible:before:ring-2 focus-visible:before:ring-inset focus-visible:before:ring-ring/70"
              >
                {preview && !expanded ? (
                  <span dir={textDirection(preview)} className="min-w-0 truncate opacity-70">
                    {preview.normalize("NFC")}
                  </span>
                ) : null}
                <ChevronRightIcon
                  aria-hidden
                  className={cn("size-3.5 shrink-0", expanded && "rotate-90")}
                />
              </button>
            </span>
          }
        />
      </div>
    );
  }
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
