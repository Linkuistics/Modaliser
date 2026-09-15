// Synthetic Settings tree and capture executable. No native APIs or subprocesses.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [kind, root, ...args] = process.argv.slice(2);
const scenario = JSON.parse(readFileSync(join(root, 'scenario.json')));
if (kind === 'capture') {
  if (scenario.capture === 'signal') process.kill(process.pid, 'SIGTERM');
  else if (scenario.capture === 'failure') {
    console.error('inert capture failure'); process.exitCode = 1;
  } else {
    assert.deepEqual(args.slice(0, 1), ['-x']);
    writeFileSync(args[1], 'INERT CAPTURE: not a PNG\n', { flag: 'wx' });
  }
} else {
  assert.equal(kind, 'native');
  const request = JSON.parse(readFileSync(0, 'utf8'));
  appendFileSync(join(root, 'requests.jsonl'), JSON.stringify(request) + '\n');
  const statePath = join(root, 'state.json');
  const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath)) : {
    present: !['add', 'absent'].includes(scenario.mode), value: scenario.mode === 'on' ? 0 : 1,
    selected: false, sheet: null, applications: false, file: false,
  };
  const node = (role, fields = {}, children = []) => ({ role, enabled: true, actions: [], ...fields, children });
  const button = label => node('AXButton', { label, actions: ['AXPress'] });
  const row = () => node('AXRow', { url: 'file:///Applications/Modaliser.app', selected: state.selected, selectable: true },
    [node('AXCheckBox', { identifier: 'Modaliser_Toggle', value: state.value, actions: ['AXPress'] })]);
  const group = node('AXGroup', {}, [...(state.present ? [row()] : []), button('Add'), button('Remove')]);
  const pane = node('AXWindow', { title: 'Accessibility' }, [node('AXScrollArea', {}, [group])]);
  if (state.sheet) {
    const children = state.sheet === 'Choose' ? [
      node('AXRow', { url: 'file:///Applications', selectable: true, selected: state.applications }),
      node('AXRow', { url: 'file:///Applications/Modaliser.app', selectable: true, selected: state.file }), button('Open'),
    ] : [button(state.sheet)];
    pane.children.push(node('AXSheet', { title: state.sheet }, [node('AXGroup', {}, children)]));
  }
  const records = {};
  function number(n, key, parents = []) {
    records[key] = { ...n, key, parents };
    return { ...n, key, children: n.children.map((c, i) => number(c, `${key}.${i}`, [{ key, role: n.role }, ...parents])) };
  }
  const snapshot = { complete: true, frontPID: 7, settingsPID: 8, roots: [number(pane, '0')] };
  let reply;
  switch (request.operation) {
    case 'clock': reply = { uptime: 100 }; break;
    case 'identity': reply = scenario.identity; break;
    case 'snapshot': reply = snapshot; break;
    case 'select': case 'press': {
      const target = request.target, expected = records[target.key];
      assert(expected, 'target is present');
      assert.deepEqual(target.parents, expected.parents, 'complete ancestry reaches AXWindow');
      assert.deepEqual(request.identity, scenario.identity);
      assert.equal(request.codePID, 7); assert.equal(request.settingsPID, 8);
      assert(request.deadline > 100 && request.deadline < 116);
      const prefix = scenario.prefix ?? 'success';
      if (prefix === 'malformed') { console.error('not-json'); process.exit(1); }
      if (prefix === 'refused') process.exit(1);
      console.error(JSON.stringify({ phase: 'native-enter' }));
      if (prefix === 'entered') process.exit(1);
      const error = prefix === 'error' ? -25200 : 0;
      console.error(JSON.stringify({ phase: 'native-return', receipt: { error } }));
      if (prefix === 'process-failed') process.exit(1);
      reply = { error };
      if (error !== 0) break;
      if (request.operation === 'select') {
        if (!state.sheet) state.selected = true;
        else if (target.url === 'file:///Applications') state.applications = true;
        else state.file = true;
      } else if (target.identifier === 'Modaliser_Toggle') {
        state.value = 1 - state.value;
        if (scenario.later) state.sheet = 'Later';
      } else if (target.label === 'Remove') {
        if (scenario.confirmation && !state.sheet) state.sheet = 'Remove';
        else { state.present = false; state.sheet = null; }
      } else if (target.label === 'Add') state.sheet = 'Choose';
      else if (target.label === 'Open') { state.sheet = null; state.present = true; state.value = 0; }
      else if (target.label === 'Later') state.sheet = null;
      else throw Error('undeclared synthetic effect');
      break;
    }
    default: throw Error('undeclared native operation');
  }
  writeFileSync(statePath, JSON.stringify(state));
  console.log(JSON.stringify(reply));
}
