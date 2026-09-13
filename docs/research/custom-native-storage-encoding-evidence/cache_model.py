"""Bounded deterministic ownership model over the actual fixed-image codec.

Misses: no AppKit, AX, SQLite crash injection, native certificate construction,
receiver, queue, lease or boot recovery. open supplies an already admitted,
bound, attached, offered Full Active; the existing admission model owns getting
there. One current invocation and the codec's sixteen slots bound stored state.
NativeWorld is an independent environment: call return does not settle its debt.
Truthful completion certificates, exclusion, join and resolved seal success are
inputs, not results proved here. Original/current-seal resolution stays in the
existing storage experiment; this model checks its old/new-image consumer.
Every publication round-trips the codec. Tests supply finite explicit traces,
not exhaustive state-space exploration or real native write measurements.
Route/permit checks are supplied preconditions; inspect_marker consumes the final
marker verdict after bounded observation, not individual polls or correspondence.
Cold marker consumption requires successful known Accounted publication while
live; accounting latency consumes the unmodeled real-time budget. Error
preparation retires without marker inspection. Seeding stays at uninterrupted
known publication, including after recovered storage accounting: a conservative
policy cost, not a native safety theorem. Positive focus observation here
precedes cancellation; pending confirmation and late native-result classification
remain explicit k62/k57 prerequisites in the transaction spec and are unmodeled. Commit
counts exclude the fixture's opening publication and include retirement,
reclamation and supplied successful seals, even if their notification is uncertain.
"""

from __future__ import annotations

from dataclasses import dataclass, field, replace

from format_model import (
    ApplicationBinding,
    ApplicationCaptures,
    ApplicationObservation,
    Effect,
    InvalidFormat,
    Record,
    Snapshot,
    decode_image,
    encode_image,
    require,
)

Key = tuple[str, bytes, bytes]


@dataclass
class NativeWorld:
    pending: set[tuple[Key, str]] = field(default_factory=set[tuple[Key, str]])
    evidence: dict[tuple[Key, str], str] = field(default_factory=dict[tuple[Key, str], str])
    writes: dict[str, int] = field(default_factory=lambda: {"preparation": 0, "focus": 0})
    prepared_targets: set[str] = field(default_factory=set[str])

    def lose_preparation(self, instance: str) -> None:
        # Independent environment event; it changes no host capture or cache.
        self.prepared_targets.discard(instance)

    def issue(self, key: Key, kind: str) -> None:
        require(
            (key, kind) not in self.pending and (key, kind) not in self.evidence,
            "native issue repeated",
        )
        self.pending.add((key, kind))
        self.writes[kind] += 1

    def certify_completion(self, key: Key, kind: str) -> None:
        require((key, kind) in self.pending, "no issued work to certify")
        self.pending.remove((key, kind))
        self.evidence[key, kind] = "Accounted"

    def certify_never_issued(self, key: Key, kind: str) -> None:
        require(
            (key, kind) not in self.pending and (key, kind) not in self.evidence,
            "not-issued contradicts environment",
        )
        self.evidence[key, kind] = "NotIssued"


@dataclass
class Pending:
    before: Snapshot
    after: Snapshot
    operation: str
    attempted: bool = False


@dataclass
class CacheOwner:
    executor: bytes
    world: NativeWorld
    snapshot: Snapshot = field(default_factory=lambda: Snapshot(b"e" * 16, b"b" * 16, 0))
    captures: ApplicationCaptures = field(init=False)
    position: int | None = None
    binding: ApplicationBinding | None = None
    prepared: ApplicationBinding | None = None
    pending: Pending | None = None
    cancelled: bool = False
    excluded: bool = False
    returned: dict[str, bool] = field(default_factory=dict[str, bool])
    issued: set[str] = field(default_factory=set[str])
    focus_observed: bool = False
    preparation_chosen: bool = False
    cache_hit: bool = False
    commits: dict[str, int] = field(default_factory=dict[str, int])

    def __post_init__(self) -> None:
        self.captures = ApplicationCaptures(self.executor)
        self.snapshot.validate()

    @property
    def record(self) -> Record:
        require(self.position is not None, "no invocation")
        assert self.position is not None
        value = self.snapshot.slots[self.position]
        require(value is not None, "empty invocation")
        assert value is not None
        return value

    def _idle(self) -> None:
        require(not self.excluded, "excluded owner")
        require(self.pending is None, "storage pending")

    def _live(self) -> None:
        self._idle()
        require(not self.cancelled, "cancelled invocation")
        require(
            self.record.executor == self.executor and self.binding is not None,
            "successor has no native authority",
        )
        require(self.record.phase in ("Full", "Armed"), "terminal invocation")
        require(
            self.captures.last is not None and self.binding == self.captures.binding,
            "capture invalidated",
        )

    def _image(self, record: Record | None) -> Snapshot:
        assert self.position is not None
        slots = list(self.snapshot.slots)
        slots[self.position] = record
        result = replace(
            self.snapshot,
            revision=self.snapshot.revision + 1,
            slots=decode_image(encode_image(tuple(slots))),
        )
        result.validate()
        return result

    def _stage(self, record: Record | None, operation: str) -> None:
        self._idle()
        self.pending = Pending(self.snapshot, self._image(record), operation)

    def open(self, record: Record, observed: ApplicationObservation | None) -> None:
        self._idle()
        require(self.position is None and not self.world.pending, "prior owner remains")
        require(
            not any(
                r is not None and r.phase in ("Partial", "Full", "Armed")
                for r in self.snapshot.slots
            ),
            "prior live admission",
        )
        require(
            record.executor == self.executor
            and record.phase == "Full"
            and record.role == "Active"
            and record.preparation == Effect()
            and record.focus == Effect(),
            "post-offer fixture",
        )
        require(None in self.snapshot.slots, "capacity")
        try:
            binding = self.captures.capture(observed)
        except InvalidFormat:
            self.prepared = None
            raise
        if self.prepared != binding:
            self.prepared = None
        self.position = self.snapshot.slots.index(None)
        self.snapshot = self._image(record)
        self.binding = binding
        self.cancelled = False
        self.returned.clear()
        self.issued.clear()
        self.focus_observed = False
        self.preparation_chosen = False
        self.cache_hit = False

    def cancel(self) -> None:
        self.cancelled = True

    def dispose(self) -> None:
        self.cancel()
        self.prepared = None
        self.captures.invalidate()

    def observe_application(self, observed: ApplicationObservation | None) -> None:
        try:
            binding = self.captures.capture(observed)
        except InvalidFormat:
            self.prepared = None
            self.cancel()
            return
        if binding != self.binding:
            self.prepared = None
            self.cancel()

    def inspect_marker(self, *, present: bool) -> bool:
        """Consume a terminal marker verdict, with the observation budget abstracted."""
        self._live()
        require(self.preparation_chosen and self.prepared == self.binding, "preparation not ready")
        if not present:
            if self.cache_hit:
                self.prepared = None
            self.cancel()
        return present

    def prepare(self) -> None:
        self._live()
        record = self.record
        require(
            not self.preparation_chosen
            and record.phase == "Full"
            and record.preparation.state == "Absent"
            and record.focus.state == "Absent",
            "preparation already chosen",
        )
        hit = self.prepared == self.binding
        self.preparation_chosen = True
        self.cache_hit = hit
        if hit:
            return
        self._stage(
            replace(
                record,
                phase="Armed",
                preparation=Effect("Armed", self.binding),
            ),
            "arm-preparation",
        )

    def arm_focus(self) -> None:
        self._live()
        record = self.record
        require(
            record.phase == "Full"
            and record.focus.state == "Absent"
            and self.preparation_chosen
            and (
                record.preparation.state == "Accounted"
                or (self.cache_hit and record.preparation.state == "Absent")
            )
            and self.prepared == self.binding,
            "preparation not successful and live",
        )
        self._stage(
            replace(
                record,
                phase="Armed",
                preparation=Effect("Cached", self.binding)
                if self.cache_hit
                else record.preparation,
                focus=Effect("Armed", self.binding),
            ),
            "arm-focus",
        )

    def issue(self, kind: str) -> None:
        self._live()
        require(kind in ("preparation", "focus"), "native kind")
        effect = self.record.preparation if kind == "preparation" else self.record.focus
        require(effect.state == "Armed" and kind not in self.issued, "write not armed")
        self.world.issue(self.record.key, kind)
        self.issued.add(kind)

    def call_returned(self, kind: str, *, success: bool) -> None:
        require(not self.excluded and kind in self.issued, "foreign call return")
        self.returned[kind] = success

    def account(self, kind: str, disposition: str) -> None:
        self._idle()
        record = self.record
        require(kind in ("preparation", "focus"), "native kind")
        effect = record.preparation if kind == "preparation" else record.focus
        require(
            effect.state == "Armed" and disposition in ("Accounted", "NotIssued"),
            "no armed disposition",
        )
        if (
            disposition == "NotIssued"
            and record.executor == self.executor
            and self.cancelled
            and kind not in self.issued
        ):
            # This owner disabled initiation and still knows issue never ran.
            if self.world.evidence.get((record.key, kind)) is None:
                self.world.certify_never_issued(record.key, kind)
        require(
            self.world.evidence.get((record.key, kind)) == disposition, "native certificate missing"
        )
        value = Effect(disposition, effect.application)
        updated = (
            replace(record, preparation=value)
            if kind == "preparation"
            else replace(record, focus=value)
        )
        self._stage(replace(updated, phase="Full"), "account-" + kind)

    def finish(self, *, committed: bool, uncertain: bool = False) -> None:
        require(not self.excluded and self.pending is not None, "no owned write")
        pending = self.pending
        assert pending is not None
        require(not pending.attempted, "original operation replay")
        pending.attempted = True
        self.snapshot = pending.after if committed else pending.before
        if committed:
            self.commits[pending.operation] = self.commits.get(pending.operation, 0) + 1
        if uncertain:
            self.cancel()
            return
        self.pending = None
        if not committed:
            self.cancel()
            return
        if pending.operation == "account-preparation":
            if (
                not self.cancelled
                and self.record.executor == self.executor
                and self.record.preparation.state == "Accounted"
                and self.returned.get("preparation") is True
                and self.binding is not None
                and self.binding == self.captures.binding
            ):
                self.prepared = self.binding
        if pending.operation == "reclaim":
            self.position = None
            self.binding = None

    def resolve(self, *, joined: bool, sealed: bool) -> None:
        require(not self.excluded and self.pending is not None, "no uncertain write")
        pending = self.pending
        assert pending is not None
        require(pending.attempted and self.cancelled, "not uncertain")
        require(joined, "predecessor not joined")
        require(sealed, "resolution seal not committed")
        require(self.snapshot in (pending.before, pending.after), "unexpected resolution image")
        resolved = replace(self.snapshot, revision=self.snapshot.revision + 1)
        resolved.validate()
        self.snapshot = resolved
        self.commits["seal"] = self.commits.get("seal", 0) + 1
        self.pending = None
        # No cache publication or native continuation is an outcome of resolution.
        if self.position is not None and self.snapshot.slots[self.position] is None:
            self.position = None
            self.binding = None

    def observe_focus(self) -> None:
        self._live()
        require(self.record.focus.state == "Accounted", "focus not accounted")
        self.focus_observed = True  # Independent positive observation supplied by the environment.

    def retire(self, outcome: str) -> None:
        self._idle()
        record = self.record
        require(record.phase == "Full", "retirement still armed or already terminal")
        require(
            not any(key == record.key for key, _ in self.world.pending),
            "native effect still pending",
        )
        if record.executor != self.executor:
            require(outcome == "executor-lost", "successor outcome")
        if outcome == "focus-observed":
            require(self.focus_observed, "positive focus observation missing")
        if self.focus_observed:
            require(outcome == "focus-observed", "observed focus outcome changed")
        if self.cache_hit and record.preparation.state == "Absent":
            record = replace(record, preparation=Effect("Cached", self.binding))
        writes = any(
            e.state not in ("Absent", "Cached") for e in (record.preparation, record.focus)
        )
        self.cancel()
        self._stage(
            replace(
                record,
                phase="Receipt",
                outcome=outcome,
                retirement="NativeQuiescent" if writes else "NoNativeWork",
            ),
            "retire",
        )

    def reclaim(self, *, acknowledged: bool) -> None:
        self._idle()
        require(self.record.phase == "Receipt" and acknowledged, "receipt still owed")
        self._stage(None, "reclaim")

    def successor(
        self, executor: bytes, *, excluded: bool, joined: bool, same_boot: bool
    ) -> CacheOwner:
        require(
            excluded and joined and same_boot and executor != self.executor,
            "successor recovery premises missing",
        )
        self.dispose()
        self.excluded = True
        successor = CacheOwner(executor, self.world, self.snapshot)
        successor.position = self.position
        successor.cancelled = True
        return successor
