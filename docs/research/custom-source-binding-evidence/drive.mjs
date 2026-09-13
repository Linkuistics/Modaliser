// This experiment owns exactly this guest. Never fall back to a default VM.
import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function run(...args) {
  const started = new Date().toISOString();
  const argv = [...args, '--vm', 'custom-source-binding-k133', '--json'];
  const result = spawnSync('testanyware', argv, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  appendFileSync(new URL('resumed-actions.jsonl', import.meta.url), JSON.stringify({
    started, ended: new Date().toISOString(), args: argv, status: result.status,
    stdout: result.stdout, stderr: result.stderr, error: result.error?.message,
  }) + '\n');
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stdout + result.stderr);
  const response = JSON.parse(result.stdout);
  if (!response.ok || response.timed_out || (response.exit_code !== undefined && response.exit_code !== 0)) {
    const error = new Error(result.stdout);
    error.response = response;
    throw error;
  }
  return response;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(run(...process.argv.slice(2))));
}
