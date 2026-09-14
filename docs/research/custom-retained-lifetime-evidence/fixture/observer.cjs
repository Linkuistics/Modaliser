// Owned guest only: API snapshots and exact, explicitly invoked native controls.
// No timer, focus restoration, debugger, DOM mutation, or automatic focus action.
const vscode = require('vscode');
const fs = require('node:fs');
exports.activate = context => {
  const snapshot = () => ({
    time: Date.now(), version: vscode.version, focused: vscode.window.state.focused,
    groups: vscode.window.tabGroups.all.map(group => ({
      column: group.viewColumn, active: group.isActive,
      tabs: group.tabs.map((tab, index) => ({
        index, label: tab.label, active: tab.isActive,
        viewType: tab.input?.viewType ?? null,
        kinds: Object.entries(vscode).filter(([name, type]) =>
          name.startsWith('TabInput') && typeof type === 'function' &&
          tab.input instanceof type).map(([name]) => name)
      }))
    }))
  });
  const append = event => fs.appendFileSync('/tmp/k41-native.jsonl', JSON.stringify(event) + '\n');
  const record = () => fs.writeFileSync('/tmp/k41-tabs.json', JSON.stringify(snapshot(), null, 2));
  const commands = {
    terminal: 'workbench.action.terminal.focus',
    next: 'workbench.action.nextEditorInGroup',
    group: 'workbench.action.focusActiveEditorGroup',
    previous: 'workbench.action.previousEditorInGroup',
    keep: 'workbench.action.keepEditor',
  };
  for (const [name, id] of Object.entries(commands)) {
    context.subscriptions.push(vscode.commands.registerCommand(`fixture.k41.${name}`, async () => {
      append({ phase: 'before', id, ...snapshot() });
      try {
        await vscode.commands.executeCommand(id);
        append({ phase: 'settled', id, ...snapshot() });
      } catch (error) {
        append({ phase: 'rejected', id, error: String(error), ...snapshot() });
        throw error;
      } finally { record(); }
    }));
  }
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabs(record));
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabGroups(record));
  context.subscriptions.push(vscode.window.onDidChangeWindowState(record));
  record();
};
