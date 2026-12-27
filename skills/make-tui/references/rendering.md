# Drawing and measuring

Work in display cells. Segment graphemes and use the terminal library's width, wrapping and clipping routines. UTF-16 length, bytes and code points all mismeasure common text. Exercise combining accents, double-width CJK, joined emoji, tabs and long paths. Clip whole clusters within the destination rect. Clear stale tails and the second half of wide glyphs. Guard zero and negative rectangles, the final column wrap and the lower-right scroll. Recheck ambiguous widths in a target emulator. Keep a plain fallback for missing glyphs.

For art, plot a silhouette or data relationship at final resolution before detail. Cells often approach twice as tall as wide. Correct aspect for the actual font, test axes and curves, use negative space. Half blocks give two vertical samples with foreground/background, braille gives a 2×4 mask with one ink color, line glyphs emphasize continuity. Dense dithering can erase focus. Use extended image protocols only with a supported path and a readable fallback. Preserve exact values, units, time basis, extrema and gaps behind downsampling. A selected sample should correspond to the picture.

Motion should explain a transition, rhythm or spatial change, or be the point of the experience. Prefer elapsed time and deterministic seeds to frame counts. Keep input responsive, pause idle work, honor stillness, avoid flashes and let users pause a loop where appropriate. Inspect intermediate frames and a static reduced version. Avoid shell clears per tick. Use diffed frames, batch writes, respect backpressure and test over a slower connection when relevant.

For performance distinguish process start to first **useful content**, input to visible update, draw/diff CPU time, bytes flushed, idle cost, sustained memory, peak RSS and shipped size. A first escape byte or native build time measures something else. Record platform, versions, dimensions, data, terminal or PTY, sample count, warmup, spread and exact commands. Alternate comparable runs. State whether rendering to pixels is included. Verify equal outcomes first. Compare distributions and avoid generalizing a microbenchmark.

A PTY may position individual words with cursor escapes. Wait for decoded cells or a validated final marker plus frame completion. Drain output through exit to avoid timing a blocked writer. Compare shell flags again after reading a normal line if the OS marks input pending.

For a terminal scene with many moving marks, keep simulation positions in continuous units and convert to cells only for drawing. If available, adapt the bounded sprite pool and deterministic replay in `make-animation`. Pick the visible mark per cell by depth and stable draw order, compare against the previous cell buffer, then clear vacated cells in the same write. Recompute projection on resize without resetting simulation state. Keep the text renderer and input loop in charge.

## Keep a moving target recognizable

For an animated change, follow the same logical item through the redraw. Anchor by record identity and grapheme-safe cell position. A filter, resize or incoming update can move the row. Keep focus on the intended item, or identify the new target if it disappears. Check entry, an intermediate redraw, the confirmed change and return. Interrupt the transition with the next valid keystroke and shrink the terminal mid-change.

Render a plain or reduced-motion path that communicates the same result immediately. Keep decorative frames out of redirected output and machine-readable streams. A routine command needs no animation. Use the terminal's replay and capture tools for the check.
