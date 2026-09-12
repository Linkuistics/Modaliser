// Retained-evidence interpreter only. No process access or native focus action.
import assert from 'node:assert/strict';

export function association(before, native, after) {
  const same = (a, b, message) => assert.deepEqual(a, b, message);
  const one = (rows, message) => { assert.equal(rows.length, 1, message); return rows[0]; };
  same(before.before, before.after, 'public changed during first layout read');
  same(after.before, after.after, 'public changed during second layout read');
  same(before.after, after.before, 'public changed across native reading');
  same(before.layout, after.layout, 'layout changed across native reading');
  same(before.peer, after.peer, 'peer changed');
  same(before.nativeId, after.nativeId, 'marker changed');
  assert(before.focused && after.focused, 'public window not focused');
  assert(before.ended <= native.time * 1000 && native.time * 1000 <= after.started,
    'native reading not bracketed');
  assert(after.sample > before.sample, 'stale public sample');
  same(native.gaps, [], 'native coverage gap');
  assert.equal(native.frontmostPid, native.pid, 'foreign foreground process');
  const nodes = new Map(native.nodes.map(node => [node.node, node]));
  assert.equal(nodes.size, native.nodes.length, 'duplicate node identity');
  assert.equal(nodes.size, native.nodeCount, 'incomplete native record');
  const value = (node, name) => {
    assert.equal(node.attributeNamesError, 0, 'failed attribute enumeration');
    const attribute = node.attributes[name];
    if (attribute === undefined) return undefined;
    assert.equal(attribute.error, 0, `failed ${name} read`);
    return attribute.value;
  };
  const required = (node, name) => {
    assert.equal(node.attributes[name]?.error, 0, `failed ${name} read`);
    return value(node, name);
  };
  const has = (node, name) => value(node, 'AXDOMClassList')?.includes(name);
  const ref = reference => {
    assert.equal(reference?.pid, native.pid, 'foreign reference PID');
    assert.equal(reference?.pidResult, 0, 'unresolved reference PID');
    const target = nodes.get(reference.node);
    assert(target, 'dangling native reference');
    return target;
  };
  const children = node => required(node, 'AXChildren').map(ref);
  const under = (node, ancestor) => node.path.length >= ancestor.path.length &&
    ancestor.path.every((part, index) => node.path[index] === part);
  const descendants = node => native.nodes.filter(candidate => under(candidate, node));
  const marker = one(native.nodes.filter(node => value(node, 'AXDOMIdentifier') === before.nativeId),
    'missing or ambiguous peer marker');
  const window = ref(required(marker, 'AXWindow'));
  assert.equal(required(window, 'AXRole'), 'AXWindow', 'invalid native window reference');
  assert.equal(ref(native.focusedWindow).node, window.node, 'marker window not focused');
  const inWindow = node => {
    assert.equal(ref(required(node, 'AXWindow')).node, window.node, 'cross-window target');
    assert(under(node, window), 'target outside window ancestry');
  };
  const editor = one(native.nodes.filter(node => under(node, window) &&
    value(node, 'AXDOMIdentifier') === 'workbench.parts.editor'), 'missing or ambiguous editor landmark');
  const grid = one(children(editor).filter(node => has(node, 'monaco-grid-view')), 'missing grid');
  const split = one(children(grid).filter(node => has(node, 'monaco-split-view2')), 'missing root split');
  const leaves = [];
  const walk = (split, layout, orientation) => {
    assert(has(split, orientation === 0 ? 'horizontal' : 'vertical'), 'orientation mismatch');
    const container = one(children(split).filter(node => has(node, 'split-view-container')), 'missing split container');
    const views = children(container);
    assert(views.every(node => has(node, 'split-view-view') && has(node, 'visible')), 'incomplete native views');
    assert.equal(views.length, layout.length, 'layout branch count mismatch');
    for (let i = 0; i < views.length; i++) {
      const view = views[i];
      inWindow(view);
      assert.equal(required(view, 'AXSize')[orientation], layout[i].size, 'layout size mismatch');
      const nested = children(view).filter(node => has(node, 'monaco-split-view2'));
      if (layout[i].groups) walk(one(nested, 'missing nested split'), layout[i].groups, 1 - orientation);
      else { assert.equal(nested.length, 0, 'unexpected nested split'); leaves.push(view); }
    }
  };
  assert([0, 1].includes(before.layout.orientation), 'unknown layout orientation');
  walk(split, before.layout.groups, before.layout.orientation);
  const groups = [...before.after].sort((a, b) => a.column - b.column);
  assert.equal(groups.length, leaves.length, 'public groups span another editor part');
  same(groups.map(group => group.column), leaves.map((_, index) => index + 1), 'nonlocal public columns');
  assert.equal(groups.filter(group => group.active).length, 1, 'ambiguous public active group');
  const images = new Set();
  const mappings = groups.map((group, index) => {
    const leaf = leaves[index];
    const tabGroups = descendants(leaf).filter(node => has(node, 'tabs-container'));
    const tabs = group.tabs.length === 0 ? [] : children(one(tabGroups, 'unsupported tab-strip shape'));
    assert.equal(tabs.length, group.tabs.length, 'native/public tab count mismatch');
    for (let slot = 0; slot < tabs.length; slot++) {
      const tab = tabs[slot];
      assert.equal(required(tab, 'AXSubrole'), 'AXTabButton', 'unexpected native tab');
      assert.equal(required(tab, 'AXSelected'), group.tabs[slot].active, 'native selected slot mismatch');
      const label = one(descendants(tab).filter(node => has(node, 'monaco-icon-label-container')),
        'unsupported tab label shape');
      const texts = descendants(label).filter(node => value(node, 'AXRole') === 'AXStaticText')
        .map(node => required(node, 'AXValue'));
      same(texts, [group.tabs[slot].name], 'native slot name mismatch');
    }
    const selected = group.tabs.find(tab => tab.active);
    const placeholders = descendants(leaf).filter(node =>
      value(node, 'AXDOMIdentifier')?.startsWith('webview-editor-element-'));
    const base = { ref: group.ref, column: group.column, active: group.active,
      slot: selected?.index ?? null, name: selected?.name ?? null, nativeLeaf: leaf.node };
    if (selected?.viewType !== 'imagePreview.previewEditor') {
      assert.equal(placeholders.length, 0, 'unexpected hidden content placeholder');
      return { ...base, content: null };
    }
    const placeholder = one(placeholders, 'missing or ambiguous image placeholder');
    inWindow(placeholder);
    const target = ref(one(required(placeholder, 'AXLinkedUIElements'), 'missing or ambiguous image link'));
    inWindow(target);
    assert(!under(target, editor), 'content is not detached');
    const content = one(descendants(target).filter(node => value(node, 'AXRole') === 'AXWebArea' &&
      value(node, 'AXTitle') === 'Image Preview'), 'missing or ambiguous image content');
    inWindow(content);
    assert(!images.has(content.node), 'shared resolved image content');
    images.add(content.node);
    return { ...base, placeholder: value(placeholder, 'AXDOMIdentifier'), target: value(target, 'AXDOMIdentifier'),
      content: content.node };
  });
  return { peer: before.peer, window: window.node, mappings,
    spanMs: after.started - before.ended, nativeNodes: native.nodeCount };
}
