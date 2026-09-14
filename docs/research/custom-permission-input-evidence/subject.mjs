// Tie each compiled source replacement to its retained file and prove that
// ordinary source/dependency inputs were restored. This never launches the app.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('.', import.meta.url);
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const read = name => JSON.parse(readFileSync(new URL(name, root)));
const shared = {
  'K162HostAdmission.swift': '../custom-native-host-evidence/HostAdmission.swift',
  'K162FocusCallbackRoute.swift': '../custom-focus-lifetime-evidence/FocusCallbackRoute.swift',
};
for (const name of ['FocusExperiment', 'BindingObservation', 'SourceWire', 'SwiftCarrier', 'ImageObservation', 'ImageWire', 'ImagePreparation', 'LifetimeProbe', 'InputProbe']) {
  shared['K162' + name + '.swift'] = name + '.swift';
}
const bindings = {};
for (const variant of ['diagnostic', 'candidate', 'proxy']) {
  const build = read(variant + '-build.json');
  assert.equal(build.status, 0);
  for (const [path, expected] of Object.entries(build.before)) assert.equal(hash(path), expected, 'restored ' + path);
  const replacements = { ...shared };
  for (const name of ['KeyboardCapture.swift', 'KeyboardLibrary.swift']) replacements[name] = name;
  if (variant !== 'diagnostic') {
    replacements['KeyboardHandlerRegistry.swift'] = 'KeyboardHandlerRegistry.swift';
    replacements['K162KeyboardPermissionGate.swift'] = 'KeyboardPermissionGate.swift';
    if (variant === 'proxy') replacements['KeyboardCapture.swift'] = 'proxy-KeyboardCapture.swift';
  } else {
    for (const name of ['KeyboardCapture.swift', 'KeyboardLibrary.swift', 'K162FocusExperiment.swift', 'K162InputProbe.swift']) replacements[name] = 'diagnostic-source/' + replacements[name];
  }
  for (const [destination, source] of Object.entries(replacements)) {
    assert.equal(hash(new URL(source, root)), build.during['Sources/Modaliser/' + destination], source);
  }
  const original = readFileSync('Sources/Modaliser/SchemeEngine.swift', 'utf8');
  const engine = original.replace('        // Register primitive libraries',
    '        try context.libraries.register(libraryType: FocusEventExperimentLibrary.self)\n        try context.environment.import(FocusEventExperimentLibrary.name)\n        // Register primitive libraries');
  assert.equal(createHash('sha256').update(engine).digest('hex'), build.during['Sources/Modaliser/SchemeEngine.swift']);
  const binary = read(variant + '-binary-identity.json');
  assert.equal(build.binarySHA256, binary.compiled.sha256);
  assert.equal(binary.compiled.normalizedSHA256, binary.deployed.normalizedSHA256);
  bindings[variant] = { replacements, build: variant + '-build.json', buildSHA256: hash(new URL(variant + '-build.json', root)), binary: variant + '-binary-identity.json', compiledSHA256: build.binarySHA256, deployedSHA256: binary.deployed.sha256 };
}
// The controller change is solely passive keyboard sampling plus the explicit
// diagnostic stop. All retained-return and no-origin lifetime code is inherited.
const controller = readFileSync(new URL('FocusExperiment.swift', root), 'utf8');
const extra = `        case "keyboard-sample":
            journal.add("keyboard-sample", ["id": command["id"] as? String ?? "", "probe": InputProbe.snapshot()])
        case "keyboard-stop":
            InputProbe.capture?.stop()
            journal.add("keyboard-stopped")
`;
assert.equal(controller.split(extra).length, 2);
assert.equal(controller.replace(extra, ''), readFileSync(new URL('../custom-permission-revocation-evidence/FocusExperiment.swift', root), 'utf8'));
for (const name of ['BindingObservation', 'SourceWire', 'SwiftCarrier', 'ImageObservation', 'ImageWire', 'ImagePreparation', 'LifetimeProbe']) {
  assert.equal(hash(new URL(name + '.swift', root)), hash(new URL('../custom-permission-revocation-evidence/' + name + '.swift', root)));
}
const subject = { task: 'custom-native-permission-suspension-k164', parentTask: 'custom-native-permission-input-k162', experimental: true,
  vm: 'custom-permission-input-k162', predecessor: '../custom-permission-revocation-evidence/subject.json', bindings,
  inheritance: 'Controller lifetime/source behavior and all seven retained-work helpers remain byte-identical after removing the two explicit keyboard diagnostic commands.',
  finalVariant: 'candidate',
  boundary: 'Settled keyboard capture/queued callbacks only. First-event transition loss remains k165. Source authority, entered Scheme/native work and held return qualification belong to k163.',
};
writeFileSync(new URL('subject.json', root), JSON.stringify(subject, null, 2) + '\n');
console.log('three compiled source mappings, signature-normalized deployment identities and preserved lifetime sources verified');
