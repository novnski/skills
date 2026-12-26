# One character through the pipeline

## Start with the performance

Define the original character by a behavior and two constraints on movement. A ferry attendant balancing a hot drink keeps one wrist level while the other hand searches for a rail. Decide which anatomy, clothing and facial detail the camera will resolve. Use authorized references. Avoid deriving a person's likeness without permission.

Match proportions using front, side, back and three-quarter landmarks. Include ear, jaw, rib cage, pelvis, knee, ankle and hand lengths. Establish joint centers and foot support from the side. Compare a neutral stance, weight on one foot and the widest gesture. Check head-to-body scale and the silhouette at gameplay size. In a stylized body preserve consistent pivots and volumes even when proportions exaggerate.

For a human mesh keep continuous eyelid and lip loops with enough geometry for closure, a mouth interior where needed, shoulder flow into chest and back, rings around bending joints and separated finger webs. Inspect eyelid contact against the eyeball and lid travel in profile. Keep shape-key vertex correspondence through any topology changes. Test asymmetry and expression combinations before layering pores, peach fuzz or corrective shapes.

## Prove the skeleton before dressing

1. Reuse a working armature. Record rest and retarget poses separately. Name the export root, pelvis, spine, clavicles, limbs, twists, hands, toes and facial channels. Check handedness, bone roll, local axes, origin and inherited scale. Keep control bones separate from the intended deform hierarchy. For a single-root target verify no armature wrapper becomes a second root.
2. Normalize weights and inspect unweighted vertices, tiny remote influences, mirrored errors and the destination influence limit. Test a shrug, overhead reach, elbow bend, forearm twist, full fist, deep squat and heel roll. Look for volume collapse and twisting seams. Adjust joints, topology and weights before corrective shapes. Test without constraints after baking.
3. Save the editable generator and rig. Make an export copy. Keep appearance changes distinct from expression morphs. Test one elbow bend and one blink on the simplest body with a texture-based material. Reopen a clean import, compare rest height, hierarchy, UVs, slots and bind pose. Inspect blink weights 0 and 1, then play the time-varying curve independently. A working slider can coexist with a missing animation.
4. For retargeting map actual chains, align neutral poses and scale root travel to the chosen policy. Check left and right, wrist twist and heel/toe placement. Compare source, baked clip and target at the same times. Test one cyclic walk and one transition. If the target moves the capsule, avoid applying the same root displacement again.

**When the arm bends but the eyes stay open**, inspect the exported channels before editing weights. A GLB can contain valid morph keys in a second clip while the player runs only the skeleton clip. Check clip membership, names, sample times and the active action on each object. If they form one performance, try Blender's Scene animation export with Split Animation by Object disabled where available. If independent layers are intended, start both and verify their clocks and blend weights. Measure the actual deformed eyelid at open, closed and reopened frames after a fresh import.

## Add the demanding parts in order

- **Face and skin.** Check eyes, tearline, mouth corners, ears and jaw under neutral and raking light. Keep albedo free of permanent shadows. Tune roughness zones, fine normals and subsurface scale in the scene's units. Animate blink, glance and smile separately, then together. Inspect teeth and lid intersections from a second angle.
- **Hands.** Establish grip and release times, grip frame on the prop, palm offset and each fingertip contact. Keep object motion with the full performance when it defines the action. Layer fingers alone when the arm is already authored. Check approach, hold, release and transfer of ownership between hand and world. Verify that the object cannot jump on the attachment frame.
- **Cloth.** Fit a simple weighted garment before simulation. Allow for thickness, seam tension and range of motion. Transfer weights, clean the armpit and elbow, then test sitting, reaching and walking. Bake only when needed. Recheck body intersections and exposed holes after changing outfits or LODs.
- **Hair.** Block the hair mass and parting. Check scalp roots, growth direction, clump scale and silhouette against bright and dark backgrounds. Start with mesh or cards for constrained playback. For strands, verify curve attributes, scale, skin binding, head rotation, wind, reset, memory and transitions in the destination.

Repeat at a second body proportion when the asset is reusable. Keep the base, rig, generator settings, clothing patterns, groom, clips, materials and caches versioned. Deliver neutral, profile and animated evidence with the changed import reopened. State which deformations and performance costs were actually checked.
