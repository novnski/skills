# Movement, room transitions and sound

## Give the visitor a body

Use the actual traversal distance to choose a pace. For a test, a 9 m level aisle at 1.5 m/s takes about six seconds at cruise speed. Measure spawn, walking, sprinting, stopping and turning in the real build. Tune the dimensions and speed together before reaching for lens distortion.

1. Resolve the body against walls, steps and slopes. Use a stable simulation step, bound catch-up after a stall, normalize diagonal input and sweep fast moves against thin objects. Check the capsule through the narrowest doorway, up the tallest allowed step and against a rail while moving diagonally. Keep the view out of solids during pitch, crouch and head movement.
2. Derive the eye from the resolved head position. Set a physical eye height and a documented horizontal or vertical FOV. At fixed vertical FOV, horizontal FOV is `2 * atan(aspect * tan(verticalFov / 2))`. Resize the projection and real drawing buffer together. Check the scale of nearby hands, hardware and doorways.
3. Separate deliberate look input from gait, breathing, recoil and impact. Keep the look response immediate. A slight vertical impulse on contact, small sideways weight shift and decaying recovery after running can suggest a body camera. Keep the horizon readable. Allow reduced motion to remove induced shake, roll and bob without changing collision, speed or sensitivity.
4. Use post-collision progress for footfalls. Project the resolved displacement relative to its supporting platform onto the ground tangent. Discard teleports, corrective snaps, pure platform movement and airborne time. Count actual sliding along a wall only when it represents a step.

```text
travel = resolvedPosition - previousResolvedPosition - supportMotion
if grounded and walking and not reset:
    distance += length(travel - groundNormal * dot(travel, groundNormal))
    while distance >= currentStepLength:
        distance -= currentStepLength
        emit footContact(foot, contactPosition, floorMaterial, speed, time)
        alternate foot
```

For a turning platform, compute support motion at the old body point by carrying it through both platform transforms. The sketch assumes a fixed step length. For varying stride, contact times or a C++20 implementation use [footfalls from accepted travel](footfalls.md). Use a unit ground normal. Choose a per-footfall distance. Handle stride changes without creating bursts. For animated feet use the grounded animation contact event aligned to resolved motion. Do not also trigger a second sound from a distance counter. Treat landing as a distinct event. Reset across respawn and resume. Hold forward against a flat wall, turn in place, ride a platform and stop halfway through a stride. Listen for false steps.

## Make the controls survive interruption

On every host release held inputs after focus loss, suspension or disconnect. Rebase the clock and previous pose on restart. Preserve mute, sensitivity and motion settings. In a browser, begin from a clear user gesture. Request pointer capture or pointer lock as appropriate, start or resume audio and handle either request failing. A silent start should remain navigable. Also clear movement on pause, unlock and touch cancellation.

If touch is in scope, give movement and look separate pointer identities. Check diagonal travel while looking, lifting either finger first, pause, orientation changes and recovery. Provide reachable alternatives for important keyboard-only actions. For diagnostic controls, a bounce toggle and lamp switch should also be usable from a test menu. Avoid shipping developer shortcuts that intercept normal controls.

## Design the transition before furnishing the next room

Plan a short sequence around what can be heard before it is seen. Give the destination a different physical state. Change the source of the sound and the surfaces that reflect it. Preserve shared construction details so the spaces feel connected.

| Place | What leads the visitor on | What changes on return |
| --- | --- | --- |
| Loading room | A roof drip is faint behind a closed panel. A draft stirs a hanging price tag at the open passage. | The brighter yard frames the workbench. The near shutter muffles the drip. |
| Service passage | A drain runs toward the next room. A pump is now audible through a low vent. | Turn back and the pump stays behind the vent while the loading door comes into view. |
| Glasshouse | A running mister catches light. A puddle ripples under the nozzle. Empty trays have dry outlines on the bench. | Look under the bench, stop walking, then follow the softened machinery sound back. |

For a quiet or eerie brief, ordinary activity interrupted midway can carry the story. Keep rare off-screen sounds spatially credible and give them enough silence to be heard. Respect the requested genre and soundtrack. Avoid introducing threats or objectives to justify exploration.

## Give the ear the same map as the eye

- **Attach sources to causes.** Register a valve, fan, impact or drip at its world location. For synthesised machinery, vary harmonics with load and filter broadband noise. A drip can use a short pitched transient, a resonant decay and a softer delayed splash. For samples use permitted material, edit loop boundaries and vary selection without shifting the apparent size of the object.
- **Use the listener pose.** Update position, forward and up from the camera in the audio coordinate convention. Confirm left and right by rotating in place. Share one clock or a measured clock mapping for sound and visible contact. Use a single foot event for surface-dependent transients and any camera response.
- **Route around walls.** Use room and opening connectivity. When the source is hidden, approximate arrival from the listener-side opening, attenuate by path distance and doorway transmission, and reduce high frequencies through occlusion. Crossfade to the direct position when visible. Smooth changes when two openings compete. Avoid two full-volume copies of the same source.
- **Use room response.** Separate dry level, early reflections and diffuse tail. Change send level and decay for a hard hall, damped passage or open air. Crossfade at boundaries and let the previous tail decay. Closing a door should change the transmission as well as the visual opening.
- **Keep the mix legible.** Balance a still listener, walking and running. Record at the user's intended perspective. Confirm the guide sound survives footsteps, no transient clips and silence remains quiet. Respect mute on start and return. When capture is unavailable, distinguish source and event checks from an audition. See [Web Audio practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices).

Walk the seam slowly, reverse halfway, stop to listen, aim the lamp at the partition and then return at speed. Check for a camera kick, duplicate footstep, instantaneous reverb cut, reflected room disappearing, lamp leak or light shaft changing length. Fix the shared geometry or event if several systems disagree at the same point.
