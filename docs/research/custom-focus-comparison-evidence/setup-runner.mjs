// Guest-only setup supervisor. Its child return record, not the outer launcher,
// establishes whether a process query, termination or launch actually returned.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const [id, step, pid] = process.argv.slice(2);
assert(/^[a-z0-9-]+$/.test(id ?? ''));
assert(['pid','terminate','launch'].includes(step));
assert(step !== 'terminate' || /^\d+$/.test(pid ?? ''));
const command = step === 'pid' ? '/usr/bin/pgrep' : step === 'terminate' ? '/bin/kill' : '/usr/bin/open';
const args = step === 'pid' ? ['-fx','/Applications/Modaliser.app/Contents/MacOS/Modaliser'] :
  step === 'terminate' ? ['-TERM',pid] : ['/Applications/Modaliser.app'];
const started = Date.now();
const result = spawnSync(command,args,{encoding:'utf8'});
writeFileSync(`/tmp/k117-setup-${id}.json`, JSON.stringify({id,step,command,args,started,ended:Date.now(),
  status:result.status,signal:result.signal,error:result.error?.message ?? null,
  stdout:result.stdout,stderr:result.stderr}) + '\n');
process.exit(0);
