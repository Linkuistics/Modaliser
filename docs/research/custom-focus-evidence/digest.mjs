// Node.js read-only subject inventory. Inputs are explicit paths.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

function inventory(path) {
  const stat = lstatSync(path);
  if (stat.isDirectory()) {
    return readdirSync(path).sort().flatMap(name => inventory(join(path, name)));
  }
  if (!stat.isFile()) throw new Error(`Expected a regular file: ${path}`);
  return [{ path, sha256: createHash("sha256").update(readFileSync(path)).digest("hex") }];
}

console.log(JSON.stringify(process.argv.slice(2).flatMap(inventory), null, 2));

process.exit(0);
