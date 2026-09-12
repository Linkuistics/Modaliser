// Node.js guest-only read. Finish on one reply line instead of waiting for EOF.
import { readFileSync } from "node:fs";
import { createConnection } from "node:net";

const peer = readFileSync("/Users/admin/.config/modaliser/vscode/focused", "utf8").trim();
const socket = createConnection(peer);
let buffered = "";
socket.setEncoding("utf8");
socket.setTimeout(2000, () => socket.destroy(new Error("parts reply timed out")));
socket.on("connect", () => socket.write('{"jsonrpc":"2.0","id":1,"method":"parts"}\n'));
socket.on("data", chunk => {
  buffered += chunk;
  const end = buffered.indexOf("\n");
  if (end < 0) return;
  const reply = JSON.parse(buffered.slice(0, end));
  if (reply.id !== 1 || !reply.result) throw new Error("Unexpected parts response");
  console.log(JSON.stringify(reply));
  socket.destroy();
  // The guest uses Code's bundled Node runtime; end this one-reply process.
  process.exit(0);
});
socket.on("error", error => {
  console.error(error.message);
  process.exit(1);
});
