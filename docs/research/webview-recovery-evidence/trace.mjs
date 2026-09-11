// Guest-only, read-only CDP observer. Never focuses an element or sends input.
const targets = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const results = [];
for (const target of targets.filter(t => t.type === 'page' || t.type === 'iframe')) {
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  const contexts = [];
  ws.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.executionContextCreated') contexts.push(message.params.context);
    if (message.id) { pending.get(message.id)?.(message); pending.delete(message.id); }
  });
  const call = (method, params = {}) => new Promise(resolve => {
    const next = ++id;
    pending.set(next, resolve);
    ws.send(JSON.stringify({ id: next, method, params }));
  });
  await call('Runtime.enable');
  for (const context of contexts.filter(c => c.auxData?.isDefault)) {
    const response = await call('Runtime.evaluate', {
      contextId: context.id, returnByValue: true,
      expression: `JSON.stringify((() => {
        const describe = e => e && ({tag:e.tagName,id:e.id,cls:e.className,role:e.getAttribute('role'),label:e.getAttribute('aria-label'),text:(e.innerText || '').slice(0,90)});
        const frames = [...document.querySelectorAll('iframe')].map(e => ({...describe(e),src:e.src}));
        return {trace:globalThis.__k28Trace,marks:performance.getEntriesByType("mark").filter(e=>e.name.startsWith("webview/")).map(e=>({name:e.name,time:performance.timeOrigin+e.startTime,detail:e.detail})),url:location.href,focused:document.hasFocus(),active:describe(document.activeElement),scrollY,frames};
      })())`
    });
    results.push({target:target.id,context:context.id,origin:context.origin,response});
  }
  ws.close();
}
console.log(JSON.stringify(results, null, 2));
