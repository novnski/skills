---
name: make-characters
description: "Build, dress, rig, animate, repair or export an editable 3D character. Use for human base meshes, creature anatomy, deformation topology, facial shapes, skin weights, clothing, hair cards, strand grooms and game-ready skeletal assets. Also use for video-to-rig fitting, skeletal retargeting, gait, locomotion clips, animation blending, planted turns, foot sliding, hand IK, finger layers, grips, prop transfers, traversal contacts and portable C++20 contact measurements. For controller rules use a game workflow."
license: MIT
metadata:
  author: novnski
  version: "0.3.0"
---

# Make Characters

Start with what the character must be able to do and how close the viewer gets. A jacket must survive a reach. A face must blink in the delivered rig. Preserve the brief's proportions, style and platform. Keep a rig that already works. For a review identify the earliest failing stage and preserve the source.

For motion on an existing rig, begin with [the performance workflow](references/character-motion.md). Compare the source, a manual pose, the fitted clip and the actual destination at the same instant. Follow the first failure. Repair the bind for a bad manual bend, inspect the mapping for a failed transfer and check the game's update order if the failure appears only under input.

## Choose the next decision

- **Shape or identity.** Use `references/body.md` for an authorized reference set, anatomy, retopology, facial expression and material studies. Reserve a view outside the fit. Check the silhouette before adding pores or attachments.
- **Binding or exchange.** Use `references/rig.md` for the deform hierarchy, weight limits, a clean import and the animated bend and blink check. The optional Blender helper `scripts/check_skin.py` audits actual groups, modifiers and morph samples on a saved copy.
- **Clothing or hair.** Use `references/wardrobe.md` for fit, drape, masks, groom roots, cards, motion and level of detail. For pressure, stretch, free folds or layer contact use the cloth workflow in `world-dynamics` when installed. Add one layer after the base passes its destination test.
- **Tool choice.** Consult `references/tools.md` only for a missing capability. Check the exact release, hardware and rights to the output. No generator, plug-in or paid service is required by this skill.

For a GLB auto-rig, Mesh2Motion or a mismatch between the skinned mesh and the animation library, read `references/rig.md`. Check deformation in the intended Blender or Angelo build after import.

## Fit a performance

- For a source clip, filmed reference, generated motion or a new skeleton, use `references/retarget.md`. Map rest axes and chains before fitting targets. Preserve rejected takes, original timing and source permissions.
- For locomotion, speed changes, planted turns, stairs or traversal, use `references/gait.md`. Match stride to actual movement relative to the support. The game decides which movement clears collision.
- For grips, finger masks, two-hand actions, a moving prop or an interrupted release, use `references/hands.md`. Identify one owner of the prop at each instant. Check both hands through the transfer.
- For drift, a misplaced grip or penetration, use `references/measure.md`. It covers `scripts/contact_track.py` for Blender or Angelo and `scripts/contacts.hpp` for C++20 rigid handoffs and contact measurements. A steady grip can still miss its intended seat.

Keep reusable rig math and contact measurements independent of the engine. Supply absolute time or explicit ticks and observed transforms. The host owns the clock, input, scene, rendering, skinning, physics, collision, sound and teardown. For a shared clip evaluator or a native binding use `portable-3d` if installed. The contact helper works on its own.

## Keep the body editable

Use the project's tools. For a new Blender workflow use an available compatible Angelo or Blender build. Record the rest pose, unit scale, skeleton and export settings. Separate the generator, sculpt, retopology, controls and corrective shapes from the optimized export. Avoid likeness recreation without permission. Include a manifest of geometry, maps, scans, motion and other dependencies with terms for the intended use.

Compare front, side and three-quarter views in neutral and raking light at matched lens and exposure. For a realistic request, check against actual photos or supplied targets. Mark anatomical inference. For a stylized request judge the intended design and its deformation. Inspect close, typical and distant views in motion. A rigged blockout proves only the tested range.

A playable level and device budget belong with `make-games`. For an isolated rig, complete the requested asset without adding a game.

## Deliver

Reopen the editable master and exercise an intended edit on a copy. Import the delivered asset into its actual destination when available. Verify the changed reimport on an existing instance, including expression playback, garments, materials, hair and LODs. Report actual scale, deformation checks, target losses, file roles, paths and untested cases.

For motion, include the rig mapping, clock, contact and release times, worst observed error with its frame and a replay from a second angle. Test an interrupted blend and the next attempt. Distinguish measured movement from inferred poses and live gameplay.

> Build an original harbor surveyor. Preserve the broad shoulder silhouette when the arm reaches above the head. Prove a bend and blink on the base, then fit the raincoat and windblown hair. Show the weakest pose from the side after reimport.

## Optional VRM export check

For a licensed VRM in an existing compatible Three.js project use [pixiv three-vrm](https://github.com/pixiv/three-vrm). Check the avatar's own usage terms. Add `@pixiv/three-vrm@3.7.0` with the host package manager. Register `loader.register(parser => new VRMLoaderPlugin(parser))` on the host's GLTFLoader before loading. Read gltf.userData.vrm, attach vrm.scene and call vrm.update(deltaSeconds) once after animation. For WebGPU, configure MToonMaterialLoaderPlugin with MToonNodeMaterial from `@pixiv/three-vrm/nodes` and pass it as mtoonMaterialPlugin to VRMLoaderPlugin. Inspect rest axes, blink and spring motion after a turn. If the rig is ordinary glTF, use the host loader without the VRM extension.
