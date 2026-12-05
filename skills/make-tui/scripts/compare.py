#!/usr/bin/env python3
"""Collect matched local PNG, tmux ANSI or plain text frames in a standalone comparison."""
import argparse
import base64
import html
from pathlib import Path
import sys

sys.dont_write_bytecode = True
from preview import render


def frame(path):
    suffix = path.suffix.lower()
    if suffix == ".png":
        data = path.read_bytes()
        if not data.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError(f"Expected a PNG: {path}")
        src = base64.b64encode(data).decode("ascii")
        return f'<img alt="{html.escape(path.name)}" src="data:image/png;base64,{src}">'
    if suffix not in (".ansi", ".txt"):
        raise ValueError(f"Use .png, .ansi or .txt: {path}")
    text = path.read_text(encoding="utf8", errors="replace")
    if suffix == ".ansi":
        # Only take the safe spans produced by our sibling renderer.
        text = render(text).split("<pre>", 1)[1].rsplit("</pre>", 1)[0]
    else:
        text = html.escape(text)
    return "<pre>" + text + "</pre>"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="new .html path")
    parser.add_argument("--row", action="append", nargs="+", required=True,
                        help="state label followed by two or three matching frame paths")
    parser.add_argument("--labels", nargs="+", help="column names, default A B Final")
    args = parser.parse_args()
    count = len(args.row[0]) - 1
    labels = args.labels or ["A", "B", "Final"][:count]
    if count not in (2, 3) or len(labels) != count or any(len(r) != count + 1 for r in args.row):
        parser.error("use the same two or three columns for each row and its labels")
    if args.output.suffix.lower() != ".html":
        parser.error("choose a new .html output")
    parts = ["""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>Terminal comparison</title><style>
body{margin:2rem;background:#f5f5f2;color:#19212b;font:16px system-ui}
h2{margin:2rem 0 .6rem}section{display:grid;gap:1rem}
figure{margin:0;min-width:0}figcaption{margin-bottom:.4rem}
div{overflow:auto}img{display:block;max-width:100%}
pre{margin:0;background:#12151a;color:#e5e7eb;font:16px/1.22 Menlo,Consolas,monospace;font-variant-ligatures:none}
input:checked~main section{grid-template-columns:1fr}
input:checked~main img{max-width:none}
@media(max-width:760px){main section{grid-template-columns:1fr}}
@media print{input,label{display:none}section{break-inside:avoid}}
</style>""", "<style>section{grid-template-columns:repeat(%d,minmax(0,1fr))}</style>" % count,
             '<input id="full" type="checkbox"><label for="full">Stack at actual size</label><main>']
    for title, *paths in args.row:
        parts.append("<h2>" + html.escape(title) + "</h2><section>")
        for label, path in zip(labels, paths):
            parts.append("<figure><figcaption>" + html.escape(label) +
                         "</figcaption><div>" + frame(Path(path)) + "</div></figure>")
        parts.append("</section>")
    parts.append("</main></html>")
    with args.output.open("x", encoding="utf8") as out:
        out.write("".join(parts))
    print(args.output)


if __name__ == "__main__":
    main()
