// Diagnostic module injected into the actual companion only in the owned guest.
// Public VS Code API only. It neither reads provider documents nor changes focus.
const fs = require('node:fs');
const path = require('node:path');

exports.install = (vscode, context, peer) => {
  const basename = path.basename(peer);
  const output = `/tmp/k49-marker-${basename}.json`;
  let serial = 0;
  let marker;
  let shown = false;
  const snapshot = (reason) => fs.writeFileSync(output, JSON.stringify({
    time: Date.now(), reason, peer, itemId: marker.id,
    nativeId: `${context.extension.id}.${marker.id}`, shown, serial,
    focused: vscode.window.state.focused, version: vscode.version,
    workspace: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? null,
    groups: vscode.window.tabGroups.all.map(group => ({
      column: group.viewColumn, active: group.isActive,
      tabs: group.tabs.map((tab, index) => ({
        index, name: tab.label, active: tab.isActive,
        viewType: tab.input?.viewType ?? null,
      })),
    })),
  }, null, 2));
  const create = () => {
    marker = vscode.window.createStatusBarItem(
      `rendezvous-${basename}-${++serial}`, vscode.StatusBarAlignment.Left, 1000);
    marker.name = 'Modaliser focus diagnostic';
    marker.text = '$(eye)';
    marker.tooltip = 'Modaliser focus diagnostic';
    marker.accessibilityInformation = { label: 'Modaliser focus diagnostic' };
    marker.show();
    shown = true;
    snapshot('created');
  };
  create();
  for (const [name, action] of Object.entries({
    hide: () => { marker.hide(); shown = false; snapshot('hidden'); },
    show: () => { marker.show(); shown = true; snapshot('shown'); },
    renew: () => { marker.dispose(); create(); },
  })) context.subscriptions.push(vscode.commands.registerCommand(`fixture.k49.${name}`, action));
  context.subscriptions.push(vscode.window.onDidChangeWindowState(() => snapshot('window')));
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabGroups(() => snapshot('groups')));
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabs(() => snapshot('tabs')));
  context.subscriptions.push({ dispose: () => marker.dispose() });
};
