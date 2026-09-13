"""Freeze native recovery observations and independently killed barrier mutations."""

from __future__ import annotations

import ast
import hashlib
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parent
SUBJECTS = ("probe.c", "test_sync.py", "verify_sync.py", "pyrightconfig.json", "source_record.json")


def digests(directory: Path) -> dict[str, str]:
    return {name: hashlib.sha256((directory / name).read_bytes()).hexdigest() for name in SUBJECTS}


def expected_cases() -> set[str]:
    cases = {
        f"test_native_recovery_profile[{trigger}-{profile}]"
        for trigger in ("header", "synchronous", "journal-mode")
        for profile in ("stock-off", "stock-on")
    }
    sites = (
        "journal",
        "journal-directory",
        "main",
        "before-delete",
        "delete-directory",
        "entry-main",
        "entry-directory",
    )
    cases |= {
        f"test_failed_barrier_refuses_and_retry_recovers[{timing}-{site}]"
        for timing in ("before", "after")
        for site in sites
    }
    cases |= {f"test_process_interruption_reopens[{site}]" for site in (*sites, "unlink")}
    cases |= {
        f"{name}[{timing}]"
        for name in (
            "test_failed_cold_entry_cannot_publish_snapshot",
            "test_refused_format_barrier_failure_remains_pending",
            "test_commit_unlink_failure_retains_uncertainty",
        )
        for timing in ("before", "after")
    }
    return cases | {
        "test_build_identity",
        "test_fixture_mount",
        "test_strict_recovery_order",
        "test_unobserved_native_recovery",
        "test_cold_open_has_entry_barrier",
        "test_refused_format_still_synchronizes_playback",
        "test_subsequent_commit_follows_barrier",
        "test_resurrected_old_journal_rolls_back_later_commit",
    }


@dataclass(frozen=True)
class Run:
    code: int
    cases: dict[str, str]
    observations: dict[str, dict[str, str]]


def build(directory: Path, binary: Path) -> None:
    subprocess.run(
        [
            "cc",
            "-std=c11",
            "-Wall",
            "-Wextra",
            "-Werror",
            str(directory / "probe.c"),
            "-lsqlite3",
            "-o",
            str(binary),
        ],
        capture_output=True,
        text=True,
        timeout=30,
        check=True,
    )


def run(directory: Path, binary: Path, output: Path, target: str = "") -> Run:
    process = subprocess.run(
        [
            sys.executable,
            "-m",
            "pytest",
            "-q",
            "-p",
            "no:cacheprovider",
            "-o",
            "junit_family=xunit1",
            "test_sync.py" + ("::" + target if target else ""),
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
            "K110_PROBE": str(binary),
        },
    )
    assert process.returncode in (0, 1), process.stdout + process.stderr
    cases: dict[str, str] = {}
    observations: dict[str, dict[str, str]] = {}
    for case in ET.parse(output).getroot().iter("testcase"):
        assert case.find("error") is None and case.find("skipped") is None, ET.tostring(case)
        name = case.attrib["name"]
        assert name not in cases, name
        failure = case.find("failure")
        if failure is None:
            cases[name] = "passed"
        else:
            locations = re.findall(r"(?m)^test_sync\.py:\d+:", failure.text or "")
            cases[name] = re.sub(
                r"0x[0-9a-fA-F]+",
                "0xADDRESS",
                (failure.attrib.get("message", "") + "\n" + (locations[-1] if locations else "")),
            )
        properties: dict[str, str] = {}
        for prop in case.iter("property"):
            key = prop.attrib["name"]
            assert key not in properties, key
            properties[key] = prop.attrib["value"]
        observations[name] = properties
    assert set(cases) == ({target} if target else expected_cases()), cases
    return Run(process.returncode, cases, observations)


def matches(failure: str, message: str, line: int) -> bool:
    body, _, location = failure.rpartition("\n")
    return message in body and location == f"test_sync.py:{line}:"


def main() -> None:
    assert sys.platform == "darwin", "This evidence targets Apple's macOS SQLite"
    before = digests(DIRECTORY)
    mutations = (
        (
            "nonlocal-mount",
            "REPORT_NONLOCAL",
            "test_fixture_mount",
            "mount-profile",
            "fixture is not local APFS",
        ),
        (
            "omit-commit-phase-fault",
            "SKIP_PHASE_FAULT",
            "test_commit_unlink_failure_retains_uncertainty[before]",
            "commit-failure",
            "commit unlink failure published success",
        ),
        (
            "omit-journal-directory",
            "OMIT_JOURNAL_BARRIER",
            "test_strict_recovery_order",
            "journal-name",
            "journal-name barrier missing",
        ),
        (
            "omit-unlink-directory",
            "OMIT_DELETE_BARRIER",
            "test_strict_recovery_order",
            "unlink",
            "unlink barrier missing",
        ),
        (
            "omit-cold-entry",
            "SKIP_ENTRY_BARRIER",
            "test_cold_open_has_entry_barrier",
            "cold-entry",
            "cold entry barrier missing",
        ),
        (
            "ignore-error-snapshot",
            "IGNORE_BARRIER_ERROR",
            "test_failed_cold_entry_cannot_publish_snapshot[before]",
            "cold-failure",
            "failed cold barrier published a snapshot",
        ),
        (
            "ignore-error-later-commit",
            "IGNORE_BARRIER_ERROR",
            "test_failed_barrier_refuses_and_retry_recovers[before-entry-main]",
            "later-commit",
            "failed barrier allowed a later commit",
        ),
        (
            "omit-stale-journal-injection",
            "",
            "test_resurrected_old_journal_rolls_back_later_commit",
            "stale-replay",
            "old rollback journal did not undo newer state",
        ),
    )
    test_source = (DIRECTORY / "test_sync.py").read_text()
    test_lines = test_source.splitlines()
    assertions = [node for node in ast.walk(ast.parse(test_source)) if isinstance(node, ast.Assert)]
    controls: dict[str, dict[str, str]] = {}
    with tempfile.TemporaryDirectory(prefix="modaliser-recovery-sync-") as temporary:
        root = Path(temporary)
        binary = root / "probe"
        build(DIRECTORY, binary)
        baseline = run(DIRECTORY, binary, root / "baseline.xml")
        assert baseline.code == 0 and set(baseline.cases.values()) == {"passed"}, baseline.cases
        for name, flag, target, marker, message in mutations:
            directory = root / name
            directory.mkdir()
            for subject in SUBJECTS:
                shutil.copy2(DIRECTORY / subject, directory / subject)
            if flag:
                source = directory / "probe.c"
                source.write_text(f"#define {flag}\n" + source.read_text())
            else:
                tests = directory / "test_sync.py"
                old = "journal_path.write_bytes(stale_journal)"
                assert tests.read_text().count(old) == 1
                tests.write_text(tests.read_text().replace(old, "len(stale_journal)"))
            frozen = digests(directory)
            mutated_binary = directory / "probe"
            build(directory, mutated_binary)
            result = run(directory, mutated_binary, root / (name + ".xml"), target)
            lines = [
                number
                for number, line in enumerate(test_lines, 1)
                if "# " + marker == line[line.find("# ") :]
            ]
            assert len(lines) == 1, (name, lines)
            starts = [
                node.lineno
                for node in assertions
                if node.lineno <= lines[0] <= (node.end_lineno or node.lineno)
            ]
            assert len(starts) == 1, (name, starts)
            line = starts[0]
            observed = result.cases[target]
            assert result.code == 1 and matches(observed, message, line), (name, observed)
            assert not matches(observed, message, line + 1), "wrong-line control"
            assert not matches(observed, "UNRELATED_FAILURE", line), "wrong-message control"
            assert digests(directory) == frozen, name
            controls[name] = {"case": target, "failure": observed, "assertion": marker}
        quality_checks: dict[str, dict[str, str | int | list[str]]] = {}
        for name, command in (
            ("ruff", ["ruff", "check", "--select", "E,F,I,UP,B", "--ignore", "E501", "."]),
            ("format", ["ruff", "format", "--check", "--line-length", "100", "."]),
            (
                "pyright",
                [
                    "uvx",
                    "pyright",
                    "--pythonpath",
                    sys.executable,
                    "--project",
                    "pyrightconfig.json",
                ],
            ),
        ):
            checked = subprocess.run(
                command, cwd=DIRECTORY, capture_output=True, text=True, timeout=60, check=True
            )
            quality_checks[name] = {
                "command": command,
                "cwd": str(DIRECTORY),
                "exit_code": checked.returncode,
                "stdout": checked.stdout,
                "stderr": checked.stderr,
            }
        after = digests(DIRECTORY)
        assert after == before, "measured subjects moved"
        compiler = subprocess.run(
            ["cc", "--version"], capture_output=True, text=True, timeout=10, check=True
        ).stdout.splitlines()[0]
        report = {
            "python": platform.python_version(),
            "macos": platform.mac_ver()[0],
            "machine": platform.machine(),
            "compiler": compiler,
            "subjects_before": before,
            "subjects_after": after,
            "cases": baseline.cases,
            "observations": baseline.observations,
            "mutation_controls": controls,
            "quality_checks": quality_checks,
            "verifier_controls": {"wrong_line": "rejected", "wrong_message": "rejected"},
            "scope": "Native call order, real successful F_FULLFSYNC returns, injected failures "
            "and owned process exits. No power-loss, hardware-cache, production reader, "
            "runtime/path exclusion or obligation-state-machine measurement.",
        }
        (DIRECTORY / "verification.json").write_text(
            json.dumps(report, indent=2, sort_keys=True) + "\n"
        )
    print(f"{len(baseline.cases)} named cases; {len(controls)} assertion-specific controls passed")


if __name__ == "__main__":
    main()
