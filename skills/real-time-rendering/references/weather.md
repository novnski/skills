# Change the weather without breaking the scene

Start with the project's renderer. A directed sky over a short route may need only a changing light, environment and cloud mask. Use a volume when entering the cloud, seeing shafts through moving gaps or looking across layers at different depths justifies it. Preserve authored moods and stylized lighting.

## Follow one event

For a world with a weather field, sample its wind, precipitation and extinction at the same world positions and seconds as the scene. The optional `world-dynamics` weather sample supplies `extinction_per_m`. Use it directly for each clipped interval in the [optics comparison](optics.md). The renderer determines lighting along that path. Avoid deriving a second fog term from rain when the coefficient already includes it. Shelter can stop deposition without clearing the air.

Choose a viewpoint with a lit wall, a soft shadow, something glossy, a distant ridge and a sheltered patch. Lock the eye, clock, exposure, jitter sequence and input for comparisons. Capture a second view from the far side. Run the actual route again with adaptation and normal time restored.

1. **Establish clear air.** Name the owner of direct sun, diffuse sky, reflected environment and aerial perspective. Change the sun angle. Follow the shadow of a vertical marker, the bright lobe on a sphere and the sky in water. A fixed noon shadow can be baked into a lightmap. Keep the changing contribution out of that bake. For a geographic scene preserve north, time zone, world scale and the common origin across camera rebases.
2. **Move one cloud.** Drive density, wind displacement and shadow projection from the same world-space field and simulation time. Inspect cloud light, transmission through air and shadow on ground separately. A cloud above a surface projects along the light rays, not straight down except for an overhead sun. Use the opaque surface depth to stop integration. Test a thin foreground pole, a tunnel mouth and a view above the deck.
3. **Change the weather.** Give the sky, fog, rain and reflection capture a common state revision. If replacement maps build over several frames, keep the previous complete set until the new set is ready. Transition matching lighting and shadow terms with the sky. Keep old and new histories separate or invalidate them. For a small budget, switch behind cover or lower sampling before allocating a second volume.
4. **Check the ground.** Local shelter blocks deposition. Water can still flow in from outside. Drive splashes from impacts and wetness from accumulated surface water, drainage and evaporation. Near streaks and distant rain haze should not count the same path twice. Stop the storm. The sky can clear before the street dries. Compare the old and new reflection while moving sideways.
5. **Synchronize a strike.** Use one time, world position and event ID for the flash, local light and thunder. For a simple stationary source, delay sound by path length in metres divided by about 343 m/s. Emit once when the clock crosses the arrival, including at variable frame rates. Handle seek and pause deliberately. Test an option that suppresses flashes. Reject stale light in fog or reflections after the event ends.

## Find the failing stage

| Symptom | Isolate | Check again |
|---|---|---|
| Bright indoors under an overcast sky | Disable direct, probe and ambient terms one at a time. Check static light and rebaked sky. | A white wall inside and the street outside both respond to cloud cover without direct rain indoors. |
| Night sky with a daytime puddle | Compare the main and reflected cameras, probe age, exposure and capture scheduling. | Run the reflection before the main view, then swap order. Check small targets and the first frame. |
| Fog hides the foreground | Compare reconstructed linear depth against a measured distance, including reversed depth. Bypass local and global air in turn. | A foreground pole occludes shafts. The ridge loses contrast with distance without applying haze twice. |
| Clouds stick to the camera or trail behind it | Freeze wind, move the eye, then fix the eye and advance wind. Check motion, exposure rescaling and per-view history. | Cut, reverse direction, resize, change tier and rebase. Inspect the first valid frame after each. |
| A storm pops on resume | Compare the saved clock, active and pending map revisions, precipitation and accumulated water. | Save in rain, reopen, advance at two draw rates and return to clear. Compare at equal simulation ticks. |

## Measure the expensive moment

Record the exact build, device, backend, seed, internal and output sizes, active tier and memory. Separate shader compilation and time to the first complete sky from steady GPU work. Replay no sky, clear, cloudy, transition, flash and recovery over the same path. Compare like-for-like whole frames and isolated pass timings. Report typical and slow frames, allocation peaks and when they subside. Do not add overlapping pass times or infer GPU cost from display cadence. Test the fallback on a capable device too.

Use the [capture procedure](captures.md) for matched views. Vary one recorded control such as cloud coverage while the sun and clock stay fixed. For a changing run, record a sequence and compare each tick with a control replay at that same tick. Compare diffuse, reflection and fog before final display. Avoid a single whole-frame mean that can hide equal and opposite changes.

## Stack-specific boundaries

- **Unreal.** Inspect [Sky Light capture](https://dev.epicgames.com/documentation/unreal-engine/sky-lights-in-unreal-engine) and [volumetric clouds](https://dev.epicgames.com/documentation/en-us/unreal-engine/volumetric-cloud-component-in-unreal-engine). Time-sliced updates can lag. Fast lights can leave [fog trails](https://dev.epicgames.com/documentation/unreal-engine/volumetric-fog-in-unreal-engine). Test the supported feature level on the actual device.
- **WebGPU or a custom renderer.** Start with clear air and a lower-resolution cloud pass. Skip empty space, reduce work behind opaque surfaces and reject history on disocclusions. Check unsupported adapters and late resources. Keep an intentional static or analytic fallback.
- **RaySynapse example.** Compare the [sky guide](https://github.com/georgevibing/raysynapse/blob/cb291ce9a53e0007d143182a579d76023ffae0d0/docs/open-sky.md), [implementation](https://github.com/georgevibing/raysynapse/blob/cb291ce9a53e0007d143182a579d76023ffae0d0/docs/engineering/how-it-works.md#L173-L209) and [measurements](https://github.com/georgevibing/raysynapse/blob/cb291ce9a53e0007d143182a579d76023ffae0d0/docs/progress.md#L404-L425) at the same revision. Its open sky replaces the level sun and sky light. The earlier npm 0.1.0-alpha.11 declarations expose `setSky` but lack `effects.openSky` and `placeSky`. Compile a small call against the selected release and check the actual shader package before planning around a branch example. Do not import another renderer just to copy a lighting technique.
