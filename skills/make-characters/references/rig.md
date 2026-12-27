# Bind, inspect and exchange

## Build the smallest useful proof

1. Inventory units, handedness, up and forward, root and pelvis separation, bone roll, local axes, inherited scales, rest and retarget poses, deformation chain, control layers and required morph names. Keep a supported existing hierarchy. Retain controls in the authoring master and export only the intended hierarchy. Check wrappers and generated leaves in a clean destination.
2. Bind the simplest body. Normalize deform weights where the target expects it, limit influences to the actual importer or runtime budget, and inspect remote influences and unweighted vertices. Inspect shrug, overhead reach, elbow flexion, twist, fist, squat and heel roll. Correct joint centers, topology and weights before pose correctives. Check the bind at rest again.
3. On a duplicate, bake unsupported controls to the export bones. Preserve scale and root travel. Keep appearance morphs separate from expression channels. For MPFB, [Export Copy](https://static.makehumancommunity.org/mpfb/docs/exporting/export_copy.html) can bake modeling keys while retaining the master. Facial shape sets may require separate packs. Check child propagation to lashes, facial hair and attachments.
4. Export a **bend and blink** before adding costume or groom. Check a rest frame, peak and return at known times. Drive the blink manually at 0 and 1, then test the time-varying animation independently. Record actual eyelid separation, silhouette and sleeve volume at matching samples. Preview sliders alone cannot establish playback.

## Inspect a saved copy in Blender or Angelo

For conventional vertex-group skinning, the optional helper uses the host's bundled Python in a new background process. It reads a saved .blend. For another format import into an empty file first, save, reopen and pass that copy to the helper. Choose the actual armature, meshes, required deform bones, root policy, influence limits and tolerances of the target.

```json
{
  "armature":"Armature",
  "root":"Root",
  "bones":["Forearm"],
  "meshes":["Sleeve"],
  "maxInfluences":4,
  "weightTolerance":0.001,
  "morphs":[{"mesh":"Eye","key":"Blink","tolerance":0.01,"samples":[[0,0],[6,1],[12,0]]}]
}
```

Set `DCC` to the Blender or Angelo application binary that accepts background arguments. The `angelo` typed client has a separate command interface.

```sh
"$DCC" -b --factory-startup --disable-autoexec --python-exit-code 2 pilot.blend --python scripts/check_skin.py -- plan.json skin.json
```

Use a fresh output name. Omit `root` if a single specific top bone is not required. Omit `morphs` when only checking the bind. Pairs are integer scene frame and expected evaluated key value. The helper checks the named meshes' vertex groups, one matching armature modifier active in viewport and render, raw influence count and deform-weight sums. It samples unmuted relative shapes in the active animation and reports evaluated world bounds in metres. Bounds on a whole head may not change with a blink. Inspect the actual lids, joint deformation and final target separately.

Require exit 0 and a fresh passing report. A populated failed report identifies the mismatch. Failed loading, bad specifications, unavailable dependencies or absent results leave the check unverified. Envelopes, nonstandard skin deformers and controls disabled by script restrictions require another observation path. The helper cannot determine how an engine will prune weights or reconstruct tangents.

## Destination readback

- **GLB.** Inspect scales, node hierarchy, skin joints, inverse bind, clips and morph targets. When only the arm plays, inspect whether weights and bone transforms are in separate clips. Try Scene animation export with Split Animation by Object disabled for one coordinated performance where supported. For independent layers, play both on the intended clock. Recheck the actual mesh at the three frames.
- **Unreal.** Verify the importer and supported export format. Start in a disposable area with a new skeleton when compatibility is unknown. Compare a metre witness, deformation hierarchy, reference pose, skin influences, material slots, UVs, normal convention and the [imported morph curve](https://dev.epicgames.com/documentation/en-us/unreal-engine/fbx-morph-target-pipeline-in-unreal-engine). Reconcile names before retargeting. Bake and test one clip at a known rate. Reopen the same level and review a changed reimport on an existing actor. A Blender round trip cannot establish Unreal compatibility.
- **Release.** Restore the outfit and groom incrementally. Compare source and destination under matched angles, including the most deforming movement and next LOD. Keep original generator, sculpt, rig and shapes separate from transport copies. List exact revisions, clips and sample rates, imported counts, lost channels, terms, tested devices and unmeasured budgets.

## Map a rig into a native player

Bind by original glTF node index. A vertex joint value indexes the skin's ordered `joints` array. That entry gives the node index and its position in the array selects the inverse bind matrix. Preserve non-joint parents, rest transforms and empty sockets. Use names only after checking uniqueness. Record the importer's node-to-bone mapping and rebuild it on reimport. An engine may collapse nodes into one skeleton.

Convert units and basis once for geometry, binds and motion. For right-handed metre data with +Y up, XYZW quaternions and column vectors, compose `local = T × R × S` and `world = parentWorld × local`. Send local transforms to the bound hierarchy with one writer per channel. To check a linear skin in an invertible mesh frame, compare a known vertex using the weighted mesh-local matrices `inverse(meshWorld) × jointWorld × inverseBind`. Keep actual skinning, morphs, correctives, materials and scene lifetime in the host. Sampling rigid nodes alone cannot prove the skin or blink works.

For a Godot C++ GDExtension, inspect the imported skeleton and rest poses before mapping any bone channels. Match the engine's bone pose convention and disable competing writers for the tested channels. Test the real host after reload with the bend, blink and a moving socket. Keep a browser or DCC preview as separate evidence. Claim support only for the binding, asset and playback path exercised.

## Check an automatic bind from Mesh2Motion

Use [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app/tree/342da14956893dab0d2a4687588c2ce09f423e01) when its supported skeletons fit the requested body. Its [static catalog API](https://github.com/Mesh2Motion/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/API.md) describes available rigs and motions. A catalog entry cannot run binding. Verify the exchange formats in the selected build. Keep private characters in an authorized local workflow.

1. Reopen the source GLB in Blender or Angelo. Record scale, facing, ground plane, bind pose, disconnected parts and the names of the eyes, jaw and clothing. Place shoulders, elbows, hips, knees and digit roots inside the intended volumes. Compare side and front before computing weights.
2. Treat [proximity-based weights](https://github.com/Mesh2Motion/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/src/lib/solvers/WeightCalculator.ts) as an initial proposal. The near hand can steal a thigh, a lip can follow the neck and a loose sleeve can bind across the torso. Isolate joints and test the smallest motion that reveals each leak. Correct the fit before smoothing. Mask rigid parts and intentional gaps.
3. The reviewed [normalizer](https://github.com/Mesh2Motion/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/src/lib/solvers/WeightNormalizer.ts) works with four slots per vertex. Match the real target's influence budget. Prune deliberately, normalize, then check sums and vertices with no valid influence. Retain the source weights for comparison.
4. Export a rest state, elbow bend, deep crouch, head turn and release. Validate the joint array, inverse bind matrices and any optional glTF skeleton root. The first joint in the array need not be the common ancestor. The project's [GLB cleanup](https://github.com/Mesh2Motion/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/src/lib/processes/export-to-file/GlbSkinCleanupService.ts) addresses an invalid optional root hint. Do not reorder joints independently of skin indices or delete required bind data.
5. Import into a fresh scene. Compare a marked surface point before and after deformation, including the return pose. A correctly moving bone can leave the mesh behind. For an incompatible service or unsupported body, fit a native armature and apply the same witness poses.
