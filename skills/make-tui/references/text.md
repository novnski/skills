# Multilingual text in terminal applications

Apply to filenames, arguments, paths, search, labels, tables, forms, logs, messages, clipboard, persistence and exports. Choose cases that can actually pass through the product. Add the user's languages and scripts. A hex field can restrict input to hex while still supporting international output paths and error messages.

## Preserve the original

- Keep original data and stable IDs separate from searchable keys and display strings. Decode incremental UTF-8 across reads. Be explicit about invalid bytes. For opaque filesystem names, retain the platform path and provide an escaped reversible representation when needed. Never silently replace, transliterate, trim or normalize the value being sent. Verify the bytes or decoded string at the destination according to its contract.
- Consider canonical normalization and case folding for human search when appropriate. Preserve the original spelling and selection. Distinguish identical display names, visually similar scripts and composed/decomposed forms when they are different records. Locale-sensitive sorting and casing need the requested locale. Test marks, non-Latin digits and names without spaces.
- Separate text events from navigation, resize, focus, mouse, function keys and paste delimiters **before** converting input to characters. With curses, prefer wide-character input and distinguish string text from integer events. An integer key code may map to a printable Unicode character. Resizing mid-draft must leave the entire value unchanged. Support IME-committed strings, multi-character events, split input and bracketed paste. Pasting a newline or shortcut must never confirm a send or run a command unexpectedly.

## Edit and lay out by the right unit

- Use a maintained Unicode grapheme segmenter for editing, selection, truncation and deletion. For example use Intl.Segmenter with grapheme granularity where available. For other runtimes use an equivalent tested library or toolkit. Byte length, code point count, UTF-16 length and regex dot can all split visible characters. Re-segment around edits. Combining marks, flags, variation selectors, skin tones, conjuncts and joined emoji need explicit checks.
- Use the renderer’s terminal cell measurement for complete clusters. Share the same mapping for wrapping, scrolling, caret placement, mouse hit testing and selection. Count style sequences separately. Neither the number of clusters nor East Asian Width alone gives terminal columns. Ambiguous characters, emoji presentation and font fallback vary. Keep wide clusters intact at the right edge, erase their old continuation cells and reserve space for the cursor and ellipsis. Provide horizontal scrolling or a full detail view when clipping would lose meaning. Do not pad inside a cluster.
- Keep text in logical order. Let a capable renderer shape Arabic and Indic scripts and resolve bidirectional runs. Do not reverse strings by hand. Separate untrusted labels from trusted direction-sensitive punctuation, amounts, IDs and action targets. Use directional isolation only where supported. Test mixed RTL/LTR text with numbers, punctuation and paths. For unsupported shaping, bidi or glyphs offer selectable original text, an external viewer or an escaped inspection mode. A font or emulator limitation must never change saved text.
- Prevent terminal injection. Escape unsafe C0/C1, DEL, OSC, cursor commands and untrusted direction overrides on display. Make suspicious invisible controls inspectable on consequential targets. Avoid blanket removal of Unicode format characters. Joiners, non-joiners, variation selectors and combining marks can carry meaning. Keep raw content available safely according to the data contract. Do not print untrusted bytes directly while debugging.

## Choose the implementation early

Use the platform’s maintained segmenter. Examples include JavaScript Intl.Segmenter, Swift Character, Rust unicode-segmentation and Python regex with `\X` where that dependency is available. Verify the installed Unicode version against the target scripts. Python str.isprintable rejects meaningful format characters. General category Cf includes both unsafe direction controls and legitimate joining characters. Filter dangerous controls explicitly and keep rendering escapes separate from the underlying string.

For example, this JavaScript operation removes one cluster at the **end** of a draft. For a movable caret use segment indices on both sides of the caret, snap to a boundary and recompute after the edit. These indices are UTF-16 offsets for string slicing. Measure terminal cells separately.

```js
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" })
function backspaceAtEnd(draft) {
  if (!draft) return draft
  const last = segmenter.segment(draft).containing(draft.length - 1)
  return draft.slice(0, last.index)
}
```

In a constrained stack, check the available runtime and system libraries before committing to an approach. If a complete segmenter is unavailable, preserve raw input and offer a supported external editor for complex text. Disclose the limitation. Never silently claim cluster-safe editing from a hand-built heuristic.

## Generate repeatable editor journeys

For a tmux-compatible app, start with one working replay that opens a field, enters text, submits once and exits. Replace just its literal text step with `{"text":"{INPUT}"}`. Use the actual app's keys. Run `python3 scripts/text_journeys.py template.json new-directory`. Each case includes a keys.json for `scripts/replay.py` and the exact expected UTF-8 field, without a trailing newline. Use fresh disposable state per case. Read the persisted field through an independent path into a file named actual, then run `python3 scripts/text_cases.py --compare expected actual` in that case using the absolute helper path. Check destination and write count as well. Replaying keys alone cannot pass the check.

For another harness use equivalent cases. Test ordinary input, the same text across resize, joining and direction marks, long fields near an edge, and deletion followed by a sentinel. Include Hangul Jamo, regional indicators, combining sequences, Indic conjuncts, variation selectors and joined emoji. The deletion result must be exactly `AZ`. Respect deliberate field limits, test the largest valid case and check explicit rejection without mutation. Keep the results with the delivery.

## Verify the public path

Run `python3 scripts/text_cases.py` from the skill directory for an ASCII-safe JSON corpus. Decode its strings in the harness. The controls group is adversarial data for isolated fixtures only. Never paste those control cases into a shell. The single-cluster group supplies deletion probes. Extend the corpus for the product and host.

1. Feed representative text through real arguments, pipes, search and keyboard entry or paste. Confirm your harness delivers the intended UTF-8 with a plain echo receiver first. Use a real PTY or installed terminal and an independent readback. A multiplexer or screenshot renderer can itself alter text.
2. Place a cluster across a wrap boundary, scroll, edit next to it and delete it with one Backspace. Shrink and grow **while composing**, cancel once, then submit once. Check that no shortcut fired, that the destination and parent are right and that the exact draft survived. Try duplicate names and a multilingual path. Compare JSON after decoding. Check saved files and reopen the item.
3. For an exact string check, write expected and observed UTF-8 to separate disposable files with no added newline. Run `python3 scripts/text_cases.py --compare expected actual`. A mismatch exits 1, even for canonically equivalent strings. Use only synthetic data in reports.
4. Inspect native rendering at normal and narrow widths, including the last column, adjacent rows, mixed direction, disconnected marks, missing glyphs, stale halves and caret position. Try the actual target terminals, fonts and locales when available. Record what was exercised, what failed and what remains unverified. Separate screen appearance, editing and exact transport. Never claim universal language support from a sample.

See [Unicode text segmentation](https://www.unicode.org/reports/tr29/), [East Asian Width and terminal caveats](https://www.unicode.org/reports/tr11/), [bidirectional text](https://www.unicode.org/reports/tr9/) and [emoji sequences](https://www.unicode.org/reports/tr51/).
