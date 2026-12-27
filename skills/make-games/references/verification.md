# Testing a walkthrough in motion

## Save the failure before explaining it

A screenshot identifies the place. For a moving defect, also capture direction of travel, look target, speed, last turn and the moment of failure. Recover an approximate pose from landmarks if needed. Save the real camera after control and collision updates. Record at least one continuous approach, stop, reversal and return. Keep the original defect and its repaired counterpart together.

Save enough state to repeat the observation. Here is a sample comparison plan using the glasshouse doorway.

```json
{
  "name": "glasshouse-door",
  "units": "m",
  "planePoint": [0, 1.6, 0],
  "planeNormal": [1, 0, 0],
  "forward": [1, 0, 0],
  "up": [0, 1, 0],
  "verticalFovDegrees": 65,
  "pairSeparation": 0.00001,
  "lookDirections": ["forward", "reverse"],
  "exposureEV": 0,
  "seed": 42,
  "tick": 360,
  "freeze": ["gait", "particles", "waves", "jitter", "grain", "adaptation"]
}
```

Write observed state beside the captures. Include build and bake revision, scene or spawn, eye pose, projection, time, input state, backend, quality, actual render and output sizes, exposure, seed and active effects. Ensure assets are resident and shaders ready. For a temporal renderer reset history and use equal warm-up frames, then run a separate continuous sequence with its history intact.

## Four comparisons that reveal different problems

### 1. Does bounced light explain the shade?

Pick a surface facing away from the sun, a neutral patch beside a colored reflector and a direct shadow boundary. Keep camera, sun, sky, tone curve and exposure fixed. Save bounce disabled and enabled from the same loaded state. Also inspect the direct-only buffer. The shaded receiver should gain plausible light and color. The location and shape of direct illumination should stay fixed. Total brightness inside the sunlit patch can increase too.

Repeat once with identical settings to measure noise. Use preselected crop coordinates, signed linear RGB changes and an image difference to locate unexpected shifts. Avoid clipped whites and moving edges. Compare a neutral replacement for the colored surface after updating the bake. A constant brightness lift in every room deserves investigation. If a toggle merely changes exposure, it demonstrates no light transfer.

### 2. Does the opening remain continuous?

At a doorway let p be an eye point on its plane and n its unit normal. Choose a small separation s. Set `a = p - n*s/2` and `b = p + n*s/2`. For each of the two viewing directions separately, hold orientation and projection fixed throughout its comparison.

1. Capture a repeated frame at a, then a and b from a controlled state. Read back both effective camera positions and the selected rooms. Confirm signed distances straddle zero, floating-point precision preserves the separation and the intended visibility branch actually changed. Ten micrometres is a useful starting separation in a metre-scale local scene. Rebase coordinates or choose a resolvable distance when needed. For a hysteresis band also traverse its real switching points in both directions.
2. Compare paired crops of the floor, opening and a distant receiver. Look for a whole light shaft, object or reflection changing abruptly above the repeat noise. Small edge displacement can be correct. Save both full frames and a labeled difference. Never subtract a forward-facing frame from a backward-facing one.
3. Freeze exposure. Inspect main and mirrored room lists, geometry IDs, depth, probe weights, shadow contribution, fog, linear scene color and final output in order of dependency. Disable one suspect at a time. With fog, intersect the visible ray with each volume and scene depth, merge overlapping intervals for the same medium and integrate positive lengths once. A room-ID switch should not reset the whole ray.
4. If only the mirror loses a room, check the virtual eye below the floor and its portal bounds. Test a conservative extension under the sill in the reflection visibility calculation. Keep solid geometry, the main view and collision correct. If the room reappears through a solid wall, the fix is too broad.
5. Replay a → b and b → a continuously, both facing directions, then walk through normally with all effects back on. Keep this route for subsequent rooms. If the symptom occurs only in motion, inspect streaming, temporal rejection and exposure timing before accepting a clean frozen pair.

### 3. Is the wet surface really at fault?

Recreate the view with a nearby object as a landmark. Inspect base material ID, depth and wet coverage before changing the reflection shader. Temporarily hide the structural layer under the finish. If rectangles or crawling patches disappear, inspect coplanar surfaces and overlapping triangles. Give the slab, finish and water real separation where appropriate or remove hidden duplicate faces. Check near and far depth precision. Restore layers and repeat from the original point and two side positions. A large global depth bias can move the problem to another joint.

For an intact floor with a missing reflection, inspect the reflected render target before distortion. If the image is present, check projected coordinates, normals, wet mask, depth rejection and composition. If absent, check clip plane, caster layers, reflected visibility, recursion suppression and update cadence.

### 4. Do moving sources and objects belong to this room?

Sweep a lamp over a colored target, across a pillar and away. Compare direct beam, blocked region, local bounce and haze. Stop, switch it off, then repeat from the neighboring room. Check a moving object's contact shadow, probe tint, reflected position and its previous position. Test the same crossing after any expansion. Pause, resume, walk into a wall and listen. An event trace alone cannot prove that the mix is right.

## Resolution and HDR are separate questions

- **Read effective dimensions.** Record the viewport, render scale, internal scene target, reflection and volume targets, final buffer and actual display dimensions. For a browser include the CSS viewport, device pixel ratio and drawing buffer. Compare the actual render target against the requested pixel count. A 3840 × 2160 frame is 8,294,400 pixels. A 2.35 MP cap at that aspect gives about 53% of native linear resolution. An upscaled screenshot can still be 3840 × 2160. On WebGL read [drawing buffer width](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/drawingBufferWidth) and height as well as intermediate sizes. Show effective dimensions beside quality choices when the user needs to compare them.
- **Keep scene values.** Use a supported linear high-range render target. Test renderability, filtering, blending and resolve on the actual backend. Preserve values above diffuse white through lighting and reflections. Combine bloom and exposure in a documented space. Decode inputs once and apply the intended tone and output transforms once.
- **Adapt deliberately.** Meter a stable image region or robust luminance statistic. Clamp the target EV. With a time constant τ blend toward the target using `1 - exp(-dt/τ)`. Try faster darkening toward windows and slower recovery into shade. Check rapid reversals and a small bright lamp near the frame edge. Restore adaptation only after fixed-exposure comparisons.
- **Prove delivery.** Provide a well-toned SDR fallback. For an HDR presentation path, verify the renderer, OS, GPU, presentation format, selected color space and display. For a browser also check its canvas format and actual range. WebGPU can request an `rgba16float` canvas with `toneMapping: { mode: "extended" }` on supporting systems. Check [canvas configuration](https://developer.mozilla.org/en-US/docs/Web/API/GPUCanvasContext/configure) and [extended range behavior](https://developer.chrome.com/blog/new-in-webgpu-129). Compare a reference white surface and a hot glint. An SDR image or an accepted API call cannot establish visible HDR. State separately which steps ran.

## Find the real cost

Keep a cold load and a warm repeat of the same route on the target hardware. Record time to first usable control, downloaded and decoded asset sizes, peak memory where measurable, frame intervals with sample count, median, p95 and worst stutter with location. Separate CPU submission and GPU time where valid timer queries exist. Avoid measuring with heavy synchronous readback. Report software rendering or emulation explicitly.

Work from the worst view. Compare the same path at two internal sizes, then vary planar reflection size or cadence, shadow updates, volume resolution, instance count and room visibility one at a time. A large gain at smaller sizes suggests pixel or bandwidth pressure. Persistent stalls near an opening suggest streaming, shader compilation or visibility work. Confirm in a profile.

Estimate render storage before assigning budgets. A single 3840 × 2160 RGBA16F surface uses about 63.3 MiB before depth, multisampling, history or mips. Include double buffering, probe faces, atlas pages and decoded assets. For a constrained device preserve spatial relationships. Thin out subpixel clutter, use cheaper distant reflections or stagger noncritical updates, then replay the hardest turn. Make material quality changes visible to the user. Avoid quietly claiming native resolution or the requested frame rate.

## Finish with a replayable artifact

Give the build or launch command, controls, a short route with landmarks, saved poses or a reproducible input sequence, one decisive matched comparison and the most demanding measured view. Edited screenshots alone can hide movement defects. Include a short continuous clip with audio when timing or the mix matters. Check the intended size and a constrained size, interruption and recovery, and the trip back after restoring normal settings. Distinguish what was observed from unsupported modes, unavailable devices and approximations.

A useful handoff might say “Enter through the loading door, stand beside the green bench and face the underside of the white shelf. Lock exposure and switch indirect light off. The green cast should recede while the roof shadow stays put. Restore it, cross the spill looking down, turn and back through the door. The roof bar should remain in the puddle until the viewing angle carries it out.” Supply the project's actual controls and observations with that route.
