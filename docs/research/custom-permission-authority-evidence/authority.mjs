// Exact controller seams schedule source work; only real Settings input revokes.
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { run } from './drive.mjs';
import { control, pause, snapshot } from './control.mjs';
import { peer, parts } from './guest.mjs';
import { stimulus } from './cohort.mjs';
import { press } from './layout-trial.mjs';

const root = new URL('.', import.meta.url);
export async function until(predicate, reason) {
  for (let n = 0; n < 75; n++) {
    const value = snapshot();
    assert.equal(value.error, null);
    if (predicate(value)) return value;
    await pause(200);
  }
  assert.fail(reason);
}
export async function departure() {
  await control('depart-app');
  await until(h => !h.bindingRunning && !h.watching, 'departure drains old source');
  run('file', 'exec', 'open -a "Visual Studio Code"', '--detach', '--timeout', '2');
  await pause(500);
  await press('f8');
}
export async function authority(label) {
  assert(/^[a-z-]+$/.test(label));
  const path = new URL(label + '-authority.json', root);
  assert(!existsSync(path), 'never replace an observed attempt');
  const result = { label, started: new Date().toISOString(), cases: [] };
  const save = () => writeFileSync(path, JSON.stringify(result, null, 2) + '\n');
  save();
  for (const kind of ['ready', 'read', 'publication', 'tracking']) {
    await departure();
    const savedPeer = peer();
    const token = parts(savedPeer).result.editors[0].token;
    const item = { kind, peer: savedPeer, token, started: new Date().toISOString(), snapshots: [] };
    result.cases.push(item); save();
    const take = async name => {
      const host = await control('snapshot');
      item.snapshots.push({ name, host, capturedAt: new Date().toISOString() }); save();
      return host;
    };
    const sample = async name => { await control('permission-sample'); await control('keyboard-sample'); return take(name); };
    const switchTo = mode => { item[mode] = stimulus(mode); save(); };
    await take('start');
    await control('hold', { stage: 'source-return' });
    if (kind === 'read') await control('hold', { stage: 'source-read' });
    if (kind === 'publication') await control('hold', { stage: 'source-publication' });
    await control('prepare', { peer: savedPeer });
    await until(h => kind === 'read' ? h.lifetime.held.includes('source-read') :
      kind === 'publication' ? h.lifetime.held.includes('source-publication') : h.ready, 'acquisition reaches its exact seam');
    await take('acquired');
    if (kind === 'read') { await control('admit', { peer: savedPeer, token }); await take('early-row'); }
    if (kind === 'tracking') {
      run('input', 'mouse-down', '1674', '14'); await pause(150); run('input', 'mouse-up', '1674', '14'); await pause(400);
      item.menuOpen = run('screen', 'find-text', 'Quit Modaliser'); save();
      assert(item.menuOpen.detections.some(row => row.text === 'Quit Modaliser'));
    }
    switchTo('off');
    if (kind === 'tracking') {
      await pause(10000);
      item.menuHeld = run('screen', 'find-text', 'Quit Modaliser');
      item.expiredUI = run('agent', 'snapshot', '--mode', 'interact'); save();
      run('screen', 'capture', '-o', new URL(label + '-tracking-expired.png', root).pathname);
      assert(item.menuHeld.detections.some(row => row.text === 'Quit Modaliser'));
      run('input', 'mouse-down', '1674', '14'); await pause(150); run('input', 'mouse-up', '1674', '14'); await pause(400);
    }
    await until(h => h.permissionDenied && !h.ready && !h.bindingWanted &&
      h.lifetime.held.includes(kind === 'read' ? 'source-read' : 'source-return'), 'observed denial revokes before held work returns');
    await sample('denied');
    if (kind === 'publication') {
      await control('release', { stage: 'source-publication' });
      await take('stale-publication-released');
    }
    switchTo('on'); await pause(500); await sample('restored');
    if (kind === 'ready') {
      // A new listing waits behind a real old worker. A second loss must erase
      // that intent even though the first denial remains latched.
      await control('prepare', { peer: savedPeer }); await take('pending-retry');
      item.offAgain = stimulus('off'); save(); await pause(500); await sample('denied-again');
      item.onAgain = stimulus('on'); save(); await pause(500); await sample('restored-again');
    }
    await control('admit', { peer: savedPeer, token }); await take('old-row-refused');
    if (kind === 'read') {
      await control('release', { stage: 'source-read' });
      await until(h => h.lifetime.held.includes('source-return'), 'real wrapper reaches return after read gate is released');
      await take('read-released');
    }
    await control('release', { stage: 'source-return' });
    await until(h => !h.bindingRunning, 'real source worker returns');
    await take('returned');
    await until(h => !h.watching && !h.axWatching, 'subscriptions drain after actual work and notice');
    await take('drained');
    item.ended = new Date().toISOString(); save();
    console.log(label + ': ' + kind);
  }
  result.ended = new Date().toISOString(); save();
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await authority(process.argv[2] ?? 'final');
