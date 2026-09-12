"""Contract traces for an experimental storage model; no native or peer effects."""

import os
import signal
import sqlite3
import subprocess
import sys
from pathlib import Path

import pytest
from storage_model import InvalidStore, Refused, Runtime, Store, create_fixture


@pytest.fixture
def runtime(tmp_path: Path) -> Runtime:
    path = tmp_path / "store.db"
    create_fixture(path)
    return Runtime(Store(path))


def full(r: Runtime, key: str, peer: str = "peer-a") -> None:
    r.claim(key, peer)
    r.finish()
    r.start("bind", key)
    r.finish()


def retire(r: Runtime, key: str) -> None:
    r.stop(key)
    r.start("local", key, witness=True)
    r.finish()


def test_pending_reserve_holds_capacity_and_foreign_admission(runtime: Runtime) -> None:
    runtime.claim("a", "peer-a")
    assert runtime.held() == 1
    with pytest.raises(Refused):
        runtime.claim("b", "peer-b")
    assert runtime.contacts == ["a"]
    with pytest.raises(Refused):
        runtime.start("local", "a", witness=True)
    runtime.stop("a")
    runtime.finish()
    assert not runtime.attachable("a")
    retire(runtime, "a")
    runtime.start("delete", "a")
    runtime.finish()
    assert runtime.held() == 0


def test_bind_completion_after_stop_fences_attachment_and_snapshot(runtime: Runtime) -> None:
    runtime.claim("a", "peer-a")
    runtime.finish()
    runtime.start("bind", "a")
    runtime.stop("a")
    with pytest.raises(Refused):  # control: snapshot-overtakes-pending-bind
        runtime.retained("peer-a")
    runtime.finish()
    assert not runtime.attachable("a")
    retire(runtime, "a")
    assert runtime.retained("peer-a") == []


def test_waiter_hold_lost_ack_failed_delete_and_promotion(runtime: Runtime) -> None:
    full(runtime, "a")
    runtime.attach("a")
    full(runtime, "b")
    runtime.start("receipt", "a", witness=True)
    runtime.finish()
    with pytest.raises(Refused):  # control: foreign-provisional-behind-waiter
        runtime.claim("foreign", "peer-b")
    with pytest.raises(Refused):  # control: promote-before-receipt-deletion
        runtime.start("promote", "b")
    assert runtime.retained("peer-a") == ["a", "b"]
    with pytest.raises(Refused):  # control: delete-without-acknowledgement
        runtime.start("delete", "a")
    runtime.start("delete", "a", witness=True)
    assert runtime.finish(fail=True) == "no-commit"
    assert runtime.retained("peer-a") == ["a", "b"]
    with pytest.raises(Refused):
        runtime.start("promote", "b")
    runtime.start("delete", "a", witness=True)
    runtime.finish()
    runtime.start("promote", "b")
    with pytest.raises(Refused):
        runtime.claim("foreign", "peer-b")
    assert not runtime.attachable("b")
    runtime.finish()
    assert runtime.attachable("b")
    assert runtime.store.read().find("b").role == "Active"
    assert runtime.contacts == ["a", "b"]


@pytest.mark.parametrize("foreign_first", [False, True])
def test_replacement_role_claim_serializes_with_foreign(
    runtime: Runtime, foreign_first: bool
) -> None:
    full(runtime, "a")
    full(runtime, "old")
    retire(runtime, "a")
    runtime.stop("old")
    retire(runtime, "old")
    runtime.start("delete", "old")
    runtime.finish()
    first, second = (("foreign", "peer-b"), ("new", "peer-a"))
    if not foreign_first:
        first, second = second, first
    runtime.claim(*first)
    with pytest.raises(Refused):
        runtime.claim(*second)
    runtime.finish()
    assert not runtime.attachable("old")
    assert runtime.store.read().find(first[0]).role == "Active"
    assert second[0] not in runtime.contacts


def test_waiter_reclamation_failure_stops_active_recovery(runtime: Runtime) -> None:
    full(runtime, "a")
    runtime.attach("a")
    runtime.start("arm", "a")
    runtime.finish()
    full(runtime, "b")
    recovered = Runtime(Store(runtime.store.path), recovering=True)
    recovered.recover_waiter(fail_delete=True)
    with pytest.raises(Refused):  # control: active-recovery-before-waiter-deletion
        recovered.recover_active(certified=True)
    assert recovered.store.read().find("a").phase == "Armed"
    recovered.recover_waiter()
    with pytest.raises(Refused):  # control: retire-uncertified-armed-active
        recovered.recover_active(certified=False)
    recovered.recover_active(certified=True)
    assert recovered.store.read().find("a").phase == "Receipt"


def test_capacity_and_reused_physical_slot_reject_old_key(runtime: Runtime) -> None:
    for i in range(16):
        key = f"key-{i}"
        full(runtime, key, f"peer-{i}")
        runtime.attach(key)
        runtime.start("receipt", key, witness=True)
        runtime.finish()
    with pytest.raises(Refused):
        runtime.claim("overflow", "new-peer")
    runtime.start("delete", "key-0", witness=True)
    assert runtime.finish(fail=True) == "no-commit"
    assert runtime.held() == 16
    runtime.start("delete", "key-0", witness=True)
    runtime.finish()
    full(runtime, "replacement", "new-peer")
    runtime.attach("replacement")
    runtime.start("receipt", "replacement", witness=True)
    runtime.finish()
    assert runtime.store.read().slots[0].key == "replacement"
    with pytest.raises(Refused):  # control: reuse-slot-without-original-key
        runtime.start("delete", "key-0", witness=True)
    assert runtime.store.read().slots[0].key == "replacement"


def test_old_revision_cannot_replace_successor(runtime: Runtime) -> None:
    full(runtime, "a")
    old = runtime.store.read()
    retire(runtime, "a")
    runtime.start("delete", "a")
    runtime.finish()
    full(runtime, "replacement")
    with pytest.raises(Refused):  # control: old-image-overwrites-new-revision
        runtime.store.commit(old, old)
    assert runtime.store.read().find("replacement").phase == "Full"


@pytest.mark.parametrize(
    "operation", ["reserve", "bind", "promote", "arm", "complete", "local", "receipt", "delete"]
)
@pytest.mark.parametrize("boundary", ["begun", "updated", "committed"])
def test_killed_writer_recovers_whole_old_or_new_image(
    runtime: Runtime, operation: str, boundary: str
) -> None:
    if operation != "reserve":
        full(runtime, "a")
    if operation == "bind":
        retire(runtime, "a")
        runtime.start("delete", "a")
        runtime.finish()
        runtime.claim("a-second", "peer-a")
        runtime.finish()
    if operation == "promote":
        full(runtime, "b")
        retire(runtime, "a")
    if operation == "delete":
        retire(runtime, "a")
    if operation == "complete":
        runtime.attach("a")
        runtime.start("arm", "a")
        runtime.finish()
    before = runtime.store.read()
    key = "b" if operation == "promote" else "a-second" if operation == "bind" else "a"
    script = """
import os, signal, sys
from pathlib import Path
from storage_model import Store, Runtime
r = Runtime(Store(Path(sys.argv[1])))
op, key, boundary = sys.argv[2:]
if op == 'reserve': r.claim(key, 'peer-a', ballast='x' * 100_000)
else:
    if op == 'local': r.stop(key)
    if op in {'arm', 'receipt'}: r.attach(key)
    r.start(op, key, witness=True)
def checkpoint(stage):
    if stage == boundary:
        print(stage, flush=True)
        os.kill(os.getpid(), signal.SIGKILL)
r.finish(checkpoint=checkpoint)
"""
    child = subprocess.run(
        [sys.executable, "-c", script, str(runtime.store.path), operation, key, boundary],
        cwd=Path(__file__).parent,
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    assert child.returncode == -signal.SIGKILL, child.stderr
    assert child.stdout.strip() == boundary
    after = Store(runtime.store.path).read()
    if boundary != "committed":
        assert after == before
    else:
        assert after.revision == before.revision + 1  # control: acknowledge-without-commit
        phases = {
            "reserve": "Partial",
            "bind": "Full",
            "arm": "Armed",
            "complete": "Full",
            "local": "LocalRetired",
            "receipt": "Receipt",
        }
        if operation == "delete":
            with pytest.raises(Refused):
                after.find(key)
        elif operation == "promote":
            assert after.find(key).role == "Active"
            assert all(s.role != "Waiter" for s in after.slots if s.key)
        else:
            assert after.find(key).phase == phases[operation]


def test_known_reserve_failure_releases_only_provisional_capacity(runtime: Runtime) -> None:
    runtime.claim("a", "peer-a")
    assert runtime.finish(fail=True) == "no-commit"
    assert runtime.store.last_error == sqlite3.SQLITE_READONLY
    assert runtime.held() == 0
    assert runtime.store.read().revision == 0
    runtime.claim("b", "peer-b")


def test_sqlite_full_rolls_back_without_forgetting_old_record(runtime: Runtime) -> None:
    full(runtime, "a")
    before = runtime.store.read()
    runtime.claim("b", "peer-a", ballast="x" * 100_000)
    assert runtime.finish(disk_full=True) == "no-commit"
    assert runtime.store.last_error == sqlite3.SQLITE_FULL
    assert runtime.store.read() == before
    assert runtime.held() == 1


class LostResult(RuntimeError):
    """An owned, joined writer whose caller did not receive its outcome."""


@pytest.mark.parametrize("boundary", ["updated", "committed"])
@pytest.mark.parametrize("operation", ["reserve", "bind"])
def test_ambiguous_result_holds_ownership_until_join_classify_seal(
    runtime: Runtime, boundary: str, operation: str
) -> None:
    runtime.claim("a", "peer-a")
    if operation == "bind":
        runtime.finish()
        runtime.start("bind", "a")

    def lose(stage: str) -> None:
        if stage == boundary:
            raise LostResult(stage)

    with pytest.raises(LostResult):
        runtime.finish(checkpoint=lose)
    with pytest.raises(Refused):
        runtime.claim("foreign", "peer-b")
    assert not runtime.attachable("a")
    assert runtime.held() == 1  # control: count-committed-reserve-twice
    expected = "committed" if boundary == "committed" else "no-commit"
    assert runtime.resolve() == expected
    assert not runtime.attachable("a")
    if operation == "reserve" and boundary == "updated":
        assert runtime.held() == 0
    else:
        retire(runtime, "a")


def test_live_no_send_requires_local_retirement(runtime: Runtime) -> None:
    full(runtime, "a")
    with pytest.raises(Refused):  # control: live-no-send-creates-receipt
        runtime.start("receipt", "a", witness=True)
    retire(runtime, "a")


def test_snapshot_waits_for_older_partial_bind_or_joined_stop(runtime: Runtime) -> None:
    runtime.claim("a", "peer-a")
    runtime.finish()
    runtime.claim("b", "peer-a")
    runtime.finish()
    with pytest.raises(Refused):
        runtime.retained("peer-a", opening="b")
    runtime.start("bind", "a")
    runtime.stop("a")
    with pytest.raises(Refused):
        runtime.retained("peer-a", opening="b")
    runtime.finish()
    retained = runtime.retained("peer-a", opening="b")
    assert retained == ["a"]  # control: omit-full-from-retained-snapshot
    retire(runtime, "a")
    assert runtime.retained("peer-a", opening="b") == []


def test_failed_promotion_keeps_waiter_role_and_hold(runtime: Runtime) -> None:
    full(runtime, "a")
    full(runtime, "b")
    retire(runtime, "a")
    runtime.start("promote", "b")
    assert runtime.finish(fail=True) == "no-commit"
    assert runtime.store.read().find("b").role == "Waiter"
    assert not runtime.attachable("b")
    with pytest.raises(Refused):
        runtime.claim("foreign", "peer-b")


def test_missing_corrupt_wrong_epoch_and_boot_refuse(tmp_path: Path) -> None:
    path = tmp_path / "store.db"
    with pytest.raises((InvalidStore, sqlite3.Error)):
        Store(path).read()
    assert not path.exists()
    create_fixture(path)
    with pytest.raises(InvalidStore):
        Store(path, epoch="different").read()
    with pytest.raises(InvalidStore):  # control: cross-boot-release-inference
        Store(path, boot="different").read()
    with sqlite3.connect(path) as db:
        db.execute("UPDATE durable SET digest = 'damaged'")
    with pytest.raises(InvalidStore):
        Store(path).read()
    path.write_bytes(os.urandom(4096))
    with pytest.raises((InvalidStore, sqlite3.Error)):
        Store(path).read()


def test_owned_validation_refusal_uses_conservative_resolution(runtime: Runtime) -> None:
    before = runtime.store.read()
    runtime.claim("oversized", "peer-a", ballast="x" * 1_048_576)
    with pytest.raises(InvalidStore, match="bounded image exceeded"):
        runtime.finish()
    assert runtime.pending is not None
    assert runtime.held() == 1
    assert runtime.store.read() == before
    assert runtime.resolve() == "no-commit"
    assert runtime.pending is None
    assert runtime.held() == 0
    assert runtime.store.read().revision == before.revision + 1
    assert "oversized" in runtime.stopped
    runtime.claim("new-opening", "peer-b")


def test_verifier_normalizes_addresses_and_retains_failure_line() -> None:
    from xml.etree.ElementTree import Element

    from verify_storage import failure_record

    failure = Element("failure", message="assert <Store object at 0x123abc> == None")
    failure.text = "traceback\ntest_storage.py:123: AssertionError"
    assert failure_record(failure) == (
        "assert <Store object at <address>> == None\ntest_storage.py:123:"
    )


@pytest.mark.parametrize(
    ("observed", "accepted"),
    [
        ("assert 0 == (0 + 1)\ntest_storage.py:123:", True),
        ("assert 0 == (0 + 1)\ntest_storage.py:122:", False),
        ("assert child.returncode == -9\ntest_storage.py:123:", False),
        ("assert 0 == (0 + 1)", False),
    ],
)
def test_verifier_rejects_unrelated_failure(observed: str, accepted: bool) -> None:
    from verify_storage import failure_matches

    assert failure_matches(observed, "== (0 + 1)", 123) is accepted
