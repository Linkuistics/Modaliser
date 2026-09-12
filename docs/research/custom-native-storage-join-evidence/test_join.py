"""Characterize the native join premise; no Modaliser runtime is exercised."""

from __future__ import annotations

import json
import os
import select
import subprocess
from collections.abc import Callable, Generator
from contextlib import contextmanager
from pathlib import Path
from typing import cast

import pytest

Observation = dict[str, int | str]
Recorder = Callable[[str, object], None]
DIRECTORY = Path(__file__).resolve().parent


def decode(line: str) -> Observation:
    value: object = json.loads(line)
    assert isinstance(value, dict), "probe must emit an object"
    entries = cast(dict[object, object], value)
    assert all(isinstance(k, str) and type(v) in (int, str) for k, v in entries.items())
    return cast(Observation, entries)


@pytest.fixture(scope="session")
def binary(tmp_path_factory: pytest.TempPathFactory) -> Path:
    target = tmp_path_factory.mktemp("native-join-build") / "probe"
    subprocess.run(
        [
            "cc",
            "-std=c11",
            "-Wall",
            "-Wextra",
            "-Werror",
            str(DIRECTORY / "probe.c"),
            "-lsqlite3",
            "-o",
            str(target),
        ],
        capture_output=True,
        text=True,
        timeout=30,
        check=True,
    )
    return target


def command(binary: Path, *args: str) -> Observation:
    result = subprocess.run(
        [str(binary), *args], capture_output=True, text=True, timeout=5, check=True
    )
    assert not result.stderr, result.stderr
    return decode(result.stdout)


@pytest.fixture
def database(binary: Path, tmp_path: Path) -> Path:
    path = tmp_path / "store.sqlite"
    assert command(binary, "init", str(path))["rc"] == 0
    return path


def receive(process: subprocess.Popen[str]) -> Observation:
    assert process.stdout is not None
    assert select.select([process.stdout], [], [], 5)[0], "owned probe timed out"
    line = process.stdout.readline()
    assert line, "owned probe exited without its observation"
    return decode(line)


def send(process: subprocess.Popen[str], message: str) -> Observation:
    assert process.stdin is not None
    process.stdin.write(message + "\n")
    process.stdin.flush()
    return receive(process)


@contextmanager
def predecessor(
    binary: Path, database: Path, phase: str, resource: str, close: str, observe: bool = True
) -> Generator[subprocess.Popen[str]]:
    with subprocess.Popen(
        [
            str(binary),
            "hold" if observe else "hold-unobserved",
            str(database),
            phase,
            resource,
            close,
        ],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    ) as process:
        try:
            yield process
        finally:
            if process.poll() is None:
                process.kill()  # Only the child created immediately above.
            process.wait(timeout=5)


def joined(process: subprocess.Popen[str]) -> Observation:
    result = send(process, "join")
    assert process.wait(timeout=5) == 0, "owned predecessor did not exit cleanly"
    assert process.stderr is not None
    assert not process.stderr.read(), "native probe reported a failure"
    return result


@pytest.mark.parametrize("close,expected_rc", [("ordinary", 5), ("v2", 0)])
@pytest.mark.parametrize("phase,value", [("reserved", 0), ("committed", 1)])
@pytest.mark.parametrize("resource", ["statement", "blob", "backup"])
def test_close_retains_resources_until_cleanup(
    binary: Path,
    database: Path,
    close: str,
    expected_rc: int,
    phase: str,
    value: int,
    resource: str,
    record_property: Recorder,
) -> None:
    with predecessor(binary, database, phase, resource, close) as process:
        ready = receive(process)
        record_property("before_cleanup", json.dumps(ready, sort_keys=True))
        assert ready["close_rc"] == expected_rc  # close-result
        assert ready["main_closes"] == 0  # retained-resource
        assert process.poll() is None
        final = joined(process)
        record_property("after_cleanup", json.dumps(final, sort_keys=True))
        assert final["cleanup_rc"] == 0
        assert final["main_closes"] == 1  # destruction-observed
        assert final["main_close_rc"] == 0
        assert final["final_close_rc"] == (0 if close == "ordinary" else -1)
    current = command(binary, "read", str(database))
    record_property("reopened", json.dumps(current, sort_keys=True))
    assert current == {"rc": 0, "revision": value, "value": value}  # commit-survives-close


@pytest.mark.parametrize("phase,value", [("reserved", 0), ("committed", 1)])
@pytest.mark.parametrize("close", ["ordinary", "v2"])
def test_resource_free_close_destroys_immediately(
    binary: Path,
    database: Path,
    phase: str,
    value: int,
    close: str,
    record_property: Recorder,
) -> None:
    with predecessor(binary, database, phase, "none", close) as process:
        ready = receive(process)
        record_property("closed", json.dumps(ready, sort_keys=True))
        assert ready["close_rc"] == 0
        assert ready["main_closes"] == 1  # immediate-close
        assert ready["main_close_rc"] == 0
        final = joined(process)
        assert final["main_closes"] == 1
    assert command(binary, "read", str(database)) == {"rc": 0, "revision": value, "value": value}


@pytest.mark.parametrize("observe", [True, False], ids=["observed", "plain"])
@pytest.mark.parametrize("close", ["ordinary", "v2"])
@pytest.mark.parametrize("phase,read_rc", [("reserved", 0), ("exclusive", 5)])
def test_live_predecessor_blocks_seal(
    binary: Path,
    database: Path,
    close: str,
    phase: str,
    read_rc: int,
    observe: bool,
    record_property: Recorder,
) -> None:
    with predecessor(binary, database, phase, "statement", close, observe) as process:
        ready = receive(process)
        assert ready["close_rc"] == (5 if close == "ordinary" else 0)
        assert ready["main_closes"] == 0
        assert process.poll() is None
        read = command(binary, "read", str(database))
        record_property("predecessor_read", json.dumps(read, sort_keys=True))
        assert read["rc"] == read_rc  # exclusive-read
        if read_rc == 0:
            assert read == {"rc": 0, "revision": 0, "value": 0}
        seal = command(binary, "seal", str(database))
        record_property("predecessor_seal", json.dumps(seal, sort_keys=True))
        assert seal["begin_rc"] == 5  # reserved-seal
        assert seal["commit_rc"] == -1
        assert process.poll() is None  # Actual predecessor remains alive throughout both probes.
        final = joined(process)
        if observe:
            assert final["main_closes"] == 1
    assert command(binary, "read", str(database)) == {"rc": 0, "revision": 0, "value": 0}
    seal = command(binary, "seal", str(database))
    record_property("joined_seal", json.dumps(seal, sort_keys=True))
    assert seal == {"begin_rc": 0, "commit_rc": 0, "revision": 1, "value": 0}


@pytest.mark.parametrize("observe", [True, False], ids=["observed", "plain"])
@pytest.mark.parametrize("close,close_rc", [("live", -1), ("ordinary", 5)])
def test_successful_seal_does_not_exclude_future_old_worker_write(
    binary: Path,
    database: Path,
    close: str,
    close_rc: int,
    observe: bool,
    record_property: Recorder,
) -> None:
    with predecessor(binary, database, "committed", "statement", close, observe) as process:
        ready = receive(process)
        assert ready["close_rc"] == close_rc
        assert ready["main_closes"] == 0
        seal = command(binary, "seal", str(database))
        record_property("seal_while_live", json.dumps(seal, sort_keys=True))
        assert seal == {"begin_rc": 0, "commit_rc": 0, "revision": 2, "value": 1}
        assert process.poll() is None
        late = send(process, "write")
        record_property("old_worker_write", json.dumps(late, sort_keys=True))
        assert late == {"rc": 0, "main_closes": 0}
        assert command(binary, "read", str(database)) == {  # old-worker-can-write
            "rc": 0,
            "revision": 3,
            "value": 2,
        }
        final = joined(process)
        if observe:
            assert final["main_closes"] == 1


def test_lock_free_zombie_allows_seal_before_destruction(
    binary: Path,
    database: Path,
    record_property: Recorder,
) -> None:
    with predecessor(binary, database, "committed", "statement", "v2") as process:
        ready = receive(process)
        assert ready["close_rc"] == 0
        assert ready["main_closes"] == 0
        seal = command(binary, "seal", str(database))
        record_property("zombie_seal", json.dumps(seal, sort_keys=True))
        assert seal == {"begin_rc": 0, "commit_rc": 0, "revision": 2, "value": 1}
        assert process.poll() is None
        final = joined(process)
        record_property("zombie_cleanup", json.dumps(final, sort_keys=True))
        assert final["main_closes"] == 1
        assert final["final_close_rc"] == -1
    assert command(binary, "read", str(database)) == {"rc": 0, "revision": 2, "value": 1}


def test_build_identity(binary: Path, record_property: Recorder) -> None:
    info = command(binary, "info")
    assert info["sqlite_version"]
    assert info["sqlite_source_id"]
    assert info["vfs"]
    record_property("native_identity", json.dumps(info, sort_keys=True))
    record_property("compiler", subprocess.check_output(["cc", "--version"], text=True))
    record_property(
        "platform", os.uname().sysname + " " + os.uname().release + " " + os.uname().machine
    )
