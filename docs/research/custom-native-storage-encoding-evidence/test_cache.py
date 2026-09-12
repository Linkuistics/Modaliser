"""Deterministic cache/commit traces; native evidence is an explicit input."""

from __future__ import annotations

from dataclasses import replace

import pytest

from cache_model import CacheOwner, NativeWorld
from format_model import ApplicationObservation, InvalidFormat, Record, decode_image, encode_image
from test_format import image_for, literal_record, refused

A = ApplicationObservation("a", 456)
B = ApplicationObservation("b", 789)


def opening(number: int = 1, executor: bytes = b"\x11" * 16) -> Record:
    record = decode_image(image_for(literal_record(2)))[0]
    assert record is not None
    return replace(
        record,
        executor=executor,
        request=number.to_bytes(16),
        activation=(number + 100).to_bytes(16),
        ticket=number,
    )


def owner() -> CacheOwner:
    return CacheOwner(b"\x11" * 16, NativeWorld())


def publish(subject: CacheOwner) -> None:
    subject.finish(committed=True)
    assert decode_image(encode_image(subject.snapshot.slots)) == subject.snapshot.slots


def complete(subject: CacheOwner, kind: str, *, success: bool = True) -> None:
    subject.issue(kind)
    subject.call_returned(kind, success=success)
    subject.world.certify_completion(subject.record.key, kind)
    subject.account(kind, "Accounted")
    publish(subject)


def cold(subject: CacheOwner, number: int = 1) -> None:
    subject.open(opening(number, subject.executor), A)
    subject.prepare()
    publish(subject)
    complete(subject, "preparation")


def release(subject: CacheOwner, outcome: str = "refusal") -> None:
    subject.retire(outcome)
    publish(subject)
    subject.reclaim(acknowledged=True)
    publish(subject)


def warm(subject: CacheOwner) -> None:
    cold(subject)
    release(subject)
    subject.open(opening(2, subject.executor), A)


def test_cache_success_skips_only_preparation() -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    assert subject.record.preparation.state == "Absent"
    publish(subject)
    assert subject.record.preparation.state == "Cached", "cache hit invented a write"
    subject.arm_focus()
    publish(subject)
    complete(subject, "focus")
    subject.observe_focus()
    release(subject, "focus-observed")
    assert subject.world.writes == {"preparation": 1, "focus": 1}, "cache repeated preparation"


@pytest.mark.parametrize("success", [False, True])
def test_cache_requires_success_and_durable_accounting(success: bool) -> None:
    subject = owner()
    subject.open(opening(), A)
    subject.prepare()
    publish(subject)
    subject.issue("preparation")
    subject.call_returned("preparation", success=success)
    assert subject.prepared is None, "call return seeded cache"
    assert refused(lambda: subject.account("preparation", "Accounted")), (
        "call return fabricated native certificate"
    )
    subject.world.certify_completion(subject.record.key, "preparation")
    subject.account("preparation", "Accounted")
    assert subject.prepared is None, "uncommitted accounting seeded cache"
    publish(subject)
    assert (subject.prepared is not None) == success, "failed preparation seeded cache"
    if not success:
        assert refused(subject.arm_focus), "accounted error authorized focus"


def test_cancelled_completion_does_not_seed_cache() -> None:
    subject = owner()
    subject.open(opening(), A)
    subject.prepare()
    publish(subject)
    subject.cancel()
    subject.account("preparation", "NotIssued")
    publish(subject)
    assert subject.prepared is None
    release(subject, "cancelled")
    subject.open(opening(2), A)
    subject.prepare()
    publish(subject)
    subject.issue("preparation")
    subject.cancel()
    subject.call_returned("preparation", success=True)
    subject.world.certify_completion(subject.record.key, "preparation")
    subject.account("preparation", "Accounted")
    publish(subject)
    assert subject.prepared is None, "cancelled completion seeded cache"


@pytest.mark.parametrize(
    "observation", [None, B, replace(A, supported=False), replace(A, running=False)]
)
def test_capture_loss_cancels_without_rewriting_cached_provenance(
    observation: ApplicationObservation | None,
) -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    publish(subject)
    original = encode_image(subject.snapshot.slots)
    subject.observe_application(observation)
    assert subject.prepared is None, "invalid capture retained preparation cache"
    assert refused(subject.arm_focus)
    assert encode_image(subject.snapshot.slots) == original, "invalidation erased cached provenance"
    subject.retire("cancelled")
    publish(subject)
    assert subject.record.retirement == "NoNativeWork"
    assert subject.record.preparation.state == "Cached"


def test_recapture_does_not_hit_old_preparation() -> None:
    subject = owner()
    cold(subject)
    old = subject.prepared
    release(subject)
    subject.captures.invalidate()
    subject.open(opening(2), A)
    assert subject.binding != old
    subject.prepare()
    publish(subject)
    assert subject.record.preparation.state == "Armed", "recapture reused stale cache"


@pytest.mark.parametrize("operation", ["cache", "arm-focus", "account-focus", "retire"])
@pytest.mark.parametrize("committed", [False, True])
def test_uncertain_cache_trace_preserves_outcome_and_cancellation(
    operation: str,
    committed: bool,
) -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    if operation != "cache":
        publish(subject)
        subject.arm_focus()
    if operation in ("account-focus", "retire"):
        publish(subject)
        subject.issue("focus")
        subject.call_returned("focus", success=True)
        subject.world.certify_completion(subject.record.key, "focus")
        subject.account("focus", "Accounted")
    if operation == "retire":
        publish(subject)
        subject.observe_focus()
        subject.retire("focus-observed")
    pending = subject.pending
    assert pending is not None
    before = pending.before
    after = pending.after
    writes = dict(subject.world.writes)
    subject.finish(committed=committed, uncertain=True)
    assert subject.cancelled and subject.prepared is None, "uncertainty retained live cache"
    assert refused(subject.prepare), "uncertain storage allowed native progress"
    assert refused(lambda: subject.issue("focus")), "pending commit allowed focus issue"
    assert refused(lambda: subject.retire("cancelled")), "retirement overtook uncertain storage"
    assert refused(lambda: subject.resolve(joined=False, sealed=True)), "seal replaced writer join"
    assert refused(lambda: subject.resolve(joined=True, sealed=False))
    assert subject.pending is pending
    subject.resolve(joined=True, sealed=True)
    expected = after if committed else before
    assert subject.snapshot.slots == expected.slots, "resolution replayed uncertain transition"
    assert subject.snapshot.revision == expected.revision + 1
    assert subject.cancelled and refused(subject.arm_focus), "resolution revived cancelled opening"
    assert subject.world.writes == writes
    if subject.record.phase == "Armed":
        subject.account("focus", "Accounted" if operation == "account-focus" else "NotIssued")
        publish(subject)
    if subject.record.phase != "Receipt":
        subject.retire("cancelled")
        publish(subject)
    else:
        assert subject.record.outcome == "focus-observed"


@pytest.mark.parametrize("committed", [False, True])
def test_uncertain_preparation_account_does_not_seed_cache(committed: bool) -> None:
    subject = owner()
    subject.open(opening(), A)
    subject.prepare()
    publish(subject)
    subject.issue("preparation")
    subject.call_returned("preparation", success=True)
    subject.world.certify_completion(subject.record.key, "preparation")
    subject.account("preparation", "Accounted")
    subject.finish(committed=committed, uncertain=True)
    subject.resolve(joined=True, sealed=True)
    assert subject.prepared is None, "uncertain accounting seeded cache"
    assert subject.record.preparation.state == ("Accounted" if committed else "Armed")
    if not committed:
        subject.account("preparation", "Accounted")
        publish(subject)
    assert subject.prepared is None
    release(subject, "cancelled")


@pytest.mark.parametrize("kind", ["preparation", "focus"])
def test_cancellation_preserves_issued_effect_until_independent_certificate(kind: str) -> None:
    subject = owner()
    if kind == "focus":
        warm(subject)
        subject.prepare()
        publish(subject)
        subject.arm_focus()
    else:
        subject.open(opening(), A)
        subject.prepare()
    publish(subject)
    subject.issue(kind)
    before = subject.snapshot
    subject.call_returned(kind, success=True)
    subject.cancel()
    assert subject.snapshot == before and (subject.record.key, kind) in subject.world.pending
    assert refused(lambda: subject.retire("cancelled")), "cancellation erased issued effect"
    assert refused(lambda: subject.account(kind, "NotIssued")), "issued write became not-issued"
    assert refused(lambda: subject.open(opening(3), B)), "new owner displaced earlier effect"
    subject.world.certify_completion(subject.record.key, kind)
    subject.account(kind, "Accounted")
    publish(subject)
    release(subject, "cancelled")


@pytest.mark.parametrize("focus", ["Absent", "Armed", "issued", "Accounted", "Receipt"])
def test_successor_retains_cached_provenance_but_no_live_cache(focus: str) -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    publish(subject)
    if focus != "Absent":
        subject.arm_focus()
        publish(subject)
    if focus in ("issued", "Accounted", "Receipt"):
        subject.issue("focus")
    if focus in ("Accounted", "Receipt"):
        subject.call_returned("focus", success=True)
        subject.world.certify_completion(subject.record.key, "focus")
        subject.account("focus", "Accounted")
        publish(subject)
    if focus == "Receipt":
        subject.observe_focus()
        subject.retire("focus-observed")
        publish(subject)
    original = subject.record
    successor = subject.successor(b"z" * 16, excluded=True, joined=True, same_boot=True)
    assert successor.prepared is None and successor.captures.binding is None, (
        "successor recreated preparation cache"
    )
    assert refused(successor.arm_focus), "successor issued native work from cached label"
    if focus in ("Armed", "issued"):
        assert refused(lambda: successor.retire("executor-lost")), "successor discarded armed focus"
        assert refused(lambda: successor.account("focus", "NotIssued"))
        if focus == "issued":
            successor.world.certify_completion(original.key, "focus")
            successor.account("focus", "Accounted")
        else:
            successor.world.certify_never_issued(original.key, "focus")
            successor.account("focus", "NotIssued")
        publish(successor)
    if focus != "Receipt":
        successor.retire("executor-lost")
        publish(successor)
    assert successor.record.preparation == original.preparation
    assert successor.record.executor == original.executor
    assert successor.record.outcome == ("focus-observed" if focus == "Receipt" else "executor-lost")
    successor.reclaim(acknowledged=True)
    publish(successor)
    successor.open(opening(3, successor.executor), A)
    successor.prepare()
    publish(successor)
    assert successor.record.preparation.state == "Armed"


def test_single_entry_policy_counts_repeated_and_alternating_writes() -> None:
    for observations, expected in [([A, A, A, A], 1), ([A, B, A, B], 4)]:
        subject = owner()
        for number, observation in enumerate(observations, 1):
            subject.open(opening(number), observation)
            subject.prepare()
            publish(subject)
            if subject.record.preparation.state == "Armed":
                complete(subject, "preparation")
            release(subject)
        assert subject.world.writes["preparation"] == expected, "single-entry write count changed"


def test_cached_entry_cannot_replace_prior_preparation_or_be_retried() -> None:
    subject = owner()
    cold(subject)
    before = subject.snapshot
    assert refused(subject.prepare), "cache overwrote accounted preparation"
    assert subject.snapshot == before
    release(subject)
    subject.open(opening(2), A)
    subject.prepare()
    publish(subject)
    assert refused(lambda: subject.issue("preparation")), "cached tag allowed preparation issue"
    assert refused(subject.prepare)


def test_receipt_cannot_erase_preparation_when_focus_is_accounted() -> None:
    subject = owner()
    cold(subject)
    preparation = subject.record.preparation
    subject.arm_focus()
    publish(subject)
    complete(subject, "focus")
    subject.observe_focus()
    subject.retire("focus-observed")
    publish(subject)
    assert subject.record.preparation == preparation, "focus retirement erased earlier preparation"


def test_focus_observation_is_separate_from_accounted_focus() -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    publish(subject)
    subject.arm_focus()
    publish(subject)
    complete(subject, "focus")
    assert refused(lambda: subject.retire("focus-observed")), (
        "accounting fabricated focus observation"
    )


def test_restart_requires_exclusion_join_and_same_boot() -> None:
    subject = owner()
    warm(subject)
    for excluded, joined, same_boot in [
        (False, True, True),
        (True, False, True),
        (True, True, False),
    ]:
        with pytest.raises(InvalidFormat):
            subject.successor(b"z" * 16, excluded=excluded, joined=joined, same_boot=same_boot)


@pytest.mark.parametrize("committed", [False, True])
def test_cancel_during_cache_publication_never_resumes_focus(committed: bool) -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    subject.cancel()
    subject.finish(committed=committed)
    assert subject.record.preparation.state == ("Cached" if committed else "Absent")
    assert refused(subject.arm_focus)
    subject.retire("cancelled")
    publish(subject)
    assert subject.record.retirement == "NoNativeWork"


@pytest.mark.parametrize("committed", [False, True])
def test_successor_after_uncertain_cache_publication(committed: bool) -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    subject.finish(committed=committed, uncertain=True)
    successor = subject.successor(b"z" * 16, excluded=True, joined=True, same_boot=True)
    assert successor.record.preparation.state == ("Cached" if committed else "Absent")
    assert successor.prepared is None
    assert refused(lambda: subject.finish(committed=True)), "excluded owner replayed publication"
    successor.retire("executor-lost")
    publish(successor)
    assert successor.record.retirement == "NoNativeWork"


def test_unresolved_reclamation_holds_capacity_and_cache_is_lost() -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    publish(subject)
    subject.retire("refusal")
    publish(subject)
    subject.reclaim(acknowledged=True)
    subject.finish(committed=True, uncertain=True)
    assert refused(lambda: subject.open(opening(3), A))
    subject.resolve(joined=True, sealed=True)
    subject.open(opening(3), A)
    subject.prepare()
    publish(subject)
    assert subject.record.preparation.state == "Armed"
