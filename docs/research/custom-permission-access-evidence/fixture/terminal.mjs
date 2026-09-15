// Run in the owned guest's visible VSCode terminal. Records real stdin bytes;
// it never invokes editor APIs, changes focus, or sends input elsewhere.
import { appendFileSync } from "node:fs";

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  throw new Error("Run this probe in the guest's visible terminal");
}
process.stdin.setRawMode(true);
process.stdin.resume();
console.log("K141 terminal keyboard probe ready. Ctrl-C exits.");
process.stdin.on("data", bytes => {
  const record = { time: Date.now(), hex: bytes.toString("hex"), text: bytes.toString("utf8") };
  appendFileSync("/tmp/k141-terminal-events.jsonl", `${JSON.stringify(record)}\n`);
  process.stdout.write(`\r\nTERMINAL RECEIVED ${JSON.stringify(record.text)}\r\n`);
  if (bytes.includes(3)) {
    process.stdin.setRawMode(false);
    process.exit(0);
  }
});
