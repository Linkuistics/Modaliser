// Guest-only diagnostic. Reads API metadata, never selects or focuses tabs.
const vscode = require('vscode');
const fs = require('node:fs');
exports.activate = context => {
  const record = () => fs.writeFileSync('/tmp/k26-tabs.json', JSON.stringify({
    version: vscode.version,
    groups: vscode.window.tabGroups.all.map(group => ({
      column: group.viewColumn, active: group.isActive,
      tabs: group.tabs.map((tab, index) => ({index,label:tab.label,active:tab.isActive,
        kinds: Object.entries(vscode).filter(([name, type]) =>
          name.startsWith('TabInput') && typeof type === 'function' && tab.input instanceof type).map(([name]) => name)
      }))
    }))
  }, null, 2));
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabs(record));
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabGroups(record));
  record();
};
