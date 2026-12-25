#!/usr/bin/env python3
"""Check matched terminal observations from real replays. Does not launch the app."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys


def need(condition, why):
    if not condition:
        raise ValueError(why)


def content(folder, name):
    path = (folder / name).resolve()
    need(path.is_relative_to(folder) and path.is_file(), "Supply a local capture under the manifest directory")
    data = path.read_bytes()
    need(data.strip(), "Empty capture")
    return data


def names(values):
    return (isinstance(values, list) and values and all(isinstance(x, str) and x.strip() for x in values)
            and len(set(values)) == len(values))


def colors(ansi):
    for codes in re.findall(r"\x1b\[([:;\d]*)m", ansi):
        for code in re.split(r"[:;]", codes):
            if code and (30 <= int(code) <= 38 or 40 <= int(code) <= 48 or
                         90 <= int(code) <= 97 or 100 <= int(code) <= 107 or int(code) == 58):
                return True
    return False


def review(manifest):
    root = manifest.resolve().parent
    spec = json.loads(manifest.read_text())
    fixture = hashlib.sha256(content(root, spec["fixture"])).hexdigest()
    required = spec["modes"]
    need(names(required), "Name each required mode")
    states = spec["states"]
    need(isinstance(states, dict) and states, "Declare expected states")
    expected = {}
    for state, rule in states.items():
        modes = rule.get("modes", required)
        need(names(modes) and set(modes) <= set(required), "Unknown mode")
        need(names(rule.get("facts", [])), "Supply distinct literal facts")
        if "order" in rule:
            need(names(rule["order"]), "Supply distinct ordered labels")
        if "focus" in rule:
            need(isinstance(rule["focus"], str) and rule["focus"], "Supply a visible focus marker")
        for mode in modes:
            expected[(state, mode)] = rule
    rows = []
    for case in spec["cases"]:
        state, mode = case["state"], case["mode"]
        rule = expected.pop((state, mode), None)
        need(rule is not None, "Unknown or duplicate state and mode")
        missing, issues = [], []
        row = {"state": state, "mode": mode}
        if case.get("fixtureSha256") != fixture:
            missing.append("Fixture absent or different")
        if mode != "redirect":
            size = case.get("size")
            if not (isinstance(size, list) and len(size) == 2 and all(type(n) is int and n > 0 for n in size)):
                missing.append("No terminal size")
            elif mode in spec.get("sizes", {}) and size != spec["sizes"][mode]:
                missing.append("Wrong terminal size")
        try:
            data = content(root, case["plain"])
            row["sha256"] = hashlib.sha256(data).hexdigest()
            if "plainSha256" in case and row["sha256"] != case["plainSha256"]:
                missing.append("Capture changed after observation")
            plain = data.decode("utf-8", "strict")
            if re.search(r"[\x00-\x08\x0b-\x1f\x7f-\x9f]", plain):
                issues.append("Control sequence or stray control in plain output")
            if mode == "ascii" and not plain.isascii():
                issues.append("Non-ASCII output")
            if mode == "mono" and colors(content(root, case["ansi"]).decode("utf-8", "strict")):
                issues.append("Explicit SGR color in monochrome output")
            if mode == "redirect" and case.get("json"):
                try:
                    json.loads(plain)
                except json.JSONDecodeError:
                    issues.append("Redirected stream is not a JSON document")
            for index, fact in enumerate(rule["facts"]):
                if fact not in plain:
                    issues.append("Missing fact " + str(index))
            previous = -1
            for label in rule.get("order", []):
                if plain.count(label) != 1:
                    missing.append("Ordering marker absent or ambiguous")
                    break
                pos = plain.index(label)
                if pos <= previous:
                    issues.append("Incorrect reading order")
                    break
                previous = pos
            if mode != "redirect" and "focus" in rule and plain.count(rule["focus"]) != 1:
                issues.append("Focus marker absent or ambiguous")
        except (KeyError, OSError, ValueError) as error:
            missing.append("Unreadable evidence or unsupported encoding: " + type(error).__name__)
        row.update(issues=issues, missing=missing,
                   status="UNVERIFIED" if missing else "FAIL" if issues else "PASS")
        rows.append(row)
    for state, mode in sorted(expected):
        rows.append({"state": state, "mode": mode, "status": "UNVERIFIED", "missing": ["Missing case"]})
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    try:
        results = review(parser.parse_args().manifest)
        print(json.dumps(results, indent=2))
        status = {r["status"] for r in results}
        sys.exit(2 if "UNVERIFIED" in status else int("FAIL" in status))
    except (KeyError, OSError, ValueError, TypeError, AttributeError) as exc:
        print("Unverified:", exc, file=sys.stderr)
        sys.exit(2)
