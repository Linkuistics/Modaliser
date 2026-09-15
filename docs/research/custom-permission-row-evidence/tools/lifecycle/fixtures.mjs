export const code = { pid: 10, start: '100:1', bundle: 'com.microsoft.VSCode' };
export const candidate = { pid: 20, start: '100:2', bundle: 'com.modaliser' };
export const harmless = { pid: 30, start: '100:3', bundle: 'fixture.harmless' };
export const interval = { startMs: 1000, endMs: 1400, code, candidate, window: '1' };
export const plan = [
  { phase: 'setup', startMs: 0, capMs: 1000 },
  { phase: 'measurement', startMs: 1000, capMs: 1500 },
  { phase: 'cleanup', startMs: 1500, capMs: 1800 },
];
export function fixture() {
  return [
    { kind: 'start', ms: 0, mode: 'synthetic', initialTargets: [] },
    { kind: 'ready', ms: 0 },
    { kind: 'app-launch', ms: 10, identity: code },
    { kind: 'app-launch', ms: 20, identity: candidate },
    { kind: 'window-observer', ms: 30, identity: code },
    { kind: 'deactivate', ms: 220, identity: code },
    { kind: 'activate', ms: 230, identity: { pid: 40, start: '99:1', bundle: 'fixture.other' } },
    { kind: 'activate', ms: 270, identity: code },
    { kind: 'app-launch', ms: 330, identity: harmless },
    { kind: 'app-exit', ms: 360, identity: harmless },
    ...Array.from({ length: 17 }, (_, i) => ({ kind: 'sample', ms: i * 100, startedMs: i * 100,
      frontmostStartedMs: i * 100, frontmostCompletedMs: i * 100,
      frontmost: i ? code : null, code: i ? code : null, candidate: i ? candidate : null, window: i ? '1' : null })),
    { kind: 'end', ms: 1700 },
  ].sort((a, b) => a.ms - b.ms).map(row => ({ ...row, wallMs: 100000 + row.ms }));
}
