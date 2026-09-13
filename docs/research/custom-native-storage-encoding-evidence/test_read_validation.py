"""Owned hot-journal controls for the fixed-format reader; no host databases."""

from __future__ import annotations

import hashlib
import signal
import sqlite3
import subprocess
import sys
from collections.abc import Callable
from pathlib import Path

import pytest

from format_model import InvalidFormat, Snapshot, configure, create_fixture, read_store
from test_format import full_snapshot

JOURNAL_MAGIC = bytes.fromhex("d9d505f920a163d7")
SPILL_WRITER = """
import os, signal, sqlite3, sys
db = sqlite3.connect(sys.argv[1], isolation_level=None)
db.execute('PRAGMA cache_size=1')
db.execute('PRAGMA cache_spill=ON')
db.execute('BEGIN IMMEDIATE')
db.execute('PRAGMA user_version=5')
db.execute('UPDATE durable SET revision=revision+1, image=zeroblob(8192)')
db.execute('CREATE TABLE spill(data BLOB)')
for _ in range(8):
    db.execute('INSERT INTO spill VALUES(zeroblob(8192))')
os.kill(os.getpid(), signal.SIGKILL)
"""


def hot_store(path: Path, *, page_size: int = 4096) -> tuple[Snapshot, bytes]:
    """Crash only our child, after SQLite has spilled an uncommitted transaction."""
    expected = full_snapshot()
    create_fixture(path, expected)
    if page_size == 1024:
        db = sqlite3.connect(path, isolation_level=None)
        try:
            db.execute("PRAGMA page_size=1024").close()
            db.execute("VACUUM").close()
            for amount in range(1024, 32769, 1024):
                db.execute("CREATE TABLE scratch(data BLOB)").close()
                db.execute("INSERT INTO scratch VALUES(zeroblob(?))", (amount,)).close()
                db.execute("DROP TABLE scratch").close()
                if path.stat().st_size % 4096 == 0:
                    break
            assert path.stat().st_size % 4096 == 0
            assert db.execute("PRAGMA integrity_check").fetchall() == [("ok",)]
        finally:
            db.close()
    original = path.read_bytes()
    result = subprocess.run(
        [sys.executable, "-c", SPILL_WRITER, str(path)],
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    assert result.returncode == -signal.SIGKILL, result.stderr
    journal = Path(str(path) + "-journal").read_bytes()
    assert journal[:8] == JOURNAL_MAGIC and len(journal) > 512
    assert 0 < int.from_bytes(journal[8:12], "big") < 0xFFFFFFFF
    assert int.from_bytes(journal[24:28], "big") == page_size
    assert path.read_bytes() != original, "writer never changed the main image"
    return expected, original


def test_hot_journal_recovers_original_complete_snapshot(
    tmp_path: Path, record_property: Callable[[str, str], None]
) -> None:
    path = tmp_path / "hot.sqlite"
    expected, original = hot_store(path)
    before = path.read_bytes()
    journal = Path(str(path) + "-journal").read_bytes()
    assert read_store(path, expected.epoch, expected.boot) == expected
    recovered = path.read_bytes()
    assert recovered == original, "reader did not restore the original main image"
    assert not Path(str(path) + "-journal").exists()
    for name, value in (
        ("original_main", original),
        ("crashed_main", before),
        ("recovered_main", recovered),
        ("hot_journal", journal),
    ):
        record_property(name + "_sha256", hashlib.sha256(value).hexdigest())
        record_property(name + "_bytes", str(len(value)))


@pytest.mark.parametrize(
    ("trigger", "expected_value"),
    [("PRAGMA application_id", 0x4D444C31), ("PRAGMA max_page_count=1024", 1024)],
    ids=("header-read", "legacy-ceiling"),
)
def test_cached_page_size_does_not_trigger_recovery(
    tmp_path: Path, trigger: str, expected_value: int
) -> None:
    path = tmp_path / "order.sqlite"
    _, original = hot_store(path)
    damaged = path.read_bytes()
    journal = Path(str(path) + "-journal")
    journal_before = journal.read_bytes()
    db = sqlite3.connect(path, isolation_level=None, timeout=0)
    try:
        configure(db)
        db.execute("BEGIN").close()
        assert db.execute("PRAGMA page_size").fetchone() == (4096,)
        assert path.read_bytes() == damaged and journal.read_bytes() == journal_before
        assert db.execute(trigger).fetchone() == (expected_value,)
        assert path.read_bytes() == original and not journal.exists()
    finally:
        db.close()


def test_recovered_wrong_page_size_refuses_before_ceiling(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path = tmp_path / "recovered-wrong.sqlite"
    expected, original = hot_store(path, page_size=1024)
    # Simulated torn current header over a REAL SQLite journal of the original
    # 1-KiB database. This is not a normal page-size-changing transaction.
    with path.open("r+b") as stream:
        stream.seek(16)
        stream.write(b"\x10\x00")
        stream.seek(0, 2)
        stream.write(bytes((-stream.tell()) % 4096))
    connect = sqlite3.connect
    ceiling: list[str] = []

    def observed_connect(
        database: str, *, uri: bool, isolation_level: None, timeout: float
    ) -> sqlite3.Connection:
        db = connect(database, uri=uri, isolation_level=isolation_level, timeout=timeout)

        def authorize(action: int, name: str | None, *_: object) -> int:
            if action == sqlite3.SQLITE_PRAGMA and name == "max_page_count":
                ceiling.append(name)
            return sqlite3.SQLITE_OK

        db.set_authorizer(authorize)
        return db

    monkeypatch.setattr(sqlite3, "connect", observed_connect)
    error: InvalidFormat | None = None
    try:
        read_store(path, expected.epoch, expected.boot)
    except InvalidFormat as caught:
        error = caught
    assert error is not None and str(error) == "SQLite page size" and not ceiling, (
        "recovered page format was not refused before the ceiling"
    )
    assert path.read_bytes()[:100] == original[:100]
    assert not Path(str(path) + "-journal").exists()


@pytest.mark.parametrize(
    ("damage", "reason"),
    [
        ("magic", "database header"),
        ("page-size", "page size"),
        ("rollback", "rollback format"),
    ],
    ids=("magic", "page-size", "rollback"),
)
def test_preflight_preserves_recoverable_damage(tmp_path: Path, damage: str, reason: str) -> None:
    path = tmp_path / "preflight.sqlite"
    expected, original = hot_store(path)
    with path.open("r+b") as stream:
        offset, value = {
            "magic": (0, b"broken"),
            "page-size": (16, b"\x04\x00"),
            "rollback": (18, b"\x03\x03"),
        }[damage]
        stream.seek(offset)
        stream.write(value)
    before = path.read_bytes()
    journal = Path(str(path) + "-journal")
    journal_before = journal.read_bytes()
    error: InvalidFormat | None = None
    try:
        read_store(path, expected.epoch, expected.boot)
    except InvalidFormat as caught:
        error = caught
    assert error is not None and str(error) == reason, "recoverable damage bypassed preflight"
    assert path.read_bytes() == before and journal.read_bytes() == journal_before
    # Deliberately bypass our reader on these OWNED fixtures. This demonstrates
    # the availability cost, not an authorized production repair operation.
    db = sqlite3.connect(path, isolation_level=None, timeout=0)
    try:
        assert db.execute("PRAGMA application_id").fetchone() == (0x4D444C31,)
    finally:
        db.close()
    assert path.read_bytes() == original and not journal.exists()
    assert read_store(path, expected.epoch, expected.boot) == expected


CONCURRENT_WRITER = """
import hashlib, sqlite3, struct, sys
db = sqlite3.connect(sys.argv[1], isolation_level=None, timeout=0)
try:
    db.execute('BEGIN IMMEDIATE')
    epoch, boot, revision, image = db.execute(
        'SELECT epoch,boot,revision,image FROM durable'
    ).fetchone()
    checksum = hashlib.sha256(
        b'MDLSTR04' + epoch + boot + struct.pack('>Q', revision+1) + image
    ).digest()
    db.execute('UPDATE durable SET revision=revision+1, digest=?', (checksum,))
    try:
        db.execute('COMMIT')
        print('committed')
    except sqlite3.OperationalError as error:
        assert error.sqlite_errorcode == sqlite3.SQLITE_BUSY
        db.execute('ROLLBACK')
        print('busy')
finally:
    db.close()
"""


def attempt_writer(path: Path) -> str:
    result = subprocess.run(
        [sys.executable, "-c", CONCURRENT_WRITER, str(path)],
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    assert result.returncode == 0, result.stderr
    return result.stdout.strip()


def test_shape_and_blob_share_one_read_snapshot(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path = tmp_path / "snapshot.sqlite"
    expected = full_snapshot()
    create_fixture(path, expected)
    connect = sqlite3.connect
    writes: list[str] = []

    def observed_connect(
        database: str, *, uri: bool, isolation_level: None, timeout: float
    ) -> sqlite3.Connection:
        db = connect(database, uri=uri, isolation_level=isolation_level, timeout=timeout)

        def trace(sql: str) -> None:
            if sql == "SELECT epoch,boot,revision,digest,image FROM durable WHERE singleton=1":
                writes.append(attempt_writer(path))

        db.set_trace_callback(trace)
        return db

    monkeypatch.setattr(sqlite3, "connect", observed_connect)
    actual = read_store(path, expected.epoch, expected.boot)
    assert actual == expected and writes == ["busy"], "shape and BLOB reads escaped their snapshot"
    assert attempt_writer(path) == "committed", "reader kept its lock after returning"


def test_limits_precede_recovery_and_schema(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path = tmp_path / "limited.sqlite"
    expected, _ = hot_store(path)
    connect = sqlite3.connect
    limits: list[bool] = []

    def observed_connect(
        database: str, *, uri: bool, isolation_level: None, timeout: float
    ) -> sqlite3.Connection:
        db = connect(database, uri=uri, isolation_level=isolation_level, timeout=timeout)

        def authorize(action: int, name: str | None, *_: object) -> int:
            if action == sqlite3.SQLITE_PRAGMA and name == "application_id":
                limits.append(
                    all(
                        db.getlimit(category) <= bound
                        for category, bound in (
                            (sqlite3.SQLITE_LIMIT_LENGTH, 16384),
                            (sqlite3.SQLITE_LIMIT_SQL_LENGTH, 4096),
                            (sqlite3.SQLITE_LIMIT_COLUMN, 16),
                            (sqlite3.SQLITE_LIMIT_EXPR_DEPTH, 32),
                            (sqlite3.SQLITE_LIMIT_COMPOUND_SELECT, 1),
                            (sqlite3.SQLITE_LIMIT_ATTACHED, 0),
                            (sqlite3.SQLITE_LIMIT_VARIABLE_NUMBER, 16),
                            (sqlite3.SQLITE_LIMIT_TRIGGER_DEPTH, 0),
                        )
                    )
                    and not db.getconfig(sqlite3.SQLITE_DBCONFIG_TRUSTED_SCHEMA)
                )
            return sqlite3.SQLITE_OK

        db.set_authorizer(authorize)
        return db

    monkeypatch.setattr(sqlite3, "connect", observed_connect)
    assert read_store(path, expected.epoch, expected.boot) == expected
    assert limits == [True], "recovery preceded connection limits"


@pytest.mark.parametrize("boundary", ["before-recovery", "after-playback"])
def test_interrupted_reader_returns_no_snapshot_and_can_retry(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, boundary: str
) -> None:
    path = tmp_path / "interrupted.sqlite"
    expected, original = hot_store(path)
    before = path.read_bytes()
    journal = Path(str(path) + "-journal")
    journal_before = journal.read_bytes()
    connect = sqlite3.connect

    def observed_connect(
        database: str, *, uri: bool, isolation_level: None, timeout: float
    ) -> sqlite3.Connection:
        db = connect(database, uri=uri, isolation_level=isolation_level, timeout=timeout)
        reading = False

        def authorize(action: int, name: str | None, *_: object) -> int:
            nonlocal reading
            if action == sqlite3.SQLITE_PRAGMA and name == "application_id":
                reading = True
            return sqlite3.SQLITE_OK

        def interrupt() -> int:
            return int(reading and (boundary == "before-recovery" or not journal.exists()))

        db.set_authorizer(authorize)
        db.set_progress_handler(interrupt, 1)
        return db

    with monkeypatch.context() as patch:
        patch.setattr(sqlite3, "connect", observed_connect)
        with pytest.raises(InvalidFormat, match="^storage read refused$") as failure:
            read_store(path, expected.epoch, expected.boot)
        cause = failure.value.__cause__
        assert isinstance(cause, sqlite3.OperationalError)
        assert cause.sqlite_errorcode == sqlite3.SQLITE_INTERRUPT
    if boundary == "before-recovery":
        assert path.read_bytes() == before and journal.read_bytes() == journal_before
    else:
        assert path.read_bytes() == original and not journal.exists()
    assert read_store(path, expected.epoch, expected.boot) == expected


@pytest.mark.parametrize("size", [0, 4095, 4_198_400])
def test_initial_byte_bound_precedes_sqlite_open(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, size: int
) -> None:
    path = tmp_path / "extent.sqlite"
    expected = full_snapshot()
    create_fixture(path, expected)
    with path.open("r+b") as stream:
        stream.truncate(size)
    opened: list[bool] = []
    connect = sqlite3.connect

    def observed_connect(
        database: str, *, uri: bool, isolation_level: None, timeout: float
    ) -> sqlite3.Connection:
        opened.append(True)
        return connect(database, uri=uri, isolation_level=isolation_level, timeout=timeout)

    monkeypatch.setattr(sqlite3, "connect", observed_connect)
    with pytest.raises(InvalidFormat, match="^database extent$"):
        read_store(path, expected.epoch, expected.boot)
    assert not opened, "unbounded main file reached SQLite"


def test_partial_extent_recovers_with_hot_journal(tmp_path: Path) -> None:
    path = tmp_path / "partial-hot.sqlite"
    expected, original = hot_store(path)
    with path.open("r+b") as stream:
        stream.truncate(path.stat().st_size - 1)
    error: InvalidFormat | None = None
    actual: Snapshot | None = None
    try:
        actual = read_store(path, expected.epoch, expected.boot)
    except InvalidFormat as caught:
        error = caught
    assert error is None and actual == expected, "partial extent was refused before recovery"
    assert path.read_bytes() == original and not Path(str(path) + "-journal").exists()


def test_partial_extent_without_journal_refuses_after_read(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path = tmp_path / "partial-cold.sqlite"
    expected = full_snapshot()
    create_fixture(path, expected)
    with path.open("ab") as stream:
        stream.write(b"x")
    before = path.read_bytes()
    connect = sqlite3.connect
    reads: list[str] = []

    def observed_connect(
        database: str, *, uri: bool, isolation_level: None, timeout: float
    ) -> sqlite3.Connection:
        db = connect(database, uri=uri, isolation_level=isolation_level, timeout=timeout)
        db.set_trace_callback(reads.append)
        return db

    monkeypatch.setattr(sqlite3, "connect", observed_connect)
    error: InvalidFormat | None = None
    try:
        read_store(path, expected.epoch, expected.boot)
    except InvalidFormat as caught:
        error = caught
    assert error is not None and str(error) == "partial database page", (
        "post-recovery envelope accepted a partial page"
    )
    assert "PRAGMA application_id" in reads, "partial extent never reached the recovery read"
    assert path.read_bytes() == before and not Path(str(path) + "-journal").exists()
