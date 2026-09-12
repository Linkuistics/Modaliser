"""Headless macOS process/socket evidence; writes only inside its own temp dir."""

from __future__ import annotations

import ctypes
import errno
import hashlib
import json
import platform
import secrets
import selectors
import shutil
import socket
import subprocess
import tempfile
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
SUBJECTS = [ROOT / "peer_lifetime.c", Path(__file__).resolve()]
NODE_SOURCE = """
import net from 'node:net';
import fs from 'node:fs';
import readline from 'node:readline';
let server;
let address;
const sockets = new Set();
function listen(path) {
  address = path;
  server = net.createServer(socket => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('data', bytes => socket.write(bytes));
  });
  server.listen(path, () => process.stdout.write('ready\\n'));
}
listen(process.argv[2]);
readline.createInterface({input: process.stdin}).on('line', line => {
  if (line === 'unlink') {
    for (const socket of sockets) socket.destroy();
    server.close(() => process.stdout.write('closed\\n'));
    try { fs.unlinkSync(address); } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  } else if (line.startsWith('renew ')) {
    listen(line.slice(6));
  } else if (line === 'exit') {
    process.exit(0);
  }
});
"""


class Identity(ctypes.Structure):
    _fields_ = [
        ("token", ctypes.c_uint32 * 8),
        ("start_sec", ctypes.c_uint64),
        ("start_usec", ctypes.c_uint64),
    ]


def digest_subjects() -> dict[str, str]:
    return {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in SUBJECTS}


def line(process: subprocess.Popen[str]) -> str:
    assert process.stdout is not None
    with selectors.DefaultSelector() as selector:
        selector.register(process.stdout, selectors.EVENT_READ)
        assert selector.select(timeout=5), "owned server did not answer"
    return process.stdout.readline().strip()


def command(process: subprocess.Popen[str], text: str) -> None:
    assert process.stdin is not None
    process.stdin.write(text + "\n")
    process.stdin.flush()


def bind_identity(library: Any, address: Path) -> Identity:
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as stream:
        stream.settimeout(5)
        stream.connect(str(address))
        before, after = Identity(), Identity()
        assert library.capture_peer(stream.fileno(), ctypes.byref(before)) == 1
        # Generated AFTER the first kernel capture: buffered stale bytes cannot
        # satisfy this echo. The fixture never transfers its socket descriptors.
        nonce = secrets.token_hex(32).encode() + b"\n"
        stream.sendall(nonce)
        reply = b""
        while not reply.endswith(b"\n"):
            chunk = stream.recv(128)
            assert chunk, "peer closed before fresh challenge reply"
            reply += chunk
            assert len(reply) <= len(nonce)
        assert reply == nonce
        assert library.capture_peer(stream.fileno(), ctypes.byref(after)) == 1
        assert library.same_identity(ctypes.byref(before), ctypes.byref(after)) == 1
        return before


def main() -> None:
    assert platform.system() == "Darwin"
    before = digest_subjects()
    boot = subprocess.check_output(
        ["sysctl", "-n", "kern.bootsessionuuid"],
        text=True,
        timeout=5,
    ).strip()
    node = shutil.which("node")
    assert node is not None
    rows: list[dict[str, object]] = []
    with tempfile.TemporaryDirectory(prefix="k66-", dir="/tmp") as temp:
        root = Path(temp)
        dylib = root / "probe.dylib"
        compile_args = [
            "xcrun",
            "clang",
            "-dynamiclib",
            "-std=c11",
            "-Wall",
            "-Wextra",
            "-Werror",
            str(ROOT / "peer_lifetime.c"),
            "-lproc",
            "-o",
            str(dylib),
        ]
        subprocess.run(compile_args, check=True, timeout=30)
        library = ctypes.CDLL(str(dylib), use_errno=True)
        library.capture_peer.argtypes = [ctypes.c_int, ctypes.POINTER(Identity)]
        library.same_identity.argtypes = [ctypes.POINTER(Identity)] * 2
        library.observe_peer.argtypes = [ctypes.POINTER(Identity)]
        library.classify_peer.argtypes = [
            ctypes.POINTER(Identity),
            ctypes.c_int,
            ctypes.c_uint64,
            ctypes.c_uint64,
            ctypes.c_int,
        ]
        fixture = root / "server.mjs"
        fixture.write_text(NODE_SOURCE)
        children: list[subprocess.Popen[str]] = []
        records: list[Identity] = []
        history: list[Identity] = []
        prior: Identity | None = None
        assert library.observe_peer(ctypes.byref(Identity())) == 2
        try:
            for index in range(24):
                # The parent process survives every child replacement, as a
                # workbench can survive its extension host. No GUI is involved.
                examined = len(records)
                records = [
                    record
                    for record in records
                    if library.observe_peer(ctypes.byref(record)) != 1
                ]
                assert examined <= 16 and not records
                address = root / f"p{index}.sock"
                child = subprocess.Popen(
                    [node, str(fixture), str(address)],
                    stdin=subprocess.PIPE,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                )
                children.append(child)
                assert line(child) == "ready"
                identity = bind_identity(library, address)
                assert identity.token[5] == child.pid
                assert library.observe_peer(ctypes.byref(identity)) == 0
                if prior is not None:
                    # Explicitly constructed PID-reuse control: the current PID
                    # with the previous process's birth stamp. No claim that the
                    # OS naturally recycled a PID in this short run.
                    reused = Identity.from_buffer_copy(bytes(prior))
                    reused.token[5] = identity.token[5]
                    assert (prior.start_sec, prior.start_usec) != (
                        identity.start_sec,
                        identity.start_usec,
                    )
                    assert library.observe_peer(ctypes.byref(reused)) == 1, (
                        "constructed PID reuse was not detected"
                    )
                for failure in (errno.EPERM, errno.EACCES, errno.EIO, errno.EINVAL):
                    assert (
                        library.classify_peer(
                            ctypes.byref(identity),
                            0,
                            0,
                            0,
                            failure,
                        )
                        == 2
                    ), "permission/observation error became retirement"
                # A failed birth/path lookup with a still-existing PID is unknown.
                assert library.classify_peer(ctypes.byref(identity), 0, 0, 0, 0) == 2
                command(child, "unlink")
                assert line(child) == "closed" and not address.exists()
                assert library.observe_peer(ctypes.byref(identity)) == 0
                renewed = root / f"r{index}.sock"
                command(child, f"renew {renewed}")
                assert line(child) == "ready"
                replacement = bind_identity(library, renewed)
                assert (
                    library.same_identity(
                        ctypes.byref(identity),
                        ctypes.byref(replacement),
                    )
                    == 1
                )
                assert library.observe_peer(ctypes.byref(identity)) == 0
                # Terminal receipt retained, with every network acknowledgement lost.
                records.append(identity)
                history.append(identity)
                command(child, "exit")
                assert child.wait(timeout=5) == 0
                assert library.observe_peer(ctypes.byref(identity)) == 1, (
                    "exited peer remained present/unknown"
                )
                rows.append(
                    {
                        "replacement": index + 1,
                        "pid": child.pid,
                        "pidVersion": identity.token[7],
                        "birth": [identity.start_sec, identity.start_usec],
                        "sweepExamined": examined,
                        "retainedAfterSweep": 0,
                        "live": "present",
                        "socketAbsent": "present",
                        "newAddressSameProcess": "present",
                        "afterExit": "ended",
                        "constructedPidReuse": "ended"
                        if prior is not None
                        else "not-run",
                    }
                )
                prior = identity
            assert len(records) == 1
            assert library.observe_peer(ctypes.byref(records[0])) == 1
            full_table = history[-16:]
            assert len(full_table) == 16
            remaining = [
                record
                for record in full_table
                if library.observe_peer(ctypes.byref(record)) != 1
            ]
            assert not remaining, "full terminal table was not reclaimed"
        finally:
            for child in children:
                if child.poll() is None:
                    child.terminate()
                    child.wait(timeout=5)
                for stream in (child.stdin, child.stdout, child.stderr):
                    if stream is not None:
                        stream.close()
        assert digest_subjects() == before, "probe subjects changed during measurement"
        assert (
            subprocess.check_output(
                ["sysctl", "-n", "kern.bootsessionuuid"],
                text=True,
                timeout=5,
            ).strip()
            == boot
        ), "boot changed during measurement"
        print(
            json.dumps(
                {
                    "system": platform.platform(),
                    "boot": boot,
                    "node": subprocess.check_output(
                        [node, "--version"],
                        text=True,
                        timeout=5,
                    ).strip(),
                    "subjects": before,
                    "capacity": 16,
                    "fullTable": {"examined": 16, "remaining": len(remaining)},
                    "invalidBinding": "unknown",
                    "trials": rows,
                    "limits": [
                        "headless Node fixture, not a VSCode extension-host reload",
                        "PID reuse is a constructed boundary control, not real PID exhaustion",
                        "permission/observation failures are classifier inputs",
                        "terminal status and storage persistence are fixture assumptions",
                        "no AX effects, command drain, reboot or storage durability tested",
                    ],
                },
                indent=2,
            )
        )


if __name__ == "__main__":
    main()
