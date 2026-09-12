// Generates guest-only variants from a fresh build. No repository source edit.
// trace preserves behavior; focus changes only the selected-target focus branch.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const [input, output] = process.argv.slice(2);
const original = readFileSync(input, 'utf8');
const invocation = 'await host.commands.executeCommand(id);';
assert.equal(original.split(invocation).length, 2);
const traced = original.replace(invocation, `
            const trace = phase => require('node:fs').appendFileSync('/tmp/k41-adapter.jsonl', JSON.stringify({
                phase, id, time: Date.now(), valid: valid(), groupActive: groups.activeTabGroup === selector.group,
                target: { index: selector.index, name: selector.name }, selected: selectedIndex()
            }) + '\\n');
            trace('before');
            await host.commands.executeCommand(id);
            trace('settled');`);
assert.equal(traced.split('if (step === 0)').length, 2);
mkdirSync(output, { recursive: true });
writeFileSync(output + '/trace.js', traced);
writeFileSync(output + '/focus.js', traced.replace('if (step === 0)', 'if (true /* k41 guest experiment: focus every selected target */)'));
const loop = 'const tabBudget = selector.group.tabs.length;';
assert.equal(traced.split(loop).length, 2);
writeFileSync(output + '/prefocus.js', traced.replace(loop, `
        if (selectedIndex() !== selector.index) {
            const beforeIndex = selectedIndex();
            if (!await command('workbench.action.focusActiveEditorGroup', () =>
                groups.activeTabGroup === selector.group && selectedIndex() === beforeIndex)) return;
        }
        ${loop}`));
