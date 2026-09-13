"""Closed format controls, independent of native proof and enrollment authority."""

from __future__ import annotations

import hashlib
import json
import sqlite3
import struct
import xml.etree.ElementTree as ET
from collections.abc import Callable
from dataclasses import replace
from pathlib import Path

import pytest

from format_model import (
    ApplicationBinding,
    ApplicationCaptures,
    ApplicationObservation,
    InvalidFormat,
    Receipt,
    ReceiptTuple,
    Snapshot,
    create_fixture,
    decode_image,
    digest,
    encode_image,
    read_receipt,
    read_store,
    receipt_bytes,
    receipt_from_record,
)
from receiver_model import Companion


def refused(action: Callable[[], object]) -> bool:
    try:
        action()
    except InvalidFormat:
        return True
    return False


def literal_record(
    phase: int = 1,
    role: int = 1,
    retirement: int = 0,
    outcome: int = 0,
    preparation: int = 0,
    focus: int = 0,
    activation: bool | None = None,
) -> bytes:
    # Hand-packed from the field table; no encoder/helper under test builds it.
    raw = bytearray(512)
    raw[:4] = bytes((phase, role, retirement, outcome))
    raw[4:20] = bytes.fromhex("11" * 16)
    raw[20:36] = bytes.fromhex("22" * 16)
    if activation if activation is not None else phase in (2, 3, 5):
        raw[36:52] = bytes.fromhex("33" * 16)
    struct.pack_into(">Q", raw, 52, 17)
    raw[60] = 7
    raw[61:68] = b"/p.sock"
    struct.pack_into(">8IQI", raw, 164, 501, 501, 20, 501, 20, 123, 1, 9, 1000, 42)
    for offset, state in ((208, preparation), (256, focus)):
        raw[offset] = state
        if state:
            struct.pack_into(">16sQI16x", raw, offset + 4, bytes.fromhex("11" * 16), 9, 456)
    return bytes(raw)


def image_for(record: bytes) -> bytes:
    return record + bytes(15 * 512)


def change(raw: bytes, start: int, replacement: bytes) -> bytes:
    return raw[:start] + replacement + raw[start + len(replacement) :]


@pytest.mark.parametrize(
    "record",
    [
        literal_record(),
        literal_record(role=2),
        literal_record(2),
        literal_record(2, 2),
        literal_record(3, preparation=1),
        literal_record(3, preparation=3, focus=1),
        literal_record(2, preparation=2),
        literal_record(2, preparation=3),
        literal_record(2, preparation=3, focus=2),
        literal_record(2, preparation=3, focus=3),
        literal_record(4, retirement=1),
        literal_record(4, retirement=1, activation=True),
        literal_record(4, retirement=2),
        literal_record(4, 2, retirement=2),
        literal_record(4, 2, retirement=3, activation=True),
        *[literal_record(5, retirement=4, outcome=n) for n in (2, 3, 4, 5, 6)],
        literal_record(5, retirement=5, outcome=1, preparation=3, focus=3),
        literal_record(5, retirement=5, outcome=3, preparation=2),
        literal_record(5, retirement=5, outcome=6, preparation=3, focus=2),
    ],
    ids=lambda raw: hashlib.sha256(raw).hexdigest()[:16],
)
def test_literal_records_roundtrip_without_losing_evidence(record: bytes) -> None:
    raw = image_for(record)
    assert encode_image(decode_image(raw)) == raw, "record evidence or identity changed"


@pytest.mark.parametrize(
    "raw",
    [
        bytes(8191),
        bytes(8193),
        bytes(1_048_577),
        image_for(change(literal_record(), 0, b"\x06")),
        image_for(change(literal_record(), 1, b"\x03")),
        image_for(change(literal_record(), 2, b"\x06")),
        image_for(change(literal_record(), 3, b"\x07")),
        image_for(change(literal_record(), 4, bytes(16))),
        image_for(change(literal_record(), 20, bytes(16))),
        image_for(change(literal_record(), 52, bytes(8))),
        image_for(change(literal_record(), 52, struct.pack(">Q", 2**53))),
        image_for(change(literal_record(), 60, b"\x68")),
        image_for(change(literal_record(), 61, b"x")),
        image_for(change(literal_record(), 62, b"\xff")),
        image_for(change(literal_record(), 62, b"\x00")),
        image_for(change(literal_record(), 68, b"X")),
        image_for(change(literal_record(), 184, bytes(4))),
        image_for(change(literal_record(), 196, bytes(8))),
        image_for(change(literal_record(), 204, struct.pack(">I", 1_000_000))),
        image_for(change(literal_record(), 209, b"\x01")),
        image_for(change(literal_record(), 212, b"\x01")),
        image_for(change(literal_record(), 304, b"\x01")),
        image_for(literal_record(1, activation=True)),
        image_for(literal_record(2, activation=False)),
        image_for(literal_record(1, preparation=3)),
        image_for(literal_record(2, 2, preparation=3)),
        image_for(literal_record(3, 2, preparation=1)),
        image_for(literal_record(3)),
        image_for(literal_record(2, preparation=1)),
        image_for(literal_record(3, preparation=1, focus=1)),
        image_for(literal_record(2, preparation=2, focus=3)),
        image_for(literal_record(4, retirement=2, activation=True)),
        image_for(literal_record(4, retirement=3, activation=True)),
        image_for(literal_record(4, 2, retirement=3)),
        image_for(literal_record(5, 2, retirement=4, outcome=6)),
        image_for(literal_record(5, retirement=4, outcome=1)),
        image_for(literal_record(5, retirement=4, outcome=3, preparation=3)),
        image_for(literal_record(5, retirement=5, outcome=3)),
        image_for(literal_record(5, retirement=5, outcome=1, preparation=3, focus=2)),
        image_for(literal_record(5, retirement=5, outcome=6, preparation=3, focus=1)),
        change(bytes(8192), 8, b"X"),
    ],
    ids=lambda raw: hashlib.sha256(raw).hexdigest()[:16],
)
def test_invalid_fields_refuse(raw: bytes) -> None:
    assert refused(lambda: decode_image(raw)), "invalid fields accepted"


def test_padding_is_not_an_extension_channel() -> None:
    raw = change(image_for(literal_record()), 511, b"\x01")
    assert refused(lambda: decode_image(raw)), "unknown padding accepted"


@pytest.mark.parametrize(
    "phase,focus,retirement,outcome",
    [(2, 0, 0, 0), (3, 1, 0, 0), (2, 2, 0, 0), (2, 3, 0, 0)]
    + [(5, 0, 4, outcome) for outcome in range(2, 7)]
    + [(5, focus, 5, outcome) for focus in (2, 3) for outcome in range(2, 7)]
    + [(5, 3, 5, 1)],
)
def test_cached_preparation_phase_roundtrips(
    phase: int, focus: int, retirement: int, outcome: int
) -> None:
    raw = image_for(
        literal_record(phase, retirement=retirement, outcome=outcome, preparation=4, focus=focus)
    )
    if phase == 2 and focus == 0:
        # Retained k97 case identity, now a forbidden standalone publication.
        assert refused(lambda: decode_image(raw))
        return
    assert not refused(lambda: decode_image(raw)), "cached preparation path refused"
    assert encode_image(decode_image(raw)) == raw


def test_cached_cannot_be_a_focus_disposition() -> None:
    raw = image_for(literal_record(2, preparation=3, focus=4))
    assert refused(lambda: decode_image(raw)), "cached focus accepted"


@pytest.mark.parametrize(
    "record",
    [
        literal_record(1, preparation=4),
        literal_record(2, 2, preparation=4),
        literal_record(3, preparation=4),
        literal_record(4, retirement=1, preparation=4),
        literal_record(5, retirement=4, outcome=1, preparation=4),
    ],
    ids=["partial", "waiter", "armed-without-write", "local-retired", "success-without-focus"],
)
def test_cached_invalid_phase_or_role_refuses(record: bytes) -> None:
    assert refused(lambda: decode_image(image_for(record)))


def test_cached_only_receipt_has_no_invocation_write() -> None:
    raw = image_for(literal_record(5, retirement=4, outcome=3, preparation=4))
    assert not refused(lambda: decode_image(raw)), "cached-only no-work receipt refused"
    assert refused(lambda: decode_image(change(raw, 2, b"\x05")))


def test_standalone_full_cached_provenance_refuses() -> None:
    raw = image_for(literal_record(2, preparation=4))
    assert refused(lambda: decode_image(raw)), "standalone Cached publication accepted"


def test_cached_focus_still_needs_its_completed_write() -> None:
    raw = image_for(literal_record(5, retirement=5, outcome=1, preparation=4, focus=2))
    assert refused(lambda: decode_image(raw)), "cached unissued focus became success"


def test_application_binding_has_canonical_bytes() -> None:
    raw = image_for(literal_record(2, preparation=3, focus=3))
    assert not refused(lambda: decode_image(raw)), "canonical application binding refused"
    records = decode_image(raw)
    assert encode_image(records) == raw, "application binding bytes changed"
    record = records[0]
    assert record is not None
    assert record.preparation.application == record.focus.application
    assert raw[212:256] == b"\x11" * 16 + (9).to_bytes(8) + (456).to_bytes(4) + bytes(16)


@pytest.mark.parametrize("offset", range(240, 256))
def test_application_binding_unused_bytes_refuse(offset: int) -> None:
    raw = change(image_for(literal_record(2, preparation=3)), offset, b"\x01")
    assert refused(lambda: decode_image(raw)), "application reserved bytes accepted"


@pytest.mark.parametrize("offset", [260, 276, 284])
def test_distinct_application_bindings_cannot_share_effects(offset: int) -> None:
    raw = change(image_for(literal_record(2, preparation=3, focus=3)), offset, b"\x55")
    assert refused(lambda: decode_image(raw)), "different application binding accepted"


def test_same_binding_guard_rejects_distinct_ordinals() -> None:
    # Both bindings have valid owners/PIDs, and neither ordinal is used elsewhere.
    raw = change(image_for(literal_record(2, preparation=3, focus=3)), 276, b"\x55")
    assert refused(lambda: decode_image(raw)), "distinct application ordinal accepted"
    with pytest.raises(InvalidFormat, match="^different application bindings$"):
        decode_image(raw)


def test_digest_domain_has_independent_golden_vector() -> None:
    # OpenSSL SHA-256 over literal MDLSTR04, 16 'e', 16 'b', BE uint64 7,
    # and 8192 zero bytes. No codec helper generated the expected digest.
    expected = bytes.fromhex("8815b088a66332b45e187b5586d1771e160d1aa6271c2e1ee5116b0292bb3abc")
    assert digest(b"e" * 16, b"b" * 16, 7, bytes(8192)) == expected, (
        "versioned digest vector changed"
    )


def test_application_binding_is_owned_by_original_executor() -> None:
    raw = image_for(literal_record(2, preparation=3))
    raw = change(raw, 212, b"\x55")
    assert refused(lambda: decode_image(raw)), "foreign application binding accepted"


@pytest.mark.parametrize("ordinal", [0, -1, 2**64, True])
def test_application_ordinal_domain(ordinal: int) -> None:
    binding = ApplicationBinding(b"e" * 16, ordinal, 456)
    assert refused(binding.encode), "invalid application ordinal accepted"


@pytest.mark.parametrize("pid", [0, -1, 2**31, True])
def test_application_pid_domain(pid: int) -> None:
    binding = ApplicationBinding(b"e" * 16, 1, pid)
    assert refused(binding.encode), "invalid application PID accepted"


def test_capture_reuses_equal_live_application_observations() -> None:
    captures = ApplicationCaptures(b"e" * 16)
    first = ApplicationObservation("application-a", 456)
    equivalent = ApplicationObservation("application-a", 456)
    assert first is not equivalent
    binding = captures.capture(first)
    assert captures.capture(equivalent) == binding, "equal live application was rebound"
    assert captures.next_ordinal == 2


def test_capture_never_uses_pid_as_application_equality() -> None:
    captures = ApplicationCaptures(b"e" * 16)
    first = captures.capture(ApplicationObservation("application-a", 456))
    other = captures.capture(ApplicationObservation("application-b", 456))
    assert other != first, "reused PID inherited application binding"
    assert (first.ordinal, other.ordinal) == (1, 2)


def test_capture_pid_change_invalidates_equal_application() -> None:
    captures = ApplicationCaptures(b"e" * 16)
    first = captures.capture(ApplicationObservation("application-a", 456))
    changed = captures.capture(ApplicationObservation("application-a", 457))
    assert changed.ordinal != first.ordinal, "changed PID reused application ordinal"
    assert first.pid == 456 and changed.pid == 457


@pytest.mark.parametrize(
    "observation",
    [
        None,
        ApplicationObservation("application-a", 456, supported=False),
        ApplicationObservation("application-a", 456, running=False),
        ApplicationObservation("application-a", -1),
    ],
    ids=["unavailable", "unsupported", "terminated", "no-pid"],
)
def test_unavailable_capture_invalidates_without_reusing_identity(
    observation: ApplicationObservation | None,
) -> None:
    captures = ApplicationCaptures(b"e" * 16)
    original = ApplicationObservation("application-a", 456)
    old = captures.capture(original)
    assert refused(lambda: captures.capture(observation))
    assert captures.binding is None and captures.last is None, (
        "invalid capture retained live binding"
    )
    new = captures.capture(original)
    assert new.ordinal > old.ordinal, "invalidated application ordinal was recycled"


def test_explicit_invalidation_does_not_rebind_earlier_effect() -> None:
    captures = ApplicationCaptures(b"e" * 16)
    observed = ApplicationObservation("application-a", 456)
    original = captures.capture(observed)
    encoded = original.encode()
    captures.invalidate()
    current = captures.capture(observed)
    assert current != original, "invalidated application binding was reused"
    assert original.encode() == encoded
    assert (original.ordinal, current.ordinal) == (1, 2)


def test_capture_ordinal_exhaustion_refuses_without_wrap() -> None:
    captures = ApplicationCaptures(b"e" * 16, next_ordinal=2**64 - 1)
    observed = ApplicationObservation("application-a", 456)
    final = captures.capture(observed)
    assert final.ordinal == 2**64 - 1
    assert captures.capture(observed) == final  # No allocation for equal live capture.
    assert refused(lambda: captures.capture(ApplicationObservation("application-b", 456))), (
        "exhausted application ordinal wrapped"
    )
    assert captures.binding is None and captures.last is None
    assert captures.next_ordinal == 2**64


def test_successor_cannot_reconstitute_original_live_binding() -> None:
    observed = ApplicationObservation("application-a", 456)
    old = ApplicationCaptures(b"e" * 16).capture(observed)
    successor = ApplicationCaptures(b"f" * 16)
    assert successor.binding is None and successor.last is None
    new = successor.capture(observed)
    assert new != old, "successor inherited live application binding"
    assert new.ordinal == old.ordinal == 1 and new.pid == old.pid


def test_binding_ordinal_cannot_name_two_pids_in_one_executor() -> None:
    first = literal_record(5, retirement=5, outcome=1, preparation=3, focus=3)
    second = bytearray(first)
    second[62] = ord("q")
    for offset in (236, 284):
        struct.pack_into(">I", second, offset, 457)
    raw = first + bytes(second) + bytes(14 * 512)
    assert refused(lambda: decode_image(raw)), "application ordinal named two PIDs"
    with pytest.raises(InvalidFormat, match="^application binding disagreement$"):
        decode_image(raw)


def test_application_ordinals_are_namespaced_by_executor() -> None:
    first = literal_record(5, retirement=5, outcome=1, preparation=3, focus=3)
    second = bytearray(first)
    second[62] = ord("q")
    second[4:20] = b"z" * 16
    for offset in (212, 260):
        struct.pack_into(">16sQI16x", second, offset, b"z" * 16, 9, 457)
    raw = first + bytes(second) + bytes(14 * 512)
    assert not refused(lambda: decode_image(raw)), "independent application ordinals collided"
    assert encode_image(decode_image(raw)) == raw


def test_receipt_cannot_claim_focus_without_completed_focus() -> None:
    raw = image_for(literal_record(5, retirement=5, outcome=1, preparation=3, focus=2))
    assert refused(lambda: decode_image(raw)), "unissued focus became success"


def test_extent_checked_before_any_record_decode(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    import format_model

    reached: list[bool] = []

    def forbidden(_: bytes) -> None:
        reached.append(True)
        raise AssertionError("record parser reached oversized input")

    monkeypatch.setattr(format_model, "_decode_record", forbidden)
    assert refused(lambda: decode_image(bytes(8193))), "wrong extent accepted"
    assert reached == [], "record parser ran before extent validation"


def test_utf8_byte_limit_and_safe_ticket_endpoint() -> None:
    raw = bytearray(literal_record())
    peer = "/" + "é" * 51
    raw[60:164] = bytes([103]) + peer.encode()
    struct.pack_into(">Q", raw, 52, 2**53 - 1)
    records = decode_image(image_for(bytes(raw)))
    assert records[0] is not None and records[0].peer == peer
    assert encode_image(records) == image_for(bytes(raw))
    bad = replace(records[0], peer=peer + "x")
    assert refused(lambda: encode_image((bad,) + (None,) * 15)), "UTF-8 limit exceeded"


@pytest.mark.parametrize(
    "variant",
    [
        "key",
        "ticket",
        "activation",
        "active",
        "waiter",
        "foreign",
        "receipt",
        "receipt-active",
        "binding",
    ],
)
def test_cross_record_invariants(variant: str) -> None:
    first = literal_record(2)
    second = bytearray(literal_record(2, 2))
    second[20:36] = b"D" * 16
    second[36:52] = b"E" * 16
    struct.pack_into(">Q", second, 52, 18)
    if variant == "key":
        second[20:36] = b'"' * 16
    elif variant == "ticket":
        struct.pack_into(">Q", second, 52, 17)
    elif variant == "activation":
        second[36:52] = b"3" * 16
    elif variant == "active":
        second[1] = 1
    elif variant == "waiter":
        first = literal_record(2, 2)
    elif variant == "foreign":
        second[62] = ord("q")
    elif variant in ("receipt", "receipt-active"):
        first = literal_record(5, retirement=4, outcome=6)
        second[1] = 1
        if variant == "receipt":
            second[0], second[2], second[3] = 5, 4, 6
    elif variant == "binding":
        second[199] = 1
    assert refused(lambda: decode_image(first + bytes(second) + bytes(14 * 512))), (
        "cross-record conflict accepted"
    )


@pytest.mark.parametrize("variant", ["active-waiter", "receipt-waiter", "receipt-foreign-partial"])
def test_accepted_cross_record_states(variant: str) -> None:
    first = (
        literal_record(2)
        if variant == "active-waiter"
        else literal_record(5, retirement=4, outcome=6)
    )
    second = bytearray(
        literal_record(1) if variant == "receipt-foreign-partial" else literal_record(2, 2)
    )
    second[20:36] = b"D" * 16
    if variant == "receipt-foreign-partial":
        second[62] = ord("q")
    else:
        second[36:52] = b"E" * 16
    struct.pack_into(">Q", second, 52, 18)
    raw = first + bytes(second) + bytes(14 * 512)
    assert not refused(lambda: decode_image(raw)), "valid multi-record state refused"
    assert encode_image(decode_image(raw)) == raw


def test_live_no_attachment_waiter_is_representable() -> None:
    for activation in (False, True):
        raw = image_for(literal_record(4, 2, retirement=1, activation=activation))
        assert not refused(lambda: decode_image(raw)), "valid locally retired waiter refused"
        assert encode_image(decode_image(raw)) == raw


def retained_peer(receipt: Receipt) -> Companion:
    peer = Companion(receipt.tuple.peer)
    assert peer.begin(receipt.tuple)
    assert peer.attach(receipt.tuple)
    assert peer.receive(receipt).status == "fully-retired"
    return peer


def test_retained_receipt_rejects_different_valid_outcome() -> None:
    record = full_snapshot().slots[0]
    assert record is not None
    conflicting = replace(record, outcome="cancelled")
    expected = receipt_from_record(record)
    incoming = read_receipt(receipt_bytes(receipt_from_record(conflicting)))
    assert incoming != expected
    peer = retained_peer(expected)
    reply = peer.receive(incoming)
    assert reply.status == "refused", "conflicting valid outcome accepted"
    assert reply.reason == "conflicting immutable receipt"
    assert peer.history == expected


def test_receipt_equality_ignores_member_order_and_whitespace() -> None:
    record = full_snapshot().slots[0]
    assert record is not None
    obj = json.loads(receipt_bytes(receipt_from_record(record)))
    raw = (" \n" + json.dumps(dict(reversed(list(obj.items()))), indent=2) + "\n ").encode()
    assert raw != receipt_bytes(receipt_from_record(record))
    assert not refused(lambda: read_receipt(raw)), "semantic receipt duplicate refused"
    expected = receipt_from_record(record)
    assert read_receipt(raw) == expected
    peer = retained_peer(expected)
    assert peer.receive(read_receipt(raw)).status == "fully-retired"


def full_snapshot() -> Snapshot:
    return Snapshot(
        bytes.fromhex("aa" * 16),
        bytes.fromhex("bb" * 16),
        7,
        decode_image(image_for(literal_record(5, retirement=5, outcome=1, preparation=3, focus=3))),
    )


def test_real_database_roundtrip(tmp_path: Path) -> None:
    path = tmp_path / "store.sqlite"
    expected = full_snapshot()
    create_fixture(path, expected)
    assert read_store(path, expected.epoch, expected.boot) == expected
    with sqlite3.connect(path) as db:
        assert db.execute("PRAGMA page_size").fetchone() == (4096,)
        assert db.execute("PRAGMA user_version").fetchone() == (4,)


def test_old_store_version_refuses_without_modification(tmp_path: Path) -> None:
    path = tmp_path / "old.sqlite"
    expected = full_snapshot()
    create_fixture(path, expected)
    with sqlite3.connect(path) as db:
        db.execute("PRAGMA user_version=1")
    before = hashlib.sha256(path.read_bytes()).digest()
    assert refused(lambda: read_store(path, expected.epoch, expected.boot)), (
        "old application format accepted"
    )
    with pytest.raises(InvalidFormat, match="^format version$"):
        read_store(path, expected.epoch, expected.boot)
    assert hashlib.sha256(path.read_bytes()).digest() == before


def test_pre_cache_version_refuses_without_modification(tmp_path: Path) -> None:
    path = tmp_path / "pre-cache.sqlite"
    expected = full_snapshot()
    create_fixture(path, expected)
    with sqlite3.connect(path) as db:
        db.execute("PRAGMA user_version=2")
    before = hashlib.sha256(path.read_bytes()).digest()
    assert refused(lambda: read_store(path, expected.epoch, expected.boot)), (
        "pre-cache format accepted"
    )
    assert hashlib.sha256(path.read_bytes()).digest() == before


def test_valid_wrong_page_size_refused_without_modification(tmp_path: Path) -> None:
    path = tmp_path / "wrong.sqlite"
    expected = full_snapshot()
    create_fixture(path, expected)
    with sqlite3.connect(path) as db:
        db.execute("PRAGMA page_size=1024")
        db.execute("VACUUM")
        # Keep the byte extent admissible independently of the wrong page size.
        # Allocate then free pages through SQLite, never pad a database by hand.
        for amount in range(1024, 32769, 1024):
            db.execute("CREATE TABLE scratch(data BLOB)")
            db.execute("INSERT INTO scratch VALUES(zeroblob(?))", (amount,))
            db.execute("DROP TABLE scratch")
            db.commit()
            if path.stat().st_size % 4096 == 0:
                break
        assert path.stat().st_size % 4096 == 0, "wrong-page fixture failed byte preflight"
        assert db.execute("PRAGMA integrity_check").fetchone() == ("ok",)
        assert db.execute("PRAGMA page_size").fetchone() == (1024,)
    before = hashlib.sha256(path.read_bytes()).digest()
    assert refused(lambda: read_store(path, expected.epoch, expected.boot)), (
        "valid 1-KiB database accepted"
    )
    assert hashlib.sha256(path.read_bytes()).digest() == before, "wrong format was rewritten"


@pytest.mark.parametrize(
    "sql",
    [
        "PRAGMA user_version=5",
        "PRAGMA application_id=0",
        "CREATE TABLE extra(x)",
        "CREATE INDEX extra ON durable(revision)",
        "CREATE TRIGGER extra AFTER UPDATE ON durable BEGIN SELECT 1; END",
        "ALTER TABLE durable ADD COLUMN ignored BLOB",
        "DELETE FROM durable",
        "UPDATE durable SET singleton=2",
        "UPDATE durable SET digest=zeroblob(32)",
        "UPDATE durable SET revision=-1",
        "UPDATE durable SET revision=9223372036854775807",
        "UPDATE durable SET epoch=zeroblob(16)",
        "UPDATE durable SET image=zeroblob(8193)",
        "UPDATE durable SET image=zeroblob(20000)",
    ],
)
def test_database_changes_refuse(tmp_path: Path, sql: str) -> None:
    path = tmp_path / "store.sqlite"
    expected = full_snapshot()
    create_fixture(path, expected)
    with sqlite3.connect(path) as db:
        db.execute("PRAGMA ignore_check_constraints=ON")
        db.execute(sql)
    assert refused(lambda: read_store(path, expected.epoch, expected.boot)), (
        "changed database accepted"
    )


def test_extra_schema_is_not_ignored(tmp_path: Path) -> None:
    path = tmp_path / "store.sqlite"
    expected = full_snapshot()
    create_fixture(path, expected)
    with sqlite3.connect(path) as db:
        db.execute("CREATE TABLE extra(x)")
    assert refused(lambda: read_store(path, expected.epoch, expected.boot)), (
        "unknown schema accepted"
    )


def test_missing_database_does_not_enroll(tmp_path: Path) -> None:
    path = tmp_path / "missing.sqlite"
    assert refused(lambda: read_store(path, b"a" * 16, b"b" * 16))
    assert not path.exists(), "ordinary read enrolled empty storage"


def test_receipt_projection_roundtrip_and_expected_tuple() -> None:
    record = full_snapshot().slots[0]
    assert record is not None
    raw = receipt_bytes(receipt_from_record(record))
    expected = {
        "version": 1,
        "peer": "/p.sock",
        "executor": "11" * 16,
        "request": "22" * 16,
        "activation": "33" * 16,
        "ticket": 17,
        "outcome": "focus-observed",
    }
    assert json.loads(raw) == expected
    value = read_receipt(raw)
    assert value == receipt_from_record(record)
    peer = Companion(value.tuple.peer)
    assert peer.begin(replace(value.tuple, ticket=18))
    assert peer.receive(value).status == "refused"
    peer = Companion(value.tuple.peer)
    assert peer.begin(value.tuple)
    assert peer.retire_unattached(value.tuple)
    assert peer.receive(value).reason == "unattached outcome"


def test_receipt_decoding_needs_no_host_or_receiver_state() -> None:
    raw = (
        b'{"version":1,"peer":"/p.sock","executor":"11111111111111111111111111111111",'
        b'"request":"22222222222222222222222222222222",'
        b'"activation":"33333333333333333333333333333333",'
        b'"ticket":17,"outcome":"focus-observed"}'
    )
    decoded = read_receipt(raw)
    assert decoded.outcome == "focus-observed"
    assert decoded.tuple.ticket == 17


@pytest.mark.parametrize(
    "variant",
    [
        "unknown",
        "duplicate",
        "nested",
        "wide",
        "huge",
        "utf8",
        "version",
        "bool",
        "float",
        "exponent",
        "ticket",
        "upper",
        "zero",
        "outcome",
        "array",
        "newline",
    ],
)
def test_malformed_receipts_refuse(variant: str) -> None:
    record = full_snapshot().slots[0]
    assert record is not None
    raw = receipt_bytes(receipt_from_record(record))
    obj = json.loads(raw)
    if variant == "unknown":
        obj["extra"] = 1
    elif variant == "duplicate":
        raw = raw[:-1] + b',"ticket":17}'
    elif variant == "nested":
        obj["peer"] = {"nested": "x"}
    elif variant == "wide":
        raw = b"{" + b'"x":0,' * 100 + b'"x":0}'
    elif variant == "huge":
        raw = b" " * 1025
    elif variant == "utf8":
        raw = b'"\xff"'
    elif variant == "version":
        obj["version"] = 2
    elif variant == "bool":
        obj["version"] = True
    elif variant == "float":
        obj["ticket"] = 17.0
    elif variant == "exponent":
        raw = raw.replace(b'"ticket":17', b'"ticket":17e0')
    elif variant == "ticket":
        obj["ticket"] = 2**53
    elif variant == "upper":
        obj["executor"] = "AA" * 16
    elif variant == "zero":
        obj["request"] = "00" * 16
    elif variant == "outcome":
        obj["outcome"] = "success"
    elif variant == "array":
        raw = b"[]"
    elif variant == "newline":
        obj["peer"] = "/p\nsock"
    if variant not in {"duplicate", "wide", "huge", "utf8", "exponent", "array"}:
        raw = json.dumps(obj, separators=(",", ":")).encode()
    assert refused(lambda: read_receipt(raw)), "malformed receipt accepted"


def test_duplicate_receipt_field_is_not_last_wins() -> None:
    record = full_snapshot().slots[0]
    assert record is not None
    raw = receipt_bytes(receipt_from_record(record))[:-1] + b',"ticket":17}'
    assert refused(lambda: read_receipt(raw)), "duplicate receipt key accepted"


def test_full_capacity_and_largest_process_fields(tmp_path: Path) -> None:
    records: list[bytes] = []
    for position in range(16):
        raw = bytearray(literal_record(5, retirement=5, outcome=1, preparation=3, focus=3))
        raw[61:68] = f"/{position:06d}".encode()
        struct.pack_into(
            ">8IQI",
            raw,
            164,
            *([2**32 - 1] * 5 + [2**31 - 1, 2**32 - 1, 2**32 - 1]),
            2**64 - 1,
            999999,
        )
        for offset in (212, 260):
            struct.pack_into(
                ">16sQI16x", raw, offset, bytes.fromhex("11" * 16), 2**64 - 1, 2**31 - 1
            )
        records.append(bytes(raw))
    image = b"".join(records)
    snapshot = Snapshot(b"e" * 16, b"b" * 16, 2**63 - 2, decode_image(image))
    path = tmp_path / "full.sqlite"
    create_fixture(path, snapshot)
    assert encode_image(read_store(path, snapshot.epoch, snapshot.boot).slots) == image


def test_native_evidence_stays_local_to_receipt_projection() -> None:
    record = full_snapshot().slots[0]
    assert record is not None
    raw = receipt_bytes(receipt_from_record(record))
    changed = replace(record, preparation=replace(record.preparation, state="NotIssued"))
    assert refused(lambda: receipt_bytes(receipt_from_record(changed))), (
        "bad native history serialized"
    )
    assert b"audit" not in raw and b"Accounted" not in raw and b"process" not in raw


def test_local_retirement_cannot_supply_a_wire_receipt() -> None:
    record = decode_image(image_for(literal_record(4, retirement=1, activation=True)))[0]
    assert record is not None
    with pytest.raises(InvalidFormat, match="terminal receipt required"):
        receipt_from_record(record)


def test_first_unattached_receipt_checks_full_tuple() -> None:
    key = ReceiptTuple("/p.sock", b"e" * 16, b"r" * 16, b"a" * 16, 17)
    peer = Companion(key.peer)
    assert peer.begin(key)
    assert peer.retire_unattached(key)
    altered = Receipt(replace(key, request=b"x" * 16), "executor-lost")
    assert peer.receive(read_receipt(receipt_bytes(altered))).status == "refused"
    terminal = Receipt(key, "executor-lost")
    assert peer.receive(read_receipt(receipt_bytes(terminal))).status == "fully-retired"
    assert peer.history == terminal


def test_schema_constraint_change_refuses_even_when_data_conforms(tmp_path: Path) -> None:
    path = tmp_path / "schema.sqlite"
    expected = full_snapshot()
    create_fixture(path, expected)
    with sqlite3.connect(path) as db:
        db.execute("PRAGMA writable_schema=ON")
        db.execute("UPDATE sqlite_schema SET sql=replace(sql, 'CHECK(length(image)=8192)', '')")
    with sqlite3.connect(path) as db:
        assert db.execute("PRAGMA integrity_check").fetchone() == ("ok",)
    assert refused(lambda: read_store(path, expected.epoch, expected.boot)), (
        "weakened schema accepted"
    )


def test_empty_image_keeps_every_capacity_position() -> None:
    # A decoder that drops empty positions destroys allocation/key separation.
    assert decode_image(bytes(8192)) == (None,) * 16, "capacity positions disappeared"


def test_verifier_rejects_wrong_case_line_message_and_setup_errors() -> None:
    from verify_format import intended_failure

    case = ET.Element("testcase", name="named_case")
    ET.SubElement(
        case, "failure"
    ).text = "AssertionError: intended\ntest_format.py:12: AssertionError"
    assert intended_failure(case, "named_case", "intended", 12)
    assert not intended_failure(case, "different_case", "intended", 12)
    assert not intended_failure(case, "named_case", "unrelated", 12)
    assert not intended_failure(case, "named_case", "intended", 13)
    ET.SubElement(case, "error").text = "setup failure"
    assert not intended_failure(case, "named_case", "intended", 12)


def test_separate_cache_version_refuses_without_modification(tmp_path: Path) -> None:
    path = tmp_path / "separate-cache.sqlite"
    expected = full_snapshot()
    create_fixture(path, expected)
    with sqlite3.connect(path) as db:
        db.execute("PRAGMA user_version=3")
    before = hashlib.sha256(path.read_bytes()).digest()
    assert refused(lambda: read_store(path, expected.epoch, expected.boot)), (
        "separate-cache format accepted"
    )
    assert hashlib.sha256(path.read_bytes()).digest() == before
