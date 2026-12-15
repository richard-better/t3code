import type {
  EditorId,
  EnvironmentId,
  ProjectScript,
  ResolvedKeybindingsConfig,
} from "@t3tools/contracts";
import type { ComponentProps } from "react";

import { useT3ProjectFileState } from "../../hooks/useT3ProjectFileScripts";
import ProjectScriptsControl, { type ProjectScriptActionResult } from "../ProjectScriptsControl";
import { OpenInPicker } from "./OpenInPicker";

export function ThreadHeaderActions(props: {
  environmentId: EnvironmentId;
  keybindings: ResolvedKeybindingsConfig;
  availableEditors: ReadonlyArray<EditorId>;
  showOpenInPicker: boolean;
  openInShortcutEnabled: boolean;
  gitCwd: string | null;
  scripts: ReadonlyArray<ProjectScript> | undefined;
  preferredScriptId: string | null;
  onRunScript: (script: ProjectScript) => void;
  onAddScript: ComponentProps<typeof ProjectScriptsControl>["onAddScript"];
  onUpdateScript: ComponentProps<typeof ProjectScriptsControl>["onUpdateScript"];
  onDeleteScript: (scriptId: string) => Promise<ProjectScriptActionResult>;
}) {
  const t3File = useT3ProjectFileState(props.environmentId, props.scripts ? props.gitCwd : null);
  if (!props.showOpenInPicker && !props.scripts) return null;
  return (
    <div className="flex shrink-0 items-center gap-1 [-webkit-app-region:no-drag]">
      {props.scripts ? (
        <ProjectScriptsControl
          environmentId={props.environmentId}
          scripts={props.scripts}
          fileScripts={t3File.scripts}
          onActionsMenuOpen={t3File.refresh}
          preferredScriptId={props.preferredScriptId}
          onRunScript={props.onRunScript}
          onAddScript={props.onAddScript}
          onUpdateScript={props.onUpdateScript}
          onDeleteScript={props.onDeleteScript}
        />
      ) : null}
      {props.showOpenInPicker ? (
        <OpenInPicker
          keybindings={props.keybindings}
          environmentId={props.environmentId}
          availableEditors={props.availableEditors}
          openInCwd={props.gitCwd}
          enableShortcut={props.openInShortcutEnabled}
          compact
        />
      ) : null}
    </div>
  );
}
