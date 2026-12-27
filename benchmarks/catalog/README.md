# Find a former skill

See the [full catalog review](alignment.md) for the decision behind each move, new C++ workflows, remaining gaps and the checks that qualify a host.

The original consolidation changed 26 packages to 18. This inventory covers that migration. The later [Make Game UI](../../skills/make-game-ui/SKILL.md) addition brings the live catalog to 19. Sixteen kept their names, ten became guides in the packages below, and two packages are new. [Portable 3D](../../skills/portable-3d/SKILL.md) covers shared C++ evaluation and host integration. [World Dynamics](../../skills/world-dynamics/SKILL.md) brings cloth and fluid work together with weather and wind.

**The ten old package names no longer install or activate a skill.** Replace the name in installation commands and saved prompts with the current name. Mention the task or the linked guide to choose the specific workflow.

| Former name | Install or invoke | Guide inside that package |
| --- | --- | --- |
| `character-motion` | [`make-characters`](../../skills/make-characters/SKILL.md) | [Retarget a performance and check contacts](../../skills/make-characters/references/character-motion.md) |
| `cloth-dynamics` | [`world-dynamics`](../../skills/world-dynamics/SKILL.md) | [Fit garments and replay fabric under load](../../skills/world-dynamics/references/cloth-dynamics.md) |
| `fluid-motion` | [`world-dynamics`](../../skills/world-dynamics/SKILL.md) | [Simulate wakes, waves and retained flow](../../skills/world-dynamics/references/fluid-motion.md) |
| `geological-modeling` | [`natural-environments`](../../skills/natural-environments/SKILL.md) | [Build cliffs, undercuts and rockfall](../../skills/natural-environments/references/geological-modeling.md) |
| `geospatial-worlds` | [`natural-environments`](../../skills/natural-environments/SKILL.md) | [Register a map and check neighboring terrain](../../skills/natural-environments/references/geospatial-worlds.md) |
| `icon-systems` | [`component-systems`](../../skills/component-systems/SKILL.md) | [Extend a glyph family and check exported icons](../../skills/component-systems/references/icon-systems.md) |
| `photoreal-walkthroughs` | [`make-games`](../../skills/make-games/SKILL.md) | [Build and revisit a first-person route](../../skills/make-games/references/photoreal-walkthroughs.md) |
| `render-passes` | [`real-time-rendering`](../../skills/real-time-rendering/SKILL.md) | [Trace a composite through the final display transform](../../skills/real-time-rendering/references/render-passes.md) |
| `shader-surfaces` | [`real-time-rendering`](../../skills/real-time-rendering/SKILL.md) | [Register a shader with its surface and input](../../skills/real-time-rendering/references/shader-surfaces.md) |
| `sprite-scenes` | [`make-animation`](../../skills/make-animation/SKILL.md) | [Check atlas pivots, motion and draw order](../../skills/make-animation/references/sprite-scenes.md) |

For example, from this checkout run `npx skills@latest add . --skill make-characters`. In a new session ask “Use $make-characters to retarget my walk cycle. Check planted feet and hand contact with the moving rail.”

Under the installed skill directory, the former entry now lives at `<current>/references/<former>.md`. Other guides, scripts and examples keep their relative paths. For example, the contact helper is now `make-characters/scripts/contact_track.py`. Run the guide's commands from the current package root. Check existing local copies and preserve your edits before updating. Reinstalling the collection can leave earlier package directories in place.

## Check the migration

From the repository root, run the audit against the checkout or a fresh full installation.

```sh
node scripts/catalog-audit.mjs
node scripts/catalog-audit.mjs --skills /path/to/project/.agents/skills
```

Expect the audit to fail if an original file has no destination, two sources overwrite each other, a retired package is still present, a moved workflow is truncated, a current entry omits its guide, a historical description or prompt changes, or an original helper, fixture or image changes bytes. The audit should accept added paragraphs and new files. The 16 continuing entries, current agent prompts and ordinary reference text can evolve. Review their reported changes separately. This check cannot certify the meaning of revised prose, automatic activation, engine behavior or visual quality.

## Read the evidence

[The inventory](inventory.json) records the 300 paths and Git blob IDs from revision `1dd8aef0025f9381e28d50227fbb0845f86333ad`. Look up `skills[formerName]` for the current owner, guide, exact old frontmatter and original agent interface where present. Earlier prompts are historical examples. Their dollar-prefixed names refer to that revision.

The audit runs offline in a shallow checkout. It verifies a digest of the original inventory and compares 75 helpers, two JSON examples and two PNGs byte for byte. For each retired entry, it finds the original lines in the guide, reverses reviewed wording and link changes in memory and compares the reconstructed file with its original Git blob ID. This allows additions without keeping a second set of installable entries.

Run `node scripts/catalog-audit.mjs --changes` to list the other revised Markdown and agent files. To review a change, compare its mapped destination with the original using the pinned revision. The unchanged names continue to use `SKILL.md`.

### Retrieve an exact earlier file

Run these commands from the checkout. Git reads the original without switching branches or overwriting a file.

```sh
revision=1dd8aef0025f9381e28d50227fbb0845f86333ad
git show "${revision}:skills/character-motion/SKILL.md"
```

If a shallow clone lacks that revision, fetch it first with `git fetch --no-tags --depth=1 git@github.com:novnski/skills.git "$revision"`. Substitute any original path from the inventory. For a full list use `git ls-tree -r "$revision" skills`.

### Maintain a moved guide

The `lines` field stores short SHA-256 keys in the original body order, starting at the title. Empty slots mark blank lines. A changed line has a numbered `edits` entry containing the current phrase followed by the earlier phrase. The audit restores relative guide links separately. When revising existing text, review the old line against the new one and adjust just that phrase pair. Keep original keys and blob IDs fixed. Additions on separate lines need no inventory change.
