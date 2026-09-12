// Verifies retained observations, not a production peer/group resolver.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const root = new URL('./', import.meta.url);
const read = name => readFileSync(new URL(name, root));
const json = name => JSON.parse(read(name));
const native = name => JSON.parse(gunzipSync(read(`${name}-relations.json.gz`)));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const value = (node, name) => node.attributes[name]?.value;
const below = (child, parent) => parent.path.every((part, i) => child.path[i] === part);
const placeholder = node => value(node, 'AXDOMIdentifier')?.startsWith('webview-editor-element-');
const cases = ['hidden', 'right', 'other-window', 'other-native'];
const dataset = Object.fromEntries(cases.map(name => [name, {
  native: native(name), command: json(`${name}-command.json`),
  before: json(name === 'other-native' ? 'other-visible-late-parts.json' : `${name}-before-parts.json`),
  after: json(`${name}-after-parts.json`),
}]));

function associations(data) {
  assert.deepEqual(data.gaps, [], 'native coverage gaps');
  assert.equal(data.nodes.length, data.nodeCount, 'native node count');
  assert.equal(data.pid, data.frontmostPid, 'native foreground PID');
  const nodes = new Map(data.nodes.map(node => [node.node, node]));
  assert.equal(nodes.size, data.nodeCount, 'duplicate native node index');
  const reference = ref => {
    assert.ok(ref && Number.isInteger(ref.node), 'missing native reference');
    const node = nodes.get(ref.node);
    assert.ok(node, 'dangling native reference');
    assert.equal(ref.pidResult, 0, 'reference PID read');
    assert.equal(ref.pid, data.pid, 'reference PID mismatch');
    for (const key of ['AXRole', 'AXDOMIdentifier']) {
      if (key in ref) assert.equal(ref[key], value(node, key), 'reference summary mismatch');
    }
    return node;
  };
  const focused = reference(data.focusedWindow);
  assert.equal(value(focused, 'AXRole'), 'AXWindow', 'focused native window role');
  assert.equal(focused.path.length, 1, 'focused native window root');
  const roots = data.nodes.filter(node => node.path.length === 1);
  assert.equal(roots.length, data.windowCount, 'window count');
  const result = data.nodes.filter(placeholder).map(source => {
    assert.equal(source.attributeNamesError, 0, 'source attributes');
    assert.equal(source.attributes.AXLinkedUIElements?.error, 0, 'link attribute read');
    const links = value(source, 'AXLinkedUIElements');
    assert.equal(links?.length, 1, 'link cardinality');
    const target = reference(links[0]);
    const sourceWindow = reference(value(source, 'AXWindow'));
    const targetWindow = reference(value(target, 'AXWindow'));
    assert.equal(sourceWindow.node, targetWindow.node, 'cross-window link');
    assert.equal(source.path[0], sourceWindow.path[0], 'source window ancestry');
    assert.equal(target.path[0], sourceWindow.path[0], 'target window ancestry');
    const editor = data.nodes.filter(node => below(source, node)
      && value(node, 'AXDOMIdentifier') === 'workbench.parts.editor');
    assert.equal(editor.length, 1, 'editor landmark ancestry');
    assert.ok(!below(target, editor[0]), 'target is not detached');
    const content = data.nodes.filter(node => below(node, target)
      && value(node, 'AXRole') === 'AXWebArea' && value(node, 'AXTitle') === 'Image Preview');
    assert.equal(content.length, 1, 'image content cardinality');
    const images = data.nodes.filter(node => below(node, content[0]) && value(node, 'AXRole') === 'AXImage');
    assert.equal(images.length, 1, 'image resource cardinality');
    for (const node of [source, target, content[0], images[0]]) {
      assert.equal(node.attributeNamesError, 0, 'relevant attributes');
      assert.equal(reference(value(node, 'AXWindow')).node, sourceWindow.node, 'content window mismatch');
    }
    const resource = new URL(value(images[0], 'AXURL'));
    assert.equal(resource.hostname, 'file+.vscode-resource.vscode-cdn.net', 'image resource host');
    return {
      source: value(source, 'AXDOMIdentifier'), target: value(target, 'AXDOMIdentifier'),
      sourceNode: source.node, targetNode: target.node, contentNode: content[0].node,
      window: sourceWindow.node, windowTitle: value(sourceWindow, 'AXTitle'),
      foreground: sourceWindow.node === focused.node, resource: resource.pathname,
    };
  });
  assert.equal(new Set(result.map(row => row.targetNode)).size, result.length, 'shared linked target');
  assert.equal(new Set(result.map(row => row.contentNode)).size, result.length, 'shared resolved content');
  return result;
}

function verify(data) {
  const rows = {};
  for (const name of cases) {
    const sample = data[name];
    assert.ok(sample, 'missing required case');
    assert.equal(sample.command.exit_code, 0, 'native launcher completion');
    assert.equal(sample.command.timed_out, false, 'native launcher timeout');
    assert.equal(sample.before.sample, name === 'other-native' ? 'other-visible-before' : `${name}-before`, 'before sample name');
    assert.equal(sample.after.sample, `${name}-after`, 'after sample name');
    assert.ok(sample.before.time <= sample.native.time * 1000 && sample.native.time * 1000 <= sample.after.time, 'sample time order');
    assert.deepEqual(sample.before.reply, sample.after.reply, 'peer snapshot drift');
    const parts = sample.before.reply.result;
    assert.equal(parts.protocol, 1, 'peer protocol');
    assert.equal(parts.focused, true, 'peer focused observation');
    assert.match(parts.peer, /^\/Users\/admin\/\.config\/modaliser\/vscode\/vs-.*\.sock$/, 'peer path');
    assert.equal(parts.workspace, name.startsWith('other-') ? '/tmp/k47-other-project' : '/tmp/k41-project', 'fixture workspace');
    rows[name] = associations(sample.native);
  }
  assert.equal(rows.hidden.length, 1, 'hidden association count');
  assert.equal(rows.right.length, 2, 'duplicate association count');
  assert.equal(rows['other-window'].length, 2, 'modal association count');
  assert.equal(rows['other-native'].length, 3, 'two-window association count');
  assert.ok(rows.right.every(row => row.foreground), 'original focused associations');
  assert.ok(rows['other-window'].every(row => !row.foreground), 'modal must not borrow background target');
  assert.equal(rows['other-native'].filter(row => row.foreground).length, 1, 'other window association count');
  assert.ok(rows.right.every(row => row.resource === '/tmp/k41-project/focus.svg'), 'duplicate resource control');
  assert.equal(rows['other-native'].find(row => row.foreground).resource, '/tmp/k47-other-project/focus.svg', 'other window resource');
  const stable = rows.hidden[0];
  const selected = rows.right.find(row => row.source !== stable.source);
  assert.ok(selected, 'second source absent');
  for (const name of ['right', 'other-window', 'other-native']) {
    assert.equal(rows[name].find(row => row.source === stable.source)?.target, stable.target, 'untouched target changed');
  }
  const replaced = rows['other-window'].find(row => row.source === selected.source);
  assert.ok(replaced && replaced.target !== selected.target, 'replacement target unchanged');
  assert.equal(rows['other-native'].find(row => row.source === selected.source)?.target, replaced.target, 'replacement target not retained');
  assert.equal(data.hidden.before.reply.result.peer, data.right.before.reply.result.peer, 'original peer changed');
  assert.equal(data['other-window'].before.reply.result.peer, data['other-native'].before.reply.result.peer, 'other peer changed');
  assert.notEqual(data.right.before.reply.result.peer, data['other-native'].before.reply.result.peer, 'second peer control');
  return rows;
}

const rows = verify(dataset);
const closed = json('closed-confirmed-tabs.json');
const reopened = json('reopened-tabs.json');
assert.ok(dataset.right.after.time < closed.time && closed.time < reopened.time
  && reopened.time < dataset['other-window'].before.time, 'close/reopen ordering');
assert.ok(!closed.groups.find(group => group.column === 2).tabs.some(tab => tab.label === 'focus.svg'), 'image did not close');
assert.ok(reopened.groups.find(group => group.column === 2).tabs.some(tab => tab.active
  && tab.label === 'focus.svg' && tab.viewType === 'imagePreview.previewEditor'), 'image did not reopen');
assert.deepEqual(read('right-terminal.jsonl'), read('after-terminal.jsonl'), 'later terminal bytes');

const inventories = {};
for (const side of ['local', 'guest']) {
  const before = json(`before-${side}.json`), after = json(`after-${side}.json`);
  const named = list => {
    const map = new Map(list.map(row => [row.path, row.sha256]));
    assert.equal(map.size, list.length, 'duplicate inventory path');
    return map;
  };
  inventories[side] = named(side === 'guest' ? before.files : before);
  assert.deepEqual(named(side === 'guest' ? after.files : after), inventories[side], 'named input changed');
}
assert.equal(inventories.local.size, 77, 'local inventory size');
assert.equal(inventories.guest.size, 188, 'guest inventory size');
assert.equal(inventories.local.get('/tmp/modaliser-k47-ax-relations'), inventories.guest.get('/tmp/k47-ax-relations'), 'probe binary identity');
assert.equal(inventories.guest.get('/tmp/k41-project/focus.svg'), inventories.guest.get('/tmp/k47-other-project/focus.svg'), 'fixture image bytes');
for (const [path, hash] of inventories.local) {
  // Repository-owned inputs remain reproducible after the temporary VM and archives disappear.
  if (!path.startsWith('/')) assert.equal(digest(readFileSync(path)), hash, `local input changed: ${path}`);
}
const afterInventory = json('after-guest.json');
assert.equal(afterInventory.destination, '/tmp/k47-inventory-after.json', 'inventory result identity');
assert.ok(json('before-guest.json').time < dataset.hidden.before.time
  && afterInventory.time > dataset['other-native'].after.time, 'inventory time bounds');
assert.equal(json('guest-product.json').commit, '645f29cc3176500b4b5762ba887cf2a7f0ffdf2c', 'Code build');
assert.equal(json('guest-package.json').version, '1.137.0', 'Code version');
for (const name of ['package', 'product']) {
  assert.equal(digest(read(`guest-${name}.json`)), inventories.guest.get(
    `/Applications/Visual Studio Code.app/Contents/Resources/app/${name}.json`), 'Code metadata identity');
}
assert.equal(json('clone-stop.json').ok, true, 'clone stop');
assert.equal(json('clone-stop.json').stopped, true, 'clone stopped');
assert.equal(json('clone-stop.json').id, 'custom-peer-k47', 'owned clone identity');

const rejected = [];
function mutation(name, pattern, change) {
  const changed = structuredClone(dataset);
  change(changed);
  assert.throws(() => verify(changed), pattern, `mutation accepted: ${name}`);
  rejected.push(name);
}
const source = data => data.nodes.find(placeholder);
mutation('missing link', /link cardinality/, data => { source(data.right.native).attributes.AXLinkedUIElements.value = []; });
mutation('dangling reference', /dangling native reference/, data => { source(data.right.native).attributes.AXLinkedUIElements.value[0].node = -1; });
mutation('foreign process', /reference PID mismatch/, data => { source(data.right.native).attributes.AXLinkedUIElements.value[0].pid++; });
mutation('cross-window reference', /cross-window link/, data => {
  const sources = data['other-native'].native.nodes.filter(placeholder);
  sources[0].attributes.AXLinkedUIElements = structuredClone(sources[1].attributes.AXLinkedUIElements);
});
mutation('duplicate target', /shared linked target/, data => {
  const sources = data.right.native.nodes.filter(placeholder);
  sources[1].attributes.AXLinkedUIElements = structuredClone(sources[0].attributes.AXLinkedUIElements);
});
mutation('shared content through nested target', /shared resolved content/, data => {
  const sources = data.right.native.nodes.filter(placeholder);
  const nested = data.right.native.nodes[467];
  sources[1].attributes.AXLinkedUIElements.value = [{
    node: nested.node, pid: data.right.native.pid, pidResult: 0,
    AXRole: value(nested, 'AXRole'), AXDOMIdentifier: value(nested, 'AXDOMIdentifier'),
  }];
});
mutation('changed peer snapshot', /peer snapshot drift/, data => { data.right.after.reply.result.peer += '-changed'; });
mutation('unrecorded coverage', /native coverage gaps/, data => { data.right.native.gaps.push({ reason: 'traversal bound' }); });
mutation('missing control', /missing required case/, data => { delete data['other-native']; });
mutation('native timeout', /native launcher timeout/, data => { data.right.command.timed_out = true; });
mutation('unchanged replacement', /replacement target unchanged/, data => {
  const selected = rows.right.find(row => row.source !== rows.hidden[0].source);
  const d = data['other-window'].native;
  const link = d.nodes.find(node => value(node, 'AXDOMIdentifier') === selected.source).attributes.AXLinkedUIElements.value[0];
  link.AXDOMIdentifier = selected.target;
  d.nodes[link.node].attributes.AXDOMIdentifier.value = selected.target;
});

console.log(JSON.stringify({
  cases: cases.map(name => ({ name, nodes: dataset[name].native.nodeCount,
    windows: dataset[name].native.windowCount, associations: rows[name],
    peerObservationSpanMs: dataset[name].after.time - dataset[name].before.time })),
  immutableInputs: { local: inventories.local.size, guest: inventories.guest.size },
  rejectedMutations: rejected,
}, null, 2));
