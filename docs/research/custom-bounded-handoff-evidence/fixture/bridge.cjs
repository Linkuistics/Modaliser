// Owned-guest serial experiment. No persistence or production protocol adoption.
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');

exports.install = (vscode, context, peer, env, registry) => {
  const log = (event) => fs.appendFileSync('/tmp/k57-companion.jsonl', JSON.stringify({
    time: Date.now(), peer, ...event,
  }) + '\n');
  env.nativeExperiment = (line, socket) => {
    let request;
    try { request = JSON.parse(line); } catch { return false; }
    if (request.method !== 'focus-editor-native') return false;
    const saved = registry.editorSelector(request.params?.token);
    if (!saved || !env.focused()) { socket.end(); return true; }
    socket.setTimeout(0);
    let closed = false;
    let marker;
    let complete;
    let phase = 'navigation';
    let cancel;
    let buffer = '';
    const send = frame => { if (!closed) socket.write(JSON.stringify(frame) + '\n'); };
    const cleanup = () => { marker?.dispose(); marker = undefined; cancel?.(); };
    socket.on('close', () => {
      closed = true;
      marker?.dispose();
      log({ phase: 'disconnected', operationPhase: phase });
      // EOF never proves native settlement. The experimental worker stays held.
    });
    const snapshot = async valid => {
      if (!valid() || closed) throw new Error('invalid live invocation');
      const groups = vscode.window.tabGroups;
      const selected = () => groups.all.length === 1 && groups.all[0] === saved.group &&
        groups.activeTabGroup === saved.group && saved.group.tabs[saved.index]?.isActive &&
        saved.group.tabs[saved.index]?.label === saved.name &&
        saved.group.tabs[saved.index]?.input?.viewType === 'imagePreview.previewEditor';
      if (!selected()) throw new Error('single-group image selection required');
      const tabs = () => saved.group.tabs.map(tab => ({name: tab.label, active: tab.isActive}));
      const before = tabs();
      const layout = await vscode.commands.executeCommand('vscode.getEditorLayout');
      if (!valid() || closed || !selected() || JSON.stringify(before) !== JSON.stringify(tabs())) {
        throw new Error('selection changed during layout command');
      }
      if (layout?.groups?.length !== 1 || layout.groups[0].groups || saved.group.viewColumn !== 1) {
        throw new Error('unsupported public layout');
      }
      return { layout, column: saved.group.viewColumn, slot: saved.index, name: saved.name, tabs: before };
    };
    const run = async (valid, signal) => {
      if (closed || !valid()) throw new Error('native phase cancelled before entry');
      const id = `native-experiment-${randomUUID()}`;
      marker = vscode.window.createStatusBarItem(id, vscode.StatusBarAlignment.Left, 1000);
      marker.name = 'Modaliser focus experiment';
      marker.text = '$(eye)';
      marker.accessibilityInformation = { label: 'Modaliser focus experiment' };
      marker.show();
      const onAbort = () => { marker?.dispose(); send({phase:'cancel'}); log({phase:'cancel'}); };
      signal.addEventListener('abort', onAbort, {once:true});
      cancel = () => signal.removeEventListener('abort', onAbort);
      try {
        const state = await snapshot(valid);
        const prepared = {phase:'ready', marker:`${context.extension.id}.${marker.id}`, ...state};
        const pending = new Promise(resolve => { complete = resolve; });
        const consume = async frame => {
          if (frame.phase === 'done' && ['ready','validating','allowed','refused'].includes(phase)) {
            log({phase:'native-return', result:frame.result});
            phase = 'returned';
            complete();
          } else if (frame.phase === 'validate' && phase === 'ready') {
            phase = 'validating';
            try {
              const current = await snapshot(valid);
              if (phase !== 'validating' || JSON.stringify(current) !== JSON.stringify(state)) {
                throw new Error('native bracket changed');
              }
              phase = 'allowed';
              log({phase:'allow', marker:prepared.marker});
              send({phase:'allow'});
            } catch (error) {
              phase = 'refused';
              send({phase:'refused', reason:String(error)});
            }
          }
        };
        socket.on('data', chunk => {
          buffer += chunk;
          if (buffer.length > 65536) { socket.destroy(); return; }
          let newline;
          while ((newline = buffer.indexOf('\n')) >= 0) {
            const line = buffer.slice(0, newline);
            buffer = buffer.slice(newline + 1);
            try { void consume(JSON.parse(line)).catch(error => { log({phase:'error', error:String(error)}); socket.destroy(); }); }
            catch { socket.destroy(); }
          }
        });
        phase = 'ready';
        log({phase, token:request.params.token, prepared});
        send(prepared);
        await pending;
      } finally { cleanup(); }
    };
    log({phase:'enqueued', token:request.params.token});
    // Preserve registry selector immutability; only this invocation carries the hook.
    void env.activateEditor({...saved, nativeExperiment:run}).then(() => {
      cleanup();
      log({phase:'activation-returned', operationPhase:phase});
      socket.end(JSON.stringify({phase:'finished'})+'\n');
    }, error => { cleanup(); log({phase:'error', error:String(error)}); socket.end(); });
    return true;
  };
};
