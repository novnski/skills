"""Copy a reviewed MapSynth v1 preset with a different explicit seed. No baking."""

import argparse
import hashlib
import json
import re
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("variant", type=Path, help="New .preset path")
    parser.add_argument("--seed", type=int, required=True)
    args = parser.parse_args()
    if not 0 <= args.seed < 2**64 or args.variant.suffix != ".preset":
        parser.error("Use an unsigned 64-bit seed and a new .preset path")

    original = args.source.read_bytes()
    lines = original.splitlines(keepends=True)
    if not lines or lines[0].strip() not in (b"mapsynth 1", b"matsynth 1"):
        parser.error("Expected a MapSynth or Matsynth v1 header")
    fields = []
    for index, line in enumerate(lines):
        if line.strip() == b"calib":
            break
        if line.split()[:1] == [b"seed"]:
            fields.append(index)
    if len(fields) != 1:
        parser.error("Expected exactly one seed field before calibration")
    index = fields[0]
    match = re.fullmatch(
        rb"[ \t]*seed[ \t]+([0-9]{1,20})[ \t]*(?:#[^\r\n]*)?(?:\r?\n)?", lines[index]
    )
    if not match or int(match[1]) >= 2**64:
        parser.error("Expected a single unsigned 64-bit source seed")
    old = int(match[1])
    if old == args.seed:
        parser.error("Choose a seed different from the source")
    start, end = match.span(1)
    lines[index] = (
        lines[index][:start] + str(args.seed).encode("ascii") + lines[index][end:]
    )
    variant = b"".join(lines)
    with args.variant.open("xb") as f:
        f.write(variant)
    # Decimal strings preserve the full u64 for JavaScript readers.
    print(
        json.dumps(
            {
                "source_seed": str(old),
                "seed": str(args.seed),
                "source_sha256": hashlib.sha256(original).hexdigest(),
                "recipe_sha256": hashlib.sha256(variant).hexdigest(),
            }
        )
    )


if __name__ == "__main__":
    try:
        main()
    except OSError as exc:
        raise SystemExit(str(exc))
