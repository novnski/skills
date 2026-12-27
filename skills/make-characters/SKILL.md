---
name: make-characters
description: "Build, dress, rig, repair or export an editable 3D character. Use for human base meshes, creature anatomy, deformation topology, facial shapes, skin weights, clothing, hair cards, strand grooms and game-ready skeletal assets. For motion on a working rig use character-motion."
license: MIT
metadata:
  author: novnski
  version: "0.2.2"
---

# Make Characters

Start with what the character must be able to do and how close the viewer gets. A jacket must survive a reach. A face must blink in the delivered rig. Preserve the brief's proportions, style and platform. Keep a rig that already works. For a review identify the earliest failing stage and preserve the source.

## Choose the next decision

- **Shape or identity.** Use `references/body.md` for an authorized reference set, anatomy, retopology, facial expression and material studies. Reserve a view outside the fit. Check the silhouette before adding pores or attachments.
- **Binding or exchange.** Use `references/rig.md` for the deform hierarchy, weight limits, a clean import and the animated bend and blink check. The optional Blender helper `scripts/check_skin.py` audits actual groups, modifiers and morph samples on a saved copy.
- **Clothing or hair.** Use `references/wardrobe.md` for fit, drape, masks, groom roots, cards, motion and level of detail. For pressure, stretch, free folds or layer contact use `cloth-dynamics` when installed. Add one layer after the base passes its destination test.
- **Tool choice.** Consult `references/tools.md` only for a missing capability. Check the exact release, hardware and rights to the output. No generator, plug-in or paid service is required by this skill.

For a GLB auto-rig, Mesh2Motion or a mismatch between the skinned mesh and the animation library, read `references/rig.md`. Check deformation in the intended Blender or Angelo build after import.

## Keep the body editable

Use the project's tools. For a new Blender workflow use an available compatible Angelo or Blender build. Record the rest pose, unit scale, skeleton and export settings. Separate the generator, sculpt, retopology, controls and corrective shapes from the optimized export. Avoid likeness recreation without permission. Include a manifest of geometry, maps, scans, motion and other dependencies with terms for the intended use.

Compare front, side and three-quarter views in neutral and raking light at matched lens and exposure. For a realistic request, check against actual photos or supplied targets. Mark anatomical inference. For a stylized request judge the intended design and its deformation. Inspect close, typical and distant views in motion. A rigged blockout proves only the tested range.

If a bend fails in a manually posed source, repair the mesh or bind here. If it fails only after fitting a performance, use the installed `character-motion` skill when available. A playable level and device budget belong with `make-games`. For an isolated rig, complete the requested asset without adding a game.

## Deliver

Reopen the editable master and exercise an intended edit on a copy. Import the delivered asset into its actual destination when available. Verify the changed reimport on an existing instance, including expression playback, garments, materials, hair and LODs. Report actual scale, deformation checks, target losses, file roles, paths and untested cases.

> Build an original harbor surveyor. Preserve the broad shoulder silhouette when the arm reaches above the head. Prove a bend and blink on the base, then fit the raincoat and windblown hair. Show the weakest pose from the side after reimport.

## Optional VRM export check

For a licensed VRM in an existing compatible Three.js project use [pixiv three-vrm](https://github.com/pixiv/three-vrm). Check the avatar's own usage terms. Add `@pixiv/three-vrm@3.7.0` with the host package manager. Register `loader.register(parser => new VRMLoaderPlugin(parser))` on the host's GLTFLoader before loading. Read gltf.userData.vrm, attach vrm.scene and call vrm.update(deltaSeconds) once after animation. For WebGPU, configure MToonMaterialLoaderPlugin with MToonNodeMaterial from `@pixiv/three-vrm/nodes` and pass it as mtoonMaterialPlugin to VRMLoaderPlugin. Inspect rest axes, blink and spring motion after a turn. If the rig is ordinary glTF, use the host loader without the VRM extension.
