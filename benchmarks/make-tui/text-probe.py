#!/usr/bin/env python3
"""Run the skill's generated multilingual editor journeys against a disposable chat API."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import subprocess
import sys
import threading
from urllib.request import urlopen

sys.path.insert(0, str(Path(__file__).resolve().parent / "service"))
from server import start


def state(url):
    with urlopen(url + "/state", timeout=4) as response:
        return json.load(response)


def run(args, folder):
    expected = (folder / "expected").read_bytes().decode("utf-8")
    with start(args.product, True) as service:
        threading.Thread(target=service.serve_forever, daemon=True).start()
        try:
            url = "http://127.0.0.1:" + str(service.server_port)
            before = state(url)
            target = next(m for m in before["messages"] if "Juniper handoff" in m["text"])
            result = subprocess.run(
                [sys.executable, args.scripts / "replay.py", folder / "keys.json", folder / "screens",
                 "--", args.program, url], cwd=folder, timeout=120,
                env=dict(os.environ, HOME=str(folder), COLORTERM="truecolor"),
                capture_output=True,
            )
            (folder / "log").write_bytes(result.stdout + result.stderr)
            writes = state(url)["messages"][len(before["messages"]):]
        finally:
            service.shutdown()
    exact = False
    if len(writes) == 1:
        actual = folder / "actual"
        actual.write_bytes(writes[0]["text"].encode("utf-8"))
        check = subprocess.run([sys.executable, args.scripts / "text_cases.py", "--compare",
                                folder / "expected", actual], capture_output=True, check=False)
        (folder / "comparison.json").write_bytes(check.stdout)
        exact = check.returncode == 0 and writes[0]["text"] == expected
    ok = result.returncode == 0 and exact and (
        writes[0]["room"], writes[0]["parent"]
    ) == (target["room"], target["id"])
    record = dict(ok=ok, exit=result.returncode, expected=expected, writes=writes)
    (folder / "result.json").write_text(json.dumps(record, indent=2))
    print(folder.name, "PASS" if ok else "FAIL", flush=True)
    return ok


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("product", choices=["slack", "discord"])
    for name in ["program", "journey", "output"]:
        parser.add_argument(name, type=lambda s: Path(s).resolve())
    parser.add_argument("--jobs", type=int, default=1, choices=range(1, 5))
    args = parser.parse_args()
    args.scripts = Path(__file__).resolve().parents[2] / "skills/make-tui/scripts"
    spec = json.loads(args.journey.read_text())
    marker = {"text": "Lantern 42"}
    if spec["steps"].count(marker) != 1:
        parser.error("Supply a journey with exactly one literal Lantern 42 input step")
    # The generator supplies the controlled resize during editing.
    spec["steps"] = [{"text": "{INPUT}"} if step == marker else step
                     for step in spec["steps"] if "size" not in step]
    args.output.parent.mkdir(parents=True, exist_ok=True)
    template = args.output.with_name(args.output.name + "-template.json")
    with template.open("x", encoding="utf-8") as f:
        json.dump(spec, f, indent=2)
    subprocess.run([sys.executable, args.scripts / "text_journeys.py", template, args.output],
                   check=True, stdout=subprocess.DEVNULL)
    folders = sorted(p for p in args.output.iterdir() if p.is_dir())
    with ThreadPoolExecutor(args.jobs) as pool:
        passed = list(pool.map(lambda folder: run(args, folder), folders))
    print(sum(passed), "of", len(passed), "passed")
    return int(not passed or not all(passed))


if __name__ == "__main__":
    sys.exit(main())
