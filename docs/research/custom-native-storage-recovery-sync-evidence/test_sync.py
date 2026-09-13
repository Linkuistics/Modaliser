"""Real native SQLite recovery, forwarding VFS observations, and injected boundaries."""

from __future__ import annotations

import hashlib
import json
import os
import subprocess
from collections.abc import Callable
from pathlib import Path
from typing import cast

import pytest

Row = dict[str, str | int | bool]
Record = Callable[[str, str], None]
MAGIC = bytes.fromhex("d9d505f920a163d7")


@pytest.fixture(scope="session")
def probe(tmp_path_factory: pytest.TempPathFactory) -> Path:
    if binary := os.environ.get("K110_PROBE"):
        return Path(binary)
    binary_path = tmp_path_factory.mktemp("native") / "probe"
    subprocess.run(
        [
            "cc",
            "-std=c11",
            "-Wall",
            "-Wextra",
            "-Werror",
            str(Path(__file__).with_name("probe.c")),
            "-lsqlite3",
            "-o",
            str(binary_path),
        ],
        check=True,
        capture_output=True,
        text=True,
        timeout=30,
    )
    return binary_path


def run(
    probe: Path,
    path: Path,
    operation: str = "read",
    profile: str = "strict",
    trigger: str = "header",
    fault: str = "none",
    exit_code: int = 0,
) -> list[Row]:
    process = subprocess.run(
        [str(probe), operation, str(path), profile, trigger, fault],
        capture_output=True,
        text=True,
        timeout=15,
        check=False,
    )
    assert process.returncode == exit_code, process.stderr
    assert not process.stderr, process.stderr
    return [cast(Row, json.loads(line)) for line in process.stdout.splitlines()]


def result(rows: list[Row]) -> Row:
    return next(row for row in rows if row.get("result") is True)


def index(rows: list[Row], event: str, file: str) -> int:
    return next(
        i for i, row in enumerate(rows) if row.get("event") == event and row.get("file") == file
    )


def recorded(rows: list[Row], record: Record) -> None:
    record("observations", json.dumps(rows, sort_keys=True))


def test_build_identity(probe: Path, record_property: Record) -> None:
    process = subprocess.run(
        [str(probe), "info"], capture_output=True, text=True, check=True, timeout=15
    )
    expected = json.loads(Path(__file__).with_name("source_record.json").read_text())["native"]
    assert json.loads(process.stdout) == expected, "native library profile changed"
    record_property("native", process.stdout.strip())


def test_fixture_mount(probe: Path, tmp_path: Path, record_property: Record) -> None:
    rows = run(probe, tmp_path / "owned.sqlite", "init")
    recorded(rows, record_property)
    filesystem = next(row for row in rows if "filesystem" in row)
    assert filesystem.get("filesystem") == "apfs" and filesystem.get("local") == 1, (
        "fixture is not local APFS"
    )  # mount-profile


def hot(probe: Path, path: Path, record: Record, *, wrong: bool = False) -> bytes:
    run(probe, path, "wrong-init" if wrong else "init")
    original = path.read_bytes()
    run(probe, path, "crash", exit_code=85)
    journal = Path(str(path) + "-journal").read_bytes()
    assert journal[:8] == MAGIC and len(journal) > 512, "fixture has no hot journal"
    assert 0 < int.from_bytes(journal[8:12], "big") < 0xFFFFFFFF
    assert path.read_bytes() != original, "fixture never spilled main pages"
    for name, value in (
        ("original", original),
        ("crashed", path.read_bytes()),
        ("journal", journal),
    ):
        record(name + "_sha256", hashlib.sha256(value).hexdigest())
        record(name + "_bytes", str(len(value)))
    return original


@pytest.mark.parametrize("profile", ["stock-off", "stock-on"])
@pytest.mark.parametrize("trigger", ["header", "synchronous", "journal-mode"])
def test_native_recovery_profile(
    probe: Path, tmp_path: Path, record_property: Record, profile: str, trigger: str
) -> None:
    path = tmp_path / "owned.sqlite"
    original = hot(probe, path, record_property)
    rows = run(probe, path, profile=profile, trigger=trigger)
    recorded(rows, record_property)
    syncs = [(row["file"], row["flags"]) for row in rows if row.get("event") == "sync"]
    assert syncs == [("journal", 2), ("main", 2 if profile == "stock-off" else 3)]
    deletes = [row["flags"] for row in rows if row.get("event") == "delete"]
    assert deletes == [0], "setup unexpectedly gave recovery a directory sync"
    assert result(rows)["synchronous"] == (3 if trigger == "synchronous" else 2)
    assert result(rows)["fullfsync"] == (0 if profile == "stock-off" else 1)
    assert result(rows)["inside_rc"] == 1
    assert path.read_bytes() == original and result(rows)["revision"] == 0


def test_strict_recovery_order(probe: Path, tmp_path: Path, record_property: Record) -> None:
    path = tmp_path / "owned.sqlite"
    original = hot(probe, path, record_property)
    rows = run(probe, path)
    recorded(rows, record_property)
    assert any(row.get("file") == "journal-directory" for row in rows), (
        "journal-name barrier missing"
    )  # journal-name
    assert index(rows, "fullfsync", "journal") < index(rows, "fullfsync", "journal-directory")
    assert index(rows, "fullfsync", "journal-directory") < index(rows, "write", "main")
    assert index(rows, "fullfsync", "main") < index(rows, "fullfsync", "before-delete")
    assert index(rows, "fullfsync", "before-delete") < index(rows, "delete", "journal")
    assert any(row.get("file") == "delete-directory" for row in rows), (
        "unlink barrier missing"
    )  # unlink
    assert index(rows, "delete", "journal") < index(rows, "fullfsync", "delete-directory")
    assert result(rows)["accepted"] == 1 and path.read_bytes() == original
    assert all(row["rc"] == 0 for row in rows if row.get("event") == "fullfsync")


def test_unobserved_native_recovery(probe: Path, tmp_path: Path, record_property: Record) -> None:
    path = tmp_path / "owned.sqlite"
    original = hot(probe, path, record_property)
    rows = run(probe, path, profile="plain")
    recorded(rows, record_property)
    assert not any("event" in row for row in rows)
    assert result(rows)["accepted"] == 1 and path.read_bytes() == original


@pytest.mark.parametrize(
    "site",
    [
        "journal",
        "journal-directory",
        "main",
        "before-delete",
        "delete-directory",
        "entry-main",
        "entry-directory",
    ],
)
@pytest.mark.parametrize("timing", ["before", "after"])
def test_failed_barrier_refuses_and_retry_recovers(
    probe: Path, tmp_path: Path, record_property: Record, site: str, timing: str
) -> None:
    path = tmp_path / "owned.sqlite"
    original = hot(probe, path, record_property)
    rows = run(probe, path, operation="commit", fault=f"{timing}-{site}")
    recorded(rows, record_property)
    assert result(rows)["accepted"] == 0, "failed barrier published an accepted result"
    assert not any(row.get("phase") == "commit" for row in rows), (
        "failed barrier allowed a later commit"
    )  # later-commit
    assert result(rows)["poisoned"] == 1
    retried = run(probe, path)
    assert result(retried)["accepted"] == 1 and result(retried)["revision"] == 0
    assert path.read_bytes() == original, "explicit retry did not recover the same image"
    record_property("retry", json.dumps(retried, sort_keys=True))


@pytest.mark.parametrize(
    "site",
    [
        "journal",
        "journal-directory",
        "main",
        "before-delete",
        "unlink",
        "delete-directory",
        "entry-main",
        "entry-directory",
    ],
)
def test_process_interruption_reopens(
    probe: Path, tmp_path: Path, record_property: Record, site: str
) -> None:
    path = tmp_path / "owned.sqlite"
    original = hot(probe, path, record_property)
    interrupted = run(probe, path, fault=f"stop-{site}", exit_code=86)
    recorded(interrupted, record_property)
    assert not any(row.get("result") for row in interrupted)
    reopened = run(probe, path)
    assert result(reopened)["accepted"] == 1 and path.read_bytes() == original
    record_property("reopened", json.dumps(reopened, sort_keys=True))


def test_cold_open_has_entry_barrier(probe: Path, tmp_path: Path, record_property: Record) -> None:
    path = tmp_path / "owned.sqlite"
    run(probe, path, "init")
    rows = run(probe, path)
    recorded(rows, record_property)
    assert not any(row.get("event") == "delete" for row in rows)
    barriers = [row["file"] for row in rows if row.get("event") == "fullfsync"]
    assert barriers == ["entry-main", "entry-directory"], "cold entry barrier missing"  # cold-entry
    assert result(rows)["accepted"] == 1


@pytest.mark.parametrize("timing", ["before", "after"])
def test_failed_cold_entry_cannot_publish_snapshot(
    probe: Path, tmp_path: Path, record_property: Record, timing: str
) -> None:
    path = tmp_path / "owned.sqlite"
    run(probe, path, "init")
    original = path.read_bytes()
    rows = run(probe, path, fault=f"{timing}-entry-main")
    recorded(rows, record_property)
    assert result(rows)["accepted"] == 0, "failed cold barrier published a snapshot"  # cold-failure
    assert result(rows)["poisoned"] == 1 and result(rows)["rc"] != 0
    assert path.read_bytes() == original
    assert result(run(probe, path))["accepted"] == 1


@pytest.mark.parametrize("timing", ["before", "after"])
def test_refused_format_barrier_failure_remains_pending(
    probe: Path, tmp_path: Path, record_property: Record, timing: str
) -> None:
    path = tmp_path / "owned.sqlite"
    original = hot(probe, path, record_property, wrong=True)
    rows = run(probe, path, fault=f"{timing}-delete-directory")
    recorded(rows, record_property)
    assert result(rows)["accepted"] == 0
    assert result(rows)["rc"] != 0, "format refusal hid a failed synchronization"
    assert result(rows)["poisoned"] == 1
    retried = run(probe, path)
    assert result(retried)["accepted"] == 0 and result(retried)["rc"] == 0
    assert result(retried)["poisoned"] == 0 and path.read_bytes() == original
    record_property("retry", json.dumps(retried, sort_keys=True))


def test_refused_format_still_synchronizes_playback(
    probe: Path, tmp_path: Path, record_property: Record
) -> None:
    path = tmp_path / "owned.sqlite"
    original = hot(probe, path, record_property, wrong=True)
    rows = run(probe, path, operation="commit")
    recorded(rows, record_property)
    assert result(rows)["accepted"] == 0 and result(rows)["rc"] == 0
    assert any(row.get("file") == "delete-directory" for row in rows)
    assert not any(row.get("phase") == "commit" for row in rows)
    assert path.read_bytes() == original and not Path(str(path) + "-journal").exists()


def test_subsequent_commit_follows_barrier(
    probe: Path, tmp_path: Path, record_property: Record
) -> None:
    path = tmp_path / "owned.sqlite"
    hot(probe, path, record_property)
    rows = run(probe, path, operation="commit")
    recorded(rows, record_property)
    assert result(rows)["accepted"] == 1 and result(rows)["revision"] == 2
    first_commit = next(i for i, row in enumerate(rows) if row.get("phase") == "commit")
    assert index(rows, "fullfsync", "entry-directory") < first_commit
    assert any(
        row.get("event") == "delete" and row.get("flags") == 1 and row.get("phase") == "commit"
        for row in rows
    )
    assert result(run(probe, path))["revision"] == 2


@pytest.mark.parametrize("timing", ["before", "after"])
def test_commit_unlink_failure_retains_uncertainty(
    probe: Path, tmp_path: Path, record_property: Record, timing: str
) -> None:
    path = tmp_path / "owned.sqlite"
    hot(probe, path, record_property)
    rows = run(probe, path, operation="commit", fault=f"commit:{timing}-delete-directory")
    recorded(rows, record_property)
    commit_rows = [row for row in rows if row.get("phase") == "commit"]
    assert any(row.get("event") == "delete" and row["rc"] == 0 for row in commit_rows)
    assert result(rows)["accepted"] == 0 and result(rows)["poisoned"] == 1, (
        "commit unlink failure published success"
    )  # commit-failure
    assert result(rows)["rc"] != 0
    assert not Path(str(path) + "-journal").exists(), "unlink did not complete"
    current = path.read_bytes()
    retried = run(probe, path)
    record_property("retry", json.dumps(retried, sort_keys=True))
    assert result(retried)["accepted"] == 1 and result(retried)["revision"] == 2
    assert path.read_bytes() == current, "fresh entry replayed the original operation"


def test_resurrected_old_journal_rolls_back_later_commit(
    probe: Path, tmp_path: Path, record_property: Record
) -> None:
    path = tmp_path / "owned.sqlite"
    hot(probe, path, record_property)
    journal_path = Path(str(path) + "-journal")
    stale_journal = journal_path.read_bytes()
    committed = run(probe, path, operation="commit")
    assert result(committed)["revision"] == 2
    journal_path.write_bytes(stale_journal)  # Deliberate fault, not a power-loss observation.
    rows = run(probe, path)
    recorded(rows, record_property)
    assert result(rows)["revision"] == 0, (
        "old rollback journal did not undo newer state"
    )  # stale-replay
