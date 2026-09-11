import type { PeerEnv } from "./peerEnv";

/** One fixed view, with live window checks around the asynchronous probe. */
export async function focusVisualjj(env: PeerEnv): Promise<void> {
  const explain = (message: string) => {
    env.log(`focus-visualjj: ${message}`);
    if (env.focused()) env.inform(message);
  };
  const focused = () => {
    if (env.focused()) return true;
    env.log("focus-visualjj refused: window is no longer focused");
    return false;
  };
  if (!focused()) return;
  let available: boolean;
  try {
    available = await env.visualjjAvailable();
  } catch (error) {
    explain(`VisualJJ availability could not be checked. ${String(error)}`);
    return;
  }
  if (!focused()) return;
  if (!available) {
    explain("VisualJJ sidebar is unavailable in this window. Check that VisualJJ is installed and enabled for this profile or workspace.");
    return;
  }
  let panel: unknown;
  try {
    panel = env.visualjjPanelPreference();
  } catch (error) {
    explain(`VisualJJ sidebar preference could not be read. ${String(error)}`);
    return;
  }
  if (typeof panel !== "boolean") {
    explain("VisualJJ sidebar preference has an unexpected value. Check ‘VisualJJ: Show main view in panel’ in this window's effective settings.");
    return;
  }
  if (panel) {
    explain("VisualJJ is set to open in an editor panel. To use its sidebar, turn off ‘VisualJJ: Show main view in panel’ in this window's effective settings.");
    return;
  }
  if (!focused()) return;
  try {
    await env.focusVisualjj();
  } catch (error) {
    explain(`VisualJJ sidebar could not be opened. ${String(error)}`);
  }
}
