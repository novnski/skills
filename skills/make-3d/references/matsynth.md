# Evaluate a seeded PBR bake

Use [Matsynth at 43de6b6](https://github.com/xirtus/Matsynth/tree/43de6b6ff9ce85756360b4a750c2d28e41ec39f0) as an **optional** source of variations, mid-distance surfaces or masks. Start with an existing rights-cleared asset when its chips, dirt, fibers or wear explain the close-up. Compare both at equal screen coverage. Reject a generated tile if its pattern, scale or motion misses the brief.

## Choose one route

| Need | Starting point | What to verify |
| --- | --- | --- |
| Paving for a background bay | `preset cobblestone_square` | One metre per tile here. Inspect a repeated panel for the same bright stone and uniform joints. |
| Edit individual stones, recesses or wet joints | The same preset with `--stack` | Raw IDs, distance and masks can drive localized changes while an artist supplies the finish. Retest scale and contact. |
| Rock, bark or ground variation | Compare `preset pine_bark`, `preset rock_face_04` or `preset brown_mud_leaves_01` with the corresponding scan or another permitted control | Check bark for internal horizontal steps, rock for exaggerated cracks and ground for repeated rounded pebbles. Add real ground cover where it affects silhouette. |
| Retain the arrangement of an authorized pavement scan | Inspect the [tracing example](https://github.com/xirtus/Matsynth/blob/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/examples/trace_view.rs) and test a small copy | Designed for separate stones, roughly 6–14 across. Preserve the source. The tracing can lose debris, irregular edges, moss and surface wear. |

## Make a reproducible tile

Review the exact source and lockfile before use. The pinned [manifest](https://github.com/xirtus/Matsynth/blob/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/Cargo.toml) specifies Rust 1.95 or later. The basic CLI needs no GPU. Prefer a trusted existing build. For a reviewed, isolated checkout with dependencies already staged, run `cargo build --release --frozen --bin matsynth`. Keep an untrusted project away from credentials, live scenes and network access. Avoid global installs.

From the pinned checkout, with the default Cargo target directory, use fresh folders. The stem comes from the recipe's `scan` field and can collide with a real scan.

```sh
out="$(mktemp -d)"
cli=target/release/matsynth
"$cli" list
"$cli" preset cobblestone_square --size 1024 --out "$out/first"
"$cli" preset cobblestone_square --size 1024 --out "$out/repeat"
sed 's/^seed 7$/seed 43/' presets/cobblestone_square.preset > "$out/variant.preset"
grep -qx 'seed 43' "$out/variant.preset" &&
  "$cli" preset "$out/variant.preset" --size 1024 --out "$out/variant"
"$cli" preset cobblestone_square --stack --size 1024 --out "$out/stack"
"$cli" gen --mats rock_face --seed 43 --size 1024 --out "$out/rock"
```

At this revision, [the CLI](https://github.com/xirtus/Matsynth/blob/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/src/bin/matsynth.rs) uses `--seed` for `gen`. A named `preset` reads its own seed and silently ignores that flag. Change the seed in a reviewed copy, or set it through the library. Confirm that the copy changed only as intended. Keep the named preset and the built-in generator distinct even if their output filenames coincide. Fitting commands can write into the checkout.

## Read the exported channels

- **Color.** Load `_diff_` as sRGB. Use non-color data for all numeric layers. Check the actual dimensions, bit depth, full stem and orientation of every map. The separate trace example can label even a 4096-pixel export `_1k`.
- **Response.** Connect `_rough_` to roughness. Decode `_nor_gl_` as a tangent-space +Y normal. Convert green exactly once if the destination requires it. Check a known raised feature with a raking light and a neutral-normal control.
- **Relief.** The [standard writer](https://github.com/xirtus/Matsynth/blob/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/src/material.rs) normalizes each height field to a 16-bit `_disp_` PNG. Capture `m.size_m` and `m.height.range()` from the same library bake before writing. Restore metres as `minimum + sample01 × (maximum − minimum)`. Pick a datum for the receiving mesh. Tile width and relief span are different. With only the PNG, flag the missing physical calibration. Use true height for visible profiles and residual normals for finer detail. Avoid applying the full slope twice.
- **Masonry extras.** Keep 16-bit `_id.png` as discrete IDs with nearest sampling. Zero marks joints. In Blender load as Non-Color, set interpolation to Closest, multiply the normalized value by 65,535 and compare with the desired integer using a tolerance below half a code. Check a joint and a selected stone after reopening. At distance filter the resulting mask separately to avoid flicker. The signed distance in `_sdf.png` reads `(sample01 − 0.5) × 0.02` metres near the boundary. Check that a known stone interior is positive and its joint is negative. Use curvature, cavity and porosity as separate masks. Confirm that any wear or pooling follows an actual cause.

## Gate the handoff

1. Keep revision, recipe hash, seed, engine, pixel size, tile width, height bounds, output hashes, color conventions and asset terms together. Check the [MPL-2.0 license](https://github.com/xirtus/Matsynth/blob/43de6b6ff9ce85756360b4a750c2d28e41ec39f0/LICENSE) for the code and shipped sources. Record scan and output rights separately. A familiar filename gives no provenance.
2. Compare repeated exports from separate processes, then change the seed. Inspect both wrapped axes of all maps against ordinary interior steps. Check internal joins and repeated motifs in a tiled sheet. An invisible wrap can still repeat visibly.
3. Hold the lens, exposure, light and physical footprint fixed. Compare the licensed reference, generated material, close view and return angle. Inspect the material with height alone and normal alone. Reopen the delivered file and inspect the actual import at the next mip.
4. **Choose one master.** Increasing the requested resolution can change both layout and relief, even with a fixed seed. Derive lower levels from the approved high-resolution bake. Filter color in linear light, renormalize normals and preserve small-scale roughness. Use a separate policy for categorical IDs. Recheck any collision or placement derived from height.

> Compare an original repair patch with the existing paving at two metres and at shoe height. Keep one tile fixed, change a second seed and use the IDs to replace three stones. Show the seam in low light, the wet edge with reflections disabled, and the cost of the approved mip chain. Keep the scan if the new patch loses the chipped edges.
