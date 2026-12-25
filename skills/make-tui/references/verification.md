# Verify the real journey

Before implementation identify the likely failures and the observable result of the key sequence. Prefer an end-to-end run with a disposable fixture. Use the project's own build and checks. A view test gives precise state and clock control. A PTY catches raw input, decoding, startup, resizing and exit. Inspect styled frames at actual cell proportions. Plain snapshots miss contrast and focus. A source review alone cannot establish appearance.

1. Start from the documented command. Check the first useful frame, perform the defining action, verify its consequence and navigate back. For persistence restart and reread. Try a failure and recovery. Check every advertised primary binding, including text entry with shortcut characters where relevant.
2. Shrink and grow the same session mid-task. Try a typical 80×24, a constrained split such as 52×16, and a wide or short window. Inspect last rows, overlaps, cursor, selected values, scroll position, empty states, color-independent cues and stale cells. Check real target emulators for glyphs, light/dark, SSH or image protocol claims.
3. Quit and separately interrupt. Verify exit status and terminal restoration (compare stty -g before/after on the same PTY and type in the returned shell). Exercise redirected streams with a timeout. Check for stray escapes, prompts, hanging workers and mixed diagnostics. Do only applicable checks and identify gaps.
4. Save the fixture or seed, exact command, versions, keys, sizes, observations, and before/after screens. Keep failures alongside repairs. Redact before sharing. Include a one-command replay when possible.

## Guard the useful behavior

Before redesign, record what already works. Include quiet advantages such as direct shortcuts, exact error locations, focus return, repeated exports and machine output. For a new project, use the better behavior from each working study as the baseline. Replay the same task with the same data after visual edits. Count extra steps, lost context and information pushed off screen. Correct accidental losses. Report deliberate tradeoffs.

For potentially large inputs compare first useful result, interaction latency and resource use with a representative existing path. Use comparable sizes, alternating runs and observed medians. Separate waiting, parsing, search, formatting and drawing before attributing a slowdown. Profile unexpected regressions. Avoid reformatting every record on every keystroke. Batch work, draw visible ranges and keep input responsive. Fast paths must retain Unicode, redaction and control escaping. Exercise ordinary and adversarial inputs through the real program.

## Verify what the screen represents

Select checks that can disprove success for this particular tool. Save the inputs and an independent observation alongside the frames.

- For a search or collection, seed distinguishable early and late records beyond the initial viewport and default page limit. Compare actual IDs, counts and full values with the underlying source. Include missing values, duplicates and non-ASCII text where relevant.
- For a live tool, cause a real change during inspection. Show which record stayed selected, what arrived and whether catch-up restores the right context. Exercise failure and recovery. For a moving editor, edit one target while the live position crosses it and inspect the saved result.
- For file output, follow the destination and failure checks in [commands](commands.md#protect-inputs-and-previous-results). Decode or reopen the artifact independently. Check a meaningful property such as ordering, duration, dimensions or a specific edit. For a read-only tool compare source state before and after.
- For potentially sensitive records, put harmless unique markers in representative nested fields. Check visible details, diagnostics and saved evidence for leakage. Check temporary storage separately if making a storage claim. Report the actual boundary tested. Never use a real secret as a marker.

## Optional replay helper

Python 3.9+ and modern tmux on Unix. Run from the app directory with a trusted command and disposable data. A private socket isolates tmux sessions only. The app has your normal filesystem and network access. Commands, inputs and captures are recorded. Keep secrets out. Use a new evidence directory each time.

```json
{"size":[80,24],"timeout":5,"steps":[
  {"expect":"Items"},{"shot":"open"},{"key":"Down"},{"expect":"Second item"},
  {"size":[52,16]},{"shot":"small"},{"size":[100,30]},{"shot":"back"},
  {"key":"q"},{"exit":0}
]}
```

Adapt to the app, save as journey.json and run `python3 /path/to/make-tui/scripts/replay.py journey.json evidence -- node app.ts`. Use the local Python wrapper if required. The final exit is mandatory. Use the actual contract, for example 130 for a handled Ctrl+C in tui 0.2.0, and check ordinary quit separately. Each step has one field. Key uses tmux names such as Enter, Escape or C-c. Text sends literal keystrokes, not bracketed paste. Wait takes milliseconds. Expect polls a Python regex on the visible text for up to timeout seconds. Assert distinctive postconditions, not text already present. Shot saves text, styled ANSI and a local HTML preview from one emulator capture. Open the HTML at normal scale and inspect the active state. It approximates common SGR colors and attributes with a fixed dark palette. Fonts, block seams, cursor, advanced graphics and terminal defaults can differ. The report records completed steps or the first failure. Inspect the pictures yourself. Treat ANSI from untrusted sources as unsafe to print. Snapshots do not prove pixel rendering, timing, cursor restoration or clipboard delivery. Use the host harness for inline prompts, signals, mouse, paste, terminal-specific features or systems without tmux.

Record TERM, COLORTERM and whether NO_COLOR was set. An inherited nonempty NO_COLOR can turn a color review into a monochrome test. Exercise both intentionally with per-process overrides. Keep the user's environment intact.

For a design comparison, capture equivalent achievements. For example, compare both games immediately after their first earned reward as well as during play. If one journey stops earlier, say so. A single pleasing frame can conceal a weak transition or an unusable next step.

## Optional comparison sheet

Use Python 3.9+ with the bundled helper from the app directory. Each row takes a state name and two or three existing captures in the same order. Use fictional or redacted material. The offline HTML embeds everything you pass to it and refuses to replace an existing file.

```sh
python3 /path/to/make-tui/scripts/compare.py review.html \
  --row Working a.png b.png final.png \
  --row Compact a-small.png b-small.png final-small.png
```

Open the sheet and inspect the frames. The checkbox stacks them at actual size. Prefer PNG for visual comparisons. Match source grid sizes and rendering settings. The helper also accepts plain .txt and styled .ansi from the replay helper. Its ANSI support approximates static cell styles, not arbitrary raw cursor streams. Use any equivalent comparison method if it fits the project better. A generated sheet alone does not count as inspection.

### Text and resize

Use the [multilingual text checks](text.md) on real data paths. Resize an active editor between the final keystroke and submission. Compare the exact result with a no-resize run. Test a wide glyph at the last cell, a combined character deletion, and mixed-direction identity. Capture native rendering limitations separately from data corruption.

## Compare the same fixture across capabilities

Define stable facts and a selected record before capturing. Keep the query, account substitute, input data, time and starting state fixed. For a deterministically replayed program, collect matched screenshots and plain text from wide, narrow, monochrome and ASCII modes where supported. Capture the actual redirected bytes separately. Verify navigation, resize, recovery, interrupt and shell cleanup in the host journey.

Run `python3 scripts/matrix.py matrix.json` from this skill with Python 3.9+. The tool reads saved files, never launches a program and never replays escape sequences. Use paths below the manifest folder. Supply the hash of the fixture actually used by each observation, recorded at capture time. Replace the example hash with that observation.

```json
{
  "fixture":"records.json", "modes":["wide","narrow","mono","ascii","redirect"],
  "sizes":{"wide":[120,35],"narrow":[46,18]},
  "states":{"result":{"facts":["North: 17","South: 32"],"order":["North","South"],"focus":"> South"}},
  "cases":[
    {"state":"result","mode":"wide","size":[120,35],"plain":"wide.txt","fixtureSha256":"replace"},
    {"state":"result","mode":"narrow","size":[46,18],"plain":"narrow.txt","fixtureSha256":"replace"},
    {"state":"result","mode":"mono","size":[80,24],"plain":"mono.txt","ansi":"mono.ansi","fixtureSha256":"replace"},
    {"state":"result","mode":"ascii","size":[80,24],"plain":"ascii.txt","fixtureSha256":"replace"},
    {"state":"result","mode":"redirect","plain":"stdout.txt","fixtureSha256":"replace"}
  ]
}
```

For the replay helper, optionally name a stable input file in the journey's `fixture` field, relative to the journey directory. The helper records its SHA-256, the pane size and a hash of each plain capture. Use the matching rows of `result.json` → `captures`, add the observed `mode`, and prefix capture paths relative to the matrix manifest. Confirm that the host actually used the same fixture. Redirected output must come from the command outside tmux.

Use the actual supported modes. A state can name a `modes` subset for a different contract, such as JSON output. Set `json: true` on its redirected case to check that the entire stream parses. Verify structured fields using the host's data assertions. Plain snapshots must come from a terminal emulator. The monochrome case also needs its captured styled pane so explicit colors can be detected. Record the actual size. A declared size or a plain file cannot prove the program handled a resize correctly.

Use unambiguous complete fact strings and order markers. Supply `focus` only when the marker is visible in the text. For a highlight-only selection, prove focus using the host's semantic observation and real action. Where a display legitimately paginates or abbreviates, compare an identified detail state rather than forcing identical visible text. A literal match alone does not prove the right column alignment or accessible interaction. Exit 2 means incomplete evidence, 1 a mismatch and 0 means the supplied checks passed.
