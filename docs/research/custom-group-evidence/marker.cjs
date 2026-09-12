// Public-API diagnostic in the actual companion, only inside the owned guest.
// Records object references with local serials; never treats columns as identity.
const fs = require('node:fs');
const path = require('node:path');

exports.install = (vscode, context, peer) => {
  const basename = path.basename(peer);
  const refs = new Map();
  let nextRef = 0;
  let sample = 0;
  const marker = vscode.window.createStatusBarItem(
    `group-observation-${basename}`, vscode.StatusBarAlignment.Left, 1000);
  marker.name = 'Modaliser focus diagnostic';
  marker.text = '$(eye)';
  marker.tooltip = 'Modaliser focus diagnostic';
  marker.accessibilityInformation = { label: 'Modaliser focus diagnostic' };
  marker.show();
  const groups = () => vscode.window.tabGroups.all.map(group => {
    if (!refs.has(group)) refs.set(group, ++nextRef);
    return {
      ref: refs.get(group), column: group.viewColumn, active: group.isActive,
      tabs: group.tabs.map((tab, index) => ({
        index, name: tab.label, active: tab.isActive,
        uri: tab.input?.uri?.toString() ?? null,
        viewType: tab.input?.viewType ?? null,
      })),
    };
  });
  const capture = async (requestId = null) => {
    const serial = ++sample;
    const started = Date.now();
    const before = groups();
    const layout = await vscode.commands.executeCommand('vscode.getEditorLayout');
    const after = groups();
    fs.writeFileSync(`/tmp/k51-public-${basename}.json`, JSON.stringify({
      peer, sample: serial, requestId, started, ended: Date.now(),
      nativeId: `${context.extension.id}.${marker.id}`,
      focused: vscode.window.state.focused, version: vscode.version,
      workspace: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? null,
      before, layout, after,
    }, null, 2));
  };
  context.subscriptions.push(marker,
    vscode.commands.registerCommand('fixture.k51.capture', capture));
  const image = () => vscode.Uri.joinPath(vscode.workspace.workspaceFolders[0].uri, 'focus.svg');
  const fixtures = {
    image: () => vscode.commands.executeCommand('vscode.openWith', image(),
      'imagePreview.previewEditor', { preview: false }),
    split: () => vscode.commands.executeCommand('workbench.action.splitEditorRight'),
    reorder: () => vscode.commands.executeCommand('workbench.action.moveActiveEditorGroupLeft'),
    down: () => vscode.commands.executeCommand('workbench.action.splitEditorDown'),
    hide: () => vscode.commands.executeCommand('vscode.open',
      vscode.Uri.joinPath(vscode.workspace.workspaceFolders[0].uri, 'alpha.txt'), { preview: false }),
    auxiliary: () => vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow'),
  };
  for (const [name, action] of Object.entries(fixtures)) {
    context.subscriptions.push(vscode.commands.registerCommand(`fixture.k51.${name}`, async () => {
      const started = Date.now();
      await action();
      await capture();
      fs.appendFileSync('/tmp/k51-fixtures.jsonl', JSON.stringify({name, started, ended:Date.now(),peer})+'\n');
    }));
  }
  // A diagnostic trigger shared by the owned fixture's peers. Every response
  // echoes the sample request; these files convey no permission to focus.
  let seen;
  let queue = Promise.resolve();
  const requestPath = '/tmp/k51-request.json';
  fs.watchFile(requestPath, { interval: 100 }, () => {
    let request;
    try { request = JSON.parse(fs.readFileSync(requestPath, 'utf8')); } catch { return; }
    if (request.id === seen) return;
    seen = request.id;
    queue = queue.then(async () => {
      if (request.action !== 'capture') {
        if (request.peer !== peer || !fixtures[request.action]) return;
        await fixtures[request.action]();
      }
      await capture(request.id);
    }).catch(error => fs.writeFileSync(`/tmp/k51-error-${basename}.json`,
      JSON.stringify({request, error:String(error), time:Date.now()})));
  });
  context.subscriptions.push({dispose: () => fs.unwatchFile(requestPath)});
  void capture();
};
