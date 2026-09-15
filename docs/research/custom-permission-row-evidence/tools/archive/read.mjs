#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readPhase, checkWorkerInterval } from './archive.mjs';

export function inspectArchive(directory, receipt) {
  try {
    const phase = readPhase(directory, receipt);
    return { archiveConsistent: phase.prefixError === null, sealed: phase.sealed,
      phase: phase.config.phase, snapshots: phase.snapshots.length,
      prefixError: phase.prefixError, incompleteFiles: phase.incompleteFiles,
      ...checkWorkerInterval(phase) };
  } catch (error) {
    return { archiveConsistent: false, reason: error.message, workerComplete: false,
      nativeQualification: false };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') {
    console.log(`Read one immutable phase archive offline. JSON output; no guest.
Usage: node read.mjs PHASE_DIRECTORY [SEAL_RECEIPT_JSON]
The receipt is an external trust root containing file, bytes and sha256.
Without it, read the valid prefix only; never resume or qualify that phase.
Exit 0: consistent sealed complete worker interval (qualification may fail).
Exit 1: corrupt/incomplete archive or worker. Exit 2: invalid arguments.
Examples:
  node read.mjs /tmp/row-controls/positive/measurement /tmp/row-controls/measurement-receipt.json
  node read.mjs /tmp/interrupted/measurement
See ARCHIVES.md for the writer API and strict qualification boundary.`);
  } else if (args.length < 1 || args.length > 2 || args.some(arg => arg.startsWith('--'))) {
    console.error(JSON.stringify({ code: 'USAGE', reason: 'Use --help for arguments and examples.' }));
    process.exitCode = 2;
  } else {
    try {
      const receipt = args[1] ? JSON.parse(readFileSync(args[1])) : undefined;
      const result = inspectArchive(args[0], receipt);
      console.log(JSON.stringify(result));
      process.exitCode = result.archiveConsistent && result.sealed && result.workerComplete ? 0 : 1;
    } catch (error) {
      console.error(JSON.stringify({ code: 'RECEIPT_INVALID', reason: error.message }));
      process.exitCode = 1;
    }
  }
}
