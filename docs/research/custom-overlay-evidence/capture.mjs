import { run } from './drive.mjs';
import { readFileSync } from 'node:fs';

const [sample, mode = 'read'] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(sample ?? '') || !['read','listen'].includes(mode)) throw new Error('sample [read|listen]');
const output = new URL('./', import.meta.url);
// Bounded retries of the read-only test launcher, never native activation retries.
// Each attempt has its own output path and the ledger keeps every exit result.
function launch(stage, remote) {
  for(let attempt=1; attempt<=3; attempt++) {
    const id = `${sample}-${stage}-${attempt}`;
    try {
      try {
        run('file','exec',`/tmp/k57-node /tmp/k57-sample-runner.mjs ${id} ${stage} ${mode}`,'--timeout','12');
      } catch(error) {
        // The outer launcher is not the sampler's completion authority. The
        // child-status record below exists only after spawnSync really returns.
        console.error(`${id}: outer launcher failed; requiring child exit record`);
      }
      const record=new URL(`${sample}-${stage}-completion.json`,output).pathname;
      run('file','download',`/tmp/k57-complete-${id}.json`,record);
      const completed=JSON.parse(readFileSync(record,'utf8'));
      if(completed.id!==id || completed.stage!==stage || completed.status!==0 ||
        completed.signal!==null || completed.error!==null || completed.output!==remote(id)) {
        throw new Error('sampler did not complete successfully');
      }
      run('file','download',remote(id),new URL(`${sample}-${stage}.json`,output).pathname);
      return;
    } catch(error) {
      if(attempt===3) throw error;
      console.error(`${id}: launcher failed; reading again`);
    }
  }
}
launch('runtime',
  id => `/tmp/k43-runtime-${id}.json`);
launch('state',
  id => `/tmp/k57-${id}.json`);
run('screen','capture','-o',new URL(`${sample}.png`,output).pathname);
console.log(sample);
