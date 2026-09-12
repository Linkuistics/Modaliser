// Reproducible TestAnyware invocation ledger, restricted to this owned clone.
import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const args = [...process.argv.slice(2), '--vm', 'custom-focus-k41', '--json'];
const started = new Date().toISOString();
const result = spawnSync('testanyware', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
const record = { started, ended: new Date().toISOString(), args, status: result.status,
  stdout: result.stdout, stderr: result.stderr, error: result.error?.message };
appendFileSync(fileURLToPath(new URL('./actions.jsonl', import.meta.url)), JSON.stringify(record) + '\n');
process.stdout.write(result.stdout ?? '');
process.stderr.write(result.stderr ?? '');
process.exit(result.status ?? 1);
