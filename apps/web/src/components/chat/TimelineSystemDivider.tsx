import type { ReactNode } from "react";
import { ChevronRightIcon, type LucideIcon } from "lucide-react";

import { cn } from "~/lib/utils";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";
import { WorkLogButton, WorkLogRow } from "./WorkLog";

export function TimelineSystemDivider(props: {
  readonly label: ReactNode;
  readonly disclosure?: {
    readonly expanded: boolean;
    readonly loading?: boolean | undefined;
    readonly onToggle: () => void;
  };
  readonly detail?: ReactNode | null;
  readonly centerDetail?: boolean;
  readonly tone?: "neutral" | "danger";
  readonly icon?: LucideIcon;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}) {
  const Icon = props.icon;
  const danger = props.tone === "danger";
  // The slot stays without an icon so the text lines up with the work rows.
  const icon = (
    <span
      className={cn(
        "flex size-4 items-center justify-center",
        danger ? "text-destructive" : "text-icon-muted",
      )}
    >
      {Icon ? <Icon aria-hidden className="block size-4 shrink-0 stroke-2" /> : null}
    </span>
  );
  const inlineDetail = props.detail != null && typeof props.detail !== "string";
  const label = (
    <span
      className={cn(
        "flex min-w-0 flex-wrap gap-1.5",
        props.centerDetail ? "items-center" : "items-baseline",
        danger && "text-destructive",
        (props.onAction || props.disclosure) &&
          !danger &&
          "group-hover/timeline-row:text-foreground",
      )}
    >
      <span className="max-w-full shrink-0">{props.label}</span>
      {props.detail ? (
        <span
          className={cn(
            "min-w-0 opacity-70",
            inlineDetail ? "inline-flex items-center" : "truncate",
          )}
        >
          {props.detail}
        </span>
      ) : null}
    </span>
  );

  return (
    <div className="py-1">
      {props.disclosure ? (
        <WorkLogButton
          aria-expanded={props.disclosure.expanded}
          aria-busy={props.disclosure.loading}
          data-scroll-anchor-ignore
          onClick={props.disclosure.onToggle}
          icon={icon}
          label={
            <span className="flex min-w-0 items-center gap-1">
              {label}
              <ChevronRightIcon
                aria-hidden
                className={cn("size-3.5 shrink-0", props.disclosure.expanded && "rotate-90")}
              />
            </span>
          }
          wrapLabel
        />
      ) : props.onAction ? (
        <SharedTooltipTrigger
          render={
            <WorkLogButton
              aria-label={props.actionLabel}
              onClick={props.onAction}
              icon={icon}
              label={label}
              wrapLabel
            />
          }
          label={props.actionLabel}
        />
      ) : (
        <WorkLogRow icon={icon} label={label} wrapLabel />
      )}
    </div>
  );
}
