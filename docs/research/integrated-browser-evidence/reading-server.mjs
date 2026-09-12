// Node.js diagnostic, run only inside the owned TestAnyware guest.
// The page observes focus and scrolling; it never focuses, clicks, selects,
// scrolls, prevents a key's default action, or connects beyond guest loopback.
import { createServer } from "node:http";
import { appendFileSync } from "node:fs";

const paragraphs = Array.from({ length: 50 }, (_, index) => `
  <section><h2>Reading section ${index + 1}</h2>
  <p>This is ordinary reading content in the Integrated Browser. The numbered
  sections make a change in the page viewport visible. Arrow keys should move
  this document after its editor is selected from the Modaliser overlay.</p>
  <p>There are no links, buttons, form fields, editable elements, autofocus
  attributes, or keyboard handlers that redirect input on this page.</p></section>
`).join("");

const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>K38 Reading</title>
<style>
  body { margin: 0; font: 22px/1.5 system-ui; color: #15283d; background: #fff; }
  aside { position: fixed; inset: 0 0 auto; background: #142c46; color: #fff;
    padding: 10px 24px; z-index: 1; font: 18px/1.4 monospace; }
  main { padding: 72px 50px; max-width: 1000px; }
  section { min-height: 270px; padding: 18px; border-bottom: 5px solid #336ba0; }
  section:nth-child(even) { background: #e7f1fa; }
</style></head><body>
<aside id="reading">Waiting for page observation</aside>
<main><h1>K38 ordinary reading page</h1>${paragraphs}</main>
<script>
  let lastKey = null;
  function observe(event) {
    const record = { event, time: Date.now(), x: scrollX, y: scrollY,
      key: lastKey, focused: document.hasFocus(),
      element: document.activeElement?.tagName,
      selection: getSelection()?.toString() ?? "" };
    document.getElementById("reading").textContent =
      "Viewport y=" + record.y + " | key=" + record.key +
      " | page focus=" + record.focused + " | element=" + record.element;
    fetch("/observe", { method: "POST", body: JSON.stringify(record) })
      .catch(error => console.error("Observation could not be recorded", error));
  }
  addEventListener("keydown", event => { lastKey = event.key; observe("keydown"); });
  for (const event of ["scroll", "focus", "blur", "load"])
    addEventListener(event, () => observe(event));
</script></body></html>`;

createServer((request, response) => {
  if (request.method === "POST" && request.url === "/observe") {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", chunk => { body += chunk; });
    request.on("end", () => {
      appendFileSync("/tmp/k38-reading-events.jsonl", `${body}\n`);
      response.writeHead(204).end();
    });
    return;
  }
  if (request.method === "GET" && request.url === "/reading") {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(page);
    return;
  }
  response.writeHead(404).end();
}).listen(8765, "127.0.0.1", () => {
  console.log("Reading fixture: http://127.0.0.1:8765/reading");
});
