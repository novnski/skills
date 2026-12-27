---
name: geological-modeling
description: "Build, revise or inspect rock geometry in 3D landscapes, films and games. Use for cliffs, layered outcrops, rockfall, natural arches, overhangs, gullies, cave mouths, scanned rock integration, smooth AI-looking mountains and terrain that loses its form in motion. Covers cross-sections, fracture, scale, contact, mesh checks and Three.js integration. Use natural-environments for a whole watershed or habitat and geospatial-worlds for map registration."
license: MIT
metadata:
  author: novnski
  version: "0.3.0"
---

# Geological Modeling

Start at the failing view. Preserve the subject, scale, lens, travel path, water datum and chosen renderer. Determine whether a real landscape, a geological analogue or stylized invention is wanted. Match the requested geology. A lava flow, a tilted sandstone bed and a glacier-polished granite wall have different evidence.

For an entire mountain or range read [full relief and curvature](references/range.md) first. Check the silhouette, high walls, middle slope, toe and submerged continuation independently. A finished lower strip does not establish completion of the landscape. Choose smooth or fractured geometry from the real form and projected size.

For jointed cliffs and overhangs, [build and inspect a bank](references/wall-workflow.md). Use `scripts/rock-wall.mjs` to generate an indexed face and query exact triangle contacts. For an editable interchange study, run `scripts/export-wall.mjs` with `examples/bank.json` and a fresh OBJ path. These optional tools work offline. Start with the entire silhouette, then test the undercut at its actual projected size.

For the distant skyline or repeated triangular summits use [distant ridges](references/distant-ridges.md) and optionally `scripts/relief-grid.mjs`. Compare the elevation scale with the ground sample spacing and inspect the join behind the near cliff. Keep foreground and distant geometry independently switchable for comparison.

## Choose the first repair

- **Outline or spacing.** Trace one ridge, a buttress, a valley exit and a negative space. Draw a section across the wall and foot. Resolve repeating cones, identical opposite banks or an extruded gutter at landscape scale.
- **No convincing edge under neutral light.** Follow [rock construction and reference review](references/sections.md). A height grid can support the valley. A shelf with open air beneath it needs a folded surface, solid, or added geometry. Build one accessible cross-section from skyline to buried toe before multiplying detail.
- **Need usable data or code.** Read [scans, fracture tools and Three.js](references/integration.md) before choosing a download, authoring tool or runtime dependency. The optional Node 22+ helper `scripts/fetch-scan.mjs` lists or retrieves one Poly Haven glTF set with its local companions. The guide includes a runnable GeoloJS reach, a mesh-only path and a manual fallback. Do not install a new engine to reproduce a look.
- **Silhouette works, shading fails.** Inspect the actual material in the receiving pass. Preserve grain in rest coordinates on detached pieces, attach dampness in current world coordinates, and use geometric normals for deposition. If available use `material-realism` for interfaces and `real-time-rendering` for sky visibility and reflections.
- **Shore or vegetation floats.** Intersect with the finished mesh again. A single height query can return the roof above a watercourse. Classify the first exposed support on the intended side, then rebuild contacts, wetness and habitat masks. Use `natural-environments` where available.

## Decide at shot scale

Compare clay, broad neutral light and the requested finish at matched framing. Pass behind the closest lip and return, or provide a second oblique angle for a still. Check a broken edge, its underside, a displaced fragment, contact at the foot and the retreating skyline. Keep quiet planes between breaks. If the same dark stripe follows the texture across open air or a face ends in a straight unburied edge, correct the source geometry.

For a live project inspect the real camera, reflection, shadow, collision and detail transitions where applicable. Keep a repeatable view and record the source, scale, transform, observed change and unresolved weakness. A successful import, a high face count or one flattering frame cannot establish a visual match.
