# Read the final frame

## Measure type where the player sees it

Start with the intended device, platform guidance, viewing distance, camera and language. A HUD drawn at a low internal 3D resolution and then upscaled may be blurrier than the same layout drawn at final output size. Record native display, internal render, UI canvas, letterbox and per-player viewport dimensions. Test full-resolution capture and a real listening and reading distance where available.

The [Xbox text guidance, XAG 101](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-101-text-display) gives these examples for minimum default **rendered body height**. Treat them as published design references and verify the current target requirements separately.

| Context | 1080p | 2160p |
| --- | ---: | ---: |
| Console | 26 px | 52 px |
| PC or VR | 18 px | 36 px |

For a comparable mobile display XAG 101 gives 18 px at 100 DPI and scales with physical density. Handheld viewing distance, device scaling and a headset's optical geometry still require actual testing.

A font setting of 26 does not establish 26 visible pixels. Use a representative string containing ascenders and descenders, such as “Height by gate 82”. Measure from the top of the tallest ascender to the lowest descender in output pixels. Check cap-only labels, controller letters, punctuation and locale-specific glyphs independently. Use the face's actual metrics to choose a starting size, then measure again after fallback, filtering and scaling. Never silently shrink text until it fits. Change line breaks, column widths, nesting or the amount of secondary information.

## Contrast on moving pictures

For aligned captures use [the per-pixel measurement procedure](measurement.md). Check a matched clean background, a difficult scene and the same state after repair.

The [Xbox contrast guidance, XAG 102](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-102-contrast) uses 4.5:1 for standard critical text and visuals, 3:1 for large elements and inactive text, and a 7:1 target for high contrast. Use the source's definitions and platform-specific exceptions. Check in context. A one-pixel outline, blinking cursor or contrast ratio averaged over a whole screen can be misleading.

1. Capture the same frame with and without the UI at identical exposure and time. Keep a separate capture of the backing treatment alone. Test daylight, a dark interior, sky, snow, smoke, strong particle effects, camera motion and the most detailed texture actually present.
2. In standard SDR sRGB, linearize R, G and B before weighting luminance. Contrast is `(lighter + 0.05) / (darker + 0.05)`. See [relative luminance](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance). Compare opaque foreground stroke interiors and the backing actually under them. Inspect the lowest-contrast meaningful area instead of a global palette pair. For translucent text check the actual composited result. Record the capture color space.
3. On failure move the label to a quieter area, supply a local scrim or opaque backing, adjust the glyph face or offer a high-contrast setting. Inspect the edges and counters for smearing. Test after tone mapping with the actual render path. An SDR screenshot cannot demonstrate HDR readability.
4. Give threats, ownership, team, rarity and availability another channel such as outline, silhouette, pattern, number, position or text. Check a grayscale view and color-vision simulations, then play normally. Simulation alone cannot establish usability.

## Layout and language

- Scale relative to the **active** viewport. Preserve a measured safe rectangle inside platform insets and any player-adjusted safe area. Decorative ink may bleed. A command, price, speaker name, focus edge or warning must remain readable. At ultrawide test a central playable area so critical state does not move out of reach. At split screen recompute in each viewport.
- Reserve space for dynamic numbers, negative signs, new units, long bindings and glyph fallback. Keep changing digits aligned. Avoid relying on condensed caps for every script. Expand pseudo-localized strings, then shape real target translations with the actual fonts. Try long compound words, accents, mixed bidirectional text, CJK line breaking and complex-script marks where applicable. Right-to-left reading order can change without reversing geographic east, stick direction or an actual controller. See [Godot internationalization](https://docs.godotengine.org/en/stable/tutorials/i18n/internationalizing_games.html).
- At increased type and HUD scale try fewer visible rows, paging or a detail view. Keep the player's selected ID and focus visible. Test the smallest supported screen with the longest item and the largest text at the same time.
- For narrative, offer readable transcription of authored handwriting, signs and physical documents. Keep accessible names, current values, groups and change announcements synchronized with the visual state. Guard against narration repeating every frame or announcing a secret before discovery.

## Captions and motion

Use [XAG 104](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-104-subtitles-captions) for subtitle and caption decisions. Distinguish speech subtitles from captions for important sounds. Identify unfamiliar speakers and off-screen direction without relying on color. Let players adjust size and backing and see the change before committing. Preserve punctuation, phrase boundaries and timing against actual dialogue. Keep captions legible under competing prompts. Do not reveal the result of a choice early.

Keep a consistent reading region unless an intentional placement helps. Shift a lower-priority notification before moving a sentence mid-read. Preserve access during intro, cutscene, combat, pause and credits. Test a loud overlapping cue with audio muted. [The Last of Us Part II accessibility controls](https://www.playstation.com/en-us/games/the-last-of-us-part-ii/accessibility/) are a useful reference for testing combinations of settings.

Give a reduced-motion path for camera drift, reticle bob, chromatic distortion, parallax, screen shake and animated backgrounds. Retain instant feedback on selection and cost. Use clear static state changes, short fades or cuts. Avoid rapid, bright, full-screen flashes. A photo of a clean frame cannot certify a sequence or accessibility support. Test with people using the intended devices when possible and state any unverified access modes.
