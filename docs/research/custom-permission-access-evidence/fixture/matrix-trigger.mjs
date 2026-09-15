// One guest-local test driver removes host process-launch latency from ordering.
// It observes actual held wrappers, then invokes a fault or publishes a control.
import assert from 'node:assert/strict';
import net from 'node:net';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';

const spec = JSON.parse(Buffer.from(process.argv[2], 'base64').toString());
const destination = `/tmp/k154-trigger-${spec.id}`;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const host = () => JSON.parse(readFileSync('/tmp/k141-events.json'));
async function peer(action = 'snapshot', request) {
  return await new Promise((resolve, reject) => {
    const socket = net.createConnection(spec.peer);
    let bytes = '';
    socket.setTimeout(1000, () => socket.destroy(new Error('trigger peer timeout')));
    socket.on('error', reject);
    socket.on('connect', () => socket.write(JSON.stringify(request ?? { op: 'k141-control', action }) + '\n'));
    socket.on('data', chunk => {
      bytes += chunk;
      const end = bytes.indexOf('\n');
      if (end >= 0) { socket.destroy(); resolve(JSON.parse(bytes.slice(0, end))); }
    });
  });
}
const observations = [];
writeFileSync(destination + '-ready', 'ready');
const deadline = Date.now() + 20000;
let observed;
while (Date.now() < deadline) {
  const value = host();
  const field = { 'command-held': 'commandHeld', 'hook-held': 'hookHeld', 'activation-held': 'activationHeld', 'layout-held': 'layoutHeld', 'layout-validate-held': 'layoutHeld' }[spec.stage];
  const remote = field ? await peer() : undefined;
  if (field ? remote[field] : value.lifetime.held.includes(spec.stage)) {
    observed = { host: value, peer: remote, time: Date.now() };
    break;
  }
  await pause(10);
}
assert(observed, 'actual wrapper never reached its held boundary');
let late;
if (spec.lateLayout) {
  await peer('hold-layout');
  const key = (await peer()).image;
  let reply;
  void peer('snapshot', { op: 'image-validate', key, token: spec.token })
    .then(value => { reply = value; }, error => { reply = { error: String(error) }; });
  const lateDeadline = Date.now() + 500;
  while (Date.now() < lateDeadline && !reply && !(await peer()).layoutHeld) await pause(5);
  late = { host: host(), peer: await peer(), reply, time: Date.now() };
  await peer('release-hook');
}
for (const [index, action] of spec.actions.entries()) {
  if (action.remote) {
    observations.push({ action, peer: await peer(action.remote), host: host(), time: Date.now() });
  } else {
    const id = `${spec.id}-${index}`;
    writeFileSync(destination + '-command', JSON.stringify({ ...action, id }));
    renameSync(destination + '-command', '/tmp/k141-command.json');
    let returned = false;
    while (Date.now() < deadline) {
      const value = host();
      if (value.events.some(event => event.name === 'command-return' && event.id === id)) {
        observations.push({ action, host: value, time: Date.now() });
        returned = true;
        break;
      }
      await pause(10);
    }
    assert(returned, 'published control did not return');
  }
}
writeFileSync(destination + '-result-next', JSON.stringify({ spec, observed, observations, late }));
renameSync(destination + '-result-next', destination + '.json');
