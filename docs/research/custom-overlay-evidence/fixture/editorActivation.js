"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.editorActivationAdapter = editorActivationAdapter;
function editorActivationAdapter(host, log) {
    let active;
    let waiting;
    let running = false;
    const groups = host.window.tabGroups;
    const refuse = (why) => log(`focus-editor refused: ${why}`);
    /** Only used AFTER command settlement. Events never release a pending load. */
    function observe(check, signal) {
        return new Promise((resolve) => {
            const done = () => {
                clearTimeout(timer);
                for (const subscription of subscriptions)
                    subscription.dispose();
                signal.removeEventListener("abort", done);
                resolve();
            };
            const changed = () => { if (check())
                done(); };
            const subscriptions = [
                groups.onDidChangeTabs(changed),
                groups.onDidChangeTabGroups(changed),
                host.window.onDidChangeWindowState(changed),
            ];
            const timer = setTimeout(done, 100);
            signal.addEventListener("abort", done, { once: true });
            // Close the subscribe/read gap, including cancellation before subscribe.
            if (signal.aborted || check())
                done();
        });
    }
    async function navigate(request) {
        const { selector, cancellation } = request;
        const valid = () => !cancellation.signal.aborted &&
            host.window.state.focused && groups.all.includes(selector.group) &&
            selector.group.tabs[selector.index]?.label === selector.name;
        const selectedIndex = () => selector.group.tabs.findIndex((tab) => tab.isActive);
        async function command(id, progressed) {
            if (!valid())
                return false;
            // Do not race this promise against a timer/event/cancellation. Its settled
            // state is the only point at which the worker can issue another command.
            await host.commands.executeCommand(id);
            if (!valid())
                return false;
            if (!progressed()) {
                await observe(() => !valid() || progressed(), cancellation.signal);
            }
            return valid() && progressed();
        }
        if (!valid()) {
            refuse("window or saved group/slot/name changed");
            return;
        }
        const groupBudget = groups.all.length;
        const visited = new Set();
        while (groups.activeTabGroup !== selector.group) {
            const current = groups.activeTabGroup;
            if (!valid() || current === undefined || !groups.all.includes(current) ||
                visited.has(current) || visited.size >= groupBudget) {
                refuse("group traversal stopped");
                return;
            }
            visited.add(current);
            if (!await command("workbench.action.focusNextGroup", () => groups.activeTabGroup !== current)) {
                refuse("group navigation failed or made no progress");
                return;
            }
        }
        const tabBudget = selector.group.tabs.length;
        for (let step = 0; step < tabBudget; step++) {
            if (!valid() || groups.activeTabGroup !== selector.group) {
                refuse("window, active group or saved slot changed");
                return;
            }
            const current = selectedIndex();
            if (current === selector.index) {
                // Native tab navigation already focused its target. Group selection
                // alone, or an already-selected tab, still needs explicit keyboard focus.
                if (step === 0) {
                    await command("workbench.action.focusActiveEditorGroup", () => groups.activeTabGroup === selector.group && selectedIndex() === selector.index);
                }
                if (valid() && groups.activeTabGroup === selector.group && selectedIndex() === selector.index) {
                    await selector.nativeExperiment?.(valid, cancellation.signal);
                }
                return;
            }
            const count = selector.group.tabs.length;
            const forward = (selector.index - current + count) % count;
            const backward = (current - selector.index + count) % count;
            const id = current < 0 || forward <= backward
                ? "workbench.action.nextEditorInGroup"
                : "workbench.action.previousEditorInGroup";
            if (!await command(id, () => groups.activeTabGroup !== selector.group || selectedIndex() !== current)) {
                refuse("tab navigation failed or made no progress");
                return;
            }
        }
        if (groups.activeTabGroup !== selector.group || selectedIndex() !== selector.index) {
            refuse("tab traversal exhausted");
        }
    }
    async function drain() {
        running = true;
        while (waiting !== undefined) {
            const request = waiting;
            waiting = undefined;
            active = request;
            try {
                await navigate(request);
            }
            catch (error) {
                refuse(`native command rejected: ${String(error)}`);
            }
            finally {
                request.resolve();
                active = undefined;
            }
        }
        running = false;
    }
    return {
        activateEditor: (selector) => new Promise((resolve) => {
            const cancellation = new AbortController();
            // Track focus from enqueue, including time behind a pending command.
            const focus = host.window.onDidChangeWindowState((state) => {
                if (!state.focused)
                    cancellation.abort();
            });
            if (!host.window.state.focused)
                cancellation.abort();
            active?.cancellation.abort();
            waiting?.resolve();
            waiting = {
                selector, cancellation,
                resolve: () => { focus.dispose(); resolve(); },
            };
            if (!running)
                void drain();
        }),
    };
}
//# sourceMappingURL=editorActivation.js.map