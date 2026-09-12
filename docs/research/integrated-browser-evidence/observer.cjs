// Guest-only extension API observer. Never selects or focuses a tab.
const vscode = require("vscode");
const fs = require("node:fs");
exports.activate = context => {
  const record = () => fs.writeFileSync("/tmp/k38-tabs.json", JSON.stringify({
    version: vscode.version,
    groups: vscode.window.tabGroups.all.map(group => ({
      column: group.viewColumn, active: group.isActive,
      tabs: group.tabs.map((tab, index) => ({
        index, label: tab.label, active: tab.isActive,
        inputType: typeof tab.input,
        inputIsUndefined: tab.input === undefined,
        kinds: Object.entries(vscode).filter(([name, type]) =>
          name.startsWith("TabInput") && typeof type === "function" &&
          tab.input instanceof type).map(([name]) => name)
      }))
    }))
  }, null, 2));
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabs(record));
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabGroups(record));
  record();
};
