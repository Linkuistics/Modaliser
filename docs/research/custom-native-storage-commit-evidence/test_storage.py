"""Contract traces for an experimental storage model; no native or peer effects."""

import os
import signal
import sqlite3
import subprocess
import sys
from collections.abc import Callable
from dataclasses import replace
from pathlib import Path

import pytest
from storage_model import (
    InvalidStore,
    Refused,
    Runtime,
    Snapshot,
    Store,
    checksum,
    create_fixture,
    encode,
)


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


def test_bind_completion_after_stop_fences_attachment_and_snapshot(
    runtime: Runtime,
) -> None:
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
    "operation",
    ["reserve", "bind", "promote", "arm", "complete", "local", "receipt", "delete"],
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
        [
            sys.executable,
            "-c",
            script,
            str(runtime.store.path),
            operation,
            key,
            boundary,
        ],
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


def test_known_reserve_failure_releases_only_provisional_capacity(
    runtime: Runtime,
) -> None:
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
@pytest.mark.parametrize("operation", ["reserve", "bind", "arm", "complete"])
def test_ambiguous_result_holds_ownership_until_join_classify_seal(
    runtime: Runtime, boundary: str, operation: str
) -> None:
    runtime.claim("a", "peer-a")
    if operation == "bind":
        runtime.finish()
        runtime.start("bind", "a")
    elif operation in {"arm", "complete"}:
        runtime.finish()
        runtime.start("bind", "a")
        runtime.finish()
        runtime.attach("a")
        runtime.start("arm", "a")
        if operation == "complete":
            runtime.finish()
            runtime.start("complete", "a", witness=True)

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
    assert "a" in runtime.stopped
    if operation in {"arm", "complete"}:
        phases = {
            ("arm", "updated"): "Full",
            ("arm", "committed"): "Armed",
            ("complete", "updated"): "Armed",
            ("complete", "committed"): "Full",
        }
        phase = phases[operation, boundary]
        assert runtime.store.read().find("a").phase == phase
        with pytest.raises(Refused):
            runtime.start("local", "a", witness=True)
        if phase == "Armed":
            with pytest.raises(Refused):  # control: seal-supplies-native-certificate
                runtime.start("complete", "a")
            # This supplied witness is NOT earned by the storage seal. Native
            # completion/never-issued proof remains the separate k62 contract.
            runtime.start("complete", "a", witness=True)
            runtime.finish()
        runtime.start("receipt", "a", witness=True)
        runtime.finish()
        return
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


def test_owned_validation_refusal_uses_conservative_resolution(
    runtime: Runtime,
) -> None:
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


class ControlledStore(Store):
    """Faults on owned temporary connections, without replacing SQL commits."""

    failure: str = ""
    deny_rollback: bool = False

    def connect(self) -> sqlite3.Connection:
        db = super().connect()

        def authorize(
            action: int,
            first: str | None,
            _second: str | None,
            _database: str | None,
            _trigger: str | None,
        ) -> int:
            if action == sqlite3.SQLITE_TRANSACTION and (
                (first == "ROLLBACK" and self.deny_rollback)
                or (first == "COMMIT" and self.failure == "commit-denied")
            ):
                return sqlite3.SQLITE_DENY
            return sqlite3.SQLITE_OK

        db.set_authorizer(authorize)
        return db

    def commit(
        self,
        old: Snapshot,
        new: Snapshot,
        *,
        fail: bool = False,
        disk_full: bool = False,
        checkpoint: Callable[[str], None] = lambda _: None,
    ) -> str:
        def boundary(stage: str) -> None:
            checkpoint(stage)
            if stage == self.failure:
                raise LostResult(stage)

        return super().commit(
            old,
            new,
            fail=fail or self.failure == "readonly",
            disk_full=disk_full,
            checkpoint=boundary,
        )


def uncertain_bind(runtime: Runtime, boundary: str) -> tuple[Runtime, ControlledStore]:
    store = ControlledStore(runtime.store.path)
    owner = Runtime(store)
    owner.claim("a", "peer-a")
    owner.finish()
    owner.start("bind", "a")
    store.failure = boundary
    with pytest.raises(LostResult, match=boundary):
        owner.finish()
    return owner, store


@pytest.mark.parametrize("original", ["updated", "committed"])
def test_seal_chain_preserves_original_outcome(runtime: Runtime, original: str) -> None:
    owner, store = uncertain_bind(runtime, original)
    original_pending = owner.pending
    # Alternate rollback and lost-after-commit: the current seal, not the
    # original mutation, is what a later revision can identify.
    for boundary in ("updated", "committed", "committed", "updated"):
        store.failure = boundary
        with pytest.raises(LostResult, match=boundary):
            owner.resolve()
        assert owner.pending is original_pending
        assert owner.held() == 1
        assert not owner.attachable("a")
        with pytest.raises(Refused):
            owner.claim("foreign", "peer-b")
    store.failure = ""
    expected = "committed" if original == "committed" else "no-commit"
    assert owner.resolve() == expected  # control: seal-overwrites-original-outcome
    assert owner.pending is None
    assert not owner.attachable("a")
    assert store.read().find("a").phase == ("Full" if original == "committed" else "Partial")


def test_uncertain_original_cannot_be_finished_again(runtime: Runtime) -> None:
    owner, store = uncertain_bind(runtime, "updated")
    assert "a" in owner.stopped  # control: uncertainty-does-not-cancel
    before = store.read()
    store.failure = ""
    with pytest.raises(Refused):  # control: replay-uncertain-original
        owner.finish()
    assert store.read() == before
    assert owner.resolve() == "no-commit"


def install_image(store: Store, snapshot: Snapshot) -> None:
    """Deliberate outside replacement on a temporary test subject only."""
    image = encode(snapshot)
    with sqlite3.connect(store.path) as db:
        db.execute(
            "UPDATE durable SET epoch=?, boot=?, revision=?, digest=?, image=?",
            (
                snapshot.epoch,
                snapshot.boot,
                snapshot.revision,
                checksum(snapshot.epoch, snapshot.boot, snapshot.revision, image),
                image,
            ),
        )


def test_revision_exhaustion_does_not_publish_unreadable_image(
    runtime: Runtime,
) -> None:
    full(runtime, "a")
    before = replace(runtime.store.read(), revision=2**63 - 2)
    install_image(runtime.store, before)
    runtime.start("local", "a", witness=True)
    with pytest.raises(InvalidStore):  # control: revision-overflow-commits
        runtime.finish()
    assert runtime.store.read() == before
    with pytest.raises(InvalidStore):
        runtime.resolve()
    assert runtime.pending is not None
    assert runtime.store.read() == before


@pytest.mark.parametrize("original", ["updated", "committed"])
def test_readonly_seal_retains_capacity_until_explicit_retry(
    runtime: Runtime, original: str
) -> None:
    owner, store = uncertain_bind(runtime, original)
    before = store.read()
    store.failure = "readonly"
    for _ in range(2):
        with pytest.raises(InvalidStore, match="could not durably seal"):
            owner.resolve()
        assert store.last_error == sqlite3.SQLITE_READONLY
        assert owner.pending is not None  # control: release-on-failed-seal
        assert store.read() == before
        assert owner.held() == 1
    store.failure = ""
    assert owner.resolve() == ("committed" if original == "committed" else "no-commit")
    assert store.read().revision == before.revision + 1
    assert not owner.attachable("a")


@pytest.mark.parametrize("target", ["original", "seal"])
@pytest.mark.parametrize("failure", ["readonly", "commit-denied"])
def test_failed_rollback_or_commit_remains_uncertain(
    runtime: Runtime, target: str, failure: str
) -> None:
    store = ControlledStore(runtime.store.path)
    owner = Runtime(store)
    owner.claim("a", "peer-a")
    owner.finish()
    owner.start("bind", "a")
    before = store.read()
    if target == "seal":
        store.failure = "updated"
        with pytest.raises(LostResult):
            owner.finish()
    store.failure, store.deny_rollback = failure, True
    run = owner.finish if target == "original" else owner.resolve
    with pytest.raises(sqlite3.DatabaseError) as error:  # control: failed-rollback-is-no-commit
        run()
    assert error.value.sqlite_errorcode == sqlite3.SQLITE_AUTH
    expected_error = sqlite3.SQLITE_READONLY if failure == "readonly" else sqlite3.SQLITE_AUTH
    assert store.last_error == expected_error
    assert owner.pending is not None
    assert owner.held() == 1
    assert store.read() == before  # close rolled back; that does not certify the failed call.
    store.failure, store.deny_rollback = "", False
    assert owner.resolve() == "no-commit"
    assert store.read().revision == before.revision + 1


@pytest.mark.parametrize("replacement", ["old", "future", "payload"])
def test_retry_rejects_images_outside_current_seal(runtime: Runtime, replacement: str) -> None:
    owner, store = uncertain_bind(runtime, "updated")
    original = store.read()
    store.failure = "committed"
    for _ in range(2):
        with pytest.raises(LostResult):
            owner.resolve()
    current = store.read()
    if replacement == "old":
        changed = original
    elif replacement == "future":
        changed = replace(current, revision=current.revision + 5)
    else:
        changed = current.put(0, replace(current.find("a"), detail="foreign-payload"))
    install_image(store, changed)
    store.failure = ""
    with pytest.raises(InvalidStore):  # control: accept-unrelated-seal-revision
        owner.resolve()
    assert owner.pending is not None
    assert store.read() == changed


def test_known_rolled_back_seal_rejects_after_image(runtime: Runtime) -> None:
    owner, store = uncertain_bind(runtime, "updated")
    before = store.read()
    store.failure = "readonly"
    with pytest.raises(InvalidStore, match="could not durably seal"):
        owner.resolve()
    install_image(store, replace(before, revision=before.revision + 1))
    store.failure = ""
    with pytest.raises(InvalidStore):  # control: forget-known-seal-rollback
        owner.resolve()
    assert owner.pending is not None


def test_uncertain_reserve_holds_provisional_capacity_through_seals(
    runtime: Runtime,
) -> None:
    store = ControlledStore(runtime.store.path)
    owner = Runtime(store)
    owner.claim("a", "peer-a")
    store.failure = "updated"
    with pytest.raises(LostResult):
        owner.finish()
    store.failure = "committed"
    for _ in range(2):
        with pytest.raises(LostResult):
            owner.resolve()
        assert owner.held() == 1
        assert all(not r.key for r in store.read().slots)
    store.failure = ""
    assert owner.resolve() == "no-commit"
    assert owner.held() == 0
    owner.claim("new-opening", "peer-b")
    owner.finish()
    assert owner.held() == 1


def test_unattempted_or_completed_write_cannot_be_resolved(runtime: Runtime) -> None:
    runtime.claim("a", "peer-a")
    before = runtime.store.read()
    with pytest.raises(Refused):
        runtime.resolve()
    assert runtime.store.read() == before
    runtime.finish()
    with pytest.raises(Refused):
        runtime.resolve()
    assert runtime.store.read().revision == before.revision + 1


def test_lost_seal_result_is_resolved_from_current_pair(runtime: Runtime) -> None:
    owner, store = uncertain_bind(runtime, "updated")
    store.failure = "committed"
    with pytest.raises(LostResult):
        owner.resolve()
    store.failure = ""
    result: str | None = None
    try:
        result = owner.resolve()
    except InvalidStore:
        pass
    assert result == "no-commit"  # control: forget-current-seal
    assert store.read().find("a").phase == "Partial"


@pytest.mark.parametrize("original", ["updated", "committed"])
def test_sealed_promotion_retains_exact_role_and_send_fence(
    runtime: Runtime, original: str
) -> None:
    store = ControlledStore(runtime.store.path)
    owner = Runtime(store)
    full(owner, "a")
    full(owner, "b")
    retire(owner, "a")
    owner.start("promote", "b")
    store.failure = original
    with pytest.raises(LostResult):
        owner.finish()
    store.failure = "committed"
    with pytest.raises(LostResult):
        owner.resolve()
    store.failure = ""
    assert owner.resolve() == ("committed" if original == "committed" else "no-commit")
    assert store.read().find("b").role == ("Active" if original == "committed" else "Waiter")
    assert not owner.attachable("b")
    with pytest.raises(Refused):
        owner.claim("foreign", "peer-b")


@pytest.mark.parametrize("original", ["updated", "committed"])
def test_uncertain_deletion_holds_position_until_sealed(runtime: Runtime, original: str) -> None:
    store = ControlledStore(runtime.store.path)
    owner = Runtime(store)
    full(owner, "a")
    retire(owner, "a")
    owner.start("delete", "a")
    store.failure = original
    with pytest.raises(LostResult):
        owner.finish()
    assert owner.held() == 1  # control: uncertain-delete-releases-capacity
    store.failure = "committed"
    with pytest.raises(LostResult):
        owner.resolve()
    assert owner.held() == 1
    with pytest.raises(Refused):
        owner.claim("replacement", "peer-b")
    store.failure = ""
    assert owner.resolve() == ("committed" if original == "committed" else "no-commit")
    assert owner.held() == (0 if original == "committed" else 1)
