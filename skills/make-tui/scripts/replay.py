#!/usr/bin/env python3
"""Replay trusted local TUI journeys in a private tmux server. See verification.md."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import tempfile
import time
import sys

sys.dont_write_bytecode = True
from preview import SGR, render


def size(value):
    if not isinstance(value, list) or len(value) != 2 or any(
        type(n) is not int or not 1 <= n <= 1000 for n in value
    ):
        raise ValueError("size needs [columns, rows] in 1..1000")
    return ["-x", str(value[0]), "-y", str(value[1])]


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("journey", type=Path)
    p.add_argument("out", type=Path, help="new evidence directory")
    p.add_argument("command", nargs=argparse.REMAINDER, help="-- executable [args...]")
    args = p.parse_args()
    cmd = args.command
    if cmd[:1] == ["--"]:
        cmd = cmd[1:]
    if not cmd:
        p.error("supply a command after --")
    spec = json.loads(args.journey.read_text())
    steps = spec["steps"]
    if not steps or set(steps[-1]) != {"exit"}:
        p.error("end the journey with an expected exit status")
    report = dict(command=cmd, journey=spec, passed=False, observed=[], captures=[])
    fixture = None
    if "fixture" in spec:
        root = args.journey.resolve().parent
        fixture = (root / spec["fixture"]).resolve()
        if not fixture.is_relative_to(root) or not fixture.is_file():
            p.error("fixture must name a local file beside or below the journey")
        report["fixtureSha256"] = hashlib.sha256(fixture.read_bytes()).hexdigest()
    args.out.mkdir(mode=0o700, parents=True, exist_ok=False)
    env = {k: v for k, v in os.environ.items() if k not in ("TMUX", "TMUX_PANE")}
    with tempfile.TemporaryDirectory(prefix="tui-", dir="/tmp") as tmp:
        server = ["tmux", "-S", tmp + "/socket", "-f", "/dev/null"]

        def tm(*words):
            return subprocess.check_output(server + list(words), env=env, timeout=5).decode("utf8", "replace")

        def capture(i, label):
            stem = args.out / ("%02d-%s" % (i, label))
            ansi = tm("capture-pane", "-peN")
            plain = "\n".join(line.rstrip(" ") for line in SGR.sub("", ansi).split("\n"))
            stem.with_suffix(".html").write_text(render(ansi), encoding="utf8")
            stem.with_suffix(".ansi").write_text(ansi)
            stem.with_suffix(".txt").write_text(plain, encoding="utf8")
            if fixture is not None:
                capture_size = tm("display-message", "-p", "#{pane_width} #{pane_height}").split()
                report["captures"].append({
                    "state": label, "size": [int(n) for n in capture_size],
                    "plain": stem.name + ".txt", "ansi": stem.name + ".ansi",
                    "fixtureSha256": hashlib.sha256(fixture.read_bytes()).hexdigest(),
                    "plainSha256": hashlib.sha256(plain.encode("utf8")).hexdigest()
                })
            return plain

        try:
            report["tmux"] = tm("-V").strip()
            tm("new-session", "-d", "-s", "trial", *size(spec.get("size", [80, 24])), "sleep 3600")
            tm("set-option", "-g", "status", "off")
            tm("set-option", "-g", "default-terminal", "tmux-256color")
            tm("set-option", "-w", "remain-on-exit", "on")
            tm("resize-window", *size(spec.get("size", [80, 24])))
            tm("respawn-pane", "-k", "-c", os.getcwd(), "/bin/sh", "-c", "exec " + shlex.join(cmd))
            for i, step in enumerate(steps):
                op, value = next(iter(step.items()))
                if len(step) != 1:
                    raise ValueError("one operation per step")
                if op == "key":
                    tm("send-keys", "--", value)
                elif op == "text":
                    tm("send-keys", "-l", "--", value)
                elif op == "size":
                    tm("resize-window", *size(value))
                elif op == "wait":
                    time.sleep(float(value) / 1000)
                elif op == "shot" and re.fullmatch(r"[A-Za-z0-9_-]+", value):
                    if not capture(i, value).strip():
                        raise RuntimeError("blank screen")
                elif op in ("expect", "exit"):
                    deadline = time.monotonic() + float(spec.get("timeout", 4))
                    while True:
                        state = tm("display-message", "-p", "#{pane_dead}:#{pane_dead_status}:#{pane_dead_signal}").strip()
                        if op == "exit" and state == "1:%d:" % value:
                            break
                        if op == "expect" and state.startswith("0:") and re.search(value, tm("capture-pane", "-p")):
                            break
                        if state.startswith("1:") or time.monotonic() >= deadline:
                            raise RuntimeError("step %d failed %r (dead:status:signal %s)" % (i, step, state))
                        time.sleep(.04)
                else:
                    raise ValueError("invalid step %r" % step)
                if op != "exit":
                    if tm("display-message", "-p", "#{pane_dead}").strip() == "1" and op not in ("key", "text", "wait"):
                        raise RuntimeError("process exited early")
                    if op in ("key", "text", "size"):
                        time.sleep(.12)
                report["observed"].append(step)
            report["passed"] = True
        except Exception as error:
            report["error"] = str(error)
            try:
                capture(len(report["observed"]), "failure")
            except Exception:
                pass
            raise
        finally:
            (args.out / "result.json").write_text(json.dumps(report, indent=2) + "\n")
            try:
                subprocess.run(server + ["kill-server"], env=env, capture_output=True, timeout=5)
            except OSError:
                pass
    print("PASS", args.out)


if __name__ == "__main__":
    main()
