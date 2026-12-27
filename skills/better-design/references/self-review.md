# Review the real result

Open actual captures. At thumbnail size, what wins attention? At working size, check the hardest crop, type, edges, focus and legibility. Compare the weakest view with a relevant peer. Operate the primary journey and a difficult state. Try returning, interrupting or correcting it. Check keyboard focus, enlarged text, contrast and motion preferences as relevant. For applications use `app-review.md`. A capture cannot prove interaction.

**Subtraction pass.** Try the same task with a redundant label, repeated status, divider or decoration removed. Compare both renders. Keep what helps someone understand, act, recover or recognize the product. Preserve useful instructions, accessibility cues and deliberate character. Remove only what adds nothing.

Judge purpose, usability, visual craft and distinctiveness by what you can see and do. Compare unrelated open designs with `patterns.md` and preserve consistency within a product. Identify the weakest decision. Fix concrete problems within scope, rerun affected checks and keep concise private evidence. Give the user the working entry, assumptions and unverified limits. A focused repair needs only the affected checks. Keep a short private record of what you saw, what you tried, the outcome and any unresolved limit. A screenshot or command exit alone cannot establish that someone completed the task.

## Verification tools

Run the project's build, lint and E2E checks. Prefer the most relevant change over a list of minor tweaks. If a comparison is inconclusive, keep the simpler solution and explain what remains uncertain. From the skill directory, use trusted local targets and keep output outside the deliverable.

- **Static web build.** Run `node scripts/finish.mjs <built-folder> --out <private-folder>`. Include `--app` for software, `--motion` for animation or WebGL, and `--components rules.json` for a project profile. Inspect the reported attempt's `review.html` and actual images, including `compact.png` at 320px. Check marked controls in the live UI. After a change rebuild and rerun. Repeat the same command with `--verify` just before handoff. It checks the build, options and evidence for changes. It cannot check your judgment, external assets or the success of a user action.
- **Running web app or route.** Run `node scripts/check.mjs <folder-or-css>` and `node scripts/look.mjs <url> --out <review>` with relevant flags. Recheck the exact route and state after edits. A local folder receipt does not cover a server or a native target.
- `node scripts/audit.mjs <attempt-or-native-snapshot> [rule-id]` summarizes signals. Request one ID for locations. Keep the full report out of context. REVIEW asks a question, CLEAR covers the sample and UNSAMPLED is unknown. Investigate failures separately.
- For component requirements read `component-checks.md`. Use `--components rules.json` on the browser command or run `node scripts/measure.mjs snapshot.json rules.json` on a real platform observation. Preserve the evidence and rerun command. Missing evidence remains unverified.
- `node scripts/structure.mjs review-a review-b --out private.html` compares website outlines and captures. `node scripts/compare.mjs reference.png build.png --out pair.html` compares local images, optionally with `--widths 390,390`. Choose new filenames.

For native work exercise the actual target with its tools. Verify crossings in mixed projects. Investigate failures and false positives against the rendered state. Scripts cannot choose the design.
