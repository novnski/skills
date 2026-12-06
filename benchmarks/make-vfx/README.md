# Make VFX experiments

[Explore the gallery](https://make-vfx-skill.novnski.chatgpt.site/) · [Read the skill](../../skills/make-vfx/SKILL.md) · [Inspect the panel scores and ranges](results.json)

## What changed

The first comparisons found different strengths across media. On an interactive prism exhibit, the unaided build scored 4.36 against 4.14 with the skill. A game effect was nearly tied at 4.29 and 4.32 respectively. A 3D impact favored the skill 4.25 to 3.96. These early means use seven dimensions. Repeating the game prompt across two skill versions exposed a tradeoff between appearance and useful state feedback. A new version could lose on the same request.

Later experiments made the moving phenomenon the subject. We dropped surrounding interface frames, tried different material and spatial constructions, checked whether the event changed its surroundings and inspected the weakest transition at delivery scale. Source reopening and alternate views helped identify which claims of depth were supported.

## Matched first deliveries

Four independent model reviewers scored each pair. The scores below average surprise and payoff, art direction, temporal execution and finish on a five-point scale. A vote to exhibit a piece was separate from preferring it to its competitor.

| Subject | Skill version | Skill mean | Unaided mean | Overall votes for skill | Exhibit skill | Exhibit unaided |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Stellar rupture | 0.7.0 | 3.81 | 3.50 | 4/4 | 1/4 | 0/4 |
| Material changing depth | 0.8.0 | 3.44 | 3.50 | 3/4 | 0/4 | 0/4 |
| Liquid negative space | 0.10.0 | 3.44 | 3.75 | 0/4 | 0/4 | 2/4 |

In the results file, the `-s` or `-s2` suffix marks the skill build in these three comparisons. The other entry is the unaided build. The material study lost every appearance vote despite a stronger sense of movement through depth. The negative-space study avoided a literal subject but drained to a weak ending. Its loss remains part of the evidence.

The 0.11.0 package also received a fresh flame-to-solid request. It produced editable C++ source and a 120-frame 720p24 film. A middle frame reproduced exactly and a second view established spatial ordering. This was a delivery check without a matched control or comparative score. It does not show consistent improvement over the unaided model.

## Directed film

[Sounding](https://make-vfx-skill.novnski.chatgpt.site/projects/sounding/) grew from several separately directed studies. The final source is available in [the renderer and replay instructions](sounding/). The camera passes through the rupture instead of staying outside the changing shape.

All four reviewers preferred the camera passage to the earlier treatment. In a later comparison, three preferred the local material and recoil correction. None of the four selected either cut for exhibition. At full scale, some close edges still look like thin, regularly patterned material. The gallery includes the revised cut by editorial choice for its change in scale and the continuity of the expelled matter. Its scores describe those specific directed cuts.

## Repeat a comparison

1. Pick a [subject](prompts/) and its matching technical contract. The filename reflects when the prompt was prepared. The table identifies the actual version tested. Use the same model, effort, time allowance, inputs and available tools for both builds. Record the exact installed tree. A new run on a newer package is a new comparison.
2. Start each builder in a separate clean directory and session. Hide ordinary skills, memory, prior work, scores and peer files. Verify read restrictions with harmless canaries. Supply only the frozen package to the treatment. Save the first return, including failure. Separate infrastructure repairs and later direction. The reported builders used GPT-6.2 Astra at xhigh.
3. Check the decoded film, native project or source, timing, dimensions, clean frame and required actions. Compare the anonymous media with the originals. Keep instructions and identity outside the artwork.
4. Use fresh reviewers with randomized labels and opposite presentation order within each model. Here the reviewers were two Astra and two Sol sessions at xhigh. Require actual images and timed evidence. Ask for the moment worth replaying and the strongest reason to decline. Permit ties, rejection of both and insufficient evidence. Seal judgments before revealing identities.
5. Report preferences, absolute scores, dissent and hard failures separately. Repeat across draws and new subjects before generalizing. Technical audio checks and sampled frames have different limits from listening and watching in real time. These are model panels and small samples. The public kit contains prompts, aggregates and a reproducible directed film. It omits private session logs and earlier generation trees.

See also the [joint experiments](../motion-delivery/comparisons.md) and [portable export checks](../motion-delivery/).
