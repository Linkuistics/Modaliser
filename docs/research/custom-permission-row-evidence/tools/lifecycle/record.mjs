import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PhaseWriter } from '../archive/archive.mjs';

// One owner, continuous sequence, independent archive roots. A failure leaves
// the prefix in place and poisons the recorder; it cannot resume or retry.
export class LifecycleRecorder {
  #root; #plan; #writers; #phase = 0; #last = -1; #sequence = 0; #closed = false; #failed = false; #published = false; #receipts = [];
  constructor(root, plan) {
    assert.deepEqual(plan.map(p => p.phase), ['setup', 'measurement', 'cleanup']);
    for (let i = 1; i < plan.length; i++) assert.equal(plan[i - 1].capMs, plan[i].startMs, 'phase gap');
    assert.equal(plan[0].startMs, 0);
    mkdirSync(root);
    this.#root = root; this.#plan = structuredClone(plan);
    this.#writers = plan.map(p => new PhaseWriter(root, { ...p,
      witnessAfterSequence: '0', deliveryAfterSequence: '0' }));
  }
  append(row) {
    try {
      assert(!this.#closed, 'recorder closed; preserve prefix');
      assert(Number.isSafeInteger(row.ms) && row.ms >= this.#last, 'event time reversed');
      assert.equal(row.seq, this.#sequence + 1, 'missing lifecycle sequence');
      assert(row.ms <= this.#plan.at(-1).capMs, 'event exceeds declared cap');
      while (this.#phase < 2 && row.ms >= this.#plan[this.#phase].capMs) {
        this.#receipts.push(this.#writers[this.#phase].seal({ endedMs: this.#plan[this.#phase].capMs, reason: 'deadline' }));
        this.#phase++;
      }
      this.#writers[this.#phase].append({ lifecycle: [row] }, { startedMs: row.ms, completedMs: row.ms });
      this.#sequence = row.seq; this.#last = row.ms;
      if (row.kind === 'end') {
        assert.equal(this.#phase, 2, 'monitor ended before cleanup');
        this.#receipts.push(this.#writers[2].seal({ endedMs: row.ms, reason: 'completed' }));
        this.#closed = true;
      }
    } catch (error) { this.#closed = true; this.#failed = true; throw error; }
  }
  finish() {
    assert(!this.#failed && !this.#published && this.#closed && this.#receipts.length === 3,
      'missing monitor end or failed recorder; retain incomplete phases');
    const phases = this.#receipts.map((receipt, i) => ({ phase: this.#plan[i].phase, receipt }));
    writeFileSync(join(this.#root, 'receipts.json'), JSON.stringify(phases, null, 2) + '\n', { flag: 'wx' });
    this.#published = true;
    return structuredClone(this.#receipts);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') {
    console.log(`Archive lifecycle JSONL independently into new setup/measurement/cleanup directories.
Usage: node record.mjs STREAM_OR_MINUS NEW_OUTPUT_ROOT PLAN.json
PLAN is three {phase,startMs,capMs} objects, contiguous on monitor elapsed milliseconds.
Minus reads stdin incrementally. Every event gets an exclusive gzip snapshot and digest receipt.
One writer; existing output refuses. Errors retain partial archives; never resume them.
Exit 0: stream ended and receipts sealed. Exit 1: incomplete/failure. Exit 2: usage.
Example: node record.mjs /tmp/lifecycle.jsonl /tmp/new-lifecycle /tmp/plan.json
See LIFECYCLE.md. This does not launch a monitor or allocate a guest.`);
  } else if (args.length === 3 && !args[0].startsWith('--')) {
    try {
      const recorder = new LifecycleRecorder(args[1], JSON.parse(readFileSync(args[2])));
      const lines = createInterface({ input: args[0] === '-' ? process.stdin : createReadStream(args[0]), crlfDelay: Infinity });
      for await (const line of lines) recorder.append(JSON.parse(line));
      console.log(JSON.stringify({ receipts: recorder.finish(), nativeQualification: false }));
    } catch (error) {
      console.error(JSON.stringify({ code: 'RECORDING_FAILED', reason: error.message })); process.exitCode = 1;
    }
  } else {
    console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help.' })); process.exitCode = 2;
  }
}
