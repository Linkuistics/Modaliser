// GUI measurement timing only. The automatic focus path contains no sleeps.
import { spawnSync } from 'node:child_process';
import { run } from './drive.mjs';

const [name, action = 'overlay', start = 'selected'] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(name ?? '') || !['overlay','native'].includes(action) ||
    !['hidden','selected'].includes(start)) throw new Error('name [overlay|native] [hidden|selected]');
const capture = sample => {
  const result = spawnSync(process.execPath,[new URL('./capture.mjs',import.meta.url).pathname,sample,'listen'], {stdio:'inherit'});
  if(result.status !== 0) throw new Error(`capture failed: ${sample}`);
};
const render = () => new Promise(resolve => setTimeout(resolve,600));
if(start === 'hidden') { run('input','click','757','140'); await render(); }
run('input','key','f7');
await render();
run('input','type',name.toUpperCase().replaceAll('-','_'));
await render();
run('input','key','down');
await render();
capture(`${name}-start`);
if(action === 'overlay') {
  run('input','key','f6');
  await render();
  run('screen','capture','-o',new URL(`${name}-overlay.png`,import.meta.url).pathname);
  run('input','key','h');
} else {
  // A separate native AX control, independent of the overlay handoff. F9 is
  // merely the ordinary Code focus command; it is not a native focus setter.
  run('input','key','f9');
  await render();
  const output = `/tmp/k57-control-${name}.json`;
  run('file','exec',`/tmp/k57-ax-control --owned-guest 778 '[Extension Development Host] focus.svg — k41-project' self > ${output} && test -s ${output}`,'--timeout','8');
  run('file','download',output,new URL(`${name}-native.json`,import.meta.url).pathname);
}
await render();
capture(`${name}-before`);
run('input','key','space');
await render();
capture(`${name}-after`);
