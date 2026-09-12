"""Executable candidate: real SQLite commits, simulated admission/evidence/sends.

This is not imported by Modaliser. The caller owns an exclusive runtime lease;
that platform premise, lifetime evidence, native effects and wire delivery are
not implemented. Only create_fixture may create a database, for temporary tests.
"""

from __future__ import annotations

import hashlib
import json
import sqlite3
from collections.abc import Callable
from dataclasses import asdict, dataclass, fields, replace
from pathlib import Path
from typing import cast

CAPACITY = 16
MAX_IMAGE = 1_048_576
MAX_PAGES = 1024
LIVE = {"Partial", "Full", "Armed"}
TERMINAL = {"LocalRetired", "Receipt"}


class Refused(RuntimeError):
    """A transition cannot run; no replacement state was committed."""


class InvalidStore(RuntimeError):
    """The intact-store premise is absent; repair must not invent empty state."""


@dataclass(frozen=True)
class Record:
    key: str = ""
    peer: str = ""
    role: str = ""
    phase: str = ""
    activation: str = ""
    ticket: str = ""
    owner: str = ""
    detail: str = ""  # Opaque process evidence / armed disposition / receipt in this model.


@dataclass(frozen=True)
class Snapshot:
    epoch: str = "epoch-a"
    boot: str = "boot-a"
    revision: int = 0
    slots: tuple[Record, ...] = (Record(),) * CAPACITY

    def find(self, key: str) -> Record:
        return self.slots[self.index(key)]

    def index(self, key: str) -> int:
        matches = [i for i, record in enumerate(self.slots) if record.key == key and key]
        if len(matches) != 1:
            raise Refused("original key is absent or inconsistent")
        return matches[0]

    def put(self, index: int, record: Record) -> Snapshot:
        return replace(self, slots=self.slots[:index] + (record,) + self.slots[index + 1 :])

    def live(self, role: str) -> list[Record]:
        return [r for r in self.slots if r.role == role and r.phase in LIVE]

    def receipts(self, peer: str) -> list[Record]:
        return [r for r in self.slots if r.peer == peer and r.phase == "Receipt"]

    def validate(self) -> None:
        if len(self.slots) != CAPACITY or not 0 <= self.revision < 2**63 - 1:
            raise InvalidStore("capacity or revision")
        keys: set[str] = set()
        receipt_peers: set[str] = set()
        for r in self.slots:
            if not r.key:
                if r != Record():
                    raise InvalidStore("nonempty free slot")
                continue
            if r.key in keys or not r.peer or not r.owner or not r.ticket.isdecimal():
                raise InvalidStore("record identity")
            keys.add(r.key)
            if not 0 < int(r.ticket) <= 2**53 - 1:
                raise InvalidStore("opening ticket")
            if r.role not in {"Active", "Waiter"} or r.phase not in LIVE | TERMINAL:
                raise InvalidStore("role or phase")
            if (r.phase == "Partial" and r.activation) or (
                r.phase in {"Full", "Armed", "Receipt"} and not r.activation
            ):
                raise InvalidStore("tuple phase")
            if r.phase in {"Armed", "Receipt"} and r.role != "Active":
                raise InvalidStore("waiter native state")
            if r.phase == "Receipt":
                if r.peer in receipt_peers:
                    raise InvalidStore("duplicate peer receipt")
                receipt_peers.add(r.peer)
        active, waiter = self.live("Active"), self.live("Waiter")
        if len(active) > 1 or len(waiter) > 1:
            raise InvalidStore("multiple admission positions")
        if active and waiter and active[0].peer != waiter[0].peer:
            raise InvalidStore("foreign waiter")


def encode(snapshot: Snapshot) -> str:
    snapshot.validate()
    image = json.dumps([asdict(r) for r in snapshot.slots], sort_keys=True, separators=(",", ":"))
    if len(image.encode()) > MAX_IMAGE:
        raise InvalidStore("bounded image exceeded")
    return image


def checksum(epoch: str, boot: str, revision: int, image: str) -> str:
    return hashlib.sha256(json.dumps([1, epoch, boot, revision, image]).encode()).hexdigest()


def decode(epoch: str, boot: str, revision: int, image: str) -> Snapshot:
    values: object = json.loads(image)
    if not isinstance(values, list):
        raise InvalidStore("slot array")
    if len(cast(list[object], values)) != CAPACITY:
        raise InvalidStore("slot array length")
    records: list[Record] = []
    expected = {f.name for f in fields(Record)}
    for value in cast(list[object], values):
        if not isinstance(value, dict):
            raise InvalidStore("record shape")
        item = cast(dict[object, object], value)
        if set(item) != expected or not all(isinstance(v, str) for v in item.values()):
            raise InvalidStore("record fields")
        records.append(Record(**cast(dict[str, str], item)))
    result = Snapshot(epoch, boot, revision, tuple(records))
    result.validate()
    return result


def configure(db: sqlite3.Connection) -> None:
    for setting in (
        "journal_mode=DELETE",
        "synchronous=EXTRA",
        "fullfsync=ON",
        "busy_timeout=0",
        "cache_size=2",
        "max_page_count=1024",
    ):
        db.execute(f"PRAGMA {setting}").close()
    for name, expected in (
        ("journal_mode", "delete"),
        ("synchronous", 3),
        ("fullfsync", 1),
    ):
        if db.execute(f"PRAGMA {name}").fetchone()[0] != expected:
            raise InvalidStore(f"unsupported {name}")


def create_fixture(path: Path) -> None:
    """Test enrollment only. Does not resolve missing expected state in production."""
    if path.exists():
        raise InvalidStore("fixture already exists")
    db = sqlite3.connect(path, isolation_level=None)
    try:
        configure(db)
        db.execute("PRAGMA user_version=1")
        db.execute(
            "CREATE TABLE durable (singleton INTEGER PRIMARY KEY CHECK(singleton=1), "
            "epoch TEXT NOT NULL, boot TEXT NOT NULL, revision INTEGER NOT NULL, "
            "digest TEXT NOT NULL, image TEXT NOT NULL CHECK(length(CAST(image AS BLOB))"
            "<=1048576))"
        )
        image = encode(Snapshot())
        db.execute(
            "INSERT INTO durable VALUES(1, ?, ?, 0, ?, ?)",
            ("epoch-a", "boot-a", checksum("epoch-a", "boot-a", 0, image), image),
        )
    finally:
        db.close()


class Store:
    def __init__(self, path: Path, epoch: str = "epoch-a", boot: str = "boot-a") -> None:
        self.path, self.epoch, self.boot = path, epoch, boot
        self.last_error: int | None = None

    def connect(self) -> sqlite3.Connection:
        if (
            not self.path.is_file()
            or self.path.is_symlink()
            or self.path.stat().st_size > 4_194_304
        ):
            raise InvalidStore("missing, redirected or oversized database")
        db = sqlite3.connect(
            self.path.resolve().as_uri() + "?mode=rw",
            uri=True,
            isolation_level=None,
            timeout=0,
        )
        try:
            configure(db)
        except (sqlite3.Error, InvalidStore):
            db.close()
            raise
        return db

    def read(self) -> Snapshot:
        db = self.connect()
        try:
            if db.execute("PRAGMA user_version").fetchone()[0] != 1:
                raise InvalidStore("unsupported snapshot format")
            if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                raise InvalidStore("database integrity")
            rows = db.execute("SELECT epoch, boot, revision, digest, image FROM durable").fetchall()
            if len(rows) != 1:
                raise InvalidStore("missing or multiple snapshots")
            epoch, boot, revision, digest, image = rows[0]
            if epoch != self.epoch or boot != self.boot:
                raise InvalidStore("epoch/boot mismatch: release inference forbidden")
            if not isinstance(revision, int) or not isinstance(image, str):
                raise InvalidStore("snapshot types")
            if len(image.encode()) > MAX_IMAGE or digest != checksum(epoch, boot, revision, image):
                raise InvalidStore("snapshot digest/size")
            return decode(epoch, boot, revision, image)
        finally:
            db.close()

    def commit(
        self,
        old: Snapshot,
        new: Snapshot,
        *,
        fail: bool = False,
        disk_full: bool = False,
        checkpoint: Callable[[str], None] = lambda _: None,
    ) -> str:
        if (old.epoch, old.boot) != (self.epoch, self.boot) or (
            new.epoch,
            new.boot,
            new.revision,
        ) != (old.epoch, old.boot, old.revision):
            raise Refused("foreign epoch or proposed revision")
        image = encode(new)
        revision = old.revision + 1
        replace(new, revision=revision).validate()
        digest = checksum(old.epoch, old.boot, revision, image)
        db = self.connect()
        attempted_commit = False
        try:
            if disk_full:
                pages = int(db.execute("PRAGMA page_count").fetchone()[0])
                db.execute(f"PRAGMA max_page_count={pages}")
            db.execute("BEGIN IMMEDIATE")
            checkpoint("begun")
            if fail:
                db.execute("PRAGMA query_only=ON")
            changed = db.execute(
                "UPDATE durable SET revision=?, digest=?, image=? "
                "WHERE singleton=1 AND epoch=? AND boot=? AND revision=? AND digest=?",
                (
                    revision,
                    digest,
                    image,
                    old.epoch,
                    old.boot,
                    old.revision,
                    checksum(old.epoch, old.boot, old.revision, encode(old)),
                ),
            ).rowcount
            if changed != 1:
                raise Refused("expected epoch/revision/image no longer current")
            checkpoint("updated")
            attempted_commit = True
            db.execute("COMMIT")
            checkpoint("committed")
            return "committed"
        except sqlite3.Error as error:
            self.last_error = error.sqlite_errorcode
            # Only a joined failure before any COMMIT attempt is certified here.
            if attempted_commit:
                raise
            if db.in_transaction:
                db.execute("ROLLBACK")
            if self.read() != old:
                raise InvalidStore("rollback did not restore expected image") from None
            return "no-commit"
        finally:
            db.close()  # Joins this synchronous writer; no abandoned statement/callback writes.


@dataclass(frozen=True)
class Pending:
    old: Snapshot
    new: Snapshot
    key: str


@dataclass(frozen=True)
class Resolution:
    outcome: str  # The original operation; seal commits never change this answer.
    before: Snapshot
    after: Snapshot | None  # None when the current seal is known not to have committed.


class Runtime:
    """Single serial owner; witness booleans deliberately abstract platform evidence.

    finish/resolve are separate experimental steps for fault injection. The
    deployed owner must attempt resolve once after joining an uncertain finish,
    before reporting failure; later attempts require explicit recovery action.
    No native issue or synchronized never-issued witness is modeled here.
    """

    def __init__(self, store: Store, *, recovering: bool = False) -> None:
        self.store = store
        self.pending: Pending | None = None
        self.attempted = False
        self.resolution: Resolution | None = None
        self.stopped: set[str] = set()
        self.contacts: list[str] = []  # Simulated identify attempts, never sockets.
        self.attached: set[str] = set()  # Simulated commitment to the attachment buffer.
        self.recovering = recovering

    def idle(self) -> Snapshot:
        if self.pending is not None:
            raise Refused("join pending storage before another operation")
        return self.store.read()

    def held(self) -> int:
        snapshot, pending = self.store.read(), self.pending
        unresolved_position = pending is not None and not any(
            r.key == pending.key for r in snapshot.slots
        )
        return sum(bool(r.key) for r in snapshot.slots) + int(unresolved_position)

    def claim(self, key: str, peer: str, *, ballast: str = "") -> None:
        s = self.idle()
        active, waiter = s.live("Active"), s.live("Waiter")
        holder = active or waiter
        if self.recovering or (holder and holder[0].peer != peer) or waiter or s.receipts(peer):
            raise Refused("busy or receipt recovery required before peer contact")
        if any(r.key == key for r in s.slots) or self.held() >= CAPACITY:
            raise Refused("key or capacity")
        index = next(i for i, r in enumerate(s.slots) if not r.key)
        role = "Waiter" if active else "Active"
        record = Record(
            key,
            peer,
            role,
            "Partial",
            ticket=str(s.revision + 1),
            owner="fixture-executor",
            detail=ballast,
        )
        self.pending = Pending(s, s.put(index, record), key)
        self.attempted = False
        self.contacts.append(key)

    def stop(self, key: str) -> None:
        self.stopped.add(key)

    def start(self, operation: str, key: str, *, witness: bool = False) -> None:
        s = self.idle()
        index, record = s.index(key), s.find(key)
        r = record
        if operation == "bind" and r.phase == "Partial" and key not in self.stopped:
            r = replace(r, phase="Full", activation="activation-" + key)
        elif operation == "promote" and r.phase == "Full" and r.role == "Waiter":
            if s.live("Active") or s.receipts(r.peer) or key in self.stopped or self.recovering:
                raise Refused("promotion cannot overtake ownership or receipt deletion")
            r = replace(r, role="Active")
        elif (
            operation == "arm" and r.phase == "Full" and r.role == "Active" and key in self.attached
        ):
            r = replace(r, phase="Armed", detail="preparation:fixture-app-lifetime")
        elif operation == "complete" and r.phase == "Armed" and witness:
            r = replace(r, phase="Full", detail="completed:fixture-disposition")
        elif (
            operation == "local"
            and r.phase in {"Partial", "Full"}
            and witness
            and key not in self.attached
        ):
            r = replace(r, phase="LocalRetired")
        elif (
            operation == "receipt"
            and r.phase in {"Full", "Armed"}
            and r.role == "Active"
            and witness
            and (self.recovering or key in self.attached)
        ):
            r = replace(r, phase="Receipt", detail="executor-lost")
        elif operation == "delete" and (
            r.phase == "LocalRetired" or (r.phase == "Receipt" and witness)
        ):
            r = Record()
        else:
            raise Refused("expected phase or retirement/acknowledgement witness absent")
        new = s.put(index, r)
        new.validate()
        self.pending = Pending(s, new, key)
        self.attempted = False

    def finish(
        self,
        *,
        fail: bool = False,
        disk_full: bool = False,
        checkpoint: Callable[[str], None] = lambda _: None,
    ) -> str:
        # Even a pre-BEGIN validation exception stays owned here for resolve();
        # early-refusal release is a deployment requirement, not modeled by this probe.
        p = self.pending
        if p is None:
            raise Refused("no owned write")
        if self.attempted:
            raise Refused("original write already attempted; resolve without replay")
        self.attempted = True
        try:
            result = self.store.commit(
                p.old, p.new, fail=fail, disk_full=disk_full, checkpoint=checkpoint
            )
            self.pending = None
            return result
        finally:
            if self.pending is not None:
                self.stop(p.key)

    def resolve(self) -> str:
        """After synchronous writer join, classify and seal; never reissue the operation."""
        p = self.pending
        if p is None or not self.attempted:
            raise Refused("no unresolved write")
        self.stop(p.key)
        observed = self.store.read()
        resolution = self.resolution
        if resolution is not None:
            if observed not in (resolution.before, resolution.after):
                raise InvalidStore("neither current seal before nor current seal after image")
            result = resolution.outcome
        elif observed == p.old:
            result = "no-commit"
        elif observed == replace(p.new, revision=p.old.revision + 1):
            result = "committed"
        else:
            raise InvalidStore("neither complete before nor complete after image")
        # Save the next seal's complete candidate pair BEFORE it can commit.
        # This replaces the preceding seal, never the immutable original Pending.
        self.resolution = Resolution(
            result, observed, replace(observed, revision=observed.revision + 1)
        )
        if self.store.commit(observed, observed) != "committed":
            self.resolution = replace(self.resolution, after=None)
            raise InvalidStore("could not durably seal recovered image")
        self.pending = None
        self.resolution = None
        return result

    def attach(self, key: str) -> None:
        if not self.attachable(key) or key in self.attached:
            raise Refused("attachment send fence")
        self.attached.add(key)

    def attachable(self, key: str) -> bool:
        if self.pending is not None or key in self.stopped or self.recovering:
            return False
        try:
            r = self.store.read().find(key)
        except Refused:
            return False
        return r.phase == "Full" and r.role == "Active"

    def retained(self, peer: str, opening: str = "") -> list[str]:
        s = self.idle()
        if any(
            r.peer == peer
            and r.phase == "Partial"
            and r.key != opening
            and r.key not in self.stopped
            for r in s.slots
        ):
            raise Refused("earlier Partial has not crossed Bind-or-stop fence")
        return sorted(
            r.key for r in s.slots if r.peer == peer and r.phase in {"Full", "Armed", "Receipt"}
        )

    def recover_waiter(self, *, fail_delete: bool = False) -> None:
        for r in self.idle().slots:
            if r.key and r.role == "Waiter":
                if r.phase != "LocalRetired":
                    self.start("local", r.key, witness=True)
                    self.finish()
                self.start("delete", r.key)
                self.finish(fail=fail_delete)

    def recover_active(self, *, certified: bool) -> None:
        s = self.idle()
        if any(r.key and r.role == "Waiter" for r in s.slots):
            raise Refused("waiter deletion must finish before Active recovery")
        for r in s.live("Active"):
            if r.phase == "Partial":
                self.start("local", r.key, witness=True)
            else:
                if r.phase == "Armed" and not certified:
                    raise Refused("uncertified native effect")
                self.start("receipt", r.key, witness=True)
            self.finish()
