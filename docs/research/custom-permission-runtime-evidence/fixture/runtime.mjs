// Owned guest diagnostic only. No focus, input, scrolling, activation, or pause.
// CDP attaches without opening DevTools. --listen adds passive key observers.
import { writeFileSync } from 'node:fs';

const [sample, mode = 'read'] = process.argv.slice(2);
if (!sample || !['read', 'listen'].includes(mode)) throw new Error('sample [read|listen]');
const deadline = setTimeout(() => { throw new Error('Runtime sample timed out'); }, 8000);
const targets = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const results = [];
function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const contexts = new Map();
    const pending = new Map();
    let serial = 0;
    ws.addEventListener('error', reject);
    ws.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.method === 'Runtime.executionContextCreated') {
        contexts.set(message.params.context.id, message.params.context);
      }
      if (message.method === 'Runtime.executionContextDestroyed') {
        contexts.delete(message.params.executionContextId);
      }
      const request = pending.get(message.id);
      if (request) {
        pending.delete(message.id);
        if (message.error) request.reject(new Error(JSON.stringify(message.error)));
        else request.resolve(message.result);
      }
    });
    const call = (method, params = {}) => new Promise((resolveCall, rejectCall) => {
      const id = ++serial;
      pending.set(id, { resolve: resolveCall, reject: rejectCall });
      ws.send(JSON.stringify({ id, method, params }));
    });
    ws.addEventListener('open', () => resolve({ ws, contexts, call }));
  });
}

function inspect(listen) {
  if (typeof document === 'undefined') return { document: false };
  window.__k167Probe ??= { ids: new WeakMap(), next: 0, events: [], installed: false };
  const probe = window.__k167Probe;
  const identity = element => {
    if (!probe.ids.has(element)) probe.ids.set(element, ++probe.next);
    return probe.ids.get(element);
  };
  const describe = element => element ? {
    elementId: identity(element),
    tag: element.tagName, id: element.id, classes: element.className,
    role: element.getAttribute('role'), tabIndex: element.tabIndex,
  } : null;
  if (listen && !probe.installed) {
    probe.installed = true;
    for (const type of ['keydown', 'keyup']) {
      window.addEventListener(type, event => {
        const entry = {
          time: Date.now(), type, key: event.key, code: event.code,
          trusted: event.isTrusted, target: describe(event.target),
          focused: document.hasFocus(), active: describe(document.activeElement),
          defaultPrevented: event.defaultPrevented,
          ctrl: event.ctrlKey, meta: event.metaKey, alt: event.altKey, shift: event.shiftKey,
        };
        probe.events.push(entry);
        if (probe.events.length > 100) probe.events.shift();
        queueMicrotask(() => { entry.defaultPreventedAfterDispatch = event.defaultPrevented; });
      }, { capture: true, passive: true });
    }
  }
  const img = document.querySelector('img');
  const scroll = document.scrollingElement;
  return {
    document: true, time: Date.now(), url: location.href,
    ready: document.readyState, focused: document.hasFocus(),
    active: describe(document.activeElement), body: describe(document.body),
    scroll: { x: scrollX, y: scrollY, width: innerWidth, height: innerHeight,
      fullHeight: scroll?.scrollHeight, fullWidth: scroll?.scrollWidth },
    image: img ? { complete: img.complete, width: img.naturalWidth,
      height: img.naturalHeight, zoom: img.style.zoom,
      rect: img.getBoundingClientRect().toJSON() } : null,
    frames: [...document.querySelectorAll('iframe')].map(frame => ({
      id: frame.id, title: frame.title, src: frame.src,
      visible: getComputedStyle(frame).visibility, rect: frame.getBoundingClientRect().toJSON(),
    })),
    events: probe.events,
  };
}

for (const target of targets.filter(target => ['page', 'iframe'].includes(target.type))) {
  const connection = await connect(target.webSocketDebuggerUrl);
  await connection.call('Runtime.enable');
  const entries = [];
  for (const context of connection.contexts.values()) {
    if (!context.auxData?.isDefault) continue;
    const result = await connection.call('Runtime.evaluate', {
      expression: `(${inspect.toString()})(${mode === 'listen'})`,
      contextId: context.id, returnByValue: true, silent: true,
      userGesture: false, disableBreaks: true,
    });
    entries.push({ context, result });
  }
  results.push({ target: { id: target.id, type: target.type, url: target.url, title: target.title }, entries });
  connection.ws.close();
}
writeFileSync(`/tmp/k141-runtime-${sample}.json`, JSON.stringify({ sample, mode, results }, null, 2));
clearTimeout(deadline);
process.exit(0);
