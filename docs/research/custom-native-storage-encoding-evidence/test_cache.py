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


def choose(subject: CacheOwner) -> None:
    subject.prepare()
    if subject.pending is not None:
        publish(subject)


def complete(subject: CacheOwner, kind: str, *, success: bool = True) -> None:
    subject.issue(kind)
    subject.call_returned(kind, success=success)
    subject.world.certify_completion(subject.record.key, kind)
    subject.account(kind, "Accounted")
    publish(subject)


def cold(subject: CacheOwner, number: int = 1) -> None:
    subject.open(opening(number, subject.executor), A)
    choose(subject)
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
    assert subject.pending is None
    subject.arm_focus()
    publish(subject)
    assert subject.record.preparation.state == "Cached", "cache hit invented a write"
    complete(subject, "focus")
    subject.observe_focus()
    release(subject, "focus-observed")
    assert subject.world.writes == {"preparation": 1, "focus": 1}, "cache repeated preparation"


@pytest.mark.parametrize("success", [False, True])
def test_cache_requires_success_and_durable_accounting(success: bool) -> None:
    subject = owner()
    subject.open(opening(), A)
    choose(subject)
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
    choose(subject)
    subject.cancel()
    subject.account("preparation", "NotIssued")
    publish(subject)
    assert subject.prepared is None
    release(subject, "cancelled")
    subject.open(opening(2), A)
    choose(subject)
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
    choose(subject)
    subject.arm_focus()
    publish(subject)
    original = encode_image(subject.snapshot.slots)
    subject.observe_application(observation)
    assert subject.prepared is None, "invalid capture retained preparation cache"
    assert refused(subject.arm_focus)
    assert encode_image(subject.snapshot.slots) == original, "invalidation erased cached provenance"
    subject.account("focus", "NotIssued")
    publish(subject)
    subject.retire("cancelled")
    publish(subject)
    assert subject.record.retirement == "NativeQuiescent"
    assert subject.record.preparation.state == "Cached"


def test_recapture_does_not_hit_old_preparation() -> None:
    subject = owner()
    cold(subject)
    old = subject.prepared
    release(subject)
    subject.captures.invalidate()
    subject.open(opening(2), A)
    assert subject.binding != old
    choose(subject)
    assert subject.record.preparation.state == "Armed", "recapture reused stale cache"


@pytest.mark.parametrize("operation", ["cache", "arm-focus", "account-focus", "retire"])
@pytest.mark.parametrize("committed", [False, True])
def test_uncertain_cache_trace_preserves_outcome_and_cancellation(
    operation: str,
    committed: bool,
) -> None:
    subject = owner()
    # The legacy "cache" ID now exercises combined hit/Arm publication.
    # "arm-focus" independently exercises Arm after cold Accounted preparation.
    if operation == "arm-focus":
        cold(subject)
    else:
        warm(subject)
        subject.prepare()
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
    before, after = pending.before, pending.after
    established = subject.prepared
    writes = dict(subject.world.writes)
    subject.finish(committed=committed, uncertain=True)
    assert subject.cancelled, "uncertainty permitted continuation"
    assert subject.prepared == established, "uncertainty discarded established reuse"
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
        subject.retire("focus-observed" if subject.focus_observed else "cancelled")
        publish(subject)
    else:
        assert subject.record.outcome == "focus-observed"


@pytest.mark.parametrize("committed", [False, True])
def test_uncertain_preparation_account_does_not_seed_cache(committed: bool) -> None:
    subject = owner()
    subject.open(opening(), A)
    choose(subject)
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
    choose(subject)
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
            choose(subject)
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
    choose(subject)
    subject.arm_focus()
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
    choose(subject)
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
    subject.arm_focus()
    subject.cancel()
    subject.finish(committed=committed)
    assert subject.record.preparation.state == ("Cached" if committed else "Absent")
    assert refused(subject.arm_focus)
    if committed:
        subject.account("focus", "NotIssued")
        publish(subject)
    subject.retire("cancelled")
    publish(subject)
    assert subject.record.retirement == ("NativeQuiescent" if committed else "NoNativeWork")


@pytest.mark.parametrize("committed", [False, True])
def test_successor_after_uncertain_cache_publication(committed: bool) -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    subject.arm_focus()
    subject.finish(committed=committed, uncertain=True)
    successor = subject.successor(b"z" * 16, excluded=True, joined=True, same_boot=True)
    assert successor.record.preparation.state == ("Cached" if committed else "Absent")
    assert successor.prepared is None
    assert refused(lambda: subject.finish(committed=True)), "excluded owner replayed publication"
    if committed:
        assert refused(lambda: successor.retire("executor-lost"))
        successor.world.certify_never_issued(successor.record.key, "focus")
        successor.account("focus", "NotIssued")
        publish(successor)
    successor.retire("executor-lost")
    publish(successor)
    assert successor.record.retirement == ("NativeQuiescent" if committed else "NoNativeWork")


def test_unresolved_reclamation_holds_capacity_and_cache_is_lost() -> None:
    subject = owner()
    warm(subject)
    choose(subject)
    subject.retire("refusal")
    publish(subject)
    subject.reclaim(acknowledged=True)
    subject.finish(committed=True, uncertain=True)
    assert refused(lambda: subject.open(opening(3), A))
    established = subject.prepared
    subject.resolve(joined=True, sealed=True)
    assert established is not None and subject.prepared == established
    # Retain the k97 case identity: disposal, not reclamation, now loses reuse.
    subject.dispose()
    subject.open(opening(3), A)
    choose(subject)
    assert subject.record.preparation.state == "Armed"


def test_hit_defers_provenance_until_mandatory_commit() -> None:
    subject = owner()
    warm(subject)
    before = subject.snapshot
    subject.prepare()
    assert subject.pending is None, "hit introduced a separate durable commit"
    assert subject.snapshot == before
    subject.arm_focus()
    publish(subject)
    assert (subject.record.preparation.state, subject.record.focus.state) == ("Cached", "Armed")


def test_established_cache_survives_cancellation() -> None:
    subject = owner()
    cold(subject)
    established = subject.prepared
    subject.cancel()
    assert subject.prepared == established, "cancellation discarded established reuse"
    assert refused(subject.arm_focus), "cancellation permitted native continuation"


@pytest.mark.parametrize("committed,uncertain", [(False, False), (False, True), (True, True)])
def test_receipt_storage_preserves_observed_outcome(committed: bool, uncertain: bool) -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    if subject.pending is not None:
        publish(subject)
    subject.arm_focus()
    publish(subject)
    complete(subject, "focus")
    subject.observe_focus()
    subject.retire("focus-observed")
    subject.finish(committed=committed, uncertain=uncertain)
    if uncertain:
        subject.resolve(joined=True, sealed=True)
    assert refused(lambda: subject.issue("focus")), "storage failure reopened native initiation"
    if not committed:
        assert not refused(lambda: subject.retire("focus-observed")), (
            "storage discarded observed focus"
        )
        publish(subject)
    assert subject.record.outcome == "focus-observed"
    assert refused(lambda: subject.retire("cancelled")), "committed receipt changed outcome"


def test_stored_binding_cannot_replace_live_capture() -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    if subject.pending is not None:
        publish(subject)
    subject.arm_focus()
    publish(subject)
    stored = subject.record.focus.application
    subject.captures.invalidate()
    subject.captures.binding = stored
    # All durable labels agree and cancellation is false; no live capture exists.
    assert refused(lambda: subject.issue("focus")), "stored binding authorized native focus"
    with pytest.raises(InvalidFormat, match="^capture invalidated$"):
        subject.issue("focus")


def test_stale_hit_allows_cold_preparation_on_next_explicit_selection() -> None:
    subject = owner()
    warm(subject)
    subject.world.prepared_targets.add(A.instance)
    binding = subject.binding
    subject.world.lose_preparation(A.instance)
    assert subject.binding == binding and subject.prepared == binding
    subject.prepare()
    assert not subject.inspect_marker(present=A.instance in subject.world.prepared_targets)
    assert subject.prepared is None, "stale marker hit retained preparation reuse"
    assert refused(subject.prepare), "stale hit retried the same invocation"
    assert subject.world.writes["preparation"] == 1
    release(subject)
    subject.open(opening(3), A)
    assert subject.binding == binding
    choose(subject)
    assert subject.record.preparation.state == "Armed", "stale hit had no cold escape"
    complete(subject, "preparation")
    subject.world.prepared_targets.add(A.instance)
    assert subject.inspect_marker(present=A.instance in subject.world.prepared_targets)
    subject.arm_focus()
    publish(subject)
    complete(subject, "focus")
    subject.observe_focus()
    release(subject, "focus-observed")
    assert subject.world.writes == {"preparation": 2, "focus": 1}


def test_cold_marker_refusal_keeps_established_preparation() -> None:
    subject = owner()
    cold(subject)
    established = subject.prepared
    assert not subject.inspect_marker(present=False)
    assert subject.prepared == established, "cold marker refusal discarded established reuse"
    assert refused(subject.arm_focus)
    release(subject)
    subject.open(opening(2), A)
    subject.prepare()
    assert subject.pending is None
    assert not subject.inspect_marker(present=False)
    assert subject.prepared is None


@pytest.mark.parametrize("observed", [None, replace(A, supported=False), replace(A, running=False)])
def test_unavailable_selection_discards_established_reuse(
    observed: ApplicationObservation | None,
) -> None:
    subject = owner()
    cold(subject)
    release(subject)
    assert refused(lambda: subject.open(opening(2), observed))
    assert subject.prepared is None, "failed capture retained preparation reuse"
    subject.open(opening(3), A)
    choose(subject)
    assert subject.record.preparation.state == "Armed"


def test_disposal_preserves_issued_focus_debt() -> None:
    subject = owner()
    warm(subject)
    choose(subject)
    subject.arm_focus()
    publish(subject)
    subject.issue("focus")
    before = subject.snapshot
    subject.dispose()
    assert subject.prepared is None and subject.captures.binding is None
    assert subject.snapshot == before and (subject.record.key, "focus") in subject.world.pending
    assert refused(lambda: subject.retire("cancelled"))
    subject.world.certify_completion(subject.record.key, "focus")
    subject.account("focus", "Accounted")
    publish(subject)
    release(subject, "cancelled")


@pytest.mark.parametrize("operation", ["receipt", "reclaim"])
@pytest.mark.parametrize("committed,uncertain", [(False, False), (False, True), (True, True)])
def test_terminal_storage_failure_preserves_established_reuse(
    operation: str, committed: bool, uncertain: bool
) -> None:
    subject = owner()
    warm(subject)
    established = subject.prepared
    subject.prepare()
    subject.retire("refusal")
    if operation == "reclaim":
        publish(subject)
        subject.reclaim(acknowledged=True)
    subject.finish(committed=committed, uncertain=uncertain)
    assert subject.prepared == established, "terminal storage discarded established reuse"
    assert refused(lambda: subject.open(opening(3), A)), "unreclaimed receipt released capacity"
    if uncertain:
        subject.resolve(joined=True, sealed=True)
    if subject.position is not None:
        if subject.record.phase != "Receipt":
            subject.retire("refusal")
            publish(subject)
        subject.reclaim(acknowledged=True)
        publish(subject)
    subject.open(opening(3), A)
    subject.prepare()
    assert subject.pending is None and subject.cache_hit
    assert subject.world.writes["preparation"] == 1


def test_storage_cannot_fabricate_unobserved_focus() -> None:
    subject = owner()
    warm(subject)
    choose(subject)
    subject.arm_focus()
    publish(subject)
    complete(subject, "focus")
    subject.retire("refusal")
    subject.finish(committed=False)
    assert refused(lambda: subject.retire("focus-observed")), "storage fabricated observed focus"


def test_storage_cannot_downgrade_observed_focus() -> None:
    subject = owner()
    warm(subject)
    choose(subject)
    subject.arm_focus()
    publish(subject)
    complete(subject, "focus")
    subject.observe_focus()
    subject.retire("focus-observed")
    subject.finish(committed=False)
    assert refused(lambda: subject.retire("cancelled")), "storage permitted outcome downgrade"


@pytest.mark.parametrize("committed,uncertain", [(False, False), (False, True), (True, True)])
def test_successor_preserves_only_durable_focus_outcome(committed: bool, uncertain: bool) -> None:
    subject = owner()
    warm(subject)
    choose(subject)
    subject.arm_focus()
    publish(subject)
    complete(subject, "focus")
    subject.observe_focus()
    subject.retire("focus-observed")
    subject.finish(committed=committed, uncertain=uncertain)
    successor = subject.successor(b"z" * 16, excluded=True, joined=True, same_boot=True)
    assert not successor.focus_observed, "successor fabricated historical observation"
    if not committed:
        assert refused(lambda: successor.retire("focus-observed"))
        successor.retire("executor-lost")
        publish(successor)
    else:
        assert refused(lambda: successor.retire("executor-lost"))
    assert successor.record.outcome == ("focus-observed" if committed else "executor-lost")
    assert successor.world.writes == {"preparation": 1, "focus": 1}


def test_successor_cannot_reconstruct_native_authority_from_stored_fields() -> None:
    subject = owner()
    warm(subject)
    choose(subject)
    subject.arm_focus()
    publish(subject)
    successor = subject.successor(b"z" * 16, excluded=True, joined=True, same_boot=True)
    stored = successor.record.preparation.application
    assert stored is not None
    # Fault fixture: defeat cancellation and pretend every live field was
    # reconstructed from disk, including an invented application wrapper.
    # Only original-executor authorization should stop the actual issue path.
    successor.cancelled = False
    successor.binding = stored
    successor.prepared = stored
    successor.captures.binding = stored
    successor.captures.last = ApplicationObservation(str(stored.pid), stored.pid)
    assert refused(lambda: successor.issue("focus")), "successor reconstructed native authority"
    with pytest.raises(InvalidFormat, match="^successor has no native authority$"):
        successor.issue("focus")
    assert successor.world.writes["focus"] == 0


@pytest.mark.parametrize("committed", [False, True])
def test_successor_after_unfocused_hit_retirement(committed: bool) -> None:
    subject = owner()
    warm(subject)
    subject.prepare()
    subject.retire("refusal")
    subject.finish(committed=committed, uncertain=True)
    successor = subject.successor(b"z" * 16, excluded=True, joined=True, same_boot=True)
    if not committed:
        assert successor.record.preparation.state == "Absent"
        successor.retire("executor-lost")
        publish(successor)
    assert successor.record.preparation.state == ("Cached" if committed else "Absent")
    assert successor.record.retirement == "NoNativeWork"
    assert successor.record.outcome == ("refusal" if committed else "executor-lost")
    assert successor.prepared is None and successor.captures.last is None
    assert successor.world.writes == {"preparation": 1, "focus": 0}


@pytest.mark.parametrize("alternating", [False, True])
@pytest.mark.parametrize(
    "interruption,stable_preparations,stable_commits,alternating_commits",
    [
        ("complete-focus", 1, 18, 24),
        ("before-seed", 4, 16, 16),
        ("after-seed", 1, 10, 16),
        ("focus-arm", 1, 18, 24),
        ("receipt-no-commit", 1, 10, 16),
        ("receipt-uncertain-old", 1, 14, 20),
        ("receipt-uncertain-new", 1, 14, 20),
        ("reclaim-no-commit", 1, 10, 16),
        ("reclaim-uncertain-old", 1, 14, 20),
        ("reclaim-uncertain-new", 1, 14, 20),
    ],
)
def test_interrupted_policy_counts_preparations_and_durable_commits(
    alternating: bool,
    interruption: str,
    stable_preparations: int,
    stable_commits: int,
    alternating_commits: int,
) -> None:
    subject = owner()
    for number, observed in enumerate([A, B, A, B] if alternating else [A] * 4, 1):
        subject.open(opening(number), observed)
        choose(subject)
        if subject.record.preparation.state == "Armed":
            if interruption == "before-seed":
                subject.issue("preparation")
                subject.call_returned("preparation", success=True)
                subject.world.certify_completion(subject.record.key, "preparation")
                subject.account("preparation", "Accounted")
                subject.cancel()
                publish(subject)
            else:
                complete(subject, "preparation")
        outcome = "cancelled"
        if interruption in ("complete-focus", "focus-arm"):
            subject.arm_focus()
            publish(subject)
            if interruption == "complete-focus":
                complete(subject, "focus")
                subject.observe_focus()
                outcome = "focus-observed"
            else:
                subject.cancel()
                subject.account("focus", "NotIssued")
                publish(subject)
        subject.cancel()
        subject.retire(outcome)
        if interruption.startswith("receipt-"):
            committed = interruption.endswith("-new")
            uncertain = "-uncertain-" in interruption
            subject.finish(committed=committed, uncertain=uncertain)
            if uncertain:
                subject.resolve(joined=True, sealed=True)
            if not committed:
                subject.retire(outcome)
                publish(subject)
        else:
            publish(subject)
        subject.reclaim(acknowledged=True)
        if interruption.startswith("reclaim-"):
            committed = interruption.endswith("-new")
            uncertain = "-uncertain-" in interruption
            subject.finish(committed=committed, uncertain=uncertain)
            if uncertain:
                subject.resolve(joined=True, sealed=True)
            if not committed:
                subject.reclaim(acknowledged=True)
                publish(subject)
        else:
            publish(subject)
    expected_preparations = 4 if alternating else stable_preparations
    expected_commits = alternating_commits if alternating else stable_commits
    assert subject.world.writes["preparation"] == expected_preparations, (
        "interrupted preparation count changed"
    )
    assert sum(subject.commits.values()) == expected_commits, "durable commit cost changed"
    assert subject.world.writes["focus"] == (4 if interruption == "complete-focus" else 0)


@pytest.mark.parametrize("alternating", [False, True])
@pytest.mark.parametrize("committed,uncertain", [(False, False), (False, True), (True, True)])
def test_cold_accounting_storage_fence_cost(
    alternating: bool, committed: bool, uncertain: bool
) -> None:
    subject = owner()
    for number in range(1, 5):
        subject.open(opening(number), B if alternating and number % 2 == 0 else A)
        choose(subject)
        subject.issue("preparation")
        subject.call_returned("preparation", success=True)
        subject.world.certify_completion(subject.record.key, "preparation")
        subject.account("preparation", "Accounted")
        subject.finish(committed=committed, uncertain=uncertain)
        if uncertain:
            subject.resolve(joined=True, sealed=True)
        if not committed:
            subject.account("preparation", "Accounted")
            publish(subject)
        assert subject.record.preparation.state == "Accounted"
        assert subject.prepared is None, "recovered accounting seeded reuse"
        assert refused(lambda: subject.inspect_marker(present=False))
        release(subject, "cancelled")
    assert subject.world.writes == {"preparation": 4, "focus": 0}
    assert subject.commits == {
        "arm-preparation": 4,
        "account-preparation": 4,
        "retire": 4,
        "reclaim": 4,
        **({"seal": 4} if uncertain else {}),
    }


@pytest.mark.parametrize("present", [False, True])
@pytest.mark.parametrize("success", [False, True])
def test_cold_marker_requires_successful_known_accounting(present: bool, success: bool) -> None:
    subject = owner()
    subject.open(opening(), A)
    choose(subject)
    subject.issue("preparation")
    subject.call_returned("preparation", success=success)
    assert refused(lambda: subject.inspect_marker(present=present)), (
        "marker consumed before preparation accounting"
    )
    subject.world.certify_completion(subject.record.key, "preparation")
    subject.account("preparation", "Accounted")
    assert refused(lambda: subject.inspect_marker(present=present))
    publish(subject)
    if success:
        assert subject.inspect_marker(present=present) == present
    else:
        assert refused(lambda: subject.inspect_marker(present=present)), (
            "marker consumed after preparation error"
        )
    release(subject, "refusal" if success else "native-error")
    assert subject.world.writes == {"preparation": 1, "focus": 0}


def test_persistent_marker_absence_alternates_cold_and_hit_refusal() -> None:
    subject = owner()
    for number in range(1, 5):
        subject.open(opening(number), A)
        choose(subject)
        if not subject.cache_hit:
            complete(subject, "preparation")
        assert subject.cache_hit == (number % 2 == 0)
        assert not subject.inspect_marker(present=False)
        release(subject)
    assert subject.world.writes == {"preparation": 2, "focus": 0}
    assert subject.commits == {
        "arm-preparation": 2,
        "account-preparation": 2,
        "retire": 4,
        "reclaim": 4,
    }
