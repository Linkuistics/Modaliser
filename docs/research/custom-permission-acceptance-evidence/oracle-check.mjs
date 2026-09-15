// Deliberate corruptions of a passing observation. No guest actions or writes.
import assert from 'node:assert/strict';
import { verifyCohort } from './settled-check.mjs';
import { verifyLifecycle } from './lifecycle.mjs';
import { workbench } from './evidence-check.mjs';

export function settledCounterexamples(result, states) {
  const mutations = [
    ['missing input', v => { v.result.phases.denied.input = []; }],
    ['uncompleted key', v => { delete v.result.phases.denied.input[1].ended; }],
    ['stale focus', v => { workbench(v.states.denied.after).focused = false; }],
    ['reused after snapshot', v => { v.states.denied.after = structuredClone(v.states.denied.before); }],
    ['contradictory trust journal', v => { v.states.denied.before.host.events.find(e => e.id === v.result.phases.denied.observation.id).trustedBefore = true; }],
    ['lost native interval', v => { v.result.phases.granted.keyboardAfter.probe.events.pop(); }],
    ['false input success', v => { v.states.denied.after.terminal = v.states.denied.before.terminal; }],
    ['duplicate terminal delivery', v => { v.states.denied.after.terminal += v.states.denied.after.terminal.split('\n').find(Boolean) + '\n'; }],
    ['future input', v => {
      const phase = v.states.denied, boundary = workbench(phase.before).time;
      for (const row of workbench(phase.after).events.filter(row => row.time > boundary)) row.time = Date.parse('2099-01-01');
      phase.after.terminal = phase.before.terminal + phase.after.terminal.slice(phase.before.terminal.length).trim()
        .split('\n').map(JSON.parse).map(row => JSON.stringify({...row, time: Date.parse('2099-01-01')})).join('\n') + '\n';
    }],
    ['terminal changed between settled phases', v => {
      for (const state of Object.values(v.states.denied)) {
        const doc = workbench(state); doc.active.elementId = 999;
        for (const row of doc.events) {
          if (row.active) row.active.elementId = 999;
          if (row.target) row.target.elementId = 999;
        }
        state.parts.result.terminals[0].token = 999;
      }
    }],
  ];
  for (const [name, mutate] of mutations) {
    const value = structuredClone({result, states}); mutate(value);
    assert.throws(() => verifyCohort(value.result, value.states), undefined, name);
  }
  return mutations.map(([name]) => name);
}
export function lifecycleCounterexamples(label, read, bounds) {
  const files = {};
  verifyLifecycle(label, name => files[name] ??= read(name), bounds);
  const at = (value, suffix) => value[label + suffix];
  const mutations = [
    ['missing actual permission changes', v => { delete at(v, '-stale').off; delete at(v, '-stale').on; }],
    ['missing trusted stale-list input', v => { workbench(at(v, '-stale-denied-state')).events = []; }],
    ['incomplete host journal', v => {
      const host = at(v, '-stale-restored-state').host; host.dropped = 1; host.events = host.events.filter(row => row.name === 'boot');
    }],
    ['reused lifecycle publications', v => {
      for (const [name, value] of Object.entries(v).filter(([name]) => name.endsWith('-state'))) {
        value.publication = 'reused'; value.runtime.sample = 'reused';
        value.captureStarted = 'invalid'; value.capturedAt = 'invalid';
      }
    }],
    ['stale painted retry', v => { v[label + '-retry-overlay-ocr'] = structuredClone(at(v, '-stale-overlay-ocr')); }],
    ['wrong image admission token', v => {
      at(v, '-retry-before-state').host.events.findLast(row => row.name === 'image-observed' && row.mapping).token = 999;
    }],
    ['peer return precedes entry', v => {
      const events = at(v, '-retry-before-state').peer.events;
      const entered = events.findLast(row => row.name === 'image-hook-enter');
      events.findLast(row => row.name === 'image-hook-return').sequence = entered.sequence - 1;
    }],
    ['notice missing trusted input', v => { workbench(at(v, '-tracking-typed-state')).events = []; }],
    ['stale input replay', v => { at(v, '-stale-restored-before-state').terminal += at(v, '-stale-denied-state').terminal.split('\n').find(Boolean) + '\n'; }],
  ];
  if (bounds) mutations.push(['lifecycle outside frozen interval', v => { at(v, '-stale').started = '2000-01-01T00:00:00Z'; }]);
  for (const [name, mutate] of mutations) {
    const value = structuredClone(files); mutate(value);
    assert.throws(() => verifyLifecycle(label, name => value[name], bounds), undefined, name);
  }
  return mutations.map(([name]) => name);
}
