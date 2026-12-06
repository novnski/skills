# The Intake: directed 3D chain film

The first, matched chain benchmark used the exact sparse brief in [`../prompts/chain.txt`](../prompts/chain.txt). Four blind jurors preferred the skill film to its unaided control, but all four rejected both films for exhibition. The first skill film hid the separation across a close-up and left a tidy aftermath. **The Intake is a later directed production, not a matched first-attempt result.** Its visual acceptance and any single-film jury must be reported separately.

## Development record

1. A fresh v0.7 builder made three distinct short, moving Blender studies: a suspended void over salt, a bridge mechanism, and a propagating causeway failure. The director selected the first study's spatial premise and the third study's visible propagation. These were moving studies, not final frames.
2. The first full-duration proof read as a glossy black sphere with a weak local fold. It was stopped before a native render. A subsequent proof built a thick, occluding bore with a Cycles Ray Portal view of an incompatible inner basin. A lateral camera test established parallax before the failure.
3. A separate camera pass tested proximity and consequence. The director selected **The Intake**: a near chain and bore, fitted salt contact, far shore overturn, then a camera advance into the affected space. The director asked for a stronger late consequence, no competing orange foreground post, rougher fracture edges, particles at multiple depths, directional light and original sound.
4. The final builder compared a short ending against a moving-current ending at low cost, rebuilt the salt and brine treatment, and selected the 10.5-second camera advance. The director independently accepted the native film as a stylized spatial work. Its simplified distant terrain and graphic brine treatment are visible limits; this is not a photorealism claim.

Four fresh anonymous single-film jurors then rated that **first native film** 0/4 for public exhibition (overall mean 3.625/5). All named the overturning station around frames 151–174 as the replay moment; all judged the first strike around frames 98–105 too light for the enormous result. Their timecoded ballots remain attached to the private evaluation record. The director requested one bounded, separately labeled source-level contact repair. The original movie and its ballots remain unchanged; no original-film score is assigned to a later repair.

No outside footage, traced reference frames, copyrighted soundtrack or brand marks were used as output. The film's geometry, procedural surface treatment and stereo sound were created for the study. The master uses editable objects, transforms, shape keys and geometry-node instances; the bore and distant fold use Blender's Cycles Ray Portal shader.

## Delivery fingerprint

| Artifact | Measurement |
| --- | --- |
| Finished film | 1920 × 816, 24 fps, 252 native exposures, 10.5 s, H.264 with AAC stereo at 48 kHz |
| Film SHA-256 | `9387e8671d462cb8e71fd45e825f33b7f4031f586c3097e315a3dbfdf393cd03` |
| Editable Blender master SHA-256 | `2a28c3a77f289d8d1ffacc3bc3f308aa78fbf95f80ad5e88604e1ed526ce4acc` |
| Original PCM mix SHA-256 | `73baf0ef27704b16ced8dd4798a88bdedc6da4c07671f07a32c21e9c43837a53` |

The saved project was rendered with Blender 5.3 Cycles CPU, 12 samples per pixel, fixed two-thread background batches. The scene and render settings stayed the same across three **disjoint** frame ranges: 1–92, 93–169 and 170–252. The coordinator only scheduled those ranges; it did not change the artwork. The two external batches exited successfully. The project's own completion script checked all 252 full-size PNGs before muxing. The film's H.264 stream independently decoded to 252 pictures at the stated size and cadence. Further source and audio receipts live with the private production handoff.

## Selected post-panel repair

The director approved a bounded contact repair after a side-by-side moving proof and a native-size join review. It adds five editable salt shape keys and two shallow geometric brine crests to a copy of the original Blender master. The bearing plunges immediately after the original frame-98 strike, a neighboring plate heaves, and the disturbance crosses the inner bed. **Only one-based frames 99–130** of the 252-frame movie were replaced. The source renders at frames 96–97 and 131–136 match the original pixels again; frame 98 retains the original contact exposure. The far inversion and camera path were not rerendered. Both MP4s carry identical AAC audio packets.

The selected repaired movie SHA-256 is `ded0eb476a222aae1ab660b052bad1062584136b6a5a453a927ea0d071077c31`; its editable scene SHA-256 is `39c960ba92d26cc63a026bf4b075fd7c0d4df68bcc38b8197d339f3f9a3ca495`. The complete 252-frame H.264 stream decoded at 1920 × 816 / 24 fps with no duplicate neighboring pictures; its audio, color tags and timestamps passed the private E2E receipt. A fresh background reopen of the revised scene rendered frame 99 with the same RGB pixels as the selected source exposure. The original four ballots remain attached only to the earlier movie. The repaired edition has parent visual acceptance and **no new blind jury vote**.

An exact source replay with the separately supplied masters is: render the original native frames 1–252; apply the shipped `repair_scene.py` to the original Blender master; render its revised scene for frames 96–136; replace original frames 99–130 with revised PNGs; use the unchanged original PCM in the same 24 fps H.264/AAC encode; rerender frame 99 from the revised master and compare RGB; then decode all video/audio and inspect both joins. The private handoff contains the full commands and verifier. No movie frame or audio sample was borrowed from outside source material.

## Replay boundary

This public-safe benchmark folder intentionally excludes the 34 MB editable masters, sound master, large rendered frame sequence, raw CLI logs and private development checkpoints. It therefore describes the verified production and its checksums; **the folder alone is not a full source replay**. With the separately supplied editable masters and PCM mix, the private handoff provides the original render/encode source, the applied repair script, verification and the exact interval recipe. Its replay uses background Blender and FFmpeg/FFprobe without any desktop preview. The original scene's earlier selected construction checkpoint is not included here.

The general skill package does not prescribe this visual style or require Blender. This example shows how a sparse spatial prompt led through distinct moving studies, rejected proofs, camera and material revisions, and source-verified delivery.
