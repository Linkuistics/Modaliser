"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TokenRegistry = void 0;
class TokenRegistry {
    /** Never reset, for the life of this extension instance. A socket name is
     *  never reused either (ADR-0027), so a token from a previous instance
     *  cannot arrive here at all — which is why this counter needs no global
     *  uniqueness. */
    nextToken = 1;
    byToken = new Map();
    byObject = new Map();
    tokenFor(object, kind, selector) {
        const existing = this.byObject.get(object);
        if (existing !== undefined && existing.kind === kind &&
            existing.selector?.group === selector?.group &&
            existing.selector?.index === selector?.index &&
            existing.selector?.name === selector?.name) {
            return existing.token;
        }
        if (existing !== undefined)
            this.byToken.delete(existing.token);
        const entry = { token: this.nextToken++, kind, object,
            selector: selector === undefined ? undefined : Object.freeze({ ...selector }) };
        this.byToken.set(entry.token, entry);
        this.byObject.set(object, entry);
        return entry.token;
    }
    /** Drop the entries whose object is no longer among LIVE. Called from
     *  `parts` and nowhere else, which is exactly why the focus methods still
     *  have to check membership: between a read and a press a closed part is
     *  still mapped. */
    prune(live) {
        const alive = new Set(live);
        for (const [object, entry] of this.byObject) {
            if (!alive.has(object)) {
                this.byObject.delete(object);
                this.byToken.delete(entry.token);
            }
        }
    }
    /** The object TOKEN names, if it names one *of that kind*. Undefined for a
     *  token that was never minted, for one whose object has been pruned, and
     *  for one that names the other kind — one refusal path for all three. */
    lookup(token, kind) {
        if (typeof token !== "number" || !Number.isInteger(token)) {
            return undefined;
        }
        const entry = this.byToken.get(token);
        if (entry === undefined || entry.kind !== kind) {
            return undefined;
        }
        return entry.object;
    }
    editorSelector(token) {
        if (this.lookup(token, "editor") === undefined)
            return undefined;
        return this.byToken.get(token)?.selector;
    }
    /** Test-visible size, so a pruning test asserts the map rather than its
     *  effects. */
    get size() {
        return this.byToken.size;
    }
}
exports.TokenRegistry = TokenRegistry;
//# sourceMappingURL=registry.js.map