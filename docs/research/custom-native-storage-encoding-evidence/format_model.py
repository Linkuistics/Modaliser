"""Closed byte-format experiment; not a runtime, enrollment or native proof.

The fixed format is deliberately separate from the symbolic ownership model.
Python/SQLite allocation totals, hot-journal bounds and callback/lease authority
are not established by this codec. Only create_fixture creates temporary files.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import sqlite3
import struct
from dataclasses import dataclass
from pathlib import Path
from typing import BinaryIO, cast

CAPACITY = 16
SLOT_BYTES = 512
IMAGE_BYTES = 8192
MAX_RECEIPT = 1024
APPLICATION_ID = 0x4D444C31
FORMAT_VERSION = 4
MAX_REVISION = 2**63 - 2
PHASES = ("Empty", "Partial", "Full", "Armed", "LocalRetired", "Receipt")
ROLES = ("None", "Active", "Waiter")
RETIREMENTS = (
    "None",
    "LiveNoAttachment",
    "SuccessorPartial",
    "SuccessorWaiter",
    "NoNativeWork",
    "NativeQuiescent",
)
OUTCOMES = (
    "None",
    "focus-observed",
    "refusal",
    "cancelled",
    "expiry",
    "native-error",
    "executor-lost",
)
EFFECTS = ("Absent", "Armed", "NotIssued", "Accounted", "Cached")
PROCESS = struct.Struct(">8IQI")
ZERO_EFFECT = bytes(48)
SCHEMA = (
    "CREATE TABLE durable (singleton INTEGER PRIMARY KEY CHECK(singleton=1), "
    "epoch BLOB NOT NULL CHECK(length(epoch)=16), "
    "boot BLOB NOT NULL CHECK(length(boot)=16), "
    "revision INTEGER NOT NULL CHECK(revision>=0 AND revision<9223372036854775807), "
    "digest BLOB NOT NULL CHECK(length(digest)=32), "
    "image BLOB NOT NULL CHECK(length(image)=8192)) STRICT"
)


class InvalidFormat(RuntimeError):
    """Preserve the existing store; malformed data grants no recovery authority."""


def require(condition: bool, reason: str) -> None:
    if not condition:
        raise InvalidFormat(reason)


def identity(value: bytes) -> None:
    require(type(value) is bytes and len(value) == 16 and value != bytes(16), "identity")


def peer_bytes(peer: str) -> bytes:
    require(type(peer) is str and 1 <= len(peer) <= 103, "peer character bound")
    require(
        peer.startswith("/") and not any(ord(c) < 32 or ord(c) == 127 for c in peer),
        "peer path",
    )
    try:
        raw = peer.encode("utf-8", errors="strict")
    except UnicodeError as error:
        raise InvalidFormat("peer UTF-8") from error
    require(len(raw) <= 103, "peer byte bound")
    return raw


@dataclass(frozen=True)
class Process:
    audit: tuple[int, ...]
    seconds: int
    micros: int

    def validate(self) -> None:
        require(
            len(self.audit) == 8 and all(type(n) is int and 0 <= n < 2**32 for n in self.audit),
            "audit words",
        )
        require(0 < self.audit[5] < 2**31, "positive process PID")
        require(type(self.seconds) is int and 0 < self.seconds < 2**64, "birth seconds")
        require(type(self.micros) is int and 0 <= self.micros < 1_000_000, "birth micros")

    def encode(self) -> bytes:
        self.validate()
        return PROCESS.pack(*self.audit, self.seconds, self.micros)


def process_from(raw: bytes) -> Process:
    values = cast(tuple[int, ...], PROCESS.unpack(raw))
    value = Process(values[:8], values[8], values[9])
    value.validate()
    return value


@dataclass(frozen=True)
class ApplicationBinding:
    """Complete cache correlation key while its capture is valid, not OS evidence.

    The stored PID detects some cross-record disagreements; it is never a live
    lookup key and cannot detect ordinal reuse with an unchanged PID.
    """

    executor: bytes
    ordinal: int
    pid: int

    def validate(self) -> None:
        identity(self.executor)
        require(type(self.ordinal) is int and 0 < self.ordinal < 2**64, "application ordinal")
        require(type(self.pid) is int and 0 < self.pid < 2**31, "application PID")

    def encode(self) -> bytes:
        self.validate()
        return struct.pack(">16sQI16x", self.executor, self.ordinal, self.pid)


def application_from(raw: bytes) -> ApplicationBinding:
    require(len(raw) == 44 and raw[28:] == bytes(16), "application binding padding")
    executor, ordinal, pid = struct.unpack(">16sQI16x", raw)
    value = ApplicationBinding(executor, ordinal, pid)
    value.validate()
    return value


@dataclass(frozen=True)
class ApplicationObservation:
    """Fixture input: instance equality stands for NSRunningApplication.isEqual.

    This supplies no AppKit observation or native completion evidence. Separate
    instances with equal labels model distinct wrappers for the same application.
    Only fresh input flags vary; changing retained-side properties is unmodeled.
    """

    instance: str
    pid: int
    supported: bool = True
    running: bool = True


@dataclass
class ApplicationCaptures:
    """One retained binding, with a never-wrapping per-executor ordinal.

    Only an original live owner calls capture. Recovery may read bindings but
    cannot load them into this fixture as a live reference or prepared cache.
    An invocation retains its own binding; capture cannot retarget that value.
    One fixture stands for one process-owned allocator, retained across Scheme
    engine replacement. Its executor is an immutable owner-supplied premise;
    constructing a second fixture for that executor or resetting its counter is
    outside the model. A successor process constructs a fresh fixture with a new
    executor. Host enforcement of these lifetimes requires runtime evidence.
    """

    executor: bytes
    next_ordinal: int = 1
    last: ApplicationObservation | None = None
    binding: ApplicationBinding | None = None

    def invalidate(self) -> None:
        self.last = None
        self.binding = None

    def capture(self, observed: ApplicationObservation | None) -> ApplicationBinding:
        identity(self.executor)
        if (
            observed is None
            or not observed.supported
            or not observed.running
            or type(observed.pid) is not int
            or not 0 < observed.pid < 2**31
        ):
            self.invalidate()
            raise InvalidFormat("application capture unavailable")
        if (
            self.last is not None
            and self.binding is not None
            and self.last.instance == observed.instance
            and self.last.pid == observed.pid
        ):
            return self.binding
        self.invalidate()
        value = ApplicationBinding(self.executor, self.next_ordinal, observed.pid)
        value.validate()
        self.next_ordinal += 1
        self.last, self.binding = observed, value
        return value


@dataclass(frozen=True)
class Effect:
    state: str = "Absent"
    application: ApplicationBinding | None = None

    def encode(self) -> bytes:
        require(self.state in EFFECTS, "effect tag")
        if self.state == "Absent":
            require(self.application is None, "absent application binding")
            return ZERO_EFFECT
        require(type(self.application) is ApplicationBinding, "effect application binding")
        assert self.application is not None
        return bytes((EFFECTS.index(self.state), 0, 0, 0)) + self.application.encode()


def effect_from(raw: bytes) -> Effect:
    require(raw[0] < len(EFFECTS) and raw[1:4] == bytes(3), "effect tag/reserved")
    if raw[0] == 0:
        require(raw == ZERO_EFFECT, "absent effect bytes")
        return Effect()
    return Effect(EFFECTS[raw[0]], application_from(raw[4:]))


@dataclass(frozen=True)
class Record:
    peer: str
    executor: bytes
    request: bytes
    activation: bytes | None
    ticket: int
    process: Process
    role: str = "Active"
    phase: str = "Partial"
    retirement: str = "None"
    outcome: str = "None"
    preparation: Effect = Effect()
    focus: Effect = Effect()

    @property
    def key(self) -> tuple[str, bytes, bytes]:
        return (self.peer, self.executor, self.request)

    def validate(self) -> None:
        peer_bytes(self.peer)
        identity(self.executor)
        identity(self.request)
        if self.activation is not None:
            identity(self.activation)
        require(type(self.ticket) is int and 0 < self.ticket < 2**53, "opening ticket")
        self.process.validate()
        require(self.phase in PHASES[1:] and self.role in ROLES[1:], "phase/role")
        require(
            self.retirement in RETIREMENTS and self.outcome in OUTCOMES,
            "retirement/outcome",
        )
        self.preparation.encode()
        self.focus.encode()
        effects = (self.preparation, self.focus)
        for effect in effects:
            if effect.application is not None:
                require(
                    effect.application.executor == self.executor,
                    "foreign application binding",
                )
        present = any(e.state != "Absent" for e in effects)
        writes = any(e.state not in ("Absent", "Cached") for e in effects)
        armed = sum(e.state == "Armed" for e in effects)
        require(self.focus.state != "Cached", "cached focus")
        require(
            not (
                self.phase == "Full"
                and self.preparation.state == "Cached"
                and self.focus.state == "Absent"
            ),
            "standalone cached publication",
        )
        if self.focus.state != "Absent":
            require(
                self.preparation.state in ("Accounted", "Cached"),
                "focus before preparation completion",
            )
            require(
                self.preparation.application == self.focus.application,
                "different application bindings",
            )
        require(
            (self.phase == "Armed" and armed == 1) or (self.phase != "Armed" and armed == 0),
            "armed phase",
        )
        require(
            not present or (self.role == "Active" and self.phase in ("Full", "Armed", "Receipt")),
            "effects without active tuple",
        )
        require(self.phase != "Partial" or self.activation is None, "Partial activation")
        require(
            self.phase not in ("Full", "Armed", "Receipt") or self.activation is not None,
            "missing activation",
        )
        if self.phase in ("Partial", "Full", "Armed"):
            require(
                self.retirement == "None" and self.outcome == "None",
                "live terminal fields",
            )
        elif self.phase == "LocalRetired":
            require(
                self.outcome == "None" and self.retirement in RETIREMENTS[1:4],
                "local retirement tag",
            )
            if self.retirement == "SuccessorPartial":
                require(self.activation is None, "successor Partial tuple")
            if self.retirement == "SuccessorWaiter":
                require(
                    self.role == "Waiter" and self.activation is not None,
                    "successor Full Waiter",
                )
        else:
            require(
                self.role == "Active" and self.outcome in OUTCOMES[1:],
                "receipt role/outcome",
            )
            require(
                self.retirement == ("NativeQuiescent" if writes else "NoNativeWork"),
                "receipt evidence",
            )
            if self.outcome == "focus-observed":
                require(
                    self.preparation.state in ("Accounted", "Cached")
                    and self.focus.state == "Accounted",
                    "focus outcome evidence",
                )


def _decode_record(raw: bytes) -> Record | None:
    if raw[0] == 0:
        require(raw == bytes(SLOT_BYTES), "nonempty free position")
        return None
    require(
        raw[0] < len(PHASES)
        and raw[1] < len(ROLES)
        and raw[2] < len(RETIREMENTS)
        and raw[3] < len(OUTCOMES),
        "unknown tag",
    )
    length = raw[60]
    require(1 <= length <= 103, "peer extent")
    require(raw[61 + length : 164] == bytes(103 - length), "peer padding")
    require(raw[304:] == bytes(208), "record padding")
    try:
        peer = raw[61 : 61 + length].decode("utf-8", errors="strict")
    except UnicodeError as error:
        raise InvalidFormat("peer UTF-8") from error
    value = Record(
        peer,
        raw[4:20],
        raw[20:36],
        raw[36:52] if any(raw[36:52]) else None,
        struct.unpack_from(">Q", raw, 52)[0],
        process_from(raw[164:208]),
        ROLES[raw[1]],
        PHASES[raw[0]],
        RETIREMENTS[raw[2]],
        OUTCOMES[raw[3]],
        effect_from(raw[208:256]),
        effect_from(raw[256:304]),
    )
    value.validate()
    return value


def validate_slots(slots: tuple[Record | None, ...]) -> None:
    require(len(slots) == CAPACITY, "capacity")
    keys: set[tuple[str, bytes, bytes]] = set()
    tickets: set[tuple[str, int]] = set()
    activations: set[tuple[str, bytes]] = set()
    receipts: set[str] = set()
    processes: dict[str, Process] = {}
    applications: dict[tuple[bytes, int], int] = {}
    live: dict[str, Record] = {}
    for record in slots:
        if record is None:
            continue
        record.validate()
        require(record.key not in keys, "duplicate opening key")
        require((record.peer, record.ticket) not in tickets, "duplicate peer ticket")
        keys.add(record.key)
        tickets.add((record.peer, record.ticket))
        if record.activation is not None:
            require(
                (record.peer, record.activation) not in activations,
                "duplicate peer activation",
            )
            activations.add((record.peer, record.activation))
        require(
            record.peer not in processes or processes[record.peer] == record.process,
            "peer binding disagreement",
        )
        processes[record.peer] = record.process
        for effect in (record.preparation, record.focus):
            app = effect.application
            if app is not None:
                key = (app.executor, app.ordinal)
                require(
                    key not in applications or applications[key] == app.pid,
                    "application binding disagreement",
                )
                applications[key] = app.pid
        if record.phase in ("Partial", "Full", "Armed"):
            require(record.role not in live, "duplicate live role")
            live[record.role] = record
        if record.phase == "Receipt":
            require(record.peer not in receipts, "duplicate peer receipt")
            receipts.add(record.peer)
    if "Active" in live:
        require(live["Active"].peer not in receipts, "Active before receipt reclamation")
        if "Waiter" in live:
            require(live["Active"].peer == live["Waiter"].peer, "foreign Waiter")


def decode_image(image: bytes) -> tuple[Record | None, ...]:
    require(type(image) is bytes and len(image) == IMAGE_BYTES, "image extent")
    slots = tuple(
        _decode_record(image[i : i + SLOT_BYTES]) for i in range(0, IMAGE_BYTES, SLOT_BYTES)
    )
    validate_slots(slots)
    return slots


def encode_image(slots: tuple[Record | None, ...]) -> bytes:
    validate_slots(slots)
    image = bytearray(IMAGE_BYTES)
    for i, r in enumerate(slots):
        if r is None:
            continue
        raw = bytearray(SLOT_BYTES)
        raw[:4] = bytes(
            (
                PHASES.index(r.phase),
                ROLES.index(r.role),
                RETIREMENTS.index(r.retirement),
                OUTCOMES.index(r.outcome),
            )
        )
        raw[4:20], raw[20:36], raw[36:52] = (
            r.executor,
            r.request,
            r.activation or bytes(16),
        )
        struct.pack_into(">Q", raw, 52, r.ticket)
        peer = peer_bytes(r.peer)
        raw[60], raw[61 : 61 + len(peer)] = len(peer), peer
        raw[164:208] = r.process.encode()
        raw[208:256], raw[256:304] = r.preparation.encode(), r.focus.encode()
        image[i * SLOT_BYTES : (i + 1) * SLOT_BYTES] = raw
    return bytes(image)


@dataclass(frozen=True)
class Snapshot:
    epoch: bytes
    boot: bytes
    revision: int
    slots: tuple[Record | None, ...] = (None,) * CAPACITY

    def validate(self) -> None:
        identity(self.epoch)
        identity(self.boot)
        require(
            type(self.revision) is int and 0 <= self.revision <= MAX_REVISION,
            "revision",
        )
        validate_slots(self.slots)


def digest(epoch: bytes, boot: bytes, revision: int, image: bytes) -> bytes:
    value = hashlib.sha256()
    for part in (b"MDLSTR04", epoch, boot, struct.pack(">Q", revision), image):
        value.update(part)
    return value.digest()


def configure(db: sqlite3.Connection) -> None:
    # Set before schema compilation / data retrieval. These are individual
    # input limits, not a bound on all native SQLite workspace (allocation child).
    for category, bound in (
        (sqlite3.SQLITE_LIMIT_LENGTH, 16384),
        (sqlite3.SQLITE_LIMIT_SQL_LENGTH, 4096),
        (sqlite3.SQLITE_LIMIT_COLUMN, 16),
        (sqlite3.SQLITE_LIMIT_EXPR_DEPTH, 32),
        (sqlite3.SQLITE_LIMIT_COMPOUND_SELECT, 1),
        (sqlite3.SQLITE_LIMIT_ATTACHED, 0),
        (sqlite3.SQLITE_LIMIT_VARIABLE_NUMBER, 16),
        (sqlite3.SQLITE_LIMIT_TRIGGER_DEPTH, 0),
    ):
        db.setlimit(category, bound)
        require(db.getlimit(category) <= bound, "SQLite input limit")
    db.execute("PRAGMA trusted_schema=OFF").close()


def create_fixture(path: Path, snapshot: Snapshot) -> None:
    """Create known temporary test data, with no claim of enrollment authority."""
    snapshot.validate()
    image = encode_image(snapshot.slots)
    with path.open("xb"):
        pass
    db = sqlite3.connect(path, isolation_level=None)
    try:
        configure(db)
        db.execute("PRAGMA page_size=4096").close()
        db.execute("PRAGMA encoding='UTF-8'").close()
        db.execute("PRAGMA auto_vacuum=NONE").close()
        db.execute("PRAGMA journal_mode=DELETE").close()
        db.execute("PRAGMA synchronous=EXTRA").close()
        db.execute("PRAGMA fullfsync=ON").close()
        db.execute("BEGIN IMMEDIATE").close()
        db.execute(f"PRAGMA application_id={APPLICATION_ID}").close()
        db.execute(f"PRAGMA user_version={FORMAT_VERSION}").close()
        db.execute(SCHEMA).close()
        db.execute(
            "INSERT INTO durable VALUES(1, ?, ?, ?, ?, ?)",
            (
                snapshot.epoch,
                snapshot.boot,
                snapshot.revision,
                digest(snapshot.epoch, snapshot.boot, snapshot.revision, image),
                image,
            ),
        ).close()
        db.execute("COMMIT").close()
        require(db.execute("PRAGMA page_size").fetchone() == (4096,), "created page size")
    finally:
        db.close()


def _validate_file(stream: BinaryIO, *, recovered: bool = True) -> None:
    """Bound the open main file without allocating from its claimed extents."""
    size = os.fstat(stream.fileno()).st_size
    require(4096 <= size <= 4_194_304, "database extent")
    stream.seek(0)
    header = stream.read(100)
    require(header[:16] == b"SQLite format 3\x00", "database header")
    require(header[16:18] == b"\x10\x00", "page size")
    require(not recovered or size % 4096 == 0, "partial database page")
    require(header[18:20] == b"\x01\x01", "rollback format")


def read_store(path: Path, epoch: bytes, boot: bytes) -> Snapshot:
    identity(epoch)
    identity(boot)
    try:
        require(path.is_file() and not path.is_symlink(), "missing/redirected store")
        # Keep this descriptor until SQLite is closed. Closing another descriptor
        # for the same inode during a POSIX SQLite read could release its locks.
        # This is NOT path-replacement exclusion; publication must supply that.
        with path.open("rb", buffering=0) as stream:
            _validate_file(stream, recovered=False)
            return _read_existing(path, epoch, boot, stream)
    except (OSError, sqlite3.Error) as error:
        raise InvalidFormat("storage read refused") from error


def _read_existing(path: Path, epoch: bytes, boot: bytes, stream: BinaryIO) -> Snapshot:
    """One coherent read, under the external sole-runtime/path-exclusion premise."""
    db = sqlite3.connect(
        path.resolve().as_uri() + "?mode=rw",
        uri=True,
        isolation_level=None,
        timeout=0,
    )
    try:
        configure(db)
        db.execute("BEGIN").close()
        # HEADER_VALUE emits a read transaction without loading sqlite_schema.
        # On the pinned runtime it recovers a hot journal before returning.
        application_id = db.execute("PRAGMA application_id").fetchone()
        require(
            db.execute("PRAGMA page_size").fetchone() == (4096,),
            "SQLite page size",
        )
        _validate_file(stream)
        require(
            db.execute("PRAGMA max_page_count=1024").fetchone() == (1024,),
            "page ceiling",
        )
        require(db.execute("PRAGMA page_count").fetchone()[0] <= 1024, "page count")
        require(
            application_id == (APPLICATION_ID,),
            "application format",
        )
        require(db.execute("PRAGMA user_version").fetchone() == (FORMAT_VERSION,), "format version")
        require(
            db.execute("PRAGMA encoding").fetchone() == ("UTF-8",),
            "database encoding",
        )
        require(db.execute("PRAGMA auto_vacuum").fetchone() == (0,), "auto vacuum")
        schema = db.execute(
            "SELECT type,name,tbl_name,rootpage,sql FROM sqlite_schema LIMIT 2"
        ).fetchall()
        require(
            schema == [("table", "durable", "durable", 2, SCHEMA)],
            "exact singleton schema",
        )
        shapes = db.execute(
            "SELECT singleton,typeof(epoch),length(epoch),typeof(boot),length(boot),"
            "typeof(revision),typeof(digest),length(digest),typeof(image),length(image) "
            "FROM durable LIMIT 2"
        ).fetchall()
        require(
            shapes
            == [
                (
                    1,
                    "blob",
                    16,
                    "blob",
                    16,
                    "integer",
                    "blob",
                    32,
                    "blob",
                    IMAGE_BYTES,
                )
            ],
            "row shape",
        )
        row = db.execute(
            "SELECT epoch,boot,revision,digest,image FROM durable WHERE singleton=1"
        ).fetchone()
        stored_epoch, stored_boot, revision, checksum, image = cast(
            tuple[bytes, bytes, int, bytes, bytes], row
        )
        require(stored_epoch == epoch and stored_boot == boot, "epoch/boot")
        require(0 <= revision <= MAX_REVISION, "revision")
        require(checksum == digest(epoch, boot, revision, image), "digest")
        require(
            db.execute("PRAGMA integrity_check(1)").fetchall() == [("ok",)],
            "integrity",
        )
        snapshot = Snapshot(epoch, boot, revision, decode_image(image))
        snapshot.validate()
        db.execute("ROLLBACK").close()
        return snapshot
    finally:
        db.close()


@dataclass(frozen=True)
class ReceiptTuple:
    """Complete original address, independent of host phase or receiver state."""

    peer: str
    executor: bytes
    request: bytes
    activation: bytes
    ticket: int

    def validate(self) -> None:
        peer_bytes(self.peer)
        for value in (self.executor, self.request, self.activation):
            identity(value)
        require(type(self.ticket) is int and 0 < self.ticket < 2**53, "receipt ticket")


@dataclass(frozen=True)
class Receipt:
    """Semantic equality includes the whole tuple, version and terminal outcome."""

    tuple: ReceiptTuple
    outcome: str
    version: int = 1

    def validate(self) -> None:
        self.tuple.validate()
        require(type(self.version) is int and self.version == 1, "receipt version")
        require(type(self.outcome) is str and self.outcome in OUTCOMES[1:], "receipt outcome")


def receipt_from_record(record: Record) -> Receipt:
    """Host-only projection. A LocalRetired record cannot produce a wire value."""
    record.validate()
    require(
        record.phase == "Receipt" and record.activation is not None,
        "terminal receipt required",
    )
    assert record.activation is not None
    return Receipt(
        ReceiptTuple(
            record.peer, record.executor, record.request, record.activation, record.ticket
        ),
        record.outcome,
    )


def receipt_value(receipt: Receipt) -> dict[str, str | int]:
    receipt.validate()
    key = receipt.tuple
    return {
        "version": receipt.version,
        "peer": key.peer,
        "executor": key.executor.hex(),
        "request": key.request.hex(),
        "activation": key.activation.hex(),
        "ticket": key.ticket,
        "outcome": receipt.outcome,
    }


def receipt_bytes(receipt: Receipt) -> bytes:
    raw = json.dumps(receipt_value(receipt), ensure_ascii=False, separators=(",", ":")).encode()
    require(len(raw) <= MAX_RECEIPT, "receipt extent")
    return raw


def _pairs(pairs: list[tuple[str, object]]) -> dict[str, object]:
    require(len(pairs) == len({key for key, _ in pairs}), "duplicate receipt field")
    return dict(pairs)


def read_receipt(raw: bytes) -> Receipt:
    # A bounded flat object, independently capped below the outer 64-KiB frame.
    require(type(raw) is bytes and 0 < len(raw) <= MAX_RECEIPT, "receipt extent")
    quoted = escaped = False
    depth = commas = 0
    for byte in raw:
        if quoted:
            if escaped:
                escaped = False
            elif byte == 92:
                escaped = True
            elif byte == 34:
                quoted = False
        elif byte == 34:
            quoted = True
        elif byte in (91, 93):
            raise InvalidFormat("receipt array")
        elif byte == 123:
            depth += 1
            require(depth == 1, "receipt nesting")
        elif byte == 125:
            depth -= 1
        elif byte == 44:
            commas += 1
            require(commas <= 7, "receipt field count")
    try:
        value: object = json.loads(raw.decode("utf-8", errors="strict"), object_pairs_hook=_pairs)
    except (UnicodeError, ValueError) as error:
        raise InvalidFormat("receipt JSON") from error
    require(isinstance(value, dict), "receipt object")
    obj = cast(dict[str, object], value)
    require(
        set(obj)
        == {
            "version",
            "peer",
            "executor",
            "request",
            "activation",
            "ticket",
            "outcome",
        },
        "receipt fields",
    )
    require(type(obj["version"]) is int and obj["version"] == 1, "receipt version")
    require(
        type(obj["ticket"]) is int and 0 < obj["ticket"] < 2**53,
        "receipt ticket",
    )
    require(type(obj["peer"]) is str, "receipt peer")
    peer_bytes(cast(str, obj["peer"]))
    for field in ("executor", "request", "activation"):
        item = obj[field]
        require(
            type(item) is str and re.fullmatch("[0-9a-f]{32}", item) is not None,
            "receipt identity",
        )
        identity(bytes.fromhex(cast(str, item)))
    require(
        type(obj["outcome"]) is str and obj["outcome"] in OUTCOMES[1:],
        "receipt outcome",
    )
    receipt = Receipt(
        ReceiptTuple(
            cast(str, obj["peer"]),
            bytes.fromhex(cast(str, obj["executor"])),
            bytes.fromhex(cast(str, obj["request"])),
            bytes.fromhex(cast(str, obj["activation"])),
            cast(int, obj["ticket"]),
        ),
        cast(str, obj["outcome"]),
    )
    receipt.validate()
    return receipt
