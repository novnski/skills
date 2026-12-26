# Editable art and playable games

The [source map](sources.md) separates the research from the original [prompts](prompts/). The two small exercises below test the **installed helpers and handoff**. They supply their own geometry and game. They cannot tell whether an agent builds better art with the skill.

## Failure cases to exercise

- Packaging can omit a script, reference or route. List the source and install into a new project. Read the installed entries, compare the packaged files to the source, and run the installed paths below.
- A prop can look grounded in a front view yet lift halfway through a shot. Stored faces omit bevels. A missing marker, empty surface, bad units or invalid tolerance cannot count as a pass. Reopen the saved source in a new process. Expect the first take to miss at frame 12, the repair to restore all three contacts and the GLB to retain the measured size and materials.
- A bone can move without the skin, a blink can arrive without its keys and the clip can shift or lose its return pose. Test a simple weighted forearm and eyelid proxy through a separate animated GLB. At 24 fps check the actual mesh at ticks 0, 6 and 12 against the expected rest, bent and restored states. Require one root, a half-metre reach at the bend and a closing then reopening lid. This checks animation transport. Human anatomy, retargeting quality and Unreal playback need separate checks.
- A showcase can skip a locked gate, swallow a reset or omit the return journey. A planted foot can slide even on a platform that moves correctly. A good median can hide hitches. Reject empty, truncated, nonnumeric or mismatched observations. Require a real keyboard run and compare both the on-screen states and the recorded events. Separately replay synthetic timings and contacts with known failures.
- A valid trace cannot prove successful rendering, correct collision or independent review. Keep a missing metric unknown. A fixture that unexpectedly passes a known failure invalidates the check.

## Repeat locally

Run from this checkout. Use an empty absolute output directory outside the repository. `DCC` is the path to a compatible Blender or Angelo background executable. The browser exercise needs an **existing** Playwright or playwright-core module with its matching Chromium. Set `PLAYWRIGHT` to its absolute entry file if it is outside module resolution. No downloads, live scene access or project configuration changes are required.

```sh
repo="$PWD"
out="$(mktemp -d)"
suite="$repo/benchmarks/3d-games"
npx skills@latest add . --list
(cd "$out" && npx skills@latest add "$repo" --skill make-3d make-games creative-director --agent codex --project -y && npx skills@latest list --project)
for skill in make-3d make-games creative-director; do
  diff -r "$repo/skills/$skill" "$out/.agents/skills/$skill" || exit 1
done
node "$suite/replay.mjs" "$out" art
node "$suite/replay.mjs" "$out" game
```

Use a fresh directory per run. Inspect both PNGs, the saved sources, the export readbacks, the browser captures and the JSON reports. The art exercise uses short CPU previews and a separate animation exchange. The game exercise uses a local file, two viewports, keyboard inputs and a deliberate broken gate. Its timing and contact fixtures are **invented numbers**, independent of the browser. A browser exercise does not test an engine build or a physical input device.

## Assess an actual build

Choose one prompt and its matching contract. Keep this evaluation guide, the replay sources, reference answers and prior results out of the builder's context. Follow the [saved comparison protocol](../creative-review/README.md). Freeze the request and assets, permissions, package versions, model and effort, seed, machine, starting project, renderer, capture path and budget. Run clean independent attempts when authorized. Give only the treatment the skill. Preserve first returns including failures. Track follow-up direction separately. To test **brief specificity**, vary only the brief in a separate experiment.

Have an evaluator reopen the source or play from launch using alternate inputs. Verify the requested hard outcomes separately from visual preference. Compare unnamed, matched views and continuous clips in counterbalanced order. Include a withheld angle or route, the worst frame and one strength worth keeping. Allow a tie, neither or insufficient evidence. Distinguish listener review from waveform checks. Record active, queue and render times separately, plus actual cost when known. Archive the exact artifacts each judgment addresses. Never transfer a vote to a revision. No result is implied by a prompt or a successful helper run.
