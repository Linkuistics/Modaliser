import assert from "node:assert/strict";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const here = dirname(fileURLToPath(import.meta.url));
export const repo = resolve(here, "../../..");

// Experimental extensions only; never patch the production or k121 subjects.
export function prepare(scratch) {
  cpSync(join(repo, "vscode-extension/src"), join(scratch, "src"), { recursive: true });
  cpSync(join(repo, "vscode-extension/test"), join(scratch, "test"), { recursive: true });
  const adapterPath = join(scratch, "src/editorActivation.ts");
  let adapter = readFileSync(adapterPath, "utf8");
  function replace(from, to) {
    assert.equal(adapter.split(from).length, 2, "one adapter patch site: " + from);
    adapter = adapter.replace(from, to);
  }
  replace("interface Request {", "interface Request {\n  readonly handoff: ((selector: EditorSelector, signal: AbortSignal) => Promise<void>) | undefined;");
  replace('): Pick<PeerEnv, "activateEditor"> {', '): { activateEditor(selector: EditorSelector, signal?: AbortSignal, handoff?: (selector: EditorSelector, signal: AbortSignal) => Promise<void>): Promise<void> } {');
  replace("await navigate(request);", "await navigate(request);\n        const s = request.selector;\n        if (!request.cancellation.signal.aborted && host.window.state.focused &&\n            groups.all.includes(s.group) && groups.activeTabGroup === s.group &&\n            s.group.tabs[s.index]?.label === s.name && s.group.tabs[s.index]?.isActive) {\n          await request.handoff?.(s, request.cancellation.signal);\n        }");
  replace("activateEditor: (selector) =>", "activateEditor: (selector, signal, handoff) =>");
  replace("const cancellation = new AbortController();", "const cancellation = new AbortController();\n      const abort = () => cancellation.abort();\n      signal?.addEventListener('abort', abort, { once: true });\n      if (signal?.aborted) abort();");
  replace("selector, cancellation,", "selector, cancellation, handoff,");
  replace("focus.dispose(); resolve();", "focus.dispose(); signal?.removeEventListener('abort', abort); resolve();");
  writeFileSync(adapterPath, adapter);

  let coordinator = readFileSync(join(here, "../custom-native-issuance-evidence/coordinator.ts"), "utf8");
  for (const [from, to] of [
    ["  current(): boolean;", "  current(): boolean;\n  cancel(): void;"],
    ["      signal: request.cancellation.signal,", "      signal: request.cancellation.signal,\n      cancel: () => cancel(request),"],
  ]) {
    assert.equal(coordinator.split(from).length, 2);
    coordinator = coordinator.replace(from, to);
  }
  writeFileSync(join(scratch, "coordinator.ts"), coordinator);
  cpSync(join(here, "../custom-native-issuance-evidence/coordinator.test.ts"), join(scratch, "coordinator.test.ts"));
  for (const file of ["carrier.ts", "carrier.test.ts"]) cpSync(join(here, file), join(scratch, file));
  writeFileSync(join(scratch, "tsconfig.json"), JSON.stringify({
    compilerOptions: {
      target: "ES2022", module: "commonjs", moduleResolution: "node10", strict: true,
      noUncheckedIndexedAccess: true, esModuleInterop: true, skipLibCheck: true,
      types: ["node"], typeRoots: [join(repo, "vscode-extension/node_modules/@types")],
      outDir: "out",
    },
    include: ["*.ts", "src", "test"],
  }, null, 2));
}
