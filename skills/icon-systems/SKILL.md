---
name: icon-systems
description: "Create, extend, repair or review an icon family. Use for matching host glyphs, drawing original SVGs, optical alignment, light and dark variants, toolbar semantics, native symbols or checking icon exports at real sizes."
license: MIT
metadata:
  author: novnski
  version: "0.1.1"
---

# Icon Systems

Identify the command, object or state the glyph must communicate. Inspect the host's existing components, platform symbols, export pipeline and neighboring assets. Reuse an appropriate symbol when available. Draw an original match for a missing concept. Preserve the project's visual language and licensing. A logo, launcher mark or standalone illustration may require a different process.

## Make a family

For one glyph, compare the closest neighbors in their real container. For a new family first resolve a representative silhouette, an enclosed counter and an asymmetric detail before expanding. Read `references/construction.md` for geometry, optical correction, state variants, RTL and delivery. Keep one editable master and stable names for each concept and variant.

Use `scripts/inventory.py` with Python 3.9+ for a read-only inventory of plain local SVGs. Put the calibration specimen first. The optional local sheet groups the icons at the requested sizes on light, dark and high-contrast sample backgrounds.

```sh
python3 scripts/inventory.py host/search.svg host/filter.svg draft/sort.svg --sizes 16,20,24 --sheet review.html
```

Open the sheet at normal zoom. Look at real gaps, joins, density and recognition beside the original family. Resolve export problems and reread the files. The sheet cannot prove equivalence to the host's symbol renderer.

## Verify in use

For browser controls use `scripts/control.mjs` inside a project E2E test. Read `references/host.md` for its input, accessible name checks and native equivalents. Operate the command, change state and return. Check disabled and selected appearances, enlarged content, keyboard focus and forced colors. Use the accessible role and command name to verify semantics independently of the artwork.

Deliver the editable source and requested exports with the intended binding, sizes, state and any unresolved optical concerns. Keep private comparison sheets and third-party material out of the shipped assets.

For an existing Lucide family consult [the framework packages](https://lucide.dev/guide/packages/lucide). Reuse the host adapter and import just the named glyph. Inspect viewBox, optical weight and actual stroke at the smallest supported size. Keep the accessible name on its button. For a custom family use the neighboring SVGs as the source and test the replacement with `scripts/control.mjs`.
