"""Receiver trace controls; no host Record supplies companion state."""

from dataclasses import replace
from itertools import permutations

import pytest

from format_model import OUTCOMES, InvalidFormat, Receipt, ReceiptTuple, read_receipt, receipt_bytes
from receiver_model import Companion, Descriptor


def key(ticket: int = 1) -> ReceiptTuple:
    return ReceiptTuple(
        "/p.sock", b"e" * 16, bytes([ticket]) * 16, bytes([ticket + 1]) * 16, ticket
    )


def state(
    peer: Companion,
) -> tuple[tuple[Descriptor | None, Descriptor | None], Receipt | None, ReceiptTuple | None, int]:
    return peer.cells, peer.history, peer.pending_command, peer.last_begin


def remember(peer: Companion, value: Receipt, retains: tuple[ReceiptTuple, ...] = ()) -> None:
    assert peer.begin(value.tuple, retains)
    assert peer.receive(value).status == "fully-retired"


def check_owners(peer: Companion) -> None:
    cells = [cell for cell in peer.cells if cell is not None]
    assert len(peer.cells) == 2 and len(cells) <= 2
    assert len({cell.tuple for cell in cells}) == len(cells)
    if peer.pending_command is not None:
        assert any(cell.tuple == peer.pending_command and cell.attached for cell in cells)
    assert all(cell.receipt is None or cell.cancelled for cell in cells)
    assert all(peer.history is None or peer.history.tuple != cell.tuple for cell in cells)


def test_new_begin_supersedes_retained_unattached_descriptor() -> None:
    peer = Companion("/p.sock")
    old, newer = key(), key(2)
    assert peer.begin(old) and peer.begin(newer, (old,))
    before = state(peer)
    assert not peer.attach(old), "superseded descriptor attached"
    assert state(peer) == before
    assert peer.cells[0] == Descriptor(old, retired=True, cancelled=True)
    assert peer.attach(newer)


def test_new_begin_cancels_old_attached_initiation() -> None:
    peer = Companion("/p.sock")
    old, newer = key(), key(2)
    assert peer.begin(old) and peer.attach(old)
    assert peer.begin(newer, (old,))
    before = state(peer)
    assert not peer.start_command(old), "superseded descriptor started command"
    assert state(peer) == before


def test_attachment_can_precede_old_command_drain() -> None:
    peer = Companion("/p.sock")
    old, newer = key(), key(2)
    assert peer.begin(old) and peer.attach(old) and peer.start_command(old)
    assert peer.receive(Receipt(old, "executor-lost")).status == "receipt-accepted"
    assert peer.begin(newer)
    assert peer.attach(newer), "old drain blocked attachment"
    assert not peer.start_command(newer)
    assert peer.pending_command == old
    assert peer.command_settled(old)
    assert peer.start_command(newer)


def test_command_initiation_is_one_shot() -> None:
    peer = Companion("/p.sock")
    target = key()
    assert peer.begin(target) and peer.attach(target) and peer.start_command(target)
    assert peer.command_settled(target)
    before = state(peer)
    assert not peer.start_command(target), "settled command started again"
    assert state(peer) == before


def test_receipt_acceptance_does_not_settle_pending_command() -> None:
    key = ReceiptTuple("/p.sock", b"e" * 16, b"r" * 16, b"a" * 16, 1)
    peer = Companion(key.peer)
    assert peer.begin(key)
    assert peer.attach(key)
    assert peer.start_command(key)
    reply = peer.receive(Receipt(key, "executor-lost"))
    assert reply.status == "receipt-accepted", "receipt settled a pending command"
    assert peer.pending_command == key
    assert peer.history is None


@pytest.mark.parametrize("outcome", OUTCOMES[1:])
def test_value_domain_does_not_decide_first_unattached_admission(outcome: str) -> None:
    peer = Companion("/p.sock")
    target = key()
    assert peer.begin(target)
    assert peer.retire_unattached(target)
    receipt = read_receipt(receipt_bytes(Receipt(target, outcome)))
    before = state(peer)
    reply = peer.receive(receipt)
    if outcome in ("focus-observed", "native-error"):
        assert reply.status == "refused", "invalid first unattached outcome accepted"
        assert reply.reason == "unattached outcome"
        assert state(peer) == before
    else:
        assert reply.status == "fully-retired"
        assert peer.cells == (None, None) and peer.history == receipt
        assert peer.receive(receipt) == reply
    assert reply.tuple == target


@pytest.mark.parametrize("outcome", OUTCOMES[1:])
@pytest.mark.parametrize("via_dialog", [False, True])
def test_assigned_tuple_receives_terminal_value_before_offer(
    outcome: str, via_dialog: bool
) -> None:
    peer = Companion("/p.sock")
    target = key()
    assert peer.begin(target)
    value = Receipt(target, outcome)
    reply = peer.receive(value, dialog=target if via_dialog else None)
    assert reply.status == "fully-retired"
    assert peer.history == value
    # The host's truthful outcome/native prerequisites are supplied, not inferred here.


@pytest.mark.parametrize("outcome", OUTCOMES[1:])
def test_retained_history_accepts_each_identical_typed_outcome(outcome: str) -> None:
    peer = Companion("/p.sock")
    value = Receipt(key(), outcome)
    remember(peer, value)
    before = state(peer)
    assert peer.receive(read_receipt(receipt_bytes(value))).status == "fully-retired"
    assert state(peer) == before


@pytest.mark.parametrize("field", ["peer", "executor", "request", "activation", "ticket"])
@pytest.mark.parametrize("in_history", [False, True])
def test_every_original_tuple_field_is_required(field: str, in_history: bool) -> None:
    target = key()
    variants = {
        "peer": replace(target, peer="/foreign.sock"),
        "executor": replace(target, executor=b"x" * 16),
        "request": replace(target, request=b"x" * 16),
        "activation": replace(target, activation=b"x" * 16),
        "ticket": replace(target, ticket=99),
    }
    peer = Companion(target.peer)
    assert peer.begin(target)
    assert peer.retire_unattached(target)
    if in_history:
        assert peer.receive(Receipt(target, "executor-lost")).status == "fully-retired"
    before = state(peer)
    received = read_receipt(receipt_bytes(Receipt(variants[field], "executor-lost")))
    assert peer.receive(received).status == "refused", "incomplete tuple comparison accepted"
    assert state(peer) == before


def test_absent_descriptor_cannot_create_history() -> None:
    peer = Companion("/p.sock")
    value = read_receipt(receipt_bytes(Receipt(key(), "executor-lost")))
    assert peer.receive(value).status == "refused", "absent descriptor accepted"
    assert state(peer) == ((None, None), None, None, 0)


def test_evicted_receipt_cannot_change_successor() -> None:
    peer = Companion("/p.sock")
    old, successor = key(), key(2)
    assert peer.begin(old)
    assert peer.retire_unattached(old)
    assert peer.begin(successor)
    assert peer.attach(successor) and peer.start_command(successor)
    before = state(peer)
    assert peer.receive(Receipt(old, "executor-lost")).status == "refused"
    assert state(peer) == before, "unknown receipt changed successor"
    assert not peer.command_settled(old)
    assert state(peer) == before


def test_replacement_peer_has_no_old_receiver_authority() -> None:
    old = key()
    replacement = replace(key(2), peer="/replacement.sock")
    peer = Companion(replacement.peer)
    assert peer.begin(replacement) and peer.attach(replacement) and peer.start_command(replacement)
    before = state(peer)
    assert peer.receive(Receipt(old, "executor-lost")).status == "refused"
    assert state(peer) == before
    # Readdressing loses the complete original tuple and still finds no descriptor.
    assert peer.receive(Receipt(replace(old, peer=peer.peer), "executor-lost")).status == "refused"
    assert state(peer) == before


def test_old_dialog_cannot_deliver_a_successor_receipt() -> None:
    peer = Companion("/p.sock")
    old, successor = key(), key(2)
    assert peer.begin(old)
    assert peer.retire_unattached(old)
    assert peer.begin(successor, (old,))
    before = state(peer)
    reply = peer.receive(Receipt(successor, "executor-lost"), dialog=old)
    assert reply.status == "refused", "foreign dialog tuple accepted"
    assert state(peer) == before
    assert peer.receive(Receipt(old, "executor-lost"), dialog=old).reason == "closed dialog"
    assert peer.receive(Receipt(old, "executor-lost")).status == "fully-retired"


def test_draining_receipt_is_immutable_and_duplicate_is_idempotent() -> None:
    peer = Companion("/p.sock")
    target = key()
    assert peer.begin(target) and peer.attach(target) and peer.start_command(target)
    value = Receipt(target, "executor-lost")
    assert peer.receive(value).status == "receipt-accepted"
    before = state(peer)
    assert peer.receive(read_receipt(receipt_bytes(value))).status == "receipt-accepted"
    assert state(peer) == before
    reply = peer.receive(replace(value, outcome="cancelled"))
    assert reply.status == "refused", "draining immutable outcome replaced"
    assert reply.reason == "conflicting immutable receipt"
    assert state(peer) == before
    assert not peer.start_command(target)


def test_late_old_drain_keeps_newer_receipt_history() -> None:
    peer = Companion("/p.sock")
    old, newer = key(), key(2)
    assert peer.begin(old) and peer.attach(old) and peer.start_command(old)
    original = Receipt(old, "executor-lost")
    assert peer.receive(original).status == "receipt-accepted"
    latest = Receipt(newer, "cancelled")
    remember(peer, latest, (old,))
    assert peer.command_settled(old)
    assert peer.history == latest, "late old completion replaced newer history"
    assert peer.cells == (None, None)
    assert peer.receive(latest).status == "fully-retired"
    assert peer.receive(original).status == "refused"


def test_late_first_receipt_keeps_newer_receipt_history() -> None:
    peer = Companion("/p.sock")
    old = key()
    assert peer.begin(old) and peer.retire_unattached(old)
    latest = Receipt(key(2), "cancelled")
    remember(peer, latest, (old,))
    assert peer.receive(Receipt(old, "executor-lost")).status == "fully-retired"
    assert peer.history == latest, "late first receipt replaced newer history"
    assert peer.cells == (None, None)


def test_retained_descriptors_exhaust_capacity_without_evicting_history() -> None:
    # Robustness input: a legal host retires/reclaims its replaced Waiter before
    # another begin, so it cannot supply this two-retired-tuples snapshot.
    peer = Companion("/p.sock")
    history, first, second, incoming = key(), key(2), key(3), key(4)
    remember(peer, Receipt(history, "cancelled"))
    assert peer.begin(first, (history,)) and peer.retire_unattached(first)
    assert peer.begin(second, (history, first)) and peer.retire_unattached(second)
    before = state(peer)
    assert before == state(retained_capacity_fixture()), "fixed capacity witness diverged"
    assert not peer.begin(incoming, (first, second)), "retained descriptor evicted for capacity"
    assert state(peer) == before, "capacity refusal evicted history"
    # A later truthful snapshot may omit a durably reclaimed tuple.
    assert peer.begin(incoming, (second,))
    assert peer.history is None
    assert {cell.tuple for cell in peer.cells if cell is not None} == {second, incoming}


def retained_capacity_fixture() -> Companion:
    # Checked against the robustness trace above; fixed for mutation isolation.
    peer = Companion("/p.sock")
    first, second = key(2), key(3)
    peer.cells = (
        Descriptor(first, retired=True, cancelled=True),
        Descriptor(second, retired=True, cancelled=True),
    )
    peer.history = Receipt(key(), "cancelled")
    peer.last_begin = 3
    return peer


def test_retained_capacity_guard_from_fixed_receiver_state() -> None:
    peer = retained_capacity_fixture()
    first, second = key(2), key(3)
    check_owners(peer)
    before = state(peer)
    assert not peer.begin(key(4), (first, second)), "retained cells dropped for new capacity"
    assert state(peer) == before


def test_unnamed_drain_and_named_active_refuse_begin() -> None:
    peer = Companion("/p.sock")
    old, active, incoming = key(), key(2), key(3)
    assert peer.begin(old) and peer.attach(old) and peer.start_command(old)
    assert peer.receive(Receipt(old, "executor-lost")).status == "receipt-accepted"
    # Host ACK/deletion and joined stream close are supplied inputs. The old
    # command still owns its descriptor although its host record is gone.
    assert peer.begin(active) and peer.attach(active)
    before = state(peer)
    assert not peer.begin(incoming, (active,)), "unnamed drain evicted for capacity"
    assert state(peer) == before
    assert peer.command_settled(old)
    assert peer.begin(incoming, (active,))


def test_omitting_begin_cannot_evict_attached_command_owner() -> None:
    peer = Companion("/p.sock")
    old, successor, newest = key(), key(2), key(3)
    assert peer.begin(old) and peer.attach(old) and peer.start_command(old)
    assert peer.begin(successor)
    assert peer.begin(newest)
    assert peer.pending_command == old
    assert {cell.tuple for cell in peer.cells if cell is not None} == {old, newest}
    assert peer.attach(newest)
    assert not peer.start_command(newest)


@pytest.mark.parametrize("variant", ["unknown", "foreign", "duplicate", "oversize", "self"])
def test_invalid_retention_is_refused_before_any_eviction(variant: str) -> None:
    peer = Companion("/p.sock")
    old, incoming = key(), key(2)
    remember(peer, Receipt(old, "cancelled"))
    snapshots = {
        "unknown": (key(3),),
        "foreign": (replace(old, peer="/foreign.sock"),),
        "duplicate": (old, old),
        "oversize": (old, key(3), key(4)),
        "self": (incoming,),
    }
    before = state(peer)
    assert not peer.begin(incoming, snapshots[variant])
    assert state(peer) == before


def test_stale_begin_cannot_apply_retention() -> None:
    peer = Companion("/p.sock")
    remember(peer, Receipt(key(2), "cancelled"))
    before = state(peer)
    assert not peer.begin(key()), "stale begin changed retention"
    assert state(peer) == before


@pytest.mark.parametrize("events", list(permutations(("receipt", "command", "begin"))))
def test_receipt_command_and_waiter_arrival_orders(events: tuple[str, ...]) -> None:
    peer = Companion("/p.sock")
    old, waiter = key(), key(2)
    assert peer.begin(old) and peer.attach(old) and peer.start_command(old)
    for event in events:
        if event == "receipt":
            assert peer.receive(Receipt(old, "executor-lost")).status in (
                "receipt-accepted",
                "fully-retired",
            )
        elif event == "command":
            assert peer.command_settled(old)
        else:
            assert peer.begin(waiter, (old,))
        check_owners(peer)
    assert peer.history == Receipt(old, "executor-lost")
    assert peer.pending_command is None
    assert peer.attach(waiter) and peer.start_command(waiter)
    successor = state(peer)
    assert peer.receive(Receipt(old, "executor-lost")).status == "fully-retired"
    assert state(peer) == successor


def test_ticket_exhaustion_and_invalid_typed_values_refuse() -> None:
    peer = Companion("/p.sock")
    highest = replace(key(), ticket=2**53 - 1)
    assert peer.begin(highest)
    before = state(peer)
    with pytest.raises(InvalidFormat, match="receipt ticket"):
        peer.begin(replace(highest, ticket=2**53))
    with pytest.raises(InvalidFormat, match="receipt ticket"):
        receipt_bytes(Receipt(replace(highest, ticket=True), "cancelled"))
    assert state(peer) == before
