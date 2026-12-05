"""Approximate a tmux capture's common SGR styles in inert, offline HTML."""
import html
import re

SGR = re.compile(r"\x1b\[([0-9;:]*)m")
BASE = ("171a20 e06c75 98c379 e5c07b 61afef c678dd 56b6c2 d7dae0 "
        "767e8c ff7a85 b3d98c f5d78f 82bcff de93ed 71d6df ffffff").split()


def palette(i):
    if i < 16:
        return "#" + BASE[i]
    if i < 232:
        cube = [0, 95, 135, 175, 215, 255]
        rgb = [cube[(i - 16) // n % 6] for n in (36, 6, 1)]
    else:
        rgb = [8 + 10 * (min(i, 255) - 232)] * 3
    return "rgb(%d,%d,%d)" % tuple(rgb)


def change(style, codes):
    nums = [int(v or 0) for v in codes.replace("::", ":").replace(":", ";").split(";")]
    while nums:
        n = nums.pop(0)
        if n == 0:
            style.clear()
        elif n in (1, 2, 3, 4, 7, 9):
            style[n] = True
        elif n in (22, 23, 24, 27, 29):
            for key in ([1, 2] if n == 22 else [n - 20]):
                style.pop(key, None)
        elif n in (39, 49):
            style.pop(n - 1, None)
        elif 30 <= n <= 37 or 90 <= n <= 97:
            style[38] = palette(n % 10 + 8 * (n >= 90))
        elif 40 <= n <= 47 or 100 <= n <= 107:
            style[48] = palette(n % 10 + 8 * (n >= 100))
        elif n in (38, 48) and nums:
            kind = nums.pop(0)
            if kind == 5 and nums:
                style[n] = palette(nums.pop(0))
            elif kind == 2 and len(nums) >= 3:
                style[n] = "rgb(%d,%d,%d)" % tuple(nums[:3])
                del nums[:3]


def render(ansi):
    style = {}
    chunks = ['<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" '
              'content="default-src \'none\'; style-src \'unsafe-inline\'"><title>Terminal capture</title>'
              '<style>body{background:#12151a;color:#e5e7eb}pre{font:16px/1.22 Menlo,Consolas,monospace;'
              'font-variant-ligatures:none;width:max-content}</style><pre>']
    for i, part in enumerate(SGR.split(ansi)):
        if i % 2:
            change(style, part)
            continue
        fg, bg = style.get(38, "#e5e7eb"), style.get(48, "#12151a")
        if 7 in style:
            fg, bg = bg, fg
        css = ["color:" + fg, "background:" + bg]
        for key, rule in [(1, "font-weight:bold"), (2, "opacity:.7"), (3, "font-style:italic"),
                          (4, "text-decoration:underline"), (9, "text-decoration:line-through")]:
            if key in style:
                css.append(rule)
        safe = html.escape(re.sub(r"[\x00-\x09\x0b-\x1f\x7f-\x9f]", "", part))
        chunks.append('<span style="' + ";".join(css) + '">' + safe + '</span>')
    return "".join(chunks) + "</pre>\n"
