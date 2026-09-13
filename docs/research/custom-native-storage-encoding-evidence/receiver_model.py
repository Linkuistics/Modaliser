"""Bounded companion receipt model over the actual typed codec domain.

The transaction receiver/retention tables own policy. This is an executable
design instrument, not a companion adapter. Begin receives an already assigned,
stream-bound ticket/tuple and a truthful serialized retains snapshot on legal
host traces; tests label out-of-order robustness snapshots separately. Closing
unattached streams is joined before eviction or supersession. Live assigned
tuples trust truthful host outcomes rather than validating native success;
only retired unattached descriptors restrict first outcomes. These inputs, actual promises,
transport authentication/backpressure, native certificates and host storage
ordering are not established here. A command settlement is an environment event.
"""

from __future__ import annotations

from dataclasses import dataclass, replace
from typing import Literal

from format_model import Receipt, ReceiptTuple, peer_bytes


@dataclass(frozen=True)
class Descriptor:
    tuple: ReceiptTuple
    attached: bool = False
    retired: bool = False
    cancelled: bool = False
    navigated: bool = False
    receipt: Receipt | None = None


@dataclass(frozen=True)
class Reply:
    status: Literal["receipt-accepted", "fully-retired", "refused"]
    tuple: ReceiptTuple
    reason: str = ""


class Companion:
    def __init__(self, peer: str) -> None:
        peer_bytes(peer)
        self.peer = peer
        self.cells: tuple[Descriptor | None, Descriptor | None] = (None, None)
        self.history: Receipt | None = None
        self.last_begin = 0
        # Independent promise ownership: receipt acceptance cannot finish it.
        self.pending_command: ReceiptTuple | None = None

    def _index(self, key: ReceiptTuple) -> int | None:
        return next(
            (i for i, cell in enumerate(self.cells) if cell is not None and cell.tuple == key),
            None,
        )

    def _put(self, index: int, descriptor: Descriptor | None) -> None:
        self.cells = (
            descriptor if index == 0 else self.cells[0],
            descriptor if index == 1 else self.cells[1],
        )

    def begin(self, key: ReceiptTuple, retains: tuple[ReceiptTuple, ...] = ()) -> bool:
        """Atomic retention/acceptance abstraction; a refusal changes no owner."""
        key.validate()
        for retained in retains:
            retained.validate()
        if key.peer != self.peer or key.ticket <= self.last_begin:
            return False
        known = {cell.tuple for cell in self.cells if cell is not None}
        if self.history is not None:
            known.add(self.history.tuple)
        retained = set(retains)
        if (
            len(retains) > 2
            or len(retained) != len(retains)
            or any(item.peer != self.peer for item in retains)
            or not retained.issubset(known)
            or key in retained
            or any(item.activation == key.activation for item in known)
        ):
            return False
        # Stage all eviction, including history, until capacity is established.
        staged = tuple(
            replace(cell, cancelled=True, retired=cell.retired or not cell.attached)
            if cell is not None
            and (cell.attached or cell.tuple == self.pending_command or cell.tuple in retained)
            else None
            for cell in self.cells
        )
        if None not in staged:
            return False
        self.cells = (staged[0], staged[1])
        if self.history is not None and self.history.tuple not in retained:
            self.history = None
        self._put(staged.index(None), Descriptor(key))
        self.last_begin = key.ticket
        return True

    def attach(self, key: ReceiptTuple) -> bool:
        index = self._index(key)
        if index is None:
            return False
        cell = self.cells[index]
        assert cell is not None
        if cell.attached or cell.retired or cell.cancelled or cell.receipt is not None:
            return False
        self._put(index, replace(cell, attached=True))
        return True

    def start_command(self, key: ReceiptTuple) -> bool:
        index = self._index(key)
        if index is None or self.pending_command is not None:
            return False
        cell = self.cells[index]
        assert cell is not None
        if not cell.attached or cell.cancelled or cell.receipt is not None or cell.navigated:
            return False
        self._put(index, replace(cell, navigated=True))
        self.pending_command = key
        return True

    def retire_unattached(self, key: ReceiptTuple) -> bool:
        """EOF/cancel after the stream close is joined; no pending work is ended."""
        index = self._index(key)
        if index is None:
            return False
        cell = self.cells[index]
        assert cell is not None
        if cell.attached or cell.receipt is not None:
            return False
        self._put(index, replace(cell, retired=True, cancelled=True))
        return True

    def _remember(self, receipt: Receipt) -> None:
        if self.history is None or receipt.tuple.ticket > self.history.tuple.ticket:
            self.history = receipt

    def _finish(self, index: int, receipt: Receipt) -> None:
        self._remember(receipt)
        self._put(index, None)

    def command_settled(self, key: ReceiptTuple) -> bool:
        """Only an exact original promise's environment event may discharge it."""
        if self.pending_command != key:
            return False
        index = self._index(key)
        assert index is not None
        cell = self.cells[index]
        assert cell is not None
        self.pending_command = None
        if cell.receipt is not None:
            self._finish(index, cell.receipt)
        return True

    def receive(self, receipt: Receipt, *, dialog: ReceiptTuple | None = None) -> Reply:
        """None selects recovery; a dialog supplies its independently bound tuple."""
        receipt.validate()
        key = receipt.tuple
        if key.peer != self.peer:
            return Reply("refused", key, "foreign peer")
        if dialog is not None and dialog != key:
            return Reply("refused", key, "foreign dialog tuple")
        index = self._index(key)
        retained = self.history if self.history is not None and self.history.tuple == key else None
        if index is None:
            if retained is None:
                return Reply("refused", key, "descriptor absent")
            if receipt != retained:
                return Reply("refused", key, "conflicting immutable receipt")
            return Reply("fully-retired", key)
        cell = self.cells[index]
        assert cell is not None
        if dialog is not None and cell.retired:
            return Reply("refused", key, "closed dialog")
        if cell.receipt is not None:
            if receipt != cell.receipt:
                return Reply("refused", key, "conflicting immutable receipt")
        elif cell.retired and receipt.outcome not in (
            "executor-lost",
            "cancelled",
            "expiry",
            "refusal",
        ):
            return Reply("refused", key, "unattached outcome")
        self._put(index, replace(cell, receipt=receipt, cancelled=True))
        if self.pending_command == key:
            return Reply("receipt-accepted", key)
        self._finish(index, receipt)
        return Reply("fully-retired", key)
