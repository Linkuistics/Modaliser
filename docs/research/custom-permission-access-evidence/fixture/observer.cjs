// Owned guest only: API snapshots and exact, explicitly invoked native controls.
// An explicitly requested delay stages a layout race; no autonomous focus action.
const vscode = require('vscode');
const fs = require('node:fs');
exports.activate = context => {
  const refs = new WeakMap();
  let serial = 0;
  const groupRef = group => {
    if (!refs.has(group)) refs.set(group, ++serial);
    return refs.get(group);
  };
  const workspace = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath.split('/').at(-1) ?? 'untitled';
  const snapshot = () => ({
    time: Date.now(), version: vscode.version, focused: vscode.window.state.focused, workspace,
    groups: vscode.window.tabGroups.all.map(group => ({
      column: group.viewColumn, active: group.isActive, ref: groupRef(group),
      tabs: group.tabs.map((tab, index) => ({
        index, label: tab.label, active: tab.isActive,
        viewType: tab.input?.viewType ?? null,
        uri: tab.input?.uri?.toString() ?? null,
        kinds: Object.entries(vscode).filter(([name, type]) =>
          name.startsWith('TabInput') && typeof type === 'function' &&
          tab.input instanceof type).map(([name]) => name)
      }))
    }))
  });
  const append = event => fs.appendFileSync('/tmp/k41-native.jsonl', JSON.stringify(event) + '\n');
  const record = () => {
    fs.writeFileSync('/tmp/k41-tabs.json', JSON.stringify(snapshot(), null, 2));
    fs.writeFileSync('/tmp/k149-tabs-' + workspace + '.json', JSON.stringify(snapshot(), null, 2));
  };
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
  context.subscriptions.push(vscode.commands.registerCommand('fixture.k149.layout', async () => {
    const request = JSON.parse(fs.readFileSync('/tmp/k149-layout-request.json', 'utf8'));
    append({ phase: 'layout-before', request, ...snapshot() });
    if (request.delay) await new Promise(resolve => setTimeout(resolve, request.delay));
    const commands = {
      duplicate: 'workbench.action.splitEditorRight',
      nested: 'workbench.action.splitEditorDown',
      moveLeft: 'workbench.action.moveActiveEditorGroupLeft',
      moveRight: 'workbench.action.moveActiveEditorGroupRight',
      close: 'workbench.action.closeActiveEditor',
      auxiliary: 'workbench.action.moveEditorToNewWindow',
    };
    if (request.action === 'replace') {
      const group = vscode.window.tabGroups.activeTabGroup;
      const column = group.viewColumn;
      await vscode.window.tabGroups.close(group.activeTab);
      await vscode.commands.executeCommand('vscode.openWith', vscode.Uri.file('/tmp/k141-one/focus.svg'),
        'imagePreview.previewEditor', { viewColumn: column, preserveFocus: false, preview: false });
    } else if (commands[request.action]) await vscode.commands.executeCommand(commands[request.action]);
    else if (request.action === 'image') await vscode.commands.executeCommand('vscode.openWith',
      vscode.Uri.file('/tmp/k141-one/focus.svg'), 'imagePreview.previewEditor',
      { viewColumn: request.column, preserveFocus: false, preview: false });
    else if (request.action === 'text') await vscode.window.showTextDocument(
      vscode.Uri.file('/tmp/' + workspace + '/alpha.txt'), { viewColumn: request.column, preserveFocus: false, preview: false });
    else throw new Error('unknown fixture action');
    record();
    fs.writeFileSync('/tmp/k149-layout-result.json', JSON.stringify({ request,
      layout: await vscode.commands.executeCommand('vscode.getEditorLayout'), ...snapshot() }));
    append({ phase: 'layout-return', request, ...snapshot() });
  }));
  record();
};
