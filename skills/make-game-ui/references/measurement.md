# Check the lettering against the scene

Use [contrast.mjs](../scripts/contrast.mjs) with Node 22.20 or newer when the host can capture matching frames. It locates weak pixels underneath the solid parts of an actual rendered label. It cannot determine whether a typeface suits the fiction, a command is understood or an outline works across a moving shot. Pair it with [the visual reading pass](readability.md).

## Capture three aligned images

Freeze a representative save, simulation tick, camera, animation pose, UI transition, exposure, grain, weather, resolution and temporal history. Capture the following at the final display size, with the same viewport, crop and pixel origin.

1. **Final.** Render the actual whole scene and interface after compositing. Keep any real translucency on the text.
2. **Backing.** Suppress just the measured glyph fill. Preserve the real field behind it, including the scene, scrim, shadow, printed stock or other surfaces. Avoid reflow, changing the exposure or moving a widget. A second shot of an empty room is usually the wrong background.
3. **Mask.** Draw only the measured letterforms in white on opaque black with the same glyph positions, scale, shaping, hinting, filtering and clipping. Use full opacity to identify stroke interiors even for translucent labels. Exclude decorations, keycap borders and outlines. A white bounding box would also test the gaps between letters.

Restore and recapture the final state. Compare the restored frame with the original. If the pixels moved, freeze the source or export the passes together. Check the mask over the original at high zoom, including the baseline and one thin stem. A resized mask, subpixel layout change or different text pass invalidates the reading. For a single still without aligned data, inspect it directly and report the limitation. Never reconstruct a hidden pixel and call it measured.

Use **opaque, non-interlaced, 8-bit RGB or RGBA PNGs in sRGB**. Export an 8-bit RGB mask even though its values are grey. Untagged input is assumed sRGB. The reader has no color management and rejects unsupported profiles, indexed data, transparency and animation. Limit each file to 64 MiB and 10,485,760 pixels. For larger images export matching crops directly from the host. Keep original pixels and disable sharpening in the exporter. The program reads local files only.

## Run the check

From this skill's directory, with `captures` set to a directory containing the three images, run

```sh
node scripts/contrast.mjs "$captures/final.png" "$captures/backing.png" "$captures/mask.png"
```

For a specific region add `--regions "$captures/boxes.json"`. This example uses two distinct labels on a 1600×900 frame. Replace the numbers with real export bounds in final pixels, measured from the top left. Use `[x,y,width,height]`. Fractional edges expand outward. Keep labels separate so one glyph does not stand in for its neighbor.

```json
{
  "course": [80, 180, 390, 62],
  "advance": [1280, 812, 246, 80]
}
```

Select up to 256 meaningful regions. Keep the combined area within four whole frames. Without regions the entire mask is evaluated as one group, which can hide a missing label. Use one named region per required mark when verifying completeness.

- The default comparison is 4.5:1. Set `--min 3` only when the applicable guidance supports that target for the chosen elements. Use `--min 7` to check a high-contrast variant. Choose thresholds before seeing the result. Check the actual platform definitions in [XAG 102](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-102-contrast).
- The tool samples mask values from 250 through 255, converts the final and backing RGB values to [relative luminance](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance), then calculates a ratio for each aligned pair. It compares unrounded values. `worst` gives the first lowest-contrast column and row in the full image. `below` counts sampled pixels under the threshold. `samples` records the amount of evidence.
- Exit 0 means each named region contained at least one selected pixel and all selected pixels met the threshold. Exit 1 means a region was empty or had a weak sample. A `null` minimum means there was no solid interior to measure. Exit 2 indicates invalid input. Inspect stderr. A missing label, very thin stroke or heavily downsampled face can yield no samples. One pixel is weak evidence even if technically sufficient for the calculation.

## Repair in the right layer

Inspect the reported coordinate in all three captures and in the frame before and after it. A bright wave behind the final word may call for extending a local backing. A fold cutting through a chart name may call for reserving paper before the terrain ink goes down. A tiny condensed counter that has filled in needs new typography or space. Increase line weight carefully and recheck spacing. A successful reading over the centre of a stroke says little about the thin end of an italic or the edge of a halo.

Recheck the original background, the other extreme, at least one ordinary scene, a constrained view and enlarged type. Preserve the same thresholds. Check a moving sequence and read the exact words at playing distance. Treat this as a diagnostic for SDR frames. It cannot certify HDR, headset optics, assistive technology, accessibility compliance or human legibility.

For a complete worked capture, the optional [Soundings project](https://github.com/novnski/skills/tree/main/benchmarks/game-ui) emits all three passes, region bounds and a restoration check. A host can implement the same pass order using its existing renderer.
