# Spatial animation

Begin with staging and a useful camera. Establish scale, units, axes, pivots, ground, lens and the subject's readable silhouette. Block object or character motion and camera motion separately, then test them together. Check what movement reveals at beginning, middle and end. A generic orbit can conceal an unclear action. Contact, overlap, shadows and reflections can betray a floating object even when key frames look good.

For characters and creatures, match the rig to anatomy and range. Test extreme poses, constraints, inverse kinematics, skin deformation, foot or hand contact, root movement and transitions. Mocap, generated inbetweens and procedural methods remain editable material to direct. A smooth boundary can still slide, sink or lose intent. For facial or lip sync, use the actual performance and phonetic timing when supplied. Check expression clarity and mouth/eye coherence across the shot, not merely at keys. Preserve consent and rights for any captured person or voice.

For product and camera work, inspect lens, focus, occlusion, backfaces, clipping and physically plausible handling at intermediate frames. In a stylized piece, test whether parallax and realistic lighting support the intended visual language. When an effect is the main brief, coordinate timing and camera with an effects workflow.

Keep the native scene editable and name actions or clips. On export to glTF, USD or an engine, round-trip with the intended consumer. Check clip count, names, first and last frames, transforms, units, up axis, materials, root motion and contact. Verify actual playback and blending under input. A nonempty model file is only a transport check. Choose application-specific procedures from current installed documentation. Preview status and version-dependent behavior should not be presented as stable universal capabilities.

## Sample a clip independently of playback

For shared runtime motion, let the host import glTF 2.0 and convert units and basis once. Use right-handed metres, +Y up, camera looking along −Z, radians, seconds and XYZW quaternions. Keep source node indices across hierarchy sorting, including empty sockets. Reject cycles, missing targets and ambiguous name lookups. For column vectors compose local `T * R * S` and world `parentWorld * local`. Keep static matrices intact in a compatible path, or reject them explicitly when a sampler takes only translation, rotation and scale (TRS).

Keep validated rest and track arrays immutable. Give each player its own output and clock. For each finite sample time start from rest so that switching clips restores untargeted channels. Clamp holds endpoints. For a positive loop duration D wrap even negative seconds into `[0,D)`. Hold a static pose for a zero-length clip. A shorter track holds its own endpoints within the clip.

Follow [glTF animation interpolation](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#appendix-c-interpolation). Validate finite keys and strictly increasing nonnegative times. STEP changes exactly on the new key. LINEAR uses shortest-path spherical interpolation for rotations. For CUBICSPLINE preserve authored signs, scale the outgoing and incoming Hermite tangents by segment duration and normalize the resulting quaternion. Reject degenerate rotations and nonfinite output before replacing the last usable pose.

In a Godot C++ GDExtension verify all imported targets before applying any locals. Stop competing writers on the driven channels. Prepend the scene instance transform once when querying world points. Keep collisions and accepted root travel in the host. Rebind after reload and drop freed targets on teardown. For a web build sample the same C++20 values through Wasm and TypeScript, then let Three.js or the existing renderer apply them. Compare a nested socket, a repeated time, a backward seek and two different players against actual host transforms. Check the rendered contact separately.

## Cross cues once

Use unwrapped times for event intervals. For example, a two-second loop with cues at 0 and 0.25 crosses both when advancing from 1.9 to 2.3. The sampled pose is at 0.3. A second draw there emits nothing.

- Forward playback selects `(previous, now]`. Store loop cues in `[0,D)`, expand across every crossed cycle and preserve authored order at ties. A zero-time cue plays once on explicit start and once on each wrap. Keep an end-only cue for clamped playback.
- For reverse playback select `[now, previous)` in descending time only for cues designed to run backwards. Mute forward-only hits. Reset and seek move the cursor without dispatch. Rebuild any stateful visuals from recorded ticks.
- Return cue IDs, occurrence times and cycle indices as values in a caller-owned buffer. Report required capacity before moving the cursor if the buffer is short. The host deduplicates by playback instance, cycle and cue ID, accepts or rejects the action, and schedules sound. Never dispatch from a pose read or blur subsample.

## Block the physical event

Make a short contact map for a consequential reach, landing or prop movement. Mark the approach, first contact, force direction, release and rest. Inspect the contact point's world position in neighboring frames. A sliding foot or hovering prop often needs a pivot, root path, constraint or pose correction at that event. Smooth curves alone can hide the symptom at a few samples while leaving the cause. Test the actual camera at the same frames for occlusion and depth. Keep intentional stylization when it reads more clearly.

For a reveal, preview the object motion with a fixed camera, then the camera move with objects held, then both together. Ask what the subject learns or causes and what the viewer learns. A camera cut can reveal evidence, and a lamp or hand may actively uncover it. Choose the relationship that fits the story. If the subject seems passive, change its timing, target or reaction. If the action is clear but the reveal is flat, change viewpoint or lighting. Check the held outcome and export it from the editable scene.

For an ambitious shot or short, block the action and camera in a neutral material pass first. Use a wide view to establish geography when needed, a closer view for a consequential contact or reaction, and enough stillness to let it land. These are possible shot purposes, not a mandatory shot list. Compare final texture, lighting, atmosphere and depth at the same frames as the neutral pass. If the polished version hides the goal, expression or contact, move the light, camera or material instead of adding more effects. Test the smallest subject at the smallest intended screen size.
