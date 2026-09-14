// Run after a verified fresh Code process. The next trial checks fresh bytes.
import { run } from './drive.mjs';
import { pause } from './control.mjs';
run('input', 'click', '470', '108');
run('input', 'key', 'f8');
await pause(700);
run('input', 'type', 'ELECTRON_RUN_AS_NODE=1 "/Applications/Visual Studio Code.app/Contents/MacOS/Code" /tmp/k141-terminal.mjs');
run('input', 'key', 'return');
await pause(700);
