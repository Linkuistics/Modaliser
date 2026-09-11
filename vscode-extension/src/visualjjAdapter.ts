import type { PeerEnv } from "./peerEnv";

interface VisualjjApi {
  commands: {
    getCommands(filter: boolean): PromiseLike<string[]>;
    executeCommand(command: string, ...args: unknown[]): PromiseLike<unknown>;
  };
  workspace: {
    getConfiguration(section: string): { get(key: string, fallback: unknown): unknown };
  };
  window: { showInformationMessage(message: string): PromiseLike<string | undefined> };
}

/** The only platform bindings for this fixed view, also usable with an inert API. */
export function visualjjAdapter(api: VisualjjApi, log: (message: string) => void):
  Pick<PeerEnv, "visualjjAvailable" | "visualjjPanelPreference" | "focusVisualjj" | "inform"> {
  return {
    // Workbench registrations span extension hosts; getExtension does not.
    // https://github.com/microsoft/vscode/blob/1.136.0/src/vs/workbench/api/common/extHostCommands.ts#L324-L332
    visualjjAvailable: async () =>
      (await api.commands.getCommands(true)).includes("visualjj.isl.focus"),
    // Unscoped, matching the view's config context (including workspace overrides).
    // https://github.com/microsoft/vscode/blob/1.136.0/src/vs/platform/contextkey/browser/contextKeyService.ts#L150-L174
    visualjjPanelPreference: () =>
      api.workspace.getConfiguration("visualjj").get("showMainViewInPanel", false),
    // The registered handler accepts an options object, not a boolean.
    // https://github.com/microsoft/vscode/blob/1.136.0/src/vs/workbench/services/views/browser/viewsService.ts#L557-L602
    focusVisualjj: () => Promise.resolve(
      api.commands.executeCommand("visualjj.isl.focus", { preserveFocus: false }),
    ),
    inform: (message) => {
      // Do not await dismissal; informational only, with no mutation buttons.
      void api.window.showInformationMessage(message).then(undefined,
        (error: unknown) => log(`could not show information: ${String(error)}`));
    },
  };
}
