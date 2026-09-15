import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readPhase } from '../archive/archive.mjs';

const integer = x => Number.isSafeInteger(x) && x >= 0;
function identity(value) {
  assert(value && Number.isSafeInteger(value.pid) && value.pid > 0
    && /^[1-9][0-9]*:[0-9]+$/.test(value.start) && typeof value.bundle === 'string', 'invalid process identity');
}
function same(actual, expected, label) {
  identity(actual); identity(expected);
  assert.deepEqual(actual, expected, label + ' identity changed');
}
const kinds = new Set(['start', 'ready', 'sample', 'app-launch', 'app-exit', 'activate',
  'deactivate', 'window-change', 'window-observer', 'baseline', 'error', 'end']);

// A phase list keeps one continuous monitor alive across separate archives.
// The external interval is a frozen input, never inferred from a passing prefix.
export function inspectLifecycle(directory, receipt, interval) {
  const result = { lifecycleComplete: false, reason: null, nativeQualification: false };
  try {
    const inputs = Array.isArray(directory) ? directory : [{ directory, receipt }];
    const phases = inputs.map(input => readPhase(input.directory, input.receipt));
    assert(phases.length > 0 && phases.every(p => p.sealed && p.reason !== 'error'), 'unsealed or failed lifecycle archive');
    if (phases.length > 1) {
      assert.deepEqual(phases.map(p => p.config.phase), ['setup', 'measurement', 'cleanup'], 'wrong lifecycle phases');
      for (let i = 1; i < phases.length; i++) {
        assert.equal(phases[i - 1].config.capMs, phases[i].config.startMs, 'phase gap');
      }
    }
    const rows = phases.flatMap(p => p.snapshots.flatMap(s => {
      assert(Array.isArray(s.lifecycle) && s.lifecycle.length > 0, 'missing lifecycle rows');
      for (const row of s.lifecycle) assert(integer(row.ms) && row.ms >= p.config.startMs
        && row.ms <= p.config.capMs, 'event outside lifecycle phase');
      return s.lifecycle;
    }));
    assert(integer(interval.startMs) && integer(interval.endMs) && interval.startMs < interval.endMs,
      'invalid protected interval');
    const measurement = phases.find(p => p.config.phase === 'measurement');
    assert(measurement && interval.startMs >= measurement.config.startMs && interval.endMs <= measurement.config.capMs,
      'protected interval outside measurement');
    identity(interval.code); identity(interval.candidate);
    assert(typeof interval.window === 'string' && /^[1-9][0-9]*$/.test(interval.window), 'invalid target window');
    assert(rows[0]?.kind === 'start' && rows[0].seq === 1, 'missing monitor start');
    assert(rows[0].initialTargets?.length === 0, 'monitor must start before target launches');
    assert(['synthetic', 'native'].includes(rows[0].mode), 'missing monitor mode');
    const session = rows[0].session;
    assert(typeof session === 'string' && session.length > 0, 'invalid session');
    let previous = -1;
    for (const [i, row] of rows.entries()) {
      assert.equal(row.version, 1, 'unknown monitor version');
      assert.equal(row.session, session, 'monitor session replaced');
      assert.equal(row.seq, i + 1, 'missing lifecycle sequence');
      assert(integer(row.ms) && row.ms >= previous && integer(row.wallMs), 'invalid monitor time');
      assert(kinds.has(row.kind), 'unknown monitor event');
      assert(row.kind !== 'start' || i === 0, 'second monitor start');
      assert(row.kind !== 'end' || i === rows.length - 1, 'events after monitor end');
      assert(row.kind !== 'error', 'monitor error: ' + row.reason);
      if (['app-launch', 'app-exit', 'activate', 'deactivate', 'window-observer'].includes(row.kind)) identity(row.identity);
      if (row.kind === 'baseline') {
        assert(Array.isArray(row.identities), 'invalid process baseline'); row.identities.forEach(identity);
      }
      if (row.kind === 'sample') assert(integer(row.startedMs) && integer(row.frontmostStartedMs)
        && integer(row.frontmostCompletedMs) && row.startedMs <= row.frontmostStartedMs
        && row.frontmostStartedMs <= row.frontmostCompletedMs && row.frontmostCompletedMs <= row.ms,
      'invalid sample timing');
      previous = row.ms;
    }
    assert(rows.at(-1).kind === 'end' && rows.at(-1).ms >= interval.endMs, 'missing interval end coverage');
    assert(rows.some(r => r.kind === 'ready' && r.ms < interval.startMs), 'missing monitor readiness');
    for (const target of [interval.code, interval.candidate]) {
      const launches = rows.filter(r => r.kind === 'app-launch' && r.ms < interval.startMs
        && r.identity.pid === target.pid && r.identity.start === target.start);
      assert(launches.length === 1, 'missing or duplicate target launch');
      same(launches[0].identity, target, 'launch');
      assert(!rows.some(r => r.kind === 'app-exit' && r.ms <= interval.startMs
        && r.ms >= launches[0].ms && r.identity.pid === target.pid), 'target exited before interval');
    }
    assert(rows.some(r => r.kind === 'window-observer' && r.ms < interval.startMs
      && r.identity.pid === interval.code.pid && r.identity.start === interval.code.start), 'missing native window subscription');
    const protectedRows = rows.filter(r => r.ms >= interval.startMs && r.ms <= interval.endMs);
    for (const row of protectedRows) {
      if (row.kind === 'deactivate' && row.identity.pid === interval.code.pid
        || row.kind === 'activate' && row.identity.pid !== interval.code.pid) assert.fail('focus departure');
      assert(row.kind !== 'window-change', 'target window event');
      if (['app-launch', 'app-exit'].includes(row.kind)
        && [interval.code.bundle, interval.candidate.bundle].includes(row.identity.bundle)) assert.fail('protected process lifecycle changed');
    }
    const samples = rows.filter(r => r.kind === 'sample');
    const before = samples.findLastIndex(r => r.ms <= interval.startMs);
    const after = samples.findIndex(r => r.startedMs >= interval.endMs);
    assert(before >= 0 && after >= before, 'missing interval start/end coverage');
    const covered = samples.slice(before, after + 1);
    assert(covered.at(-1).ms <= measurement.config.capMs, 'cleanup cannot complete measurement coverage');
    for (const [i, row] of covered.entries()) {
      same(row.frontmost, interval.code, 'frontmost');
      same(row.code, interval.code, 'Code');
      same(row.candidate, interval.candidate, 'candidate');
      assert.equal(row.window, interval.window, 'target window changed');
      assert(row.ms - row.startedMs <= 100, 'sample acquisition exceeds cadence');
      // Conservative acquisition bounds, not archive/completion cadence. A slow
      // AX read after frontmost acquisition must never conceal a missing sample.
      if (i > 0) assert(row.frontmostStartedMs > covered[i - 1].frontmostCompletedMs
        && row.frontmostCompletedMs - covered[i - 1].frontmostStartedMs <= 100, 'frontmost sample gap');
    }
    result.lifecycleComplete = true;
    result.samples = covered.length;
    result.mode = rows[0].mode;
    result.setupControlsRequired = true;
  } catch (error) { result.reason = error.message; }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') {
    console.log(`Read immutable lifecycle phase archives offline; never grants native qualification.
Usage: node read.mjs INPUT.json
INPUT contains phases: [{directory, receipt}], interval: {startMs,endMs,code,candidate,window}.
Each identity contains pid, kernel start seconds:microseconds, and bundle.
Paths resolve from the current working directory. See LIFECYCLE.md.
Exit 0: observed interval complete. Exit 1: refused. Exit 2: usage.
Example: node read.mjs /tmp/lifecycle-controls/positive/input.json`);
  } else if (args.length === 1 && !args[0].startsWith('--')) {
    try {
      const input = JSON.parse(readFileSync(args[0]));
      const result = inspectLifecycle(input.phases, undefined, input.interval);
      console.log(JSON.stringify(result)); process.exitCode = result.lifecycleComplete ? 0 : 1;
    } catch (error) {
      console.error(JSON.stringify({ code: 'INPUT_INVALID', reason: error.message })); process.exitCode = 1;
    }
  } else {
    console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2;
  }
}
