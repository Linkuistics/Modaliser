import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { sampleUntil } from './sampling.mjs';
import { writeSnapshot, readSnapshot } from '../custom-permission-entry-recorder/snapshot.mjs';

const directory = mkdtempSync(join(tmpdir(), 'k185-driver-'));
try {
  const source = readFileSync(new URL('entry.mjs', import.meta.url), 'utf8');
  const body = source.slice(source.indexOf('const until ='), source.indexOf('const departure ='));
  assert(body.includes("preserve('timeout')"));
  for (const scenario of ['satisfied', 'timeout', 'instrument-error']) {
    let clock = 0;
    const result = { waits: [], failures: [] };
    const value = { error: scenario === 'instrument-error' ? 'native failure' : null, observed: scenario };
    const until = new Function('performance', 'snapshot', 'guard', 'assert', 'pause', 'plan', 'result', 'save', 'writeSnapshot', 'fileURLToPath', 'directory', body + '; return until;')(
      { now: () => clock }, () => value, () => {}, assert, async ms => { clock += ms; },
      { stateWaitMilliseconds: 400 }, result, () => {}, writeSnapshot, fileURLToPath, pathToFileURL(directory + '/'));
    if (scenario === 'satisfied') await until(() => true, scenario);
    else await assert.rejects(() => until(() => false, scenario));
    assert.equal(result.waits.length, 1);
    assert.deepEqual(readSnapshot(directory, result.waits[0]).host, value);
    assert.equal(result.waits[0].outcome, scenario);
    rmSync(join(directory, result.waits[0].file));
  }
  for (const cost of [100, 6000, 180001]) {
    let clock = 0;
    const starts = [];
    await sampleUntil(async () => { starts.push(clock); clock += cost; }, 180000, 5000,
      () => clock, async ms => { clock += ms; });
    assert(starts.length > 0 && starts.every(start => start < 180000));
    assert(clock >= 180000);
    assert(clock <= 180000 + cost);
  }
  console.log('Satisfied/error/timeout wait observations retained; fast/slow/crossing samples stop without a late start.');
} finally { rmSync(directory, { recursive: true, force: true }); }
