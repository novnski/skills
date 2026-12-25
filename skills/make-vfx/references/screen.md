# Interactive screen effects

Start with the actual interaction and semantic content. Identify the source of each visual layer, the user input that changes it and the state after interruption, resize, route change or restart. Keep links, text selection, focus and controls usable. If the effect covers an interface, decide where effects can be strong and where readability should dominate.

In a featured screen piece, decide what the viewer sees before input, what the input makes possible and how the whole field responds. Stage a reveal that uses the viewport's scale and depth. A control panel may be appropriate for a tool, while an encounter can put its cues into the scene. Keep the way in, back and reset discoverable. Test a second interaction after the first reveal so the work has more than a one-time visual trick.

For a standalone screen effect, render the scene edge to edge with no page header, caption, slider, instrument strip or visible player control. Use direct input and keep its instructions in the handoff. Preserve an effect-only still state for reduced motion. A review capture must record the bare viewport, with browser and diagnostic chrome outside the exported pixels. An explicit product-interface effect keeps the product's real UI when that is the task.

For a web implementation, pick an approach from `web-toolbox.md` only after naming the source, receiver and visible consequence. Render the same decisive moment with the effect off, one layer enabled and the intended composite. Keep input, camera, time and crop fixed. If the isolated layer looks good but the composite hides the action, revisit masking, depth and contrast before adding more passes.

Use DOM or SVG when it keeps the content and interaction straightforward. Canvas, WebGL, WebGPU and native shaders are useful when the pixels, material or scene require them. Align visual pixels with layout, scroll and input coordinates. Use a single time source across coupled DOM and GPU work. Recalculate geometry after transforms, font loading or resize when needed. Keep selection and hit targets aligned with what people see.

Trace the effect through its coordinate spaces. Identify whether values are in element, CSS pixel, device pixel, world, view or clip space. Check pointer hit position against the rendered point after scrolling, transforms and device-pixel-ratio changes. For rays, trails, reflections or other directional effects, inspect the visible source and termination at control extremes. A hard crop in empty space or a bright path across instructions can break the causal reading. Move the source, receiving surface, hint or crop according to the scene rather than hiding the defect with generic blur.

For 3D contact use `interactive-3d` when available. Confirm an on-object action affects the visible receiver at the hit point. Try empty space, an occluded target and a second gesture. Transfer speed, direction and surface orientation when relevant.

For a temporal treatment use `render-passes`. Give history its own target. Check disocclusion, reset on discontinuities and preserve a usable fallback after context loss.

For a full-field treatment, carry its visual language through geometry, light, depth and foreground detail. A screen-space filter alone can flatten a world if the marks ignore surfaces or the camera. Build a short camera or scroll passage and inspect the ordinary frames between key views. Preserve a simpler intentional state when the target browser or device cannot sustain the full effect.

Exercise pointer, keyboard and touch where relevant. Test reduced motion and a readable opaque or low transparency treatment. Preserve essential feedback when motion is reduced. Measure target frame time on the intended device if claiming real-time performance. Offline frames and one desktop browser cannot establish that claim.
