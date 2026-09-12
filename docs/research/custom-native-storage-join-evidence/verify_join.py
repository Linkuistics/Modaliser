"""Retain named native observations and assertion-specific instrument controls."""

from __future__ import annotations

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
SUBJECTS = ("probe.c", "test_join.py", "verify_join.py", "pyrightconfig.json")


def digests(directory: Path) -> dict[str, str]:
    return {name: hashlib.sha256((directory / name).read_bytes()).hexdigest() for name in SUBJECTS}


def expected_cases() -> set[str]:
    cases = {
        f"test_close_retains_resources_until_cleanup[{resource}-{phase}-{value}-{close}-{rc}]"
        for resource in ("statement", "blob", "backup")
        for phase, value in (("reserved", 0), ("committed", 1))
        for close, rc in (("ordinary", 5), ("v2", 0))
    }
    cases |= {
        f"test_resource_free_close_destroys_immediately[{close}-{phase}-{value}]"
        for phase, value in (("reserved", 0), ("committed", 1))
        for close in ("ordinary", "v2")
    }
    cases |= {
        f"test_live_predecessor_blocks_seal[{phase}-{rc}-{close}-{observe}]"
        for phase, rc in (("reserved", 0), ("exclusive", 5))
        for close in ("ordinary", "v2")
        for observe in ("observed", "plain")
    }
    cases |= {
        f"test_successful_seal_does_not_exclude_future_old_worker_write[{close}-{rc}-{observe}]"
        for close, rc in (("live", -1), ("ordinary", 5))
        for observe in ("observed", "plain")
    }
    return cases | {"test_lock_free_zombie_allows_seal_before_destruction", "test_build_identity"}


@dataclass(frozen=True)
class Run:
    code: int
    cases: dict[str, str]
    observations: dict[str, dict[str, str]]


def run(directory: Path, output: Path, target: str = "") -> Run:
    command = [
        sys.executable,
        "-m",
        "pytest",
        "-q",
        "-p",
        "no:cacheprovider",
        "-o",
        "junit_family=xunit1",
        "test_join.py" + ("::" + target if target else ""),
        "--junitxml=" + str(output),
    ]
    process = subprocess.run(
        command,
        cwd=directory,
        capture_output=True,
        text=True,
        timeout=45,
        check=False,
        env={**os.environ, "PYTEST_DISABLE_PLUGIN_AUTOLOAD": "1", "PYTHONDONTWRITEBYTECODE": "1"},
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
            locations = re.findall(r"(?m)^test_join\.py:\d+:", failure.text or "")
            cases[name] = (
                failure.attrib.get("message", "") + "\n" + (locations[-1] if locations else "")
            )
        properties: dict[str, str] = {}
        for prop in case.iter("property"):
            key = prop.attrib["name"]
            assert key not in properties, key
            properties[key] = prop.attrib["value"]
        observations[name] = properties
    assert set(cases) == ({target} if target else expected_cases()), cases
    return Run(process.returncode, cases, observations)


def matches(failure: str, text: str, line: int) -> bool:
    body, _, location = failure.rpartition("\n")
    return text in body and location == f"test_join.py:{line}:"


def main() -> None:
    assert sys.platform == "darwin", "This evidence targets native macOS SQLite"
    before = digests(DIRECTORY)
    mutations = [
        (
            "ordinary-close-substituted-for-v2",
            "if (deferred) close_rc = sqlite3_close_v2(db);",
            "if (deferred) close_rc = sqlite3_close(db);",
            "test_close_retains_resources_until_cleanup[statement-reserved-0-v2-0]",
            "close-result",
            "assert 5 == 0",
        ),
        (
            "main-close-observer-disabled",
            "main_closes++;",
            "main_closes += 0;",
            "test_close_retains_resources_until_cleanup[statement-reserved-0-v2-0]",
            "destruction-observed",
            "assert 0 == 1",
        ),
        (
            "exclusive-predecessor-weakened-to-reserved",
            'sql(db, "BEGIN EXCLUSIVE")',
            'sql(db, "BEGIN IMMEDIATE")',
            "test_live_predecessor_blocks_seal[exclusive-5-ordinary-observed]",
            "exclusive-read",
            "assert 0 == 5",
        ),
        (
            "committed-fixture-rolled-back",
            'require_ok(sql(db, "COMMIT"), "original commit")',
            'require_ok(sql(db, "ROLLBACK"), "original commit")',
            "test_close_retains_resources_until_cleanup[statement-committed-1-ordinary-5]",
            "commit-survives-close",
            "'value': 0",
        ),
        (
            "reserved-predecessor-rolled-back",
            "if (observe) observe_main(db);",
            'if (!strcmp(phase, "reserved")) require_ok(sql(db, "ROLLBACK"), "release lock"); '
            "if (observe) observe_main(db);",
            "test_live_predecessor_blocks_seal[reserved-0-ordinary-observed]",
            "reserved-seal",
            "assert 0 == 5",
        ),
        (
            "old-worker-update-omitted",
            'sql(db, "UPDATE image SET revision=revision+1,value=2 WHERE id=1")',
            "SQLITE_OK",
            "test_successful_seal_does_not_exclude_future_old_worker_write[ordinary-5-observed]",
            "old-worker-can-write",
            "'value': 1",
        ),
    ]
    source = (DIRECTORY / "probe.c").read_text()
    test_lines = (DIRECTORY / "test_join.py").read_text().splitlines()
    controls: dict[str, dict[str, str]] = {}
    with tempfile.TemporaryDirectory(prefix="modaliser-native-join-") as temporary:
        root = Path(temporary)
        baseline = run(DIRECTORY, root / "baseline.xml")
        assert baseline.code == 0 and set(baseline.cases.values()) == {"passed"}, baseline.cases
        for name, old, new, target, marker, message in mutations:
            assert source.count(old) == 1, name
            lines = [number for number, line in enumerate(test_lines, 1) if "# " + marker in line]
            assert len(lines) == 1, (name, lines)
            directory = root / name
            directory.mkdir()
            for subject in SUBJECTS:
                shutil.copy2(DIRECTORY / subject, directory / subject)
            (directory / "probe.c").write_text(source.replace(old, new))
            frozen = digests(directory)
            result = run(directory, root / (name + ".xml"), target)
            observed = result.cases[target]
            assert result.code == 1 and matches(observed, message, lines[0]), (name, observed)
            assert not matches(observed, message, lines[0] + 1), "wrong-line control"
            assert not matches(observed, "UNRELATED_FAILURE", lines[0]), "wrong-message control"
            assert digests(directory) == frozen, name
            controls[name] = {"case": target, "failure": observed, "assertion": marker}
        after = digests(DIRECTORY)
        assert after == before, "measured subjects moved"
        report = {
            "python": platform.python_version(),
            "macos": platform.mac_ver()[0],
            "subjects_before": before,
            "subjects_after": after,
            "cases": baseline.cases,
            "observations": baseline.observations,
            "mutation_controls": controls,
            "verifier_controls": {"wrong_line": "rejected", "wrong_message": "rejected"},
        }
        (DIRECTORY / "verification.json").write_text(
            json.dumps(report, indent=2, sort_keys=True) + "\n"
        )
    print(f"{len(baseline.cases)} named cases; {len(controls)} assertion-specific controls passed")


if __name__ == "__main__":
    main()
