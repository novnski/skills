#!/usr/bin/env python3
"""Expand one real editor journey into independent UTF-8 input and deletion checks."""
import argparse
import json
from pathlib import Path
import sys

sys.dont_write_bytecode = True
from text_cases import cases


def variants():
    corpus = cases()
    mixed = corpus["mixed"]
    resize = [{"size": [56, 17]}, {"wait": 350}, {"size": [104, 30]}, {"wait": 350}]
    for name, value, extra in [
        ("mixed", mixed, []),
        ("resize", mixed, resize),
        ("directions", "עברית (42) · ملف ٢ / #room · می\u200cروم", resize),
        ("edge", "x" * 54 + "界👩🏽\u200d💻|END", resize),
        ("labels", " | ".join(corpus["labels"] + corpus["single_cluster"]), resize),
    ]:
        yield name, [{"text": value}, *extra], value
    for n, cluster in enumerate(corpus["single_cluster"] + ["क्ष", "ক্ষ"]):
        yield f"erase-{n:02}", [
            {"text": "A" + cluster}, {"key": "BSpace"}, {"text": "Z"}, *resize
        ], "AZ"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("template", type=Path, help="replay JSON with one text step containing exactly {INPUT}")
    parser.add_argument("directory", type=Path, help="new output directory")
    args = parser.parse_args()
    try:
        spec = json.loads(args.template.read_text(encoding="utf-8"))
        steps = spec.get("steps") if isinstance(spec, dict) else None
        marker = {"text": "{INPUT}"}
        if not isinstance(steps, list) or steps.count(marker) != 1:
            parser.error("include exactly one input marker step")
        if not all(isinstance(step, dict) and len(step) == 1 for step in steps) or "exit" not in steps[-1]:
            parser.error("use one action per step and end with an exit check")
        i = steps.index(marker)
        args.directory.mkdir()
        for name, inserted, expected in variants():
            folder = args.directory / name
            folder.mkdir()
            journey = dict(spec, steps=steps[:i] + inserted + steps[i+1:])
            (folder / "keys.json").write_text(json.dumps(journey, indent=2) + "\n", encoding="utf-8")
            (folder / "expected").write_bytes(expected.encode("utf-8"))
            print(name)
    except (OSError, UnicodeError, ValueError) as exc:
        parser.error(ascii(str(exc)))


if __name__ == "__main__":
    main()
