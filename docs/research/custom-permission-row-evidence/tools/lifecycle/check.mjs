import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readPhase } from '../archive/archive.mjs';
import { inspectArchive } from '../archive/read.mjs';
import { inspectLifecycle } from './read.mjs';

export function inspectRun(input) {
  const lifecycle = inspectLifecycle(input.lifecycle, undefined, input.interval);
  const worker = inspectArchive(input.worker.directory, input.worker.receipt);
  const setupControls = { observed: false, native: false, reason: null };
  try {
    const setup = readPhase(input.lifecycle[0].directory, input.lifecycle[0].receipt);
    assert.equal(setup.config.phase, 'setup', 'controls must be in setup');
    const rows = setup.snapshots.flatMap(s => s.lifecycle);
    const equals = (a, b) => a && b && a.pid === b.pid && a.start === b.start && a.bundle === b.bundle;
    const departure = rows.find(r => r.kind === 'deactivate' && equals(r.identity, input.interval.code));
    assert(departure, 'missing setup departure');
    assert(rows.some(r => r.kind === 'activate' && r.ms > departure.ms && equals(r.identity, input.interval.code)),
      'missing setup return');
    assert(input.controlProcess && ![input.interval.code.pid, input.interval.candidate.pid].includes(input.controlProcess.pid),
      'control process must be separate');
    const launch = rows.find(r => r.kind === 'app-launch' && equals(r.identity, input.controlProcess));
    assert(launch, 'missing harmless process launch');
    assert(rows.some(r => r.kind === 'app-exit' && r.ms > launch.ms && equals(r.identity, input.controlProcess)),
      'missing harmless process exit');
    setupControls.observed = true;
    setupControls.native = rows[0]?.mode === 'native';
  } catch (error) { setupControls.reason = error.message; }
  return { lifecycle, worker, setupControls,
    consistent: lifecycle.lifecycleComplete && worker.archiveConsistent && worker.workerComplete && setupControls.observed,
    // Source/control origin, full frozen startup/readiness and real native
    // positive controls remain obligations of the consuming k209 instrument.
    nativeAdmission: false, nativeQualification: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') {
    console.log(`Check composed lifecycle and raw/causal archives offline. Never admits a native run.
Usage: node check.mjs INPUT.json
INPUT: lifecycle [{directory,receipt}], worker {directory,receipt}, interval, controlProcess.
All paths resolve from the working directory. See LIFECYCLE.md for identity and archive contracts.
Exit 0: consistent complete evidence and setup control shapes. Exit 1: refused. Exit 2: usage.
Example: node check.mjs /tmp/lifecycle-controls/positive/input.json`);
  } else if (args.length === 1 && !args[0].startsWith('--')) {
    try {
      const result = inspectRun(JSON.parse(readFileSync(args[0])));
      console.log(JSON.stringify(result)); process.exitCode = result.consistent ? 0 : 1;
    } catch (error) {
      console.error(JSON.stringify({ code: 'INPUT_INVALID', reason: error.message })); process.exitCode = 1;
    }
  } else {
    console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2;
  }
}
