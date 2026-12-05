"""Print a single neutral assignment. Run outside the builder's session."""
import argparse
import json
from pathlib import Path

base = Path(__file__).resolve().parent
prompts = base / "prompts"
contracts = json.loads((prompts / "contracts.json").read_text())
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("brief", choices=sorted(contracts))
parser.add_argument("skill", type=Path, help="frozen SKILL.md")
parser.add_argument("--service", type=Path, default=base / "service" / "README.md")
args = parser.parse_args()
skill = args.skill.resolve(strict=True)
contract = contracts[args.brief].replace("{SERVICE_DOC}", str(args.service.resolve(strict=True)))
print((prompts / (args.brief + ".txt")).read_text(), end="")
print(contract)
print((prompts / "common.txt").read_text(), end="")
print(f"Use make-tui. Read and follow its frozen copy at {skill}.")
