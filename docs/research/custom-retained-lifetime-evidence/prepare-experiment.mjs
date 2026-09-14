// Copy immutable predecessors and add controlled-call observation only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const here = resolve('docs/research/custom-retained-lifetime-evidence');
const source = resolve('docs/research/custom-selection-readiness-evidence');
const subjects = ['FocusExperiment.swift', 'BindingObservation.swift', 'SourceWire.swift', 'SwiftCarrier.swift',
  'ImageObservation.swift', 'ImagePreparation.swift', 'ImageWire.swift'];
const hashes = {};
for (const name of subjects) {
  assert(!existsSync(resolve(here, name)), 'preserve existing candidate ' + name);
  const bytes = readFileSync(resolve(source, name));
  hashes[name] = createHash('sha256').update(bytes).digest('hex');
  writeFileSync(resolve(here, name), bytes);
}
function change(file, from, to) {
  const path = resolve(here, file);
  const text = readFileSync(path, 'utf8');
  assert.equal(text.split(from).length, 2, 'one instrumentation site: ' + file);
  writeFileSync(path, text.replace(from, to));
}
change('BindingObservation.swift', '    if error == .noValue',
  '    LifetimeProbe.shared.checkpoint("source-read")\n    if error == .noValue');
change('BindingObservation.swift', '  var elapsed: Double',
  '  deinit { LifetimeProbe.shared.releasedObject("source-observation") }\n\n  var elapsed: Double');
change('ImageObservation.swift', '    if error == .invalidUIElement',
  '    LifetimeProbe.shared.checkpoint("image-read")\n    if error == .invalidUIElement');
change('ImageObservation.swift', '  func checkBudget() throws {',
  '  deinit { LifetimeProbe.shared.releasedObject("image-observation") }\n\n  func checkBudget() throws {');
change('ImagePreparation.swift', '        try imageRequire(result == .success',
  '        LifetimeProbe.shared.checkpoint("focus-return")\n        try imageRequire(result == .success');
change('SwiftCarrier.swift', '                scheduleNative { [prepare, observe] in',
  '                scheduleNative { [prepare, observe] in\n                    LifetimeProbe.shared.checkpoint("native-queue")');
change('SwiftCarrier.swift', '        } catch {\n            scope.cancel()',
  '        } catch {\n            observe("transport-stopped", target.token)\n            scope.cancel()');
change('FocusExperiment.swift', '            value["originWanted"] = state { originWanted }',
  '            value["originWanted"] = state { originWanted }\n            value["watching"] = !workspaceObservers.isEmpty\n            value["generation"] = generation\n            value["lifetime"] = LifetimeProbe.shared.snapshot()');
change('FocusExperiment.swift', '        case "snapshot": break',
  '        case "hold": if let stage = command["stage"] as? String { LifetimeProbe.shared.arm(stage) }\n        case "release": if let stage = command["stage"] as? String { LifetimeProbe.shared.release(stage) }\n        case "snapshot": break');
change('FocusExperiment.swift', '        defer {\n            wire?.close()',
  '        defer {\n            LifetimeProbe.shared.checkpoint("source-return")\n            wire?.close()');
for (const name of ['drive.mjs', 'guest.mjs', 'control.mjs', 'capture.mjs', 'fixtures.mjs', 'trial.mjs',
  'trial-maximized.mjs', 'terminal-start.mjs', 'ui.mjs', 'config.scm']) {
  const text = readFileSync(resolve(source, name), 'utf8').replaceAll('custom-selection-readiness-k147', 'custom-retained-lifetime-k148');
  writeFileSync(resolve(here, name), text);
}
cpSync(resolve(source, 'fixture'), resolve(here, 'fixture'), { recursive: true });
let build = readFileSync(resolve(source, 'build.mjs'), 'utf8')
  .replaceAll('custom-selection-readiness-evidence', 'custom-retained-lifetime-evidence')
  .replaceAll('K147', 'K148').replaceAll('modaliser-k147', 'modaliser-k148');
build = build.replace("'K148ImagePreparation.swift']", "'K148ImagePreparation.swift', 'K148LifetimeProbe.swift']")
  .replace('  during = inventory();', "  cpSync(resolve(here, 'LifetimeProbe.swift'), generated[9]);\n  during = inventory();");
writeFileSync(resolve(here, 'build.mjs'), build);
writeFileSync(resolve(here, 'predecessor-sha256.json'), JSON.stringify(hashes, null, 2) + '\n');
