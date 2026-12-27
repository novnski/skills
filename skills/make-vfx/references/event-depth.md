# Event depth and receiving surfaces

Use this route when the effect itself is the subject: something burns, fractures, grows, consumes, freezes, dissolves, crosses into another depth or changes what the viewer can see. Respect a user's source image, desired style and requested degree of realism. An understated correction has a different target and need not become a spectacle.

## Give the event a carrier and a receiver

Name the carrier that changes, the front or force that moves through it, the receiver that reacts, and the residue after the front leaves. The carrier may be paper, emulsion, cloth, metal, a drawn contour, a volume or an abstract field. Keep their coordinates and timing consistent. A mask can reveal an underlying layer, but the brief's material event also needs visible behavior in the changing carrier. Stage a short rough at final approximate scale before polishing a whole film.

For a fingertip burn through a photograph, record the ignition path on the actual photo surface. Store each texel or region's first arrival time. Drive several responses from elapsed local time with different curves: a leading preheat or discoloration, a changing edge with thickness, a hole or separating layer, a delayed shadow/ash/aftermark, and light on the surrounding image where it belongs. The revealed content should emerge through the evolving opening and occlusion. A deliberate screenprint or paper-cut interpretation can replace realistic smoke; make its material rules equally visible. A moving orange line around a fixed second picture leaves the photograph's own substance unchanged and will usually undersell a combustion request. Use [SideFX's flame fields](https://www.sidefx.com/docs/houdini/pyro/flames.html) and [pyro shading](https://www.sidefx.com/docs/houdini/pyro/shading) for physical field separation, or the [2025 SideFX 2D color explosion](https://www.sidefx.com/contentlibrary/color-explosion/) as an example of a graphic field workflow. These are technique references, not assets or required looks.

For an abstract spatial conversion, establish at least two independent depth relationships before the front. Let it cross geometry or volume boundaries with delays, changing occlusion, light, shadow, material or parallax beyond one hero object. Test a camera that crosses the active material and reveals a new scale or space; test a still camera to make sure the change exists in the scene rather than only in the lens move. Use a depth, object-ID or layer pass to check which surface is actually in front as the event travels. A field of marks that merely fills more of the frame can look busy while the original spatial relationship stays intact.

## Sample the passage and the aftermark

For an analytic reveal use [effects.hpp](../scripts/effects.hpp). Supply the actual path distance in metres along the receiver, start time in seconds and a positive speed in metres per second. `arrival_at` assumes constant speed. Use a recorded arrival from the solver for a changing front. In either case keep the earliest valid arrival per region and source run. A miss stays untouched. Clear that history on a new run, or restore the matching snapshot for a seek.

`sample(arrival, now, passage, settle)` returns three independent masks. The opening eases from zero to one over the passage. The edge peaks halfway, then disappears. Residue builds after passage and persists. Use positive durations in seconds. An empty optional signals invalid data. These masks describe a stylized response. The host chooses how they change geometry, occlusion, light and color.

Set `out=$(mktemp -d)` and save this as `$out/front.cpp`. From the skill directory run `c++ -std=c++20 -I . "$out/front.cpp" -o "$out/front" && "$out/front"`. The front covers 0.5 m in 0.125 s. Sampling another 0.125 s later catches a half-open region at peak edge strength with no residue yet.

```cpp
#include "scripts/effects.hpp"
#include <cstdio>

int main() {
    namespace fx = creative::effects;
    const auto t = fx::arrival_at(0, .5, 4);
    if (!t) return 1;
    const auto masks = fx::sample(*t, .25, .25, .125);
    if (!masks) return 2;
    std::printf("%.1f %.1f %.1f\n", masks->opening, masks->edge, masks->residue);
}
```

## Inspect the causal joins

At the moment before contact, during propagation, just after passage and at the ending, save the base/carrier, the active event, the receiving response and the final image when those passes exist. Use `scripts/compare_layers.py` for a private review if separate passes help. Ask where the carrier went, what changed on the receiver, and what remains when the bright front is hidden. Check the front's direction and speed against surface scale and input. For interaction, use a real hit on the visible surface, reject empty-space clicks unless space itself is a receiver, and let gesture location or speed affect the response where meaningful. Verify a second input after the first settles.

Inspect actual neighboring frames at the handoff. A flash, glow or particle spray may belong in the image, yet it should not conceal an otherwise unrelated replacement object. Look for two surfaces superposed without a physical reason, a perfectly uniform ring moving through differently shaped matter, or straight particles ending abruptly. At the destination scale, check silhouette and texture separately from bloom. Move the camera or light slightly and reopen the source. A single flat image that only works from one view is a different deliverable from a requested 3D material event.

Finish by watching the full sequence and asking what the newly changed matter does. The final beat can be quiet, but it should reveal a consequence that the first state could not produce. Compare the work with the requested phenomenon and strong professional work in its medium. A computed difference or motion profile can locate weak stretches, but the visual judgment comes from the actual frames, timing and interaction.
