---
name: cloth-dynamics
description: "Author, animate and diagnose fabric on bodies and structures. Use for realistic garments, layered clothing, sleeves, sails, flags, curtains, upholstery, stretch, drape, wind, seam tension, body contact, clipping and cloth caches. For a character's underlying bind use make-characters, for joint motion use character-motion, and for a purely optical material change use material-realism."
license: MIT
metadata:
  author: novnski
  version: "0.1.1"
---

# Cloth Dynamics

Choose what the textile does. A sail transmits load to a rig, a shirt slides over a moving shoulder, and upholstery transfers compression into padding. Establish the dimensions, supports and motion before drawing wrinkle detail. Preserve the requested textile, era, style and production toolchain. Identify a plausible construction when unspecified and label it as an assumption.

## Follow the load

1. Study a reference of the actual fabric in a comparable pose or wind state. Identify fiber, weave or knit, weight per area, grain, construction, reinforcements and wear. Distinguish a hanging sample from a stretched, lined, wet or pressed one. For material choices and wardrobe work use [fabric and fit](references/fabric.md).
2. Author rest panels with enough ease, seam allowance where visible, and distinct free, attached, sliding and collision boundaries. Keep track of the built-in shape and which edges carry tension. Mark warp, weft and bias on a diagnostic view. Test gravity alone before adding wind or pulling on the cloth.
3. Use [wind and sailing](references/wind.md) for moving supports, a pressure reversal, sail trim or a loose edge. Evaluate the surrounding air relative to the moving fabric. A fast corner should affect the attached material even on a calm day.
4. Use the project's solver or a baked solution suited to the view. For a small indexed test, [panel replay](references/panel.md) covers the optional dependency-free JavaScript proxy in `scripts/panel.mjs`. Preserve the original garment or rig separately. The helper cannot certify collision-free layered clothing.
5. Transfer the deformation through a stable panel correspondence. Attach seams, embroidery, lining, tear edges and trim to the correct surface. Keep hardware rigid and solve separate rope or hair motion separately. Recompute shading normals and any needed tangent basis after deformation. Inspect inside, outside, shadow and reflected views at delivery scale.

## Acceptance in motion

- Record one complete action with a rest, load, reversal, release and recovery. Include the strongest compression and fastest turn. Compare the same action with the load disabled. A convincing still can hide a free pin, sliding texture, growing oscillation or persistent intersection.
- Inspect the contact side and silhouette separately. Log support error relative to the moving receiver, peak and sustained directional strain, seam separation, signed clearance, interpenetration interval and the worst frame. Check face interiors and swept paths as well as vertices. Use construction-specific limits from reference, not one strain threshold for all fabrics.
- Check at two playback rates using the same simulation clock. Reopen the exported asset or cache, seek both ways and compare a middle frame with a sequential replay. Confirm the target reproduces deformation, correct normals and attachment under changed camera and light. State whether the result uses dynamics, an offline cache or an authored deformation.

When a broader task leads, resolve just the textile problem and return its attachment, deformation, material and verification evidence to the shot or gameplay workflow.

For an external collision comparison read [ThreadFit's AC03 example](https://github.com/ycwdjb599-hub/ThreadFit/blob/ac950bb2507a61a7285b34988dc88287b870fdaa/examples/ac03/README.en.md) at the pinned commit. Inspect the sample's separate terms first. Transfer panel topology, wind and collision proxies into a supported host, or reuse createPanel from `scripts/panel.mjs` for a local single-layer study. Compare the same gust reversal with pins fixed. A Unity performance number cannot predict the target frame time.
