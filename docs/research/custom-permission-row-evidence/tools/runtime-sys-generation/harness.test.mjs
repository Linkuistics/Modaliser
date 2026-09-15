import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtempSync, realpathSync, writeFileSync, readFileSync, mkdirSync, symlinkSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

test('owned generation can enter cached mode but refuses aliased config', () => {
  const root = realpathSync.native(mkdtempSync('/tmp/k257-harness-test-'));
  try {
    const main = join(root, 'main.swift'), exe = process.env.HARNESS_EXECUTABLE ?? join(root, 'runtime-sys');
    writeFileSync(main, readFileSync('Sources/Modaliser/SysSync.swift', 'utf8') + '\n' + readFileSync(new URL('./Harness.swift', import.meta.url), 'utf8'));
    const build = process.env.HARNESS_EXECUTABLE ? {status: 0} : spawnSync('/Applications/Xcode.app/Contents/Developer/Toolchains/XcodeDefault.xctoolchain/usr/bin/swiftc', ['-sdk', '/Applications/Xcode.app/Contents/Developer/Platforms/MacOSX.platform/Developer/SDKs/MacOSX.sdk', '-target', 'arm64-apple-macosx14.0', '-module-cache-path', join(root, 'module-cache'), main, '-o', exe], { cwd: root, encoding: 'utf8', timeout: 30000, env: { PATH: '/usr/bin:/bin', LANG: 'C' } });
    assert.equal(build.status, 0, build.stderr);
    const bundle = join(root, 'bundle'), config = join(root, 'config');
    mkdirSync(bundle); writeFileSync(join(bundle, 'fixture.scm'), 'original');
    const run = (verb, path) => spawnSync(exe, [verb, bundle, path], { cwd: root, encoding: 'utf8', timeout: 30000, env: { PATH: '/usr/bin:/bin', LANG: 'C' } });
    const generated = run('generate', config); assert.equal(generated.status, 0, generated.stderr);
    writeFileSync(join(config, 'sys/scheme/fixture.scm'), 'changed');
    const cached = run('cached', config); assert.equal(cached.status, 0, cached.stderr);
    assert.equal(cached.stdout, generated.stdout);
    assert.equal(readFileSync(join(config, 'sys/scheme/fixture.scm'), 'utf8'), 'changed');
    const alias = join(root, 'alias'); symlinkSync(config, alias);
    const denied = run('cached', alias); assert.equal(denied.status, 1); assert.match(denied.stderr, /OwnedScratchRequired/);
    const parentAlias = join(root, 'parent-alias'); symlinkSync(root, parentAlias);
    assert.equal(run('generate', join(parentAlias, 'new')).status, 1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
