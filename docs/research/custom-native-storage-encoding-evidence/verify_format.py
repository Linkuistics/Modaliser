"""Freeze the codec/test subjects; retain named cases and isolating mutations."""

from __future__ import annotations

import ast
import hashlib
import json
import os
import platform
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SUBJECTS = (
    "format_model.py",
    "test_format.py",
    "test_read_validation.py",
    "cache_model.py",
    "test_cache.py",
    "receiver_model.py",
    "test_receiver.py",
    "verify_format.py",
    "pyrightconfig.json",
    "reader_source.json",
)
CONTRACTS = (
    "CONTEXT.md",
    "docs/research/rejected-native-editor-storage.md",
    "docs/research/rejected-native-editor-transaction.md",
    "docs/specs/vscode-window-parts.md",
    "docs/specs/models/README.md",
    "docs/research/custom-native-storage-encoding.md",
)
CASE_NOTES = {
    "test_omitting_begin_cannot_evict_attached_command_owner": (
        "Original case identity retained; attachment may precede old command drain, "
        "while command initiation still waits for that drain."
    ),
    "test_retained_descriptors_exhaust_capacity_without_evicting_history": (
        "Robustness input outside legal host waiter-replacement ordering; its fixed "
        "pre-state is now asserted. The unnamed-drain/named-active case is reachable."
    ),
    "test_retained_capacity_guard_from_fixed_receiver_state": (
        "Fixed robustness state, now equated to the transition witness; not legal "
        "host admission reachability."
    ),
    "test_first_unattached_receipt_checks_full_tuple": (
        "Original case identity retained; admission now uses two companion descriptor cells "
        "and history, with no host LocalRetired stand-in."
    ),
    "test_retained_receipt_rejects_different_valid_outcome": (
        "Original case identity retained; distinct valid values decode, then Companion "
        "history refuses the conflict with its exact receiver reason."
    ),
    "test_successor_retains_cached_provenance_but_no_live_cache[Absent]": (
        "Legacy ID: before deferred publication the image is Full Absent/Absent; "
        "this checks successor retirement without inventing Cached provenance. "
        "The Armed parameter supplies durable Cached provenance coverage."
    ),
}
CONTROL_NOTES = {
    "ignore-retained-descriptors": (
        "Retains the fixed robustness-state obligation; the matching transition "
        "witness is asserted separately, not a legal host-ordering claim."
    ),
    "capacity-refusal-evicts-history": (
        "Refusal atomicity under a robustness snapshot outside legal host ordering."
    ),
    "ignore-retained-outcome": (
        "Original control identity retained; the immutable comparison now belongs to "
        "receiver_model.py, independently of codec value/domain validation."
    ),
    "uncertainty-keeps-live-cache": (
        "Legacy ID: removing the uncertainty cancellation tests sticky initiation "
        "fencing. Established cache retention is required, not the defect killed."
    ),
}
Mutation = tuple[str, str, str, tuple[tuple[str, str], ...]]
MUTATIONS: tuple[Mutation, ...] = (
    (
        "allow-standalone-cache-publication",
        "test_standalone_full_cached_provenance_refuses",
        "standalone Cached publication accepted",
        (
            (
                'self.phase == "Full"\n                and self.preparation.state == "Cached"',
                'False\n                and self.preparation.state == "Cached"',
            ),
        ),
    ),
    (
        "cached-focus-tag",
        "test_cached_cannot_be_a_focus_disposition",
        "cached focus accepted",
        (('self.focus.state != "Cached"', "True"),),
    ),
    (
        "cached-is-a-write",
        "test_cached_only_receipt_has_no_invocation_write",
        "cached-only no-work receipt refused",
        (
            (
                'writes = any(e.state not in ("Absent", "Cached") for e in effects)',
                "writes = present",
            ),
        ),
    ),
    (
        "reject-cached-focus-path",
        "test_cached_preparation_phase_roundtrips[3-1-0-0]",
        "cached preparation path refused",
        (
            (
                'self.preparation.state in ("Accounted", "Cached"),\n'
                '                "focus before preparation completion",',
                'self.preparation.state == "Accounted",\n'
                '                "focus before preparation completion",',
            ),
        ),
    ),
    (
        "reuse-old-digest-domain",
        "test_digest_domain_has_independent_golden_vector",
        "versioned digest vector changed",
        (('b"MDLSTR04"', 'b"MDLSTR03"'),),
    ),
    (
        "ignore-same-application-binding",
        "test_same_binding_guard_rejects_distinct_ordinals",
        "distinct application ordinal accepted",
        (("self.preparation.application == self.focus.application", "True"),),
    ),
    (
        "ignore-padding",
        "test_padding_is_not_an_extension_channel",
        "unknown padding accepted",
        (("raw[304:] == bytes(208)", "True"),),
    ),
    (
        "unissued-focus-success",
        "test_receipt_cannot_claim_focus_without_completed_focus",
        "unissued focus became success",
        (
            (
                'self.preparation.state in ("Accounted", "Cached")\n'
                '                    and self.focus.state == "Accounted"',
                "True",
            ),
        ),
    ),
    (
        "skip-image-extent",
        "test_extent_checked_before_any_record_decode",
        "record parser reached oversized input",
        (("type(image) is bytes and len(image) == IMAGE_BYTES", "type(image) is bytes"),),
    ),
    (
        "ignore-page-size",
        "test_valid_wrong_page_size_refused_without_modification",
        "valid 1-KiB database accepted",
        (
            ('header[16:18] == b"\\x10\\x00"', "True"),
            ('db.execute("PRAGMA page_size").fetchone() == (4096,)', "True"),
        ),
    ),
    (
        "ignore-schema",
        "test_extra_schema_is_not_ignored",
        "unknown schema accepted",
        (('schema == [("table", "durable", "durable", 2, SCHEMA)]', "True"),),
    ),
    (
        "duplicate-receipt-key",
        "test_duplicate_receipt_field_is_not_last_wins",
        "duplicate receipt key accepted",
        (("len(pairs) == len({key for key, _ in pairs})", "True"),),
    ),
    (
        "reject-valid-multiple-records",
        "test_accepted_cross_record_states[active-waiter]",
        "valid multi-record state refused",
        (
            (
                'if "Active" in live:',
                'require(len(live) <= 1, "mutant multi-record refusal")\n    if "Active" in live:',
            ),
        ),
    ),
    (
        "compare-receipt-bytes",
        "test_receipt_equality_ignores_member_order_and_whitespace",
        "semantic receipt duplicate refused",
        (
            (
                "receipt.validate()\n    return receipt",
                "receipt.validate()\n    require(raw == receipt_bytes(receipt), "
                '"mutant byte equality")\n    return receipt',
            ),
        ),
    ),
    (
        "reject-locally-retired-waiter",
        "test_live_no_attachment_waiter_is_representable",
        "valid locally retired waiter refused",
        (
            (
                'if self.retirement == "SuccessorPartial":',
                'require(self.role != "Waiter", "mutant waiter refusal")\n'
                '            if self.retirement == "SuccessorPartial":',
            ),
        ),
    ),
    (
        "ignore-application-padding",
        "test_application_binding_unused_bytes_refuse[240]",
        "application reserved bytes accepted",
        (("raw[28:] == bytes(16)", "True"),),
    ),
    (
        "ignore-application-owner",
        "test_application_binding_is_owned_by_original_executor",
        "foreign application binding accepted",
        (("effect.application.executor == self.executor", "True"),),
    ),
    (
        "compare-applications-by-pid",
        "test_capture_never_uses_pid_as_application_equality",
        "reused PID inherited application binding",
        (("self.last.instance == observed.instance", "True"),),
    ),
    (
        "reuse-ordinal-on-pid-change",
        "test_capture_pid_change_invalidates_equal_application",
        "changed PID reused application ordinal",
        (("self.last.pid == observed.pid", "True"),),
    ),
    (
        "retain-invalid-live-binding",
        "test_unavailable_capture_invalidates_without_reusing_identity[terminated]",
        "invalid capture retained live binding",
        (("self.invalidate()\n            raise InvalidFormat", "raise InvalidFormat"),),
    ),
    (
        "ignore-application-pid-conflict",
        "test_binding_ordinal_cannot_name_two_pids_in_one_executor",
        "application ordinal named two PIDs",
        (("key not in applications or applications[key] == app.pid", "True"),),
    ),
    (
        "global-application-ordinal",
        "test_application_ordinals_are_namespaced_by_executor",
        "independent application ordinals collided",
        (("key = (app.executor, app.ordinal)", 'key = (b"", app.ordinal)'),),
    ),
    (
        "accept-old-application-format",
        "test_old_store_version_refuses_without_modification",
        "old application format accepted",
        (('db.execute("PRAGMA user_version").fetchone() == (FORMAT_VERSION,)', "True"),),
    ),
    (
        "recycle-application-ordinal",
        "test_explicit_invalidation_does_not_rebind_earlier_effect",
        "invalidated application binding was reused",
        (("self.last = None", "self.next_ordinal = 1\n        self.last = None"),),
    ),
)

CACHE_MUTATIONS: tuple[Mutation, ...] = (
    (
        "omit-resolution-seal-cost",
        "test_interrupted_policy_counts_preparations_and_durable_commits"
        "[receipt-uncertain-new-1-14-20-False]",
        "durable commit cost changed",
        (('self.commits["seal"] = self.commits.get("seal", 0) + 1', "pass"),),
    ),
    (
        "cancel-discards-established-cache",
        "test_established_cache_survives_cancellation",
        "cancellation discarded established reuse",
        (
            (
                "self.cancelled = True\n\n    def dispose",
                "self.cancelled = True\n        self.prepared = None\n\n    def dispose",
            ),
        ),
    ),
    (
        "stale-hit-retains-cache",
        "test_stale_hit_allows_cold_preparation_on_next_explicit_selection",
        "stale marker hit retained preparation reuse",
        (
            (
                "if self.cache_hit:\n                self.prepared = None",
                "if self.cache_hit:\n                pass",
            ),
        ),
    ),
    (
        "storage-erases-observation",
        "test_receipt_storage_preserves_observed_outcome[False-False]",
        "storage discarded observed focus",
        (
            (
                "self.cancelled = True\n\n    def dispose",
                "self.cancelled = True\n        self.focus_observed = False\n\n    def dispose",
            ),
        ),
    ),
    (
        "storage-fabricates-observation",
        "test_storage_cannot_fabricate_unobserved_focus",
        "storage fabricated observed focus",
        (
            (
                "self.cancelled = True\n\n    def dispose",
                "self.cancelled = True\n        self.focus_observed = True\n\n    def dispose",
            ),
        ),
    ),
    (
        "downgrade-observed-outcome",
        "test_storage_cannot_downgrade_observed_focus",
        "storage permitted outcome downgrade",
        (('require(outcome == "focus-observed", "observed focus outcome changed")', "pass"),),
    ),
    (
        "stored-fields-authorize-successor",
        "test_successor_cannot_reconstruct_native_authority_from_stored_fields",
        "successor reconstructed native authority",
        (
            (
                "self.record.executor == self.executor and self.binding is not None",
                "self.binding is not None",
            ),
        ),
    ),
    (
        "stored-binding-is-live-capture",
        "test_stored_binding_cannot_replace_live_capture",
        "stored binding authorized native focus",
        (
            (
                "self.captures.last is not None and self.binding == self.captures.binding",
                "self.binding == self.captures.binding",
            ),
        ),
    ),
    (
        "seed-on-error",
        "test_cache_requires_success_and_durable_accounting[False]",
        "failed preparation seeded cache",
        (('self.returned.get("preparation") is True', "True"),),
    ),
    (
        "seed-before-commit",
        "test_cache_requires_success_and_durable_accounting[True]",
        "uncommitted accounting seeded cache",
        (
            (
                'self._stage(replace(updated, phase="Full"), "account-" + kind)',
                'self._stage(replace(updated, phase="Full"), "account-" + kind)\n'
                '        if kind == "preparation":\n            self.prepared = self.binding',
            ),
        ),
    ),
    (
        "seed-after-cancellation",
        "test_cancelled_completion_does_not_seed_cache",
        "cancelled completion seeded cache",
        (
            (
                "not self.cancelled\n                and self.record.executor == self.executor",
                "self.record.executor == self.executor",
            ),
        ),
    ),
    (
        "reuse-recaptured-cache",
        "test_recapture_does_not_hit_old_preparation",
        "recapture reused stale cache",
        (
            ("if self.prepared != binding:", "if self.prepared is None:"),
            ("hit = self.prepared == self.binding", "hit = self.prepared is not None"),
        ),
    ),
    (
        "skip-pending-write-fence",
        "test_uncertain_cache_trace_preserves_outcome_and_cancellation[False-cache]",
        "retirement overtook uncertain storage",
        (('require(self.pending is None, "storage pending")', "pass"),),
    ),
    (
        "uncertainty-keeps-live-cache",
        "test_uncertain_cache_trace_preserves_outcome_and_cancellation[True-cache]",
        "uncertainty permitted continuation",
        (("if uncertain:\n            self.cancel()", "if uncertain:\n            pass"),),
    ),
    (
        "seal-without-join",
        "test_uncertain_cache_trace_preserves_outcome_and_cancellation[True-cache]",
        "seal replaced writer join",
        (('require(joined, "predecessor not joined")', "pass"),),
    ),
    (
        "resolution-replays-cache",
        "test_uncertain_cache_trace_preserves_outcome_and_cancellation[False-cache]",
        "resolution replayed uncertain transition",
        (
            (
                "resolved = replace(self.snapshot, revision=self.snapshot.revision + 1)",
                "resolved = replace(pending.after, revision=self.snapshot.revision + 1)",
            ),
        ),
    ),
    (
        "stored-label-seeds-successor",
        "test_successor_retains_cached_provenance_but_no_live_cache[Armed]",
        "successor recreated preparation cache",
        (
            (
                "successor.position = self.position",
                "successor.prepared = self.record.preparation.application\n"
                "        successor.position = self.position",
            ),
        ),
    ),
    (
        "issue-from-cached",
        "test_cached_entry_cannot_replace_prior_preparation_or_be_retried",
        "cached tag allowed preparation issue",
        (
            (
                'effect.state == "Armed" and kind not in self.issued',
                'effect.state in ("Armed", "Cached") and kind not in self.issued',
            ),
        ),
    ),
    (
        "account-on-return",
        "test_cache_requires_success_and_durable_accounting[True]",
        "call return fabricated native certificate",
        (("self.world.evidence.get((record.key, kind)) == disposition", "True"),),
    ),
    (
        "accounted-is-focus-observed",
        "test_focus_observation_is_separate_from_accounted_focus",
        "accounting fabricated focus observation",
        (
            (
                'require(self.focus_observed, "positive focus observation missing")',
                'require(True, "positive focus observation missing")',
            ),
        ),
    ),
)


RECEIVER_FORMAT_MUTATIONS: tuple[Mutation, ...] = (
    (
        "ignore-retained-outcome",
        "test_retained_receipt_rejects_different_valid_outcome",
        "conflicting valid outcome accepted",
        (("if receipt != retained:", "if False:"),),
    ),
)
RECEIVER_MUTATIONS: tuple[Mutation, ...] = (
    (
        "begin-does-not-supersede-unattached",
        "test_new_begin_supersedes_retained_unattached_descriptor",
        "superseded descriptor attached",
        (("replace(cell, cancelled=True, retired=cell.retired or not cell.attached)", "cell"),),
    ),
    (
        "begin-does-not-stop-attached",
        "test_new_begin_cancels_old_attached_initiation",
        "superseded descriptor started command",
        (("replace(cell, cancelled=True, retired=cell.retired or not cell.attached)", "cell"),),
    ),
    (
        "drain-blocks-attachment",
        "test_attachment_can_precede_old_command_drain",
        "old drain blocked attachment",
        (
            (
                "if cell.attached or cell.retired",
                "if self.pending_command is not None or cell.attached or cell.retired",
            ),
        ),
    ),
    (
        "command-can-restart",
        "test_command_initiation_is_one_shot",
        "settled command started again",
        (("or cell.navigated", "or False"),),
    ),
    (
        "unnamed-drain-evicted-for-capacity",
        "test_unnamed_drain_and_named_active_refuse_begin",
        "unnamed drain evicted for capacity",
        (("cell.attached or cell.tuple == self.pending_command", "False"),),
    ),
    (
        "late-first-receipt-overwrites-history",
        "test_late_first_receipt_keeps_newer_receipt_history",
        "late first receipt replaced newer history",
        (("self.history is None or receipt.tuple.ticket > self.history.tuple.ticket", "True"),),
    ),
    (
        "accept-first-unattached-success",
        "test_value_domain_does_not_decide_first_unattached_admission[focus-observed]",
        "invalid first unattached outcome accepted",
        (
            (
                "elif cell.retired and receipt.outcome not in (",
                "elif False and receipt.outcome not in (",
            ),
        ),
    ),
    (
        "accept-absent-descriptor",
        "test_absent_descriptor_cannot_create_history",
        "absent descriptor accepted",
        (
            (
                'return Reply("refused", key, "descriptor absent")',
                'return Reply("fully-retired", key)',
            ),
        ),
    ),
    (
        "compare-only-opening-ticket",
        "test_every_original_tuple_field_is_required[False-executor]",
        "incomplete tuple comparison accepted",
        (("cell.tuple == key", "cell.tuple.ticket == key.ticket"),),
    ),
    (
        "unknown-receipt-cancels-successor",
        "test_evicted_receipt_cannot_change_successor",
        "unknown receipt changed successor",
        (
            (
                'return Reply("refused", key, "descriptor absent")',
                "successor = self.cells[0]\n"
                "                if successor is not None:\n"
                "                    self._put(0, replace(successor, cancelled=True))\n"
                '                return Reply("refused", key, "descriptor absent")',
            ),
        ),
    ),
    (
        "receipt-completes-command",
        "test_receipt_acceptance_does_not_settle_pending_command",
        "receipt settled a pending command",
        (
            (
                "if self.pending_command == key:",
                "self.pending_command = None\n        if self.pending_command == key:",
            ),
        ),
    ),
    (
        "ignore-draining-outcome",
        "test_draining_receipt_is_immutable_and_duplicate_is_idempotent",
        "draining immutable outcome replaced",
        (("if receipt != cell.receipt:", "if False:"),),
    ),
    (
        "late-drain-overwrites-history",
        "test_late_old_drain_keeps_newer_receipt_history",
        "late old completion replaced newer history",
        (("self.history is None or receipt.tuple.ticket > self.history.tuple.ticket", "True"),),
    ),
    (
        "ignore-retained-descriptors",
        "test_retained_capacity_guard_from_fixed_receiver_state",
        "retained cells dropped for new capacity",
        (("or cell.tuple in retained", "or False"),),
    ),
    (
        "capacity-refusal-evicts-history",
        "test_retained_descriptors_exhaust_capacity_without_evicting_history",
        "capacity refusal evicted history",
        (
            (
                "if None not in staged:\n            return False",
                "if None not in staged:\n            self.history = None\n            return False",
            ),
        ),
    ),
    (
        "stale-begin-applies-retention",
        "test_stale_begin_cannot_apply_retention",
        "stale begin changed retention",
        (("key.ticket <= self.last_begin", "False"),),
    ),
    (
        "foreign-dialog-tuple",
        "test_old_dialog_cannot_deliver_a_successor_receipt",
        "foreign dialog tuple accepted",
        (("dialog is not None and dialog != key", "False"),),
    ),
)


RECOVERY_READ = '        application_id = db.execute("PRAGMA application_id").fetchone()\n'
RECOVERED_VALIDATION = (
    "        require(\n"
    '            db.execute("PRAGMA page_size").fetchone() == (4096,),\n'
    '            "SQLite page size",\n'
    "        )\n"
    "        _validate_file(stream)\n"
)
READ_MUTATIONS = (
    (
        "reject-partial-before-recovery",
        "test_partial_extent_recovers_with_hot_journal",
        "partial extent was refused before recovery",
        (("_validate_file(stream, recovered=False)", "_validate_file(stream)"),),
    ),
    (
        "omit-recovered-envelope",
        "test_partial_extent_without_journal_refuses_after_read",
        "post-recovery envelope accepted a partial page",
        (("        _validate_file(stream)\n", ""),),
    ),
    (
        "validate-recovered-format-too-early",
        "test_recovered_wrong_page_size_refuses_before_ceiling",
        "recovered page format was not refused before the ceiling",
        ((RECOVERY_READ + RECOVERED_VALIDATION, RECOVERED_VALIDATION + RECOVERY_READ),),
    ),
    (
        "read-without-snapshot",
        "test_shape_and_blob_share_one_read_snapshot",
        "shape and BLOB reads escaped their snapshot",
        (
            ('        db.execute("BEGIN").close()\n', ""),
            ('        db.execute("ROLLBACK").close()\n', ""),
        ),
    ),
    (
        "omit-reader-limits",
        "test_limits_precede_recovery_and_schema",
        "recovery preceded connection limits",
        (
            (
                '        configure(db)\n        db.execute("BEGIN").close()\n',
                '        db.execute("BEGIN").close()\n',
            ),
        ),
    ),
    (
        "close-header-during-read",
        "test_shape_and_blob_share_one_read_snapshot",
        "shape and BLOB reads escaped their snapshot",
        (
            (
                RECOVERED_VALIDATION,
                RECOVERED_VALIDATION + "        stream.close()\n",
            ),
        ),
    ),
    *(
        (
            "bypass-preflight-" + damage,
            "test_preflight_preserves_recoverable_damage[" + damage + "]",
            "recoverable damage bypassed preflight",
            ((guard, "True"),),
        )
        for damage, guard in (
            ("magic", 'header[:16] == b"SQLite format 3\\x00"'),
            ("page-size", 'header[16:18] == b"\\x10\\x00"'),
            ("rollback", 'header[18:20] == b"\\x01\\x01"'),
        )
    ),
)


def inventory(root: Path) -> dict[str, str]:
    return {name: hashlib.sha256((root / name).read_bytes()).hexdigest() for name in SUBJECTS}


def contract_inventory() -> dict[str, str]:
    return {
        name: hashlib.sha256((ROOT.parents[2] / name).read_bytes()).hexdigest()
        for name in CONTRACTS
    }


def assertion_line(source: str, marker: str) -> int:
    lines: list[int] = []
    for node in ast.walk(ast.parse(source)):
        if (
            isinstance(node, ast.Assert)
            and isinstance(node.msg, ast.Constant)
            and node.msg.value == marker
        ):
            lines.append(node.lineno)
        if isinstance(node, ast.Raise) and isinstance(node.exc, ast.Call):
            if any(isinstance(arg, ast.Constant) and arg.value == marker for arg in node.exc.args):
                lines.append(node.lineno)
    if len(lines) != 1:
        raise RuntimeError(f"assertion marker must identify one source assertion: {marker}")
    return lines[0]


def intended_failure(
    case: ET.Element, name: str, marker: str, line: int, test_file: str = "test_format.py"
) -> bool:
    failures = case.findall("failure")
    if (
        case.get("name") != name
        or len(failures) != 1
        or case.find("error") is not None
        or case.find("skipped") is not None
    ):
        return False
    text = failures[0].text or ""
    return (
        f"AssertionError: {marker}" in text
        and re.search(rf"(?m)(?:^|[/\\]){re.escape(test_file)}:{line}: AssertionError", text)
        is not None
    )


def run(root: Path, args: list[str]) -> subprocess.CompletedProcess[str]:
    environment = dict(os.environ, PYTHONDONTWRITEBYTECODE="1", PYTEST_DISABLE_PLUGIN_AUTOLOAD="1")
    environment.pop("PYTEST_ADDOPTS", None)
    environment.pop("PYTHONPATH", None)
    return subprocess.run(
        [
            sys.executable,
            "-m",
            "pytest",
            "-p",
            "no:cacheprovider",
            "-o",
            "junit_family=xunit1",
            *args,
        ],
        cwd=root,
        env=environment,
        text=True,
        capture_output=True,
        timeout=60,
        check=False,
    )


def read_cases(path: Path) -> list[ET.Element]:
    root = ET.parse(path).getroot()
    if root.findall(".//error") or root.findall(".//skipped"):
        raise RuntimeError("collection/setup error or skipped case is not verification")
    cases = root.findall(".//testcase")
    names = [case.get("name") for case in cases]
    if not cases or None in names or len(names) != len(set(names)):
        raise RuntimeError("missing or duplicated case inventory")
    return cases


def verify() -> None:
    before = inventory(ROOT)
    contracts_before = contract_inventory()
    source_record: dict[str, object] = json.loads((ROOT / "reader_source.json").read_text())
    identity_db = sqlite3.connect(":memory:")
    try:
        source_id: str = identity_db.execute("SELECT sqlite_source_id()").fetchone()[0]
    finally:
        identity_db.close()
    if source_record["sqlite_source_id"] != source_id:
        raise RuntimeError("SQLite runtime changed; re-establish reader source/order evidence")
    quality: list[dict[str, object]] = []
    for command in (
        ["ruff", "check", "--select", "E,F,I", "--line-length", "100", "."],
        ["ruff", "format", "--check", "--line-length", "100", "."],
        ["uvx", "pyright", "--pythonpath", sys.executable, "--project", "pyrightconfig.json"],
    ):
        result = subprocess.run(
            command, cwd=ROOT, capture_output=True, text=True, timeout=60, check=False
        )
        if result.returncode != 0:
            raise RuntimeError(result.stdout + result.stderr)
        quality.append(
            {
                "command": command,
                "exit_code": result.returncode,
                "stdout": result.stdout,
                "stderr": result.stderr,
            }
        )
    collected = run(
        ROOT,
        [
            "--collect-only",
            "-q",
            "test_format.py",
            "test_read_validation.py",
            "test_cache.py",
            "test_receiver.py",
        ],
    )
    if collected.returncode != 0:
        raise RuntimeError(collected.stdout + collected.stderr)
    expected = sorted(
        line.split("::", 1)[1]
        for line in collected.stdout.splitlines()
        if line.startswith(
            (
                "test_format.py::",
                "test_read_validation.py::",
                "test_cache.py::",
                "test_receiver.py::",
            )
        )
    )
    if not set(CASE_NOTES).issubset(expected):
        raise RuntimeError("annotated case disappeared")
    mutation_names = {
        name
        for name, *_ in (
            *MUTATIONS,
            *CACHE_MUTATIONS,
            *RECEIVER_MUTATIONS,
            *RECEIVER_FORMAT_MUTATIONS,
            *READ_MUTATIONS,
        )
    }
    if not set(CONTROL_NOTES).issubset(mutation_names):
        raise RuntimeError("annotated control disappeared")
    controls: list[dict[str, str | int | bool]] = []
    with tempfile.TemporaryDirectory(prefix="modaliser-format-") as temporary:
        scratch = Path(temporary)
        baseline_xml = scratch / "baseline.xml"
        baseline = run(
            ROOT,
            [
                "-q",
                "test_format.py",
                "test_read_validation.py",
                "test_cache.py",
                "test_receiver.py",
                f"--junitxml={baseline_xml}",
            ],
        )
        if baseline.returncode != 0:
            raise RuntimeError(baseline.stdout + baseline.stderr)
        cases = read_cases(baseline_xml)
        observations = {
            case.get("name", ""): {
                prop.get("name", ""): prop.get("value", "")
                for prop in case.findall("properties/property")
            }
            for case in cases
        }
        if sorted(case.get("name", "") for case in cases) != expected or any(
            case.find("failure") is not None for case in cases
        ):
            raise RuntimeError("baseline does not cover every collected case")
        all_mutations = (
            [
                ("format_model.py", "test_format.py", name, case, marker, substitutions)
                for name, case, marker, substitutions in MUTATIONS
            ]
            + [
                ("cache_model.py", "test_cache.py", name, case, marker, substitutions)
                for name, case, marker, substitutions in CACHE_MUTATIONS
            ]
            + [
                ("receiver_model.py", "test_format.py", name, case, marker, substitutions)
                for name, case, marker, substitutions in RECEIVER_FORMAT_MUTATIONS
            ]
            + [
                ("receiver_model.py", "test_receiver.py", name, case, marker, substitutions)
                for name, case, marker, substitutions in RECEIVER_MUTATIONS
            ]
            + [
                ("format_model.py", "test_read_validation.py", name, case, marker, substitutions)
                for name, case, marker, substitutions in READ_MUTATIONS
            ]
        )
        for source_file, test_file, name, case_name, marker, substitutions in all_mutations:
            source = (ROOT / source_file).read_text()
            tests = (ROOT / test_file).read_text()
            mutant = scratch / name
            mutant.mkdir()
            for subject in SUBJECTS:
                shutil.copyfile(ROOT / subject, mutant / subject)
            changed = source
            for old, new in substitutions:
                expected_occurrences = (
                    2 if old == 'db.execute("PRAGMA page_size").fetchone() == (4096,)' else 1
                )
                if changed.count(old) != expected_occurrences:
                    raise RuntimeError(f"mutation subject drift: {name}: {old}")
                changed = changed.replace(old, new)
            ast.parse(changed)
            (mutant / source_file).write_text(changed)
            mutant_before = inventory(mutant)
            xml = scratch / f"{name}.xml"
            result = run(mutant, ["-q", f"{test_file}::{case_name}", f"--junitxml={xml}"])
            failed = read_cases(xml)
            line = assertion_line(tests, marker)
            if (
                result.returncode != 1
                or len(failed) != 1
                or not intended_failure(failed[0], case_name, marker, line, test_file)
            ):
                raise RuntimeError(
                    f"mutation missed its assertion: {name}\n{result.stdout}\n{result.stderr}"
                )
            wrong_line = intended_failure(failed[0], case_name, marker, line + 1, test_file)
            wrong_message = intended_failure(
                failed[0], case_name, "unrelated failure", line, test_file
            )
            if (
                wrong_line
                or wrong_message
                or inventory(mutant) != mutant_before
                or inventory(ROOT) != before
            ):
                raise RuntimeError("matcher accepted wrong evidence or a measured subject moved")
            controls.append(
                {
                    "mutation": name,
                    **(
                        {"current_obligation": CONTROL_NOTES[name]} if name in CONTROL_NOTES else {}
                    ),
                    "source_file": source_file,
                    "test_file": test_file,
                    "case": case_name,
                    "assertion": marker,
                    "line": line,
                    "expected_failure": True,
                    "wrong_line_rejected": not wrong_line,
                    "wrong_message_rejected": not wrong_message,
                    "mutant_subjects_unchanged": True,
                }
            )
    after = inventory(ROOT)
    contracts_after = contract_inventory()
    if after != before or contracts_after != contracts_before:
        raise RuntimeError("baseline subjects changed during verification")
    db = sqlite3.connect(":memory:")
    try:
        sqlite_source: str = db.execute("SELECT sqlite_source_id()").fetchone()[0]
    finally:
        db.close()
    report = {
        "python": platform.python_version(),
        "sqlite": sqlite3.sqlite_version,
        "sqlite_source_id": sqlite_source,
        "reader_source": source_record,
        "system": platform.system(),
        "release": platform.release(),
        "machine": platform.machine(),
        "subjects_before": before,
        "subjects_after": after,
        "contracts_before": contracts_before,
        "contracts_after": contracts_after,
        "cases": [
            {
                "case": name,
                "outcome": "passed",
                **({"observations": observations[name]} if observations[name] else {}),
                **({"current_obligation": CASE_NOTES[name]} if name in CASE_NOTES else {}),
            }
            for name in expected
        ],
        "controls": controls,
        "quality_checks": quality,
        "scope": "Fixed encoding, bounded abstract application capture, deterministic cache/"
        "commit/recovery traces, a two-descriptor/one-history companion receiver and temporary "
        "SQLite format validation, real owned-process hot rollback journals, preflight "
        "damage refusals, coherent read snapshots and interruptions before recovery/after "
        "completed playback. A torn current header is explicitly injected over a real "
        "journal; no kill or I/O failure inside playback is measured. Receiver inputs assume "
        "assigned stream-bound tickets, "
        "truthful serialized snapshots and joined unattached-stream closes; actual promises, "
        "wire delivery and full host/receiver composition are not exercised. Cache traces use "
        "atomic before/after images through the codec, independent simulated native debt, "
        "truthful certificates and resolved seal/exclusion/join inputs; they are not SQLite "
        "fault injection or exhaustive exploration. Process-owned allocator lifetime is assumed; "
        "retained-side "
        "observation flag changes are unmodeled. No AppKit capture/equality observation, "
        "runtime companion adapter, peak journal/"
        "allocator bound, production codec, enrollment, path lease, "
        "cross-boot discharge, native certificate or GUI acceptance.",
    }
    (ROOT / "verification.json").write_text(json.dumps(report, indent=2) + "\n")
    print(
        f"Verified {len(expected)} cases and {len(controls)} assertion-specific mutations; "
        "subjects unchanged."
    )


if __name__ == "__main__":
    verify()
