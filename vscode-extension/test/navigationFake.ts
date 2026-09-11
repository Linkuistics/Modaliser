// Inert native services: group navigation follows gridOrder, independently of
// the API creation order. No vscode runtime import and no resource reopening.
import type { EditorNavigationCommand } from "../src/editorActivation";
import type { FakeEnv, FakeTabGroup } from "./fakes";

export class FakeNavigation {
  activeGroup: FakeTabGroup | undefined;
  gridOrder: FakeTabGroup[] | undefined;
  keyboardFocus = "terminal";
  readonly calls: EditorNavigationCommand[] = [];
  readonly tabListeners = new Set<() => void>();
  readonly groupListeners = new Set<() => void>();
  readonly focusListeners = new Set<(state: { focused: boolean }) => void>();
  effect: (command: EditorNavigationCommand) => Promise<void> = async (command) => {
    this.apply(command);
  };

  readonly window;
  constructor(readonly env: FakeEnv) {
    const navigation = this;
    this.window = {
      get state() { return { focused: env.isFocused }; },
      tabGroups: {
        get all() { return env.groups; },
        get activeTabGroup() { return navigation.activeGroup ?? env.groups[0]; },
        onDidChangeTabs: (listener: () => void) => this.subscribe(this.tabListeners, listener),
        onDidChangeTabGroups: (listener: () => void) => this.subscribe(this.groupListeners, listener),
      },
      onDidChangeWindowState: (listener: (state: { focused: boolean }) => void) =>
        this.subscribe(this.focusListeners, listener),
    };
  }

  readonly commands = {
    executeCommand: (command: EditorNavigationCommand): Promise<void> => {
      this.calls.push(command);
      return this.effect(command);
    },
  };

  private subscribe<T>(listeners: Set<T>, listener: T) {
    listeners.add(listener);
    return { dispose: () => { listeners.delete(listener); } };
  }

  tabsChanged(): void { for (const listener of this.tabListeners) listener(); }
  groupsChanged(): void { for (const listener of this.groupListeners) listener(); }
  focus(focused: boolean): void {
    this.env.isFocused = focused;
    for (const listener of this.focusListeners) listener({ focused });
  }

  apply(command: EditorNavigationCommand): void {
    const active = this.window.tabGroups.activeTabGroup;
    if (!active) return;
    if (command === "workbench.action.focusActiveEditorGroup") {
      this.keyboardFocus = "editor";
    } else if (command === "workbench.action.focusNextGroup" ||
               command === "workbench.action.focusPreviousGroup") {
      const order = this.gridOrder ?? this.env.groups;
      const step = command === "workbench.action.focusNextGroup" ? 1 : -1;
      this.activeGroup = order[(order.indexOf(active) + step + order.length) % order.length];
      this.keyboardFocus = "editor";
      this.groupsChanged();
    } else {
      const index = active.tabs.findIndex((tab) => tab.isActive);
      const step = command === "workbench.action.nextEditorInGroup" ? 1 : -1;
      const next = (index + step + active.tabs.length) % active.tabs.length;
      active.tabs.forEach((tab, i) => { tab.isActive = i === next; });
      this.keyboardFocus = "editor";
      this.tabsChanged();
    }
  }
}

