# Soundings

An original, playable study for [Make Game UI](../../skills/make-game-ui/SKILL.md). A rescue cutter receives three calls. Decide which crossing is safe, review the order, steer three legs and get the crew aboard. The [research comparison](comparison.md) and [failure cases](acceptance.md) explain what the study is testing.

| Plot a course on the chart | Answer a call on the radio |
| --- | --- |
| [![A chart shows one plotted course, a crossed shoal and a change of bearing](../../.github/assets/game-ui/01-chart.webp)](../../.github/assets/game-ui/01-chart.webp) | [![The same decision arranged by radio time beside a rescue cutter](../../.github/assets/game-ui/02-radio.webp)](../../.github/assets/game-ui/02-radio.webp) |
| **Correct a wrong heading** | **Understand a denied route at 960×600** |
| [![The helm asks for twenty degrees to starboard](../../.github/assets/game-ui/08-off-course.webp)](../../.github/assets/game-ui/08-off-course.webp) | [![Large text spells out the depth shortfall on the blocked course](../../.github/assets/game-ui/14-large-denial.webp)](../../.github/assets/game-ui/14-large-denial.webp) |

Select a preview to inspect it at capture size. The previews are compressed for display. Measurements use the original PNGs.

## Play in Godot

Use the standard Godot 4.8 editor binary. Open [project.godot](soundings/project.godot) and run the project, or run these commands from the repository root. The first command imports textures and fonts. The second needs a graphical display. Nothing is fetched at runtime.

```sh
project="$PWD/benchmarks/game-ui/soundings"
godot --headless --editor --path "$project" --import
godot --path "$project" --resolution 1600x900
```

| Action | Keyboard | Controller with Xbox labels |
| --- | --- | --- |
| Choose a call | Up / Down | D-pad |
| Switch between chart and radio | Tab | Y |
| Review, depart, advance or return | Enter | A |
| Back out of review or recall the vessel | Esc | B |
| Turn five degrees | Left / Right | D-pad left / right |
| Toggle large type | F | X |
| Stress the layout with longer place names | L | Keyboard diagnostic |

Point to a call or use the bottom controls. Click a call to review it. Releasing outside cancels the click. The crossing to **Needle Bar** is 0.4 m too shallow. Try it, go back, choose **Crow Haven**, review the cost and depart. Enter the first leg heading east of the current bearing by turning right four times. Advance on 100°, then 080°, then 095°. A wrong heading leaves the cutter on its current leg. Recall abandons this short trip. There is no persistent save, background timer or real transaction.

## Two ways to decide

The chart lets the player point at a place. The radio lets the player answer a call by time. They share the same ship, position, depth, cost and selected call. Switching either way preserves the choice. Only the chart reveals the shape of the next leg. Only the radio shows when each call came in. Cover the mark and the title and the difference remains.

| Borrowed observation | Decision in this game | Cost to inspect |
| --- | --- | --- |
| [Firewatch and Far Cry 2](../../skills/make-game-ui/references/atlas.md#find-a-way-through) treat navigation as handling an object. [Chart No. 1](https://nauticalcharts.noaa.gov/publications/us-chart-1.html) shows how soundings and depth regions share paper. | Give the survey a scale, an engraved coast and one layer of erasable plotting ink. Break the course and cross out the destination on a closed approach. | A full chart takes the horizon away. Reserve it for planning. Check that the deepest texture never erases a destination. |
| [Red Dead Redemption 2](../../skills/make-game-ui/references/red-dead.md) changes how much of the world remains visible as the player's task changes. | Keep the cutter and lighthouse clear while listening. Put the call time and location in the quiet water. The signal lamp supplies the one warm accent. | A long incident description reaches the bright wake. Inspect that exact line in larger type. |
| A heading indicator can show error spatially. A number alone requires arithmetic. | Mark the bow with a line, the target with a triangle and the turn with words. A wrong advance explains how to correct it. | When the target is off the scale, the written course and signed direction must remain useful. |

The chart is the first screen because this task is about selecting a safe approach. The radio is faster to scan for a known call time. This is a design judgement from the prototype. No comparative player study was run.

## Repeat the inspection

Use a fresh directory on every run. The replay feeds real Godot input events through the viewport. It captures the rendered frames and the corresponding sizes, command rectangles, measured text bounds and game state in `receipt.json`. A failed expectation returns a nonzero exit. Inspect the engine log and the frames as well.

```sh
out="$(mktemp -d)"
for size in 1600x900 960x600 800x540 2100x900; do
  godot --path "$project" --resolution "$size" --audio-driver Dummy \
    -- --replay "$out/$size" --measure || exit 1
  test -s "$out/$size/receipt.json" || exit 1
done
node benchmarks/game-ui/inspect.mjs "$out" "$out/results.json"
echo "$out"
```

On a Linux machine without a desktop, use Xvfb with a screen larger than the game window. For example, prefix the graphical command with `xvfb-run -a -s "-screen 0 2600x1500x24"`. Keep the actual render driver. A headless import cannot supply the final screenshots.

A separate 960×600 Linux desktop run used X11 mouse and keyboard events. It exercised the chart, radio, denial, cancelled click, review, departure, the next leg, crew recovery and the restored call. The nine desktop captures were repeatable across runs. Godot exited normally with its built-in frame limit. Use the engine's quit path after the test. Destroying the X11 window from outside the process interrupted the renderer in an earlier harness run.

The replay caught two bugs. A release that arrived before a matching hover update could select a different screen. The fix checks both ends of the click and the current surface. Independently scaled radio rows shared a tiny sliver of input at 960×600. Their shared edges now resolve to the same pixel. Visual review also moved a heading needle off the numerals and cleared survey marks around the vessel.

### What was measured

In the measured run, [inspect.mjs](inspect.mjs) exercised the [installed-format contrast command](../../skills/make-game-ui/references/measurement.md) against 17 states at each of four sizes. Use Node 22.20 or newer. Give the inspector a third argument pointing to an installed `make-game-ui` folder to verify that copy. Omit `--measure` and the inspector for a shorter interaction-only run.

The run used Godot 4.8 stable, Linux ARM64, X11, Mesa llvmpipe and software OpenGL rendering under Xvfb. It supplied keyboard, gamepad and mouse events through the actual game viewport. Each size passed 91 checks including restoring every measured frame byte for byte after its two auxiliary captures. [The receipt summary](verification.json) includes source capture digests. Different fonts, graphics drivers or engine versions can change pixel coverage.

| Window | States | Named text regions | Solid interior samples | Lowest sampled ratio |
| --- | ---: | ---: | ---: | ---: |
| 1600×900 | 17 | 278 | 337,204 | 5.16:1 |
| 960×600 | 17 | 278 | 98,365 | 5.24:1 |
| 800×540 | 17 | 278 | 59,119 | 5.15:1 |
| 2100×900 | 17 | 278 | 337,204 | 4.93:1 |

All 1,112 regions contained a measurable stroke interior. The 831,892 samples passed the chosen 4.5:1 comparison. Only named text in the replay is measured. Decorative soundings, unlabelled geometry and the shapes of the controller icons require visual inspection. The all-white stress shot deliberately substitutes a white field for the sea. It is a controlled extreme outside regular play.

Three results changed the art.

- At 1600×900 an outline around **Bell Head** left the chart ink visible behind the letters in the backing pass. Reserving blank paper and controlling the ink beneath the full name lifted the minimum sampled ratio from 1.00:1 to 5.70:1. The initial value compares the stroke to the hidden field and does not measure the surrounding outline.
- On the all-white shot at 1600×900 the **Closed** label reached 2.03:1. Extending the local backing through the final word and enlarging that label brought its minimum to over 5.5:1.
- At 800×540 the controller **X** in the closed-chart view had no samples at the mask threshold. Enlarging the key lettering produced 15 solid samples. The threshold stayed fixed. Actual controller viewing distance and readability still need a player trial.

The [scene](soundings/main.gd) owns routing and the exercise. [Presentation](soundings/presentation.gd) owns layout, [survey drawing](soundings/survey.gd) places marks on a [procedural coast](soundings/survey.gdshader), and [the replay](soundings/replay.gd) supplies the interaction trace. This is a turn-based instrument exercise with a still backdrop. The geography, depths and rescue data are fictional. Never use it for navigation. Physical gamepad feel, screen reader output, player comprehension, HDR and moving sea footage require separate tests.

The [portable C++20 journey](../portable/game_ui.cpp) is independent of this Godot example. It covers an offset second viewport, protected regions, focus recovery and a radio wheel under device changes. Run it with the [native and WebAssembly procedure](../portable/README.md). The two examples do not share a binding.

## Assets

The coast illustration is an original AI-generated background for this study. All map geometry and interface marks are drawn in the project. The typography uses unmodified font files from the following Google Fonts revision, with their licenses beside them.

- [Libre Caslon Text](https://github.com/google/fonts/tree/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/librecaslontext) for the place name and the call details. [License](soundings/fonts/librecaslontext/OFL.txt).
- [Barlow Condensed](https://github.com/google/fonts/tree/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/barlowcondensed) for signal labels, destinations and controls. [License](soundings/fonts/barlowcondensed/OFL.txt).
- [IBM Plex Mono](https://github.com/google/fonts/tree/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/ibmplexmono) for courses, time and measurements. [License](soundings/fonts/ibmplexmono/OFL.txt).

The example lives outside the installable skill. Studying the design does not require importing the prototype into another game.
