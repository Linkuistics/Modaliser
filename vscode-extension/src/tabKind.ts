// Runtime constructors are injected, so classification is testable without
// importing vscode. Activation itself is independent of input kind.

/** The kinds this extension knows. Anything else is `unknown` by
 *  construction. Every kind is selectable; classification only supplies display
 *  paths and cleanup eligibility. */
export type TabKind =
  | "text"
  | "notebook"
  | "custom"
  | "webview"
  | "text-diff"
  | "notebook-diff"
  | "terminal"
  | "unknown";

/** The slice of the `vscode` namespace the classifier reads. Every member is
 *  optional: a VSCode that has not got one of these constructors classifies
 *  its tabs as `unknown` rather than throwing. */
export interface TabInputConstructors {
  readonly TabInputText?: unknown;
  readonly TabInputTextDiff?: unknown;
  readonly TabInputCustom?: unknown;
  readonly TabInputWebview?: unknown;
  readonly TabInputNotebook?: unknown;
  readonly TabInputNotebookDiff?: unknown;
  readonly TabInputTerminal?: unknown;
}

/** Constructor name → kind. The classes are unrelated, so the order this is
 *  walked in cannot change an answer. */
const KIND_OF_CONSTRUCTOR: ReadonlyArray<
  readonly [keyof TabInputConstructors, TabKind]
> = [
  ["TabInputText", "text"],
  ["TabInputNotebook", "notebook"],
  ["TabInputCustom", "custom"],
  ["TabInputWebview", "webview"],
  ["TabInputTextDiff", "text-diff"],
  ["TabInputNotebookDiff", "notebook-diff"],
  ["TabInputTerminal", "terminal"],
];

export function classifyTabInput(
  ctors: TabInputConstructors,
  input: unknown,
): TabKind {
  for (const [name, kind] of KIND_OF_CONSTRUCTOR) {
    const ctor = ctors[name];
    if (typeof ctor === "function" && input instanceof (ctor as Function)) {
      return kind;
    }
  }
  return "unknown";
}

/** The tab's single resource path, or null. The diff kinds carry `original`
 *  and `modified` and no single `uri` at all; a webview carries no resource of
 *  any kind. */
export function tabPath(kind: TabKind, input: unknown): string | null {
  switch (kind) {
    case "text":
    case "notebook":
    case "custom": {
      const uri = (input as { uri?: { fsPath?: unknown } } | null)?.uri;
      return typeof uri?.fsPath === "string" ? uri.fsPath : null;
    }
    default:
      return null;
  }
}

/** The resource used for conditional missing-file cleanup. */
export function tabUri(input: unknown): unknown {
  return (input as { uri?: unknown } | null)?.uri;
}

