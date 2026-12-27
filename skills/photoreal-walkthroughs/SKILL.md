---
name: photoreal-walkthroughs
description: "Build, art-direct or review original photorealistic first-person environments, especially browser walkthroughs, architectural exploration and atmospheric game spaces. Use when a place must hold up while walking, looking down and turning back, or the user asks for the Afterlight approach to custom global illumination, wet surfaces, spatial sound and body-camera movement. For an isolated rendering defect, offline asset or gameplay system, use the corresponding specialist."
license: MIT
metadata:
  author: novnski
  version: "1.1.1"
---

# Photoreal Walkthroughs

Make the place convincing from the worst position the visitor can reach. Start with a route and a specific effect they can investigate. A strip of late sun reaches a green counter. From behind it, a pale cabinet picks up green light. Step sideways and the skylight slides across a spill. Walk back and the counter still explains both effects.

Preserve the requested setting, medium, engine, degree of realism and scope. For a concept, describe the experience and decisions. For a review, reproduce what was reported and rank repairs by visible impact. For a build, get the first room running early and keep going through the requested route. A player exploring a place can be the whole brief.

## Decide what has to change

1. **Walk.** Mark the approach, nearest inspection, crossing, reverse view and return. Name the source, surface and observer for the defining effect. Check where the visitor can see or hear beyond the playable boundary.
2. **Study.** Inspect permitted references at human scale. Recover dimensions, lens, light direction, material differences and signs of use. Turn the strongest observations into constraints on geometry and shading. Keep reference art separate from the moving view.
3. **Choose the lighting path before detailing.** Establish which sun, openings, structures, lights and objects move. A fixed building can reuse diffuse light. The eye still changes reflections. Opening a roof changes which paths reach the sun. If custom transport is requested, implement it and expose what it computes.
4. **Get inside.** Connect real input, collision, a controllable eye, one opening and one shaded receiver. Give the user a local way in as soon as it works. Save the difficult views so each improvement can be judged from the same place. Keep the remaining work moving unless asked to stop.
5. **Finish the route in layers.** Lock scale and contacts, solve light transfer, distinguish adjacent finishes in motion, then add wear, clutter, atmospheric depth, movement and sound as the brief warrants. Check the reverse view after each expensive change. Follow a tiny visible exterior all the way to the opening.
6. **Verify twice.** Use frozen comparisons to isolate causes. Then restore normal timing, input, exposure and audio and play the route out and back in the delivered build. A diagnostic camera cannot test walking.

## Revisit the first finished route

For a full build, use the creative freedom in the brief. Start with quick previews. Measure an expensive view early and reserve time for the final bake, build and replay. Spend most of the remaining effort walking, comparing and improving. Look where a player can linger after the intended reveal. Enlarge a distant detail, follow it through consecutive frames, then walk close and look back. Compare its movement and material response with the reference.

Treat the first complete route as a draft. Fix the strongest break in the illusion first. If a reflection still sticks after tuning roughness, test its camera and projection before rebuilding the affected pass on a copy. When authorized and available, give a fresh reviewer the route and frames without hinting at the defect. Otherwise do a separate self-review. After critique walk the entire route again in normal play and check the finished build for new defects.

## Read at the decision

- For the first brief, a reference image, the first playable build or a new wing, read [references/route.md](references/route.md). It includes an original worked route and follow-up prompts.
- For a custom bake, hybrid GI, shadow ownership, light probes, a flashlight or colored transmission, read [references/daylight.md](references/daylight.md). Run `node scripts/courtyard.mjs` from this folder to see how an opening changes the light. The example uses `scripts/daylight.mjs`, an optional dependency-free diffuse tracer for sampled points.
- For close views, stains, glossy materials, water, glass, repeated elements or dense debris, read [references/surfaces.md](references/surfaces.md). Check the same landmark through several finishes.
- For grounded movement, spatial sound and changes between rooms, read [references/presence.md](references/presence.md). Follow the same opening through collision, sound and light.
- For HDR, resolution, profiling, flicker, screenshots, regressions and final delivery, read [references/verification.md](references/verification.md). Preserve a repeatable route with the fixes.

Use the host's tooling. An existing engine can supply transport, probes or a controller. Keep the boundary between built-in features, custom work and approximations clear. Optional companions are `real-time-rendering` for renderer internals, `make-games` for rules and traversal, `make-3d` for editable art and `make-sound` for detailed audio work. This workflow stands alone.

## What to return

For a build, provide the runnable location or launch command, controls and a short guided walk. Point out where to stand, which way to look, what should change and what should remain fixed. Include the tested build and device, actual resolution, a repeatable comparison or recording, and any material limits. Tell the next person which edits require rebuilding the light and how to do so.

## Study the reference

The [original post](https://x.com/Dimillian/status/2136888376188170682) points to the [Afterlight article and paired images](https://developers.openai.com/blog/building-afterlight-with-astra). For an optional visual study, open the [playable demo](https://afterlight-piscine-des-ormes.openai.chatgpt.site/). In the drained hall, face the shaded wall under the windows. Compare **Bounced light** in the display options. Then strafe beside a puddle and use **F** to sweep the flashlight across colored surfaces. Identify what changes with the viewpoint, the source and the light path. Apply those relationships to an original layout, material palette and soundscape.

For an outdoor route inspect [Poly Haven's model library](https://polyhaven.com/models) and its asset terms, or reuse permissioned project scans. Import one small glTF section at real scale, keep its outside face and build separate walkable collision. Walk under the nearest lip, look back at the hidden edge and inspect the same view after a detail transition. Use `geological-modeling` for rock geometry and `natural-environments` for the surrounding habitat when available.
