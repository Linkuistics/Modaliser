import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
const groups = {
  calls: [
    ['companion-layout', 'layout-held', 'cancel'],
    ['companion-validation', 'layout-validate-held', 'cancel'],
    ['navigation-disconnect', 'command-held', 'disconnect'],
    ['preparation-read-cancel', 'image-read', 'cancel'],
    ['queued-native-disconnect', 'native-queue', 'disconnect'],
    ['prepared-target-cancel', 'prepared-return', 'cancel'],
    ['entered-native-disconnect', 'focus-return', 'disconnect'],
    ['hook-return-disconnect', 'hook-held', 'disconnect'],
    ['activation-return-disconnect', 'activation-held', 'disconnect'],
  ],
  ownership: [
    ['queued-supersession', 'native-queue', 'supersede'],
    ['stale-peer-return', 'image-read', 'stale-return'],
    ['native-application-departure', 'command-held', 'application'],
  ],
  replies: ['opened', 'returned', 'released'],
};
const group = process.argv[2];
assert(Object.hasOwn(groups, group));
for (const trial of groups[group]) {
  for (const args of [['fresh.mjs'], group === 'replies' ? ['lost-reply-trial.mjs', trial] : ['matrix-trial.mjs', ...trial]]) {
    const result = spawnSync(process.execPath, [new URL(args[0], import.meta.url).pathname, ...args.slice(1)], { stdio: 'inherit' });
    assert.equal(result.status, 0, args.join(' '));
  }
}
