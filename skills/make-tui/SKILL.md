---
name: make-tui
description: "Design, build, improve or review command-line tools (CLIs) and interactive terminal apps (TUIs). Turn a website URL, desktop app, API, existing CLI or source repository into a usable command-line interface, with an optional keyboard UI. Use for standalone CLIs, shell automation interfaces, JSON output, inline prompts, REPLs, live monitors, editors, terminal games and text graphics. Includes Vercel Labs tui, scriptc and cross-stack testing. Skip routine shell command execution and web pages that only imitate terminals."
license: MIT
metadata:
  author: novnski
  version: "0.8.0"
---

# Make TUI

Start with the task someone should be able to finish from their terminal. Honor the requested stack, scope and existing conventions. For reviews, give reproducible findings. For a small change, preserve neighboring behavior.

## Text is part of the working contract

For free-text editing, choose a runtime with maintained extended grapheme segmentation **before** building. If packages are unavailable and the stack is open, prefer a runtime with this built in, such as modern JavaScript with `Intl.Segmenter`. Use the [text guide](references/text.md) now. Never approximate editing with code point slicing, printable-only filtering or a list of combining ranges. Preserve joiners and non-joiners. Handle terminal events outside the text path.

Before delivery, type mixed scripts and joined emoji through the actual editor, resize during composition and compare the exact stored or sent value. Exercise one Backspace on each cluster in the supplied cases. Repair mismatches and repeat. Use `scripts/text_journeys.py` or equivalent end-to-end automation. Report any remaining failures explicitly. A successful ASCII journey cannot establish this.

## Choose the work

- **Existing product, URL, app, API or repository.** Start with `references/adapters.md`, including for a scene inspector or simulation replay. Discover the real operations, choose an authorized integration surface and prove one useful round trip before expanding. A bare URL can be a starting point. Explain any limits on coverage.
- **CLI, with or without an interactive view.** Read `references/commands.md`. Treat a standalone CLI as a complete deliverable. Design the invocation, human output, errors and automation path. Read a real success and failure at terminal width. Verify that someone can act on the report and safely repeat the command. For a substantial human report or visual export, compare two treatments of the same real result and apply `references/finish.md`. Use the relevant text, color and review guidance in `references/components.md`. Check any generated artifact at its intended size. Stop there for CLI-only requests. Skip the terminal design guides and screen checks.
- **Both.** Use one set of domain operations for commands and interaction. Keep plain commands directly callable. Verify that work begun in one interface can be inspected or continued in the other.
- **Interactive terminal.** A question can live below the shell prompt. A repeated command language may want history and completion. A full screen earns its space through navigation, live feedback or spatial interaction. Build the requested experience. Keep useful pipe and batch paths intact.

When choosing a stack or looking for equivalents, see `references/stacks.md`. For Vercel Labs TypeScript tui read `references/tui-sdk.md` for the documentation map, app loop, optional agent access, testing and native delivery. Use existing framework conventions when extending a project.

## Design an interactive surface

For substantial original work, read `references/visual-review.md`, `references/craft.md` and the relevant parts of `references/components.md`. Even with a short prompt, explore the subject before settling on a shell. Render two different working ideas on the same task. Inspect their actual appearance and use both. Then revise the stronger one using the best criticism you can support. Save comparable evidence of the alternatives and the delivered result. Keep this within the current session. No outside critique or prior designs are required.

For a focused change, preserve the surrounding language and use just the relevant component guidance. For animated state changes, graphics or performance measurement read `references/rendering.md`. When working under `creative-director`, keep the terminal in charge of input, cell geometry and shell output. A quiet tool and an expressive experience can both show care.

Read `references/interaction.md` for focus, input, lifecycle, streaming data, safety and shell behavior. Complete the defining journey through its consequence and return. Identify simulations. Never imply a save, copy or remote action succeeded without evidence.

For a familiar product recreation, read the product translation section in `references/adapters.md`. Preserve its characteristic navigation, information relationships and return paths in terminal form. Test recognition and real operations separately.

For user or remote text, read `references/text.md`. Preserve exact multilingual input, use grapheme-aware editing and terminal cell layout, and handle special keys separately. Exercise the relevant cases from `scripts/text_cases.py`, including resize during input and exact destination readback. Report terminal and font limits.

## Preserve meaning across modes

For interactive work with plain, monochrome or ASCII output, follow `references/verification.md` and use `scripts/matrix.py` to compare real replay observations from one fixture. Keep user facts, ordering and selected identity consistent when the layout changes.

## Prove the result

Run the real entry point from outside the source directory when intended for installation. For CLIs follow the shell checks in `references/commands.md`. For interactive work follow `references/verification.md`, including shrinking and growing the same live session. Inspect styled output and verify the underlying result independently. For file writers exercise destination collisions on disposable copies, even in an interactive-only app. For side-by-side review, `scripts/compare.py` builds an offline sheet from paired captures. See `references/verification.md` for usage. The optional `scripts/replay.py` drives a private tmux session from JSON and writes text, ANSI, offline HTML and exit evidence. Use another PTY or native harness when more suitable. Before delivery, do the comparison in `references/finish.md` for substantial designs, redesigns and human-facing reports. Protect the useful behavior of earlier versions and discarded studies. Fix the weakest observed decision and replay affected journeys. For data-heavy work verify time to useful results on representative volume.

Only when external examples are allowed and useful, `references/comparison.png` is optional calibration after your own exploration. Skip it for independent work.

For requested skill comparisons or a jury see `references/evaluation.md`. Deliver launch examples, relevant controls, what actually worked, a repeatable artifact and material limits.

For terminal width errors, use the [Unicode grapheme rules](https://www.unicode.org/reports/tr29/) with the host's segmenter. Run `python3 scripts/text_cases.py` to produce local inputs. Replay a combining sequence and joined emoji through the editor, delete one cluster, resize and verify exact returned bytes. Calibrate displayed cell widths on the actual terminal.
