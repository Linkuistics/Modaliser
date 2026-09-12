"""Measure named traces and guard mutations with immutable subjects."""

from __future__ import annotations

import hashlib
import json
import os
import platform
import py_compile
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parent
SUBJECTS = [
    "storage_model.py",
    "test_storage.py",
    "verify_storage.py",
    "pyrightconfig.json",
]


def digests() -> dict[str, str]:
    return {name: hashlib.sha256((DIRECTORY / name).read_bytes()).hexdigest() for name in SUBJECTS}


def pytest_run(directory: Path, output: Path, target: str = "") -> tuple[int, dict[str, str]]:
    subject = "test_storage.py" + ("::" + target if target else "")
    result = subprocess.run(
        [
            sys.executable,
            "-m",
            "pytest",
            "-q",
            "-p",
            "no:cacheprovider",
            subject,
            "--junitxml=" + str(output),
        ],
        cwd=directory,
        capture_output=True,
        text=True,
        timeout=60,
        check=False,
        env={
            **os.environ,
            "PYTEST_DISABLE_PLUGIN_AUTOLOAD": "1",
            "PYTHONDONTWRITEBYTECODE": "1",
        },
    )
    assert result.returncode in {0, 1}, result.stdout + result.stderr
    root = ET.parse(output).getroot()
    records: dict[str, str] = {}
    for test in root.iter("testcase"):
        assert test.find("error") is None and test.find("skipped") is None, ET.tostring(test)
        name = test.attrib["name"]
        assert name not in records
        failure = test.find("failure")
        records[name] = "passed" if failure is None else failure_record(failure)
    assert records, result.stdout + result.stderr
    return result.returncode, records


def failure_record(failure: ET.Element) -> str:
    message = re.sub(r"0x[0-9a-fA-F]+", "<address>", failure.attrib.get("message", ""))
    locations = re.findall(r"(?m)^test_storage\.py:\d+:", failure.text or "")
    return message + "\n" + (locations[-1] if locations else "")


def failure_matches(observed: str, message: str, line: int) -> bool:
    body, _, location = observed.rpartition("\n")
    return message in body and location == f"test_storage.py:{line}:"


def main() -> None:
    assert sys.platform == "darwin", "This native-storage experiment targets macOS"
    before = digests()
    source = (DIRECTORY / "storage_model.py").read_text()
    mutations = [
        (
            "seal-supplies-native-certificate",
            'operation == "complete" and r.phase == "Armed" and witness',
            'operation == "complete" and r.phase == "Armed"',
            "test_ambiguous_result_holds_ownership_until_join_classify_seal[arm-committed]",
            "DID NOT RAISE",
        ),
        (
            "uncertain-delete-releases-capacity",
            "pending is not None and not any(",
            "pending is not None and any(r.key == pending.key for r in pending.new.slots) and not any(",
            "test_uncertain_deletion_holds_position_until_sealed[committed]",
            "assert 0 == 1",
        ),
        (
            "forget-current-seal",
            "resolution = self.resolution",
            "resolution = None",
            "test_lost_seal_result_is_resolved_from_current_pair",
            "assert None == 'no-commit'",
        ),
        (
            "seal-overwrites-original-outcome",
            "result = resolution.outcome",
            'result = "committed"',
            "test_seal_chain_preserves_original_outcome[updated]",
            "assert 'committed' == 'no-commit'",
        ),
        (
            "replay-uncertain-original",
            "if self.attempted:",
            "if False:",
            "test_uncertain_original_cannot_be_finished_again",
            "DID NOT RAISE",
        ),
        (
            "uncertainty-does-not-cancel",
            "self.stopped.add(key)",
            "pass",
            "test_uncertain_original_cannot_be_finished_again",
            "assert 'a' in set()",
        ),
        (
            "release-on-failed-seal",
            "self.resolution = replace(self.resolution, after=None)",
            "self.pending = None\n            self.resolution = replace(self.resolution, after=None)",
            "test_readonly_seal_retains_capacity_until_explicit_retry[updated]",
            "assert None is not None",
        ),
        (
            "accept-unrelated-seal-revision",
            "if observed not in (resolution.before, resolution.after):",
            "if False:",
            "test_retry_rejects_images_outside_current_seal[future]",
            "DID NOT RAISE",
        ),
        (
            "forget-known-seal-rollback",
            "self.resolution = replace(self.resolution, after=None)",
            "pass",
            "test_known_rolled_back_seal_rejects_after_image",
            "DID NOT RAISE",
        ),
        (
            "failed-rollback-is-no-commit",
            'db.execute("ROLLBACK")',
            'try:\n                    db.execute("ROLLBACK")\n                except sqlite3.Error:\n                    pass',
            "test_failed_rollback_or_commit_remains_uncertain[readonly-original]",
            "DID NOT RAISE",
        ),
        (
            "revision-overflow-commits",
            "replace(new, revision=revision).validate()",
            "pass",
            "test_revision_exhaustion_does_not_publish_unreadable_image",
            "DID NOT RAISE",
        ),
        (
            "count-committed-reserve-twice",
            "and not any(\n            r.key == pending.key for r in snapshot.slots\n        )",
            "and True",
            "test_ambiguous_result_holds_ownership_until_join_classify_seal[reserve-committed]",
            "assert 2 == 1",
        ),
        (
            "foreign-provisional-behind-waiter",
            "(holder and holder[0].peer != peer) or waiter",
            "(active and active[0].peer != peer)",
            "test_waiter_hold_lost_ack_failed_delete_and_promotion",
            "DID NOT RAISE",
        ),
        (
            "promote-before-receipt-deletion",
            's.live("Active") or s.receipts(r.peer) or key in self.stopped',
            's.live("Active") or key in self.stopped',
            "test_waiter_hold_lost_ack_failed_delete_and_promotion",
            "DID NOT RAISE",
        ),
        (
            "delete-without-acknowledgement",
            'r.phase == "LocalRetired" or (r.phase == "Receipt" and witness)',
            'r.phase == "LocalRetired" or r.phase == "Receipt"',
            "test_waiter_hold_lost_ack_failed_delete_and_promotion",
            "DID NOT RAISE",
        ),
        (
            "old-image-overwrites-new-revision",
            "AND revision=? AND digest=?",
            "AND revision>=? AND digest IS NOT NULL AND ? IS NOT NULL",
            "test_old_revision_cannot_replace_successor",
            "DID NOT RAISE",
        ),
        (
            "reuse-slot-without-original-key",
            "        if len(matches) != 1:\n"
            '            raise Refused("original key is absent or inconsistent")',
            "        if not matches:\n            return 0\n"
            "        if len(matches) != 1:\n"
            '            raise Refused("original key is absent or inconsistent")',
            "test_capacity_and_reused_physical_slot_reject_old_key",
            "DID NOT RAISE",
        ),
        (
            "snapshot-overtakes-pending-bind",
            "if self.pending is not None:\n"
            '            raise Refused("join pending storage before another operation")',
            'if False:\n            raise Refused("join pending storage before another operation")',
            "test_bind_completion_after_stop_fences_attachment_and_snapshot",
            "DID NOT RAISE",
        ),
        (
            "omit-full-from-retained-snapshot",
            'if r.peer == peer and r.phase in {"Full", "Armed", "Receipt"}',
            'if r.peer == peer and r.phase in {"Armed", "Receipt"}',
            "test_snapshot_waits_for_older_partial_bind_or_joined_stop",
            "assert [] == ['a']",
        ),
        (
            "active-recovery-before-waiter-deletion",
            'if any(r.key and r.role == "Waiter" for r in s.slots):',
            "if False:",
            "test_waiter_reclamation_failure_stops_active_recovery",
            "DID NOT RAISE",
        ),
        (
            "retire-uncertified-armed-active",
            'if r.phase == "Armed" and not certified:',
            "if False:",
            "test_waiter_reclamation_failure_stops_active_recovery",
            "DID NOT RAISE",
        ),
        (
            "cross-boot-release-inference",
            "epoch != self.epoch or boot != self.boot",
            "epoch != self.epoch",
            "test_missing_corrupt_wrong_epoch_and_boot_refuse",
            "DID NOT RAISE",
        ),
        (
            "live-no-send-creates-receipt",
            "(self.recovering or key in self.attached)",
            "True",
            "test_live_no_send_requires_local_retirement",
            "DID NOT RAISE",
        ),
        (
            "acknowledge-without-commit",
            'db.execute("COMMIT")',
            "pass  # omitted COMMIT",
            "test_killed_writer_recovers_whole_old_or_new_image[committed-reserve]",
            "== (0 + 1)",
        ),
    ]
    test_lines = (DIRECTORY / "test_storage.py").read_text().splitlines()
    controls: list[dict[str, object]] = []
    with tempfile.TemporaryDirectory(prefix="modaliser-storage-check-") as temporary:
        work = Path(temporary)
        status, tests = pytest_run(DIRECTORY, work / "baseline.xml")
        assert status == 0 and all(value == "passed" for value in tests.values()), tests
        print(f"Passed {len(tests)} named cases.", flush=True)
        for name, old, new, target, message in mutations:
            assert source.count(old) == 1, (name, source.count(old))
            lines = [
                i for i, text in enumerate(test_lines, 1) if text.endswith("# control: " + name)
            ]
            assert len(lines) == 1, (name, lines)
            line = lines[0]
            mutant = work / name
            mutant.mkdir()
            changed = mutant / "storage_model.py"
            changed.write_text(source.replace(old, new))
            shutil.copyfile(DIRECTORY / "test_storage.py", mutant / "test_storage.py")
            py_compile.compile(str(changed), cfile=str(mutant / "syntax.pyc"), doraise=True)
            status, cases = pytest_run(mutant, work / (name + ".xml"), target)
            assert status == 1 and set(cases) == {target}, (name, cases)
            assert failure_matches(cases[target], message, line), (name, line, cases)
            controls.append(
                {
                    "mutation": name,
                    "target": target,
                    "failure_line": line,
                    "observed": cases[target],
                }
            )
            print(f"Rejected {name} at its named assertion.", flush=True)
    after = digests()
    assert after == before, "measured subjects changed"
    with sqlite3.connect(":memory:") as db:
        sqlite_source = db.execute("SELECT sqlite_source_id()").fetchone()[0]
    report: dict[str, object] = {
        "python": platform.python_version(),
        "pytest": subprocess.check_output(
            [sys.executable, "-m", "pytest", "--version"], text=True, timeout=10
        ).strip(),
        "platform": platform.platform(),
        "sqlite": sqlite3.sqlite_version,
        "sqlite_source_id": sqlite_source,
        "subjects_before": before,
        "subjects_after": after,
        "tests": tests,
        "mutations": controls,
        "limits": "Named SQLite transaction/process-kill traces only. No internal xSync faults, "
        "power loss, actual native lease/effect evidence, peer wire, first-use enrollment, "
        "all-marker loss repair, or general concurrent-runtime proof.",
    }
    (DIRECTORY / "verification.json").write_text(json.dumps(report, indent=2) + "\n")
    print("Storage verification and immutable subjects passed.", flush=True)


if __name__ == "__main__":
    main()
