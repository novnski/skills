# Terminal design benchmark

Use these eight short requests for independent builds. This folder stays outside the installed skill. Keep it, earlier work, feedback, verdicts and galleries out of builder context. Give each builder only one rendered prompt, its assigned frozen skill without optional reference pictures, the tools named in the prompt and, for product recreations, the local service.

## Run a comparison

1. Freeze the versions and common environment. The supplied common instructions assume Node 24 with tui 0.2.0 and agent-python with Pillow. Adapt that line equally for both versions if the host differs. Use fresh empty working directories and fresh context for every build. Disable prior memory and other skill discovery. Use the same model and effort throughout.
2. Generate a single assignment using `python3 prompt.py slack /path/to/frozen/SKILL.md`. For the two chat tasks copy just the service folder to an isolated location and pass its README with `--service`. Never supply previous designs or feedback. Run each request three times per version. Preassign anonymous pairs before seeing any results. Keep the first deliveries and record failures.
3. Generate disposable holdout data with `python3 fixtures.py /new/directory`. For chat, run `python3 check-service.py` from here, then start a fresh `python3 service/server.py slack --case review` or replace slack with discord. The printed URL serves only synthetic data on loopback. Stop each instance after use.
4. Exercise the public entry points. Capture the same real tasks at 104 × 30, shrink to 56 × 17 while working and return to 80 × 24. Repeat with NO_COLOR. Record styled frames, keys, errors, state readbacks and exit status. For commands use widths 100 and 52, pipes, invalid input and parsed JSON.
5. Give four fresh reviewers per brief private copies of the six anonymous executables, fixtures, keys, captures and readbacks. Remove design notes, version hints and builder tests. Preflight every entry. Combine the common jury instructions with the applicable rubric and three labeled pairs. Alternate side and presentation order. Each judge operates every entry. Collect separate visual and practical votes, six-way ranks, scores and limitations. Check ranks against votes before unblinding.

## What to verify

| Prompt | Consequential action |
|---|---|
| Golf | Adjust aim and power, bank a shot, hole out and advance. Check motion and several playable holes. |
| Aquarium | Place a rock and plant at different locations, add a swimming fish, save, quit and reopen. Check actual state and moving frames. |
| Mail | Search Quartz, distinguish duplicate subjects, follow up on the revised message and read through LANTERN-032 after reopening. Hash the originals. |
| Palette | Edit text to #777777 against #FFFFFF. Normal AA fails at about 4.478. Inspect the exported variables in a browser. |
| Stock | Check absent versus zero, signed changes, Unicode, duplicates, immutable inputs and the final change in 500 rows. |
| Trail | Check ascent, distance, profile, missing heights and disconnected segments against the generated answers. |
| Slack | Find the Thursday Juniper mention in the second workspace, read the thread, cancel a draft, reply, return and navigate a DM. Check that the thread stays attached to the correct parent. |
| Discord | Switch between servers with matching channel names. Find the Thursday ping, quote-reply and return. Check category, voice presence and read-only distinctions. |

For chat, send exactly one TUI reply containing `Lantern 42`. Independently fetch /state and verify the destination, parent and exact text. Read it via the CLI. Try a forbidden post and an invalid cross-room reply. Verify the service did not change. Send `Café 73` as a CLI reply and `Studio 83` as a top-level message. Reopen the TUI, find the CLI reply and inspect its context. Also test an unavailable backend. These are working offline clients of a synthetic API. Real authentication, production permissions, voice transport and streaming are outside the exercise.

Report original interactive, command and recreation groups separately. For recreations score recognizable product fidelity as a tenth dimension. Test whether the interface still communicates its product without its title. Do familiar actions lead to the right place? Do duplicate names, unread cues, focus, reply ancestry and drafts survive tight space? Keep correctness independent from taste. Report disagreements, per-brief regressions, spread over draws and whether re-pairing changes the conclusion. Rankings reuse the same judgments.

The scenario vocabulary draws on [Slack Activity](https://slack.com/help/articles/19693583638803-Get-your-work-done-from-the-Activity-view) and [Discord’s beginner guide](https://support.discord.com/hc/en-us/articles/360045138571-Beginner-s-Guide-to-Discord). Keep these links and this evaluator guide out of the build prompt.

## Multilingual holdout

Keep this check independent of the build. Prepare an application-specific JSON journey for the skill's replay helper. Start at 104 × 30, navigate to the Thursday mention, open a reply, enter exactly one `{"text":"Lantern 42"}` step, shrink while composing, submit once and quit. Use a fresh path for the results. With Python 3.9+ and tmux installed, run the following from this benchmark directory.

```sh
python3 text-probe.py slack /path/to/run /path/to/journey.json /new/results
```

The probe launches a fresh local backend each time. It checks the exact destination, parent and payload for ordinary input, resize during entry, mixed direction, a wide edge, a long field and twelve single-cluster deletions. Each run retains keys, screen captures, process logs and service readback. Nonzero means at least one check failed or execution was interrupted. Confirm that the terminal harness transports the intended bytes before assigning blame.

Also pass the [multilingual corpus](../../skills/make-tui/scripts/text_cases.py) through relevant CLI, path, record, export and search interfaces. Parse JSON before comparing strings. Check pasted input, splitting UTF-8 across reads, ambiguous width and mixed direction in a real target terminal. Keep layout, shaping, keyboard editing and byte preservation as separate findings. Include the tested terminal, locale and known limitations. See the [text guide](../../skills/make-tui/references/text.md).
