# Surface, light and shot decisions

## Diagnose in layers

Keep a neutral key, a grazing light and the intended environment available separately. Save a plain material override and a fixed comparison camera. Start with known middle gray and a reflective witness beside a matte surface. Remove calibration objects for delivery.

| If the result looks wrong | Isolate | Decide |
| --- | --- | --- |
| Weightless object | Inspect the support from the side, then direct shadow alone | Fix geometry first, then emitter size, shadow bias and bounce. Avoid a painted black ring. |
| Everything looks molded | Disable normal detail and inspect roughness, bevel widths and highlight shapes | Separate painted, exposed metal, porous and coated regions with plausible values. Use wear where contact would occur. |
| Highlights move with the paint | Rotate the key, then the camera | Remove baked illumination from base color. Check UV attachment, normal space and the environment seen by reflections. |
| Stone looks like a mirror | Compare dry, damp and pooled patches under the same sky | Vary pore darkening and roughness by absorption. Pool at low points with a coherent water surface. Keep sheltered patches dry. |
| Depth disappears | Compare silhouette, value grouping and occlusion with haze disabled | Separate large planes, then add distance-dependent atmosphere. Keep the focal edge legible. |
| Fine detail crawls | Compare raw, filtered and denoised frames in sequence | Check texture scale, mips, subpixel geometry, sampling and temporal filtering before adding sharpening. |

Use base color with its intended color transform. Treat roughness, metallic, masks, height and tangent normals as data. Record channel packing. In a typical metallic workflow bare metal and intact paint differ even on one panel. Use geometry or displacement for profile changes and normals for shading relief. Confirm world-scale grain and avoid random noise at every frequency. Try the model in a second environment before committing to a look.

Match HDR environment horizon, rotation, sun direction and white balance to the key. Avoid doubling a strong sun. Set exposure against the subject, keep shadow detail and highlight roll-off, and test the bright doorway. Add local practical sources with visible motivation. Place bounce and negative fill for separation. Check the same material under a broad sky and a small bright source. Apply the output transform once. Add bloom, lens effects and defocus last. A stylized scene can replace physical shading with a deliberate value or palette rule. Test the rule on a new object.

## Stage the render

| Decision | Blender example | Evidence to keep |
| --- | --- | --- |
| Volume and composition | Workbench or clay preview, e.g. 960 × 540 | Silhouette, overlap, scale and a full rough camera pass |
| Look development | EEVEE or the target real-time renderer | Lit material crop, reflections, shadow and fog checks |
| Offline final | Cycles at the intended device, transform and resolution | Simple, typical and costly frames plus consecutive frames through the hardest transition |

A stage can be skipped when the current renderer already answers the question. Compare equivalent framing, pixel aspect, view transform such as AgX and exposure. Workbench cannot validate bounce. EEVEE and Cycles can disagree about transmission, indirect light and volumes. For games repeat in the game renderer.

Measure wall time, memory pressure, scratch size and visible residual noise. Compare a raw crop with denoising and increase samples only where needed. Test thin edges, skin and foliage in motion for smearing or boiling. Verify the actual backend in the log. Metal support in Cycles depends on the build and device. On unified memory, leave headroom for the OS, geometry, images, acceleration data and caches together. Serialize heavy jobs when pressure rises. Estimate the remaining work by frame class times measured seconds, with startup, retries, storage and encoding separate. Keep costly or external work within authorization.

## Camera and reusable sequences

Set the viewing position for parallax and perspective first. Then set focal length with sensor size or record field of view, aspect, focus distance and clipping range. Avoid hiding a failed join with shallow focus. In a first-person shot, test gaze leading a head turn, body weight before rising, a brief settle and eye-height change. Keep the horizon comfortable. Check near objects, shoe contact, door clearance, exposure adaptation and directional audio in motion. Lock exposure for diagnosis and test any adaptation separately.

For a recurring explainer, art-direct one shot first. Parameterize subject, source values, text, camera endpoints, timing, light rig and materials. Give the reveal a single progress control from 0 to 1. Keep decorative overshoot off measured values. Try a 45-second cut with a physical hook for 8 s, a comparison for 20 s and a return to human scale for 17 s. Verify source, year, unit, denominator, baseline and projection status. Substitute a longer label and a very different value without moving the camera or changing the scale. Check both exports small and muted, then listen with narration and effects separated. Resize the thumbnail and test what reads first.

## Make a decision from the pictures

At target size and thumbnail size name the first read, the distracting competitor and one quality to preserve. At 1:1 inspect the worst edge, contact, repeated motif or material cue. Record view, frame, symptom, likely cause and the smallest test that might disprove it. Compare unchanged and repaired versions, with a diagnostic layer disabled and from a withheld view. Review consecutive frames across the change. For an authorized independent comparison blind the labels and allow rejection of both. Keep aesthetic choices separate from measured faults.
