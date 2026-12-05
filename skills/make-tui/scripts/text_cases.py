#!/usr/bin/env python3
"""Emit multilingual terminal fixtures or compare two UTF-8 files exactly."""
import argparse
import json
from pathlib import Path
import sys
import unicodedata


def cases():
    return {
        "labels": [
            "București · Țară", "Café", "Cafe\u0301", "Việt Nam", "İzmir ı I İ i",
            "Ελληνικά", "Українська", "Հայերեն", "ქართული", "አማርኛ",
            "東京・カタカナ", "简体中文／繁體中文", "한글", "한",
            "العَرَبِيَّة ١٢٣", "עברית (42)", "فارسی می\u200cروم", "اردو",
            "हिन्दी क्ष", "বাংলা", "தமிழ்", "తెలుగు", "ಕನ್ನಡ", "മലയാളം", "සිංහල",
            "ภาษาไทย", "ລາວ", "ខ្មែរ", "မြန်မာ", "नेपाली", "ਪੰਜਾਬੀ", "ગુજરાતી",
            "Kiswahili", "Yorùbá", "Māori", "𐐀 𠮷", "Å Å A\u030a", "· Ω → ①",
        ],
        "mixed": "東京 · Cafe\u0301 · مرحبا 42 · שלום · हिन्दी · 👩🏽\u200d💻",
        "path": "測試 folder/Ședință — ملف 42 (東京).txt",
        "single_cluster": ["e\u0301", "a\u0323\u0302", "界", "한", "🇷🇴", "👍🏾",
                           "👩🏽\u200d💻", "👨\u200d👩\u200d👧\u200d👦", "✈\ufe0f", "1\ufe0f\u20e3"],
        "boundaries": ["a" * n + t + "|END" for n in (15, 39, 55, 79)
                       for t in ("界", "e\u0301", "👩🏽\u200d💻")],
        "controls": ["row\nnext\tcolumn", "old\rnew", "name\u202egpj.exe\u202c",
                     "x\u2067abc\u2069y", "x\x1b[31mred\x1b[0m", "a\x9bb", "x\x00y"],
    }


def compare(paths):
    a, b = (p.read_bytes().decode("utf-8") for p in paths)
    result = {"exact": a == b, "expected_codepoints": len(a), "actual_codepoints": len(b)}
    if a != b:
        i = next((i for i, pair in enumerate(zip(a, b)) if pair[0] != pair[1]), min(len(a), len(b)))
        result["first_difference_zero_based"] = i
        result["canonically_equivalent"] = unicodedata.normalize("NFC", a) == unicodedata.normalize("NFC", b)
        for label, value in (("expected", a), ("actual", b)):
            result[label] = f"U+{ord(value[i]):04X}" if i < len(value) else "end"
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", nargs=2, metavar=("EXPECTED", "ACTUAL"), type=Path)
    args = parser.parse_args()
    try:
        result = compare(args.compare) if args.compare else cases()
    except (OSError, UnicodeError) as exc:
        print(ascii(str(exc)), file=sys.stderr)
        return 2
    print(json.dumps(result, ensure_ascii=True, indent=2))
    return int(result.get("exact") is False)


if __name__ == "__main__":
    sys.exit(main())
