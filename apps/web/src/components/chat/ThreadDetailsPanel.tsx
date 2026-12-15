import type { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { EditorId } from "@t3tools/contracts/editor";
import type { ResolvedKeybindingsConfig } from "@t3tools/contracts/keybindings";
import type { ProjectScript } from "@t3tools/contracts/project";

import { scopeProjectRef } from "@t3tools/client-runtime/environment";
import { isScratchProject } from "@t3tools/client-runtime/state/projects";

import type { ComposerThreadTarget, DraftId } from "../../composerDraftStore";
import { useT3ProjectFileState } from "../../hooks/useT3ProjectFileScripts";
import { type EnvMode, type EnvironmentOption } from "../BranchToolbar.logic";
import { BranchToolbar } from "../BranchToolbar";
import GitActionsControl from "../GitActionsControl";
import ProjectScriptsControl, { type ProjectScriptActionResult } from "../ProjectScriptsControl";
import { T, useGT } from "gt-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { ThreadDetailsCard } from "./ThreadDetailsCard";
import { OpenInPicker } from "./OpenInPicker";
import { ThreadDetailsMachineLoad } from "./ThreadDetailsMachineLoad";
import { ThreadAutomationsPanel } from "./ThreadAutomationsPanel";
import { ThreadRelationshipsPanel } from "./ThreadRelationshipsControl";
import { ThreadRepositorySections } from "./ThreadRepositorySections";
import { ThreadServersPanel } from "./ThreadServersPanel";
import {
  ThreadDetailsContext,
  ThreadDetailsUsage,
  type ThreadDetailsUsageInput,
} from "./ThreadDetailsUsage";
import { ThreadDetailsTasks } from "./ThreadDetailsTasks";
import type { TaskListPlan } from "../../session-logic";
import { ThreadDetailsItemsMenuItems } from "./ThreadDetailsItemsMenu";
import {
  resolveThreadDetailsOrder,
  resolveThreadDetailsVisibility,
  THREAD_DETAILS_ITEMS,
  type ThreadDetailsBlockId,
} from "./threadDetailsItems";
import { ThreadDetailsBlocks } from "./ThreadDetailsBlocks";
import { useAtomValue } from "@effect/atom-react";
import * as Atom from "effect/reactivity/Atom";
import { useClientSettings } from "../../hooks/useSettings";
import { useProject } from "../../state/entities";
import { serverEnvironment } from "../../state/server";
import { filesystemEnvironment } from "../../state/filesystem";
import { useEnvironmentQuery } from "../../state/query";
import { ThreadDetailsThreadIssueRows } from "./ThreadDetailsIssueRows";
import { ThreadDetailsThreadPrRows } from "./ThreadDetailsPrRows";
import { shortcutLabelForCommand } from "../../keybindings";
import { cn } from "../../lib/utils";
import { SlidersHorizontalIcon } from "lucide-react";
import { ThreadDetailsControl } from "./ThreadDetailsControl";
import {
  THREAD_DETAILS_PANEL_ICON_CLASS,
  THREAD_DETAILS_PANEL_LABEL_CLASS,
} from "./threadDetailsPanelStyles";
import { Menu, MenuPopup } from "../ui/menu";

interface ThreadDetailsPanelProps extends Pick<
  ComponentProps<typeof ThreadDetailsCard>,
  "anchor" | "handle"
> {
  /** `bar` lays the workspace and version control blocks out as a status bar instead of the card. */
  presentation?: "card" | "bar";
  forceNewWorktree?: boolean;
  environmentId: EnvironmentId;
  threadId: ThreadId;
  projectId: ProjectId;
  worktreePath: string | null;
  isServerThread: boolean;
  draftId?: DraftId;
  composerDraftTarget: ComposerThreadTarget;
  activeProjectName: string | undefined;
  activeProjectScripts: ReadonlyArray<ProjectScript> | undefined;
  preferredScriptId: string | null;
  keybindings: ResolvedKeybindingsConfig;
  availableEditors: ReadonlyArray<EditorId>;
  showOpenInPicker: boolean;
  openInShortcutEnabled: boolean;
  gitCwd: string | null;
  workspaceMutationId: string | null;
  isGitRepo: boolean;
  /** False when no worktree can come from this folder, so it offers no workspace modes. */
  offersWorkspaceModes: boolean;
  envLocked: boolean;
  machineLocked?: boolean;
  availableEnvironments: readonly EnvironmentOption[];
  autoEnvironmentLabel?: string | undefined;
  onAutoEnvironment?: (() => void) | undefined;
  onEnvironmentChange?: (environmentId: EnvironmentId) => void;
  onEnvModeChange: (mode: EnvMode) => void;
  envMode: EnvMode;
  activeThreadBranchOverride?: string | null;
  onActiveThreadBranchOverrideChange?: (branch: string | null) => void;
  startFromOrigin: boolean;
  onStartFromOriginChange: (startFromOrigin: boolean) => void;
  onCheckoutPullRequestRequest?: (reference: string) => void;
  onComposerFocusRequest: () => void;
  onOpenChanges?: () => void;
  onRunProjectScript: (script: ProjectScript) => void;
  onAddProjectScript: ComponentProps<typeof ProjectScriptsControl>["onAddScript"];
  onUpdateProjectScript: ComponentProps<typeof ProjectScriptsControl>["onUpdateScript"];
  onDeleteProjectScript: (scriptId: string) => Promise<ProjectScriptActionResult>;
  usage: ThreadDetailsUsageInput;
  taskList: TaskListPlan | null;
}

const THREAD_STATUS_BAR_BLOCKS: ReadonlySet<ThreadDetailsBlockId> = new Set([
  "environment",
  "workspace",
  "openIn",
  "scripts",
  "branch",
  "git",
]);

// Restyles the card's 32px rows as compact status bar chips.
const THREAD_STATUS_BAR_CLASS = cn(
  "flex h-9 shrink-0 items-center gap-0.5 overflow-x-auto overflow-y-hidden border-t border-border/60 bg-background px-2 [scrollbar-width:none]",
  "[&_[data-thread-panel-run-context]]:w-auto [&_[data-thread-panel-run-context]]:flex-row",
  "[&_[class~='h-8']]:h-7 [&_[class~='min-h-8']]:min-h-7 [&_[class*='text-[13px]']]:text-xs [&_[class~='gap-2.5']]:gap-1.5 [&_[class~='px-2.5']]:px-2 [&_svg[class~='size-4']]:size-3.5 [&_svg[class~='size-4.5']]:size-4",
  "[&_button_[data-slot=select-icon]]:w-6 [&_button_[class~='w-8']]:w-6 [&>div>*]:w-auto [&_button]:text-xs",
  "[&_button_[class~='pointer-events-auto'][class~='truncate']]:hidden",
  // Narrow bars drop the least important labels first; the icons keep their tooltips.
  "@container/status-bar @max-5xl/status-bar:[&_[data-status-bar-block=openIn]_span[class~='not-sr-only']]:sr-only @max-5xl/status-bar:[&_[data-status-bar-block=scripts]_span[class~='not-sr-only']]:sr-only",
  "@max-3xl/status-bar:[&_[data-status-bar-block=git]_span[class~='not-sr-only']]:sr-only @max-2xl/status-bar:[&_[data-status-bar-block=workspace]_[class*='text-box']]:sr-only",
);

export function ThreadDetailsPanel(props: ThreadDetailsPanelProps) {
  const gt = useGT();
  const visible = useClientSettings(resolveThreadDetailsVisibility);
  const order = useClientSettings(resolveThreadDetailsOrder);
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);
  const t3File = useT3ProjectFileState(
    props.environmentId,
    props.activeProjectScripts && visible.scripts ? props.gitCwd : null,
  );
  const activeThreadRef = { environmentId: props.environmentId, threadId: props.threadId };
  const project = useProject(scopeProjectRef(props.environmentId, props.projectId));
  const scratchWorkspaceRoot = useAtomValue(scratchWorkspaceRootAtomFamily(props.environmentId));
  const tracksFolders = (project?.trackedFolders?.length ?? 0) > 0;
  // A worktree thread reaches tracked repositories only through its own task folder.
  const taskFolderQuery = useEnvironmentQuery(
    // Asked whatever the project tracks now: a thread keeps its task folder when that changes.
    props.isServerThread && props.worktreePath !== null
      ? filesystemEnvironment.taskFolder({
          environmentId: props.environmentId,
          input: { worktreePath: props.worktreePath },
        })
      : null,
  );
  const taskFolder = taskFolderQuery.data?.taskFolder ?? null;
  // A task folder's plain project directory can sit inside someone else's repository.
  const folderIsRepo = props.isGitRepo && taskFolder?.projectIsWorktree !== false;
  // A No project thread's folder sits inside the shared scratch root, so it must never get git.
  // Until the config and project load, a No project thread looks like any other folder.
  const offersGit =
    props.gitCwd !== null &&
    scratchWorkspaceRoot !== undefined &&
    project !== null &&
    !isScratchProject(project, scratchWorkspaceRoot);
  // Until its new worktree exists, `gitCwd` is the project's checkout, whose changes it won't get.
  const awaitsNewWorktree =
    props.offersWorkspaceModes &&
    (props.forceNewWorktree || (props.envMode === "worktree" && props.worktreePath === null));
  const showChanges = visible.changes && !awaitsNewWorktree;
  const branchToolbarProps = {
    showGitControls: folderIsRepo,
    environmentId: props.environmentId,
    threadId: props.threadId,
    projectId: props.projectId,
    worktreePath: props.worktreePath,
    isServerThread: props.isServerThread,
    ...(props.draftId ? { draftId: props.draftId } : {}),
    onEnvModeChange: props.onEnvModeChange,
    startFromOrigin: props.startFromOrigin,
    onStartFromOriginChange: props.onStartFromOriginChange,
    envMode: props.envMode,
    ...(props.activeThreadBranchOverride !== undefined
      ? { activeThreadBranchOverride: props.activeThreadBranchOverride }
      : {}),
    ...(props.onActiveThreadBranchOverrideChange
      ? { onActiveThreadBranchOverrideChange: props.onActiveThreadBranchOverrideChange }
      : {}),
    envLocked: props.envLocked,
    machineLocked: props.machineLocked ?? props.envLocked,
    forceNewWorktree: props.forceNewWorktree ?? false,
    onComposerFocusRequest: props.onComposerFocusRequest,
    composerTarget: props.composerDraftTarget,
    ...(props.onCheckoutPullRequestRequest
      ? { onCheckoutPullRequestRequest: props.onCheckoutPullRequestRequest }
      : {}),
  };

  const buildBlocks = (density: "full" | "compact" | "essential") => {
    // Section flags follow the rows that will render, so no empty section steals the divider rule.
    const show = {
      environment: density === "full" && visible.environment,
      workspace: density === "full" && visible.workspace,
      openIn: density !== "essential" && visible.openIn && props.showOpenInPicker,
      scripts: visible.scripts && props.activeProjectScripts !== undefined,
      branch: offersGit && folderIsRepo && visible.branch,
      // Without a branch selector, linked pull requests and issues still need somewhere to show.
      pullRequests: !(offersGit && folderIsRepo) && visible.branch,
      // A plain folder that tracks repositories is not asked to become one itself.
      git:
        offersGit &&
        props.activeProjectName !== undefined &&
        (folderIsRepo || (!tracksFolders && taskFolder === null)) &&
        (visible.gitActions || (visible.changes && folderIsRepo)),
      // Also for a project that tracks nothing: a thread can change a submodule.
      repositories: offersGit && density !== "essential" && visible.repositories,
    };
    const runContextProps = {
      layout: "panel",
      availableEnvironments: props.availableEnvironments,
      ...(props.onEnvironmentChange ? { onEnvironmentChange: props.onEnvironmentChange } : {}),
      autoEnvironmentLabel: props.autoEnvironmentLabel,
      onAutoEnvironment: props.onAutoEnvironment,
      ...branchToolbarProps,
      // Workspace modes follow the composer's rule, not this folder's own status.
      showGitControls: props.offersWorkspaceModes,
    } satisfies ComponentProps<typeof BranchToolbar>;
    const blocks: Record<ThreadDetailsBlockId, ReactNode> = {
      environment: show.environment ? (
        <BranchToolbar
          {...runContextProps}
          panelSection="machine"
          badgeWorkspaceMode={!show.workspace}
        />
      ) : null,
      workspace: show.workspace ? (
        <BranchToolbar
          {...runContextProps}
          panelSection="workspace"
          machineRowHidden={!show.environment}
        />
      ) : null,
      openIn: show.openIn ? (
        <OpenInPicker
          keybindings={props.keybindings}
          environmentId={props.environmentId}
          availableEditors={props.availableEditors}
          openInCwd={props.gitCwd}
          enableShortcut={props.openInShortcutEnabled}
          displayMode="panel"
        />
      ) : null,
      scripts:
        show.scripts && props.activeProjectScripts ? (
          <ProjectScriptsControl
            environmentId={props.environmentId}
            displayMode="panel"
            scripts={props.activeProjectScripts}
            fileScripts={t3File.scripts}
            onActionsMenuOpen={t3File.refresh}
            preferredScriptId={props.preferredScriptId}
            onRunScript={props.onRunProjectScript}
            onAddScript={props.onAddProjectScript}
            onUpdateScript={props.onUpdateProjectScript}
            onDeleteScript={props.onDeleteProjectScript}
          />
        ) : null,
      branch:
        show.branch || show.pullRequests ? (
          <>
            {show.branch ? (
              <BranchToolbar layout="panel" panelSection="branch" {...branchToolbarProps} />
            ) : null}
            {show.pullRequests ? (
              <>
                <ThreadDetailsThreadPrRows
                  threadRef={activeThreadRef}
                  project={project}
                  composerTarget={props.composerDraftTarget}
                />
                <ThreadDetailsThreadIssueRows threadRef={activeThreadRef} />
              </>
            ) : null}
          </>
        ) : null,
      git:
        show.git && props.gitCwd ? (
          <GitActionsControl
            compact={density !== "full"}
            showActions={visible.gitActions}
            showChanges={visible.changes}
            gitCwd={props.gitCwd}
            name={props.activeProjectName ?? ""}
            workspaceMutationId={props.workspaceMutationId}
            activeThreadRef={activeThreadRef}
            {...(props.draftId ? { draftId: props.draftId } : {})}
            {...(props.onOpenChanges ? { onOpenChanges: props.onOpenChanges } : {})}
          />
        ) : null,
      repositories: show.repositories ? (
        <ThreadRepositorySections
          environmentId={props.environmentId}
          threadId={props.threadId}
          projectId={props.projectId}
          isServerThread={props.isServerThread}
          threadCwd={props.gitCwd}
          taskFolder={taskFolder}
          reachesTracked={props.worktreePath === null ? tracksFolders : taskFolder !== null}
          onTaskFolderChange={taskFolderQuery.refresh}
          explainsEmpty={!folderIsRepo}
          showActions={visible.gitActions}
        />
      ) : null,
      servers:
        density === "full" && !props.draftId && visible.servers ? (
          <ThreadServersPanel environmentId={props.environmentId} threadId={props.threadId} />
        ) : null,
      automations:
        density === "full" && !props.draftId && visible.automations ? (
          <ThreadAutomationsPanel environmentId={props.environmentId} threadId={props.threadId} />
        ) : null,
      relationships:
        density === "full" && !props.draftId && (visible.lineage || visible.sideChats) ? (
          <ThreadRelationshipsPanel
            environmentId={props.environmentId}
            threadId={props.threadId}
            showLineage={visible.lineage}
            showSideChats={visible.sideChats}
          />
        ) : null,
      tasks:
        visible.tasks && props.taskList ? (
          <ThreadDetailsTasks plan={props.taskList} compact={density !== "full"} />
        ) : null,
      usage: visible.usage ? (
        <ThreadDetailsUsage {...props.usage} environmentId={props.environmentId} />
      ) : null,
      context:
        visible.context && props.usage.contextWindow ? (
          <ThreadDetailsContext usage={props.usage.contextWindow} />
        ) : null,
      machineLoad: visible.machineLoad ? (
        <ThreadDetailsMachineLoad environmentId={props.environmentId} />
      ) : null,
    };
    return blocks;
  };

  if (props.presentation === "bar") {
    const blocks = buildBlocks("full");
    return (
      <footer
        data-thread-status-bar
        aria-label={gt`Thread status`}
        className={THREAD_STATUS_BAR_CLASS}
      >
        {order
          .filter((id) => THREAD_STATUS_BAR_BLOCKS.has(id) && blocks[id] !== null)
          .map((id) => (
            <div
              key={id}
              data-status-bar-block={id}
              className={cn(
                "flex shrink-0 items-center empty:hidden",
                id === "branch" && "ms-auto",
              )}
            >
              {blocks[id]}
            </div>
          ))}
      </footer>
    );
  }

  return (
    <ThreadDetailsCard
      threadRef={{ environmentId: props.environmentId, threadId: props.threadId }}
      anchor={props.anchor}
      handle={props.handle}
      contentKey={`${order.join()}:${THREAD_DETAILS_ITEMS.filter((item) => visible[item.id])
        .map((item) => item.id)
        .join()}:${showChanges}`}
      onContextMenu={(event) => {
        // Popups the card opens bubble here through React; they, fields, links, and selected text
        // keep their own menus.
        const target = event.target;
        const selection = event.currentTarget.ownerDocument.getSelection();
        if (
          !(target instanceof Element) ||
          !event.currentTarget.contains(target) ||
          target.closest("input, textarea, [contenteditable], a[href]") ||
          (selection &&
            !selection.isCollapsed &&
            (event.currentTarget.contains(selection.anchorNode) ||
              event.currentTarget.contains(selection.focusNode)))
        )
          return;
        event.preventDefault();
        setMenuPosition({ x: event.clientX, y: event.clientY });
      }}
    >
      {(density) => {
        const blocks = buildBlocks(density);
        return (
          <>
            <div className="group/details-items">
              <ThreadDetailsBlocks order={order} blocks={blocks} />

              {/* Shown only when no section above has content, so an emptied card can be refilled.
                  `:not(:empty)` instead of `>*` makes WebKit restyle the page for each added icon. */}
              <div className="p-2 group-has-[[data-thread-details-block]>*]/details-items:hidden">
                <ThreadDetailsControl
                  size="xs"
                  variant="ghost"
                  part="row"
                  panel
                  onClick={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect();
                    setMenuPosition({ x: rect.left, y: rect.bottom });
                  }}
                >
                  <SlidersHorizontalIcon className={THREAD_DETAILS_PANEL_ICON_CLASS} aria-hidden />
                  <span className={cn("ml-0.5", THREAD_DETAILS_PANEL_LABEL_CLASS)}>
                    <T>Choose what to show</T>
                  </span>
                </ThreadDetailsControl>
              </div>
            </div>

            <Menu
              open={menuPosition !== null}
              onOpenChange={(open) => !open && setMenuPosition(null)}
            >
              <MenuPopup
                anchor={
                  menuPosition
                    ? {
                        getBoundingClientRect: () =>
                          new DOMRect(menuPosition.x, menuPosition.y, 0, 0),
                      }
                    : undefined
                }
                align="start"
                side="bottom"
              >
                <ThreadDetailsItemsMenuItems />
              </MenuPopup>
            </Menu>
          </>
        );
      }}
    </ThreadDetailsCard>
  );
}
