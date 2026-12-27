# Seeded surfaces in a game environment

Use the optional [Make 3D recipe](../../skills/make-3d/references/matsynth.md) at [43de6b6](https://github.com/xirtus/Matsynth/tree/43de6b6ff9ce85756360b4a750c2d28e41ec39f0). The [MPL-2.0 source](https://github.com/xirtus/Matsynth/blob/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/LICENSE), compiler, generated content and input licenses require separate review. Keep dependencies, scans, captured evidence and build products outside this repository. No generator is bundled.

## Decide what could fail

- A successful process can leave stale output, mismatched channel names, the wrong size or precision, or no new seed. Use empty directories per call. Compare all four output digests. Keep the original recipe unchanged.
- Normal slopes can disagree with height after a green-channel flip or a gamma conversion. Check the recovered physical span and normal direction. Check edge steps against interior steps on both axes. A constant map, missing pixel data or invalid scale cannot verify a surface.
- A repeat can be seamless and still look tiled. A resolution change can move a crack or change physical relief. Check a contrasting internal feature, several repeats, and a moving approach. Preserve one matched render of the worst area.
- A compressed representation can omit important features or fail in a host shader. Validate height limits and the relief bypass at the same coordinates. Reject broken timestamps. A cheap recipe says little about the cost of producing, storing or drawing a tile.

## Replay the exported maps

For the original 43de6b6 revision keep `--bin matsynth` and `target/release/matsynth`. For [8b407c5](https://github.com/xirtus/Mapsynth/tree/8b407c5f54c63415d3c180255ff3d35b8b10f9b9) switch both names to `mapsynth`. Set `skill` to the installed Make 3D directory. Run each revision in separate folders. Check that the variant changed just the seed, compare the decoded channels and try the ignored-flag negative control below. The historical measurements describe their original revision only.

Use an isolated, reviewed copy of the pinned tool. Follow the commands in the [recipe](../../skills/make-3d/references/matsynth.md). The separate read-only [map checker](matsynth-check.py) needs an existing Python environment with Pillow and NumPy. It reads local PNGs and creates one new report. It never launches Matsynth. Run from the checkout with the same absolute `out` as the recipe.

```sh
python3 benchmarks/3d-games/matsynth-check.py "$out/first" "$out/repeat" "$out/variant" "$out/observed.json" --metres 1 --size 1024
```

For this known square paving fixture, require identical repeated maps and four changed variant maps. Inspect both edge ratios per layer. Flag a mean wrap step over 2.5 times the interior mean for review. Expect the +Y mean angular error to be below 1° and smaller than the inverted result. These thresholds belong to this control. A different material can need a different gate. The fitted height span assumes wrapped central differences and this generator's normal convention. Compare it with the source's float range before using it as geometry.

**Negative controls.** Try replacing the variant directory with the output of the original named preset plus `--seed 43`. At this revision all four digests stay the same. Try an incorrect size or a missing map. Expect exit 1 with the mismatches for a valid but failing observation, or exit 2 for invalid input with no new success report. The two green conventions are evaluated against the same heights. Inspect the individual ratios, even if the overall result passes.

## Reproduce the visual decision

> Fit three replacement stones on an original path. Retain the existing color and roughness elsewhere. Provide a masked diagnostic, a muted treatment, a 50 mm scale reference and the shot after reopening. Compare one tile and a repeated patch with a permitted scan at equal physical scale. Move the key light. Check the same seam at ground level, then approach through the nearest mip change.

Keep the unlit maps and actual path-traced views. Compare equal resolutions with normal and roughness first. Try measured displacement separately. Record the physical extent of each input. A scan and its trace depict the same layout. An independently generated preset is an alternative construction. Evaluate those comparisons separately.

## Observations from one Mac

The following are observed ranges from one M3 Max with 36 GB unified memory and the release CLI using Rust 1.100.1. Each named seed-7 preset ran three times at 1024 and twice each at 2048 and 4096, in separate processes. Times include writing four PNGs. Other workloads and filesystem caches were uncontrolled. All four outputs repeated byte for byte within each preset and size.

| Preset | Tile width | 1K seconds | 2K seconds | 4K seconds | 4K PNG MiB | 4K peak RSS MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| cobblestone_square | 1 m | 0.86–1.14 | 3.33–5.30 | 19.20–42.86 | 61.59 | 1,237 |
| pine_bark | 2 m | 0.51–0.66 | 3.31–4.00 | 84.97–87.31 | 54.02 | 1,803 |
| rock_face_04 | 2 m | 0.75–1.08 | 3.20–3.49 | 32.28–35.55 | 57.06 | 1,295 |
| brown_mud_leaves_01 | 1.3 m | 0.23–0.27 | 0.93–1.05 | 6.32–8.04 | 61.55 | 915 |

Recipe files were 1,250–1,474 bytes. The executable and the engine are additional costs. The standard 4K maps total 144 MiB as tightly packed RGB8, RGB8, R8 and R16. Using two RGBA8 textures, R8 and R16 with a full mip chain instead gives about 235 MiB of logical payload before driver overhead. Neither figure is measured GPU residency.

On this machine a fixed seed and width did not lock geometry across resolutions. Pine bark spanned 54.9 mm at 1K and 128.5 mm at 4K. The large splits moved. Rock relief went from 79.6 to 214.9 mm. The 2K rock roughness X seam measured 2.63 times the mean interior step. The square paving held its layout more closely. Its 1K stone stack provided 110 IDs plus joints. Three IDs could be treated independently in a reopened Cycles scene. Near views still favored the scan's fine grit and broken edges. The ground preset had conspicuous green ovals. Flat maps and successful tests cannot establish visual parity.

## Optional Metal comparison

On a reviewed checkout with the locked GPU dependencies already available, run the tests separately so a failure cannot hide the second result.

```sh
cargo test --release --frozen --features gpu --test solid_gpu -- --nocapture --test-threads 1
cargo test --release --frozen --features gpu --test trace_gpu -- --nocapture --test-threads 1
cargo run --release --frozen --features gpu --example horizon_gpu -- cobblestone_square 256
```

The [solid test](https://github.com/xirtus/Matsynth/blob/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/tests/solid_gpu.rs) failed twice on granite. At 142 of 6,000 points at least one color, roughness or metal channel missed the 0.002 tolerance, above the allowed 60. Earth passed its tolerances. All three trace tests passed. The horizon check matched the CPU on a small tile and local rebake. None of those outcomes guarantees compatibility with another adapter or engine.

For tracing, supply your own licensed discrete-stone scan. The [loader](https://github.com/xirtus/Matsynth/blob/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/src/trace.rs) needs four 4096-square JPEGs named `STEM_{diff,nor_gl,rough,disp}_4k.jpg`. The [view example](https://github.com/xirtus/Matsynth/blob/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/examples/trace_view.rs) also opens AO and 1K versions of all five layers. Use separate empty output directories. Inspect file headers after `--maps`. The example labels even the 4K PNG export as 1K.

```sh
cargo run --release --frozen --features gpu --example trace_view -- "$scans" cobblestone_floor_08 2 "$out/view" --time
cargo run --release --frozen --features gpu --example trace_view -- "$scans" cobblestone_floor_08 2 "$out/maps" --maps 1024
```

The [CC0 control](https://polyhaven.com/a/cobblestone_floor_08) covered 2 m. This run used local originals, a downsampled 1K comparison and neutral white AO for the scan in the example. The independent Cycles comparison omitted AO for both inputs. A 30,200,533-byte four-map source became an 86-stone, 77,400-byte trace. The live recipe reported 217,384 bytes of payload and the small fallback bake another 218,520. The BC3, BC5 and BC1 bakes with mips reported 3,495,320, 13,981,080 and 55,924,120 bytes at 1K, 2K and 4K. Equal-format scan and traced bakes consumed the same map payload at matching sizes. Count extra grain textures separately.

The [height pack](https://github.com/xirtus/Matsynth/blob/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/src/shaders/trace_bake.wgsl) encoded 20 mm, while the [view shader](https://github.com/xirtus/Matsynth/blob/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/examples/trace_view.wgsl) used an 11 mm top. The stored stone centers ranged from 13.5 to 37.3 mm. In the 1K bake, 54.14% of height samples hit the upper endpoint. A local diagnostic raising only the shadow-ray bound to 50 mm removed a false broad shadow and left the flat controls identical. A separate matched encoder and decoder using a 50 mm span removed the saturation. This was an input-specific experiment. The released example is unchanged. Do not assume that fixed span suits other content.

The demo's timestamp subtraction produced implausible values on this Metal path. Discard them. A separate local check warmed two batches, pre-encoded eight draws per batch, timed submission through completion outside readback and ran both orders. Over 16 batches per mode at 1920 × 1080, the knee view with relief took a median 0.51 ms per 1K baked draw versus 2.38 ms for live tracing. These are synchronized host timings of a single offscreen view with the original height limitations. They cannot establish frame time or equal visual quality. See the [runtime budget guidance](../../skills/real-time-rendering/references/pipeline.md).
