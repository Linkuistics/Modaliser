// One observed-record corpus is fed to the unchanged Swift guards and each mutant.
const identity = { path: '/Applications/Modaliser.app', bundleID: 'test.modaliser', requirement: 'fixture', sha256: 'fixture-digest' };
const rowURL = 'file:///Applications/Modaliser.app';
function base(label = 'Remove') {
  const records = {
    '0': { role: 'AXWindow' },
    '0.0': { role: 'AXScrollArea' },
    '0.0.0': { role: 'AXGroup' },
    '0.0.0.0': { role: 'AXRow', selected: true, url: rowURL },
    '0.0.0.0.0': { role: 'AXCheckBox', identifier: 'Modaliser_Toggle' },
    '0.0.0.1': { role: 'AXButton', title: label, label, enabled: true, actions: ['AXPress'] },
  };
  const key = '0.0.0.1';
  return { operation: 'press', identity: { ...identity }, observedIdentity: { ...identity }, records,
    target: { ...records[key], key, parents: [
      { key: '0.0.0', role: 'AXGroup' }, { key: '0.0', role: 'AXScrollArea' }, { key: '0', role: 'AXWindow' },
    ] } };
}
function add() {
  const request = base('Add');
  delete request.records['0.0.0.0']; delete request.records['0.0.0.0.0'];
  return request;
}
function picker() {
  const request = base('Open');
  request.records['0.0'].role = 'AXSheet';
  request.target.parents[1].role = 'AXSheet';
  return request;
}
function select() {
  const request = base();
  request.operation = 'select';
  const key = '0.0.0.0';
  Object.assign(request.records[key], { selected: false, selectable: true, enabled: false });
  request.target = { ...request.records[key], key, parents: request.target.parents };
  return request;
}
export function fixtures() {
  const cases = [];
  function test(name, make, edit = () => {}, expected = null) {
    const request = structuredClone(make()); edit(request);
    cases.push({ name, request, expected });
  }
  test('Remove selected installed row', base);
  test('Add absent row', add);
  test('Remove accepts truncated supplied chain', base, r => { r.target.parents = r.target.parents.slice(0, 1); });
  test('Add accepts empty supplied chain', add, r => { r.target.parents = []; });
  test('Add accepts absent ancestor role on both sides', add, r => {
    delete r.records['0.0'].role; delete r.target.parents[1].role;
  });
  test('Open exact selected picker row', picker);
  test('Select disabled row with exposed selection', select);
  test('Remove declared confirmation sheet', () => {
    const r = picker(); r.target.label = r.target.title = 'Remove';
    r.records[r.target.key].label = r.records[r.target.key].title = 'Remove';
    delete r.records['0.0.0.0']; delete r.records['0.0.0.0.0']; return r;
  });
  for (const field of ['role', 'title', 'identifier', 'label', 'url', 'enabled', 'selected', 'selectable', 'value', 'actions']) {
    test(`stale ${field}`, base, r => { r.records[r.target.key][field] = field === 'actions' ? [] : 'changed'; }, `stale semantic target: ${field}`);
  }
  test('missing target', base, r => { delete r.target; }, 'missing target');
  test('missing actual record', base, r => { delete r.records[r.target.key]; }, 'missing target');
  test('disabled press', base, r => { r.target.enabled = r.records[r.target.key].enabled = false; }, 'disabled target');
  for (const field of Object.keys(identity)) {
    test(`identity ${field}`, base, r => { r.observedIdentity[field] = 'changed'; }, 'installed identity changed');
  }
  test('missing identity', base, r => { delete r.identity; }, 'missing identity contract');
  test('duplicate checkbox', base, r => { r.records['0.0.0.2'] = { identifier: 'Modaliser_Toggle' }; }, 'duplicate permission checkbox');
  test('missing parents', base, r => { delete r.target.parents; }, 'missing semantic parent chain');
  test('wrong immediate parent', base, r => { r.target.parents[0].key = '0.0'; }, 'parent relation changed');
  test('changed distant ancestor', base, r => { r.records['0'].role = 'AXSheet'; }, 'parent relation changed');
  test('parent chain past root', base, r => { r.target.parents.push({ key: 'x', role: 'AXWindow' }); }, 'parent chain changed');
  test('Remove no group', base, r => { r.target.parents = []; }, 'missing permission group');
  test('Remove no selected row', base, r => { r.records['0.0.0.0'].selected = false; }, 'changed row selection');
  test('Remove multiple selected rows', base, r => {
    // Nesting keeps either selected.first choice associated with the one checkbox
    // so the remove-selection mutant fails deterministically. It is synthetic.
    r.records['0.0.0.0.0.0'] = r.records['0.0.0.0.0'];
    r.records['0.0.0.0.0'] = { ...r.records['0.0.0.0'] };
  }, 'changed row selection');
  test('Remove multiple selected sibling rows', base, r => {
    r.records['0.0.0.2'] = { ...r.records['0.0.0.0'] };
  }, 'changed row selection');
  test('Remove wrong selected URL', base, r => { r.records['0.0.0.0'].url = 'file:///Applications/Other.app'; }, 'selected row identity changed');
  test('Remove checkbox outside selected row', base, r => { r.records['0.0.0.2'] = r.records['0.0.0.0.0']; delete r.records['0.0.0.0.0']; }, 'selected checkbox association changed');
  test('Add checkbox reappeared', add, r => { r.records['0.0.0.2'] = { identifier: 'Modaliser_Toggle' }; }, 'row reappeared before Add');
  test('Add URL reappeared', add, r => { r.records['0.0.0.2'] = { url: rowURL }; }, 'row reappeared before Add');
  test('Open outside sheet', () => base('Open'), () => {}, 'Open outside picker');
  test('Open wrong URL', picker, r => { r.records['0.0.0.0'].url = 'file:///Applications/Other.app'; }, 'picker identity changed before Open');
  test('Open unselected URL', picker, r => { r.records['0.0.0.0'].selected = false; }, 'picker identity changed before Open');
  test('Open non-row URL', picker, r => { r.records['0.0.0.0'].role = 'AXStaticText'; }, 'picker identity changed before Open');
  test('Open duplicate selected URL', picker, r => { r.records['0.0.0.2'] = { ...r.records['0.0.0.0'] }; }, 'picker identity changed before Open');
  test('Open selected URL outside picker', picker, r => { r.records['1.0'] = r.records['0.0.0.0']; delete r.records['0.0.0.0']; }, 'picker identity changed before Open');
  test('missing AXPress', base, r => { r.target.actions = r.records[r.target.key].actions = []; }, 'AXPress not exposed');
  test('selection not settable', select, r => { r.target.selectable = r.records[r.target.key].selectable = false; }, 'selection not exposed');
  test('selection value absent', select, r => { delete r.target.selected; delete r.records[r.target.key].selected; }, 'selection not exposed');
  return cases;
}
