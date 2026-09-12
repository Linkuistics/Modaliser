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
SUBJECTS = ("format_model.py", "test_format.py", "verify_format.py", "pyrightconfig.json")
MUTATIONS = (
    (
        "reuse-old-digest-domain",
        "test_digest_domain_has_independent_golden_vector",
        "versioned digest vector changed",
        (('b"MDLSTR02"', 'b"MDLSTR01"'),),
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
        (('self.preparation.state == self.focus.state == "Accounted"', "True"),),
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
        "ignore-retained-outcome",
        "test_retained_receipt_rejects_different_valid_outcome",
        "conflicting valid outcome accepted",
        (('obj["outcome"] == expected.outcome', "True"),),
    ),
    (
        "compare-receipt-bytes",
        "test_receipt_equality_ignores_member_order_and_whitespace",
        "semantic receipt duplicate refused",
        (
            (
                "expected.validate()",
                "expected.validate()\n    require(raw == receipt_bytes(expected), "
                '"mutant byte equality")',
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


def inventory(root: Path) -> dict[str, str]:
    return {name: hashlib.sha256((root / name).read_bytes()).hexdigest() for name in SUBJECTS}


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


def intended_failure(case: ET.Element, name: str, marker: str, line: int) -> bool:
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
        and re.search(rf"(?m)(?:^|[/\\])test_format\.py:{line}: AssertionError", text) is not None
    )


def run(root: Path, args: list[str]) -> subprocess.CompletedProcess[str]:
    environment = dict(os.environ, PYTHONDONTWRITEBYTECODE="1", PYTEST_DISABLE_PLUGIN_AUTOLOAD="1")
    environment.pop("PYTEST_ADDOPTS", None)
    environment.pop("PYTHONPATH", None)
    return subprocess.run(
        [sys.executable, "-m", "pytest", "-p", "no:cacheprovider", *args],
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
    source = (ROOT / "format_model.py").read_text()
    tests = (ROOT / "test_format.py").read_text()
    collected = run(ROOT, ["--collect-only", "-q", "test_format.py"])
    if collected.returncode != 0:
        raise RuntimeError(collected.stdout + collected.stderr)
    expected = sorted(
        line.split("::", 1)[1]
        for line in collected.stdout.splitlines()
        if line.startswith("test_format.py::")
    )
    controls: list[dict[str, str | int | bool]] = []
    with tempfile.TemporaryDirectory(prefix="modaliser-format-") as temporary:
        scratch = Path(temporary)
        baseline_xml = scratch / "baseline.xml"
        baseline = run(ROOT, ["-q", "test_format.py", f"--junitxml={baseline_xml}"])
        if baseline.returncode != 0:
            raise RuntimeError(baseline.stdout + baseline.stderr)
        cases = read_cases(baseline_xml)
        if sorted(case.get("name", "") for case in cases) != expected or any(
            case.find("failure") is not None for case in cases
        ):
            raise RuntimeError("baseline does not cover every collected case")
        for name, case_name, marker, substitutions in MUTATIONS:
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
            (mutant / "format_model.py").write_text(changed)
            mutant_before = inventory(mutant)
            xml = scratch / f"{name}.xml"
            result = run(mutant, ["-q", f"test_format.py::{case_name}", f"--junitxml={xml}"])
            failed = read_cases(xml)
            line = assertion_line(tests, marker)
            if (
                result.returncode != 1
                or len(failed) != 1
                or not intended_failure(failed[0], case_name, marker, line)
            ):
                raise RuntimeError(
                    f"mutation missed its assertion: {name}\n{result.stdout}\n{result.stderr}"
                )
            wrong_line = intended_failure(failed[0], case_name, marker, line + 1)
            wrong_message = intended_failure(failed[0], case_name, "unrelated failure", line)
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
    if after != before:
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
        "system": platform.system(),
        "release": platform.release(),
        "machine": platform.machine(),
        "subjects_before": before,
        "subjects_after": after,
        "cases": [{"case": name, "outcome": "passed"} for name in expected],
        "controls": controls,
        "quality_checks": quality,
        "scope": "Fixed encoding, bounded abstract application capture and temporary SQLite "
        "format validation only. Process-owned allocator lifetime is assumed; retained-side "
        "observation flag changes are unmodeled. No AppKit capture/equality observation, "
        "cache-transition "
        "recovery, companion receiver, peak journal/"
        "allocator bound, hot-journal fault injection, production codec, enrollment, path lease, "
        "cross-boot discharge, native certificate or GUI acceptance.",
    }
    (ROOT / "verification.json").write_text(json.dumps(report, indent=2) + "\n")
    print(
        f"Verified {len(expected)} cases and {len(controls)} assertion-specific mutations; "
        "subjects unchanged."
    )


if __name__ == "__main__":
    verify()
