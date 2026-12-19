import { groupIconFallbacks } from "@t3tools/client-runtime/state/project-grouping";
import { useGT } from "gt-react";
import { FolderXIcon, LayersIcon, PlusIcon } from "lucide-react";
import type { ReactNode } from "react";

import { ProjectFavicon } from "../ProjectFavicon";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import type { SidebarProjectSnapshot } from "../../sidebarProjectGrouping";
import { SidebarUtilityMenu } from "./SidebarChrome";

function RailItem({
  label,
  selected,
  onClick,
  children,
}: {
  label: string;
  selected?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <div className="relative flex w-full shrink-0 justify-center">
      {selected && (
        <span className="absolute start-0 top-2 bottom-2 w-1 rounded-e-full bg-sidebar-foreground" />
      )}
      <SharedTooltipTrigger
        label={label}
        side="right"
        render={
          <Button
            size="icon-xl"
            variant={selected ? "outline" : "ghost-muted"}
            aria-label={label}
            aria-pressed={selected}
            onClick={onClick}
          />
        }
      >
        {children}
      </SharedTooltipTrigger>
    </div>
  );
}

export function SidebarProjectRail({
  scratchGroup,
  scopeGroups,
  projectScopeKeys,
  onSetProjectScopeKeys,
  onOpenAddProject,
}: {
  scratchGroup: SidebarProjectSnapshot | undefined;
  scopeGroups: readonly SidebarProjectSnapshot[];
  projectScopeKeys: readonly string[];
  onSetProjectScopeKeys: (keys: readonly string[]) => void;
  onOpenAddProject: () => void;
}) {
  const gt = useGT();
  return (
    <nav
      aria-label={gt`Projects`}
      className="flex w-14 shrink-0 flex-col items-center gap-2 border-e border-sidebar-border pb-2"
    >
      <RailItem
        label={gt`All projects`}
        selected={projectScopeKeys.length === 0}
        onClick={() => onSetProjectScopeKeys([])}
      >
        <LayersIcon className="size-5" />
      </RailItem>
      {scratchGroup && (
        <RailItem
          label={scratchGroup.displayName}
          selected={projectScopeKeys.includes(scratchGroup.projectKey)}
          onClick={() => onSetProjectScopeKeys([scratchGroup.projectKey])}
        >
          <FolderXIcon className="size-5" />
        </RailItem>
      )}
      <div className="h-px w-7 shrink-0 bg-sidebar-border" />
      <div className="flex min-h-0 w-full flex-col gap-1 overflow-y-auto overscroll-contain py-1 [scrollbar-width:none]">
        {scopeGroups.map((group) => (
          <RailItem
            key={group.projectKey}
            label={group.displayName}
            selected={projectScopeKeys.includes(group.projectKey)}
            onClick={() => onSetProjectScopeKeys([group.projectKey])}
          >
            <ProjectFavicon
              defer
              project={group}
              fallbackProjects={groupIconFallbacks(group.memberProjects, group)}
              className="size-7 rounded-lg"
            />
          </RailItem>
        ))}
      </div>
      <RailItem label={gt`Add project`} onClick={onOpenAddProject}>
        <PlusIcon className="size-5" />
      </RailItem>
      <SidebarUtilityMenu />
    </nav>
  );
}
