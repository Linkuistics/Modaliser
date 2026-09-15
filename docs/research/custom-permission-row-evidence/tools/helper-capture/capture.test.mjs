import { test } from 'node:test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, verifyCase } from './controls.mjs';

const root = mkdtempSync(join(tmpdir(), 'k218-red-green-'));
for (const capture of ['success', 'failure']) {
  test(`full launcher remove capture ${capture}`, () => {
    const scenario = { mode: 'remove', capture, expectedActions: ['file:///Applications/Modaliser.app', 'Remove'] };
    verifyCase(launch(join(root, capture), scenario, process.env.HELPER_TEST_LAUNCHER), scenario);
  });
}
