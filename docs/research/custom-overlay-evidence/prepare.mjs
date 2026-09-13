// Generates guest-only variants from retained original companion bytes.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const original = '/tmp/modaliser-k41/payload';
const stage = new URL('./fixture/', import.meta.url);
mkdirSync(stage, {recursive:true});
function change(name, needle, replacement) {
  const text = readFileSync(`${original}/companion/out/src/${name}`, 'utf8');
  assert.equal(text.split(needle).length, 2, `${name} exact patch point`);
  writeFileSync(new URL(name, stage), text.replace(needle, replacement));
}
change('editorActivation.js',
  '                return;\n            }\n            const count = selector.group.tabs.length;',
  '                if (valid() && groups.activeTabGroup === selector.group && selectedIndex() === selector.index) {\n' +
  '                    await selector.nativeExperiment?.(valid, cancellation.signal);\n' +
  '                }\n                return;\n            }\n            const count = selector.group.tabs.length;');
change('extension.js', 'const listener = (0, server_1.createServer)(env, registry);',
  'require("./bridge.cjs").install(vscode, context, socketPath, env, registry);\n    ' +
  'const listener = (0, server_1.createServer)(env, registry);');
change('server.js', 'void (0, dispatch_1.dispatch)(env, registry, line).then(',
  'if (env.nativeExperiment?.(line, socket)) return;\n            void (0, dispatch_1.dispatch)(env, registry, line).then(');

const config = readFileSync(`${original}/config.scm`, 'utf8');
const hook = `(import (modaliser shell))
(define experiment-original-notify (code:current-vscode-notify-runner))
(code:current-vscode-notify-runner
  (lambda (peer method params)
    (if (string=? method "focus-editor")
      (run-shell-async
        (string-append "exec /tmp/k57-native --owned-guest '" (sq-escape peer)
          "' " (number->string (cdr (assoc "token" params)))
          " >> /tmp/k57-native.jsonl 2>> /tmp/k57-native-errors.txt")
        (lambda (status out err) #f))
      (experiment-original-notify peer method params))))

`;
assert.equal(config.split('(modaliser:start!').length, 2);
writeFileSync(new URL('config.scm',stage), config.replace('(modaliser:start!', hook+'(modaliser:start!'));
