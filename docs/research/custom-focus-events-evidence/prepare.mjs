import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
const original = readFileSync('/tmp/modaliser-k41/payload/config.scm', 'utf8');
assert.equal(original.split('(modaliser:start!').length, 2);
const hook = `(define k127-original-notify (code:current-vscode-notify-runner))
(code:current-vscode-notify-runner
  (lambda (peer method params)
    (if (string=? method "focus-editor")
        (focus-event-experiment-admit peer (cdr (assoc "token" params)))
        (k127-original-notify peer method params))))
(focus-event-experiment-start)

`;
writeFileSync(new URL('config.scm', import.meta.url), original.replace('(modaliser:start!', hook + '(modaliser:start!'));
