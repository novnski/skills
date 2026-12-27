# Motion that belongs to the subject

Use these techniques when movement explains a relationship or the brief calls for a directed experience. Check installed versions and project conventions. These libraries are optional.

## Decide what changes for the visitor

Describe the moment in ordinary words. What becomes visible, understandable or possible when the visitor acts? Stage the hardest view first. If two proposals differ only in how an object is lit or rotated, try changing what the person controls, what they learn first or how the action changes the composition.

Compare the best still against the moving version at the same size. Pause midway through the transition. Can the visitor follow the subject, read the active text and still reach the next action? If movement only decorates a weak idea, revisit the relationship before polishing the effect.

## GSAP

Use the [official skills](https://github.com/greensock/gsap-skills) for the relevant API. Prefer the host's existing animation approach when it already serves the idea.

- Give each animated property one owner. For a coordinated sequence, name timeline positions after meaningful states. Use relative positions to overlap moves. Drive the whole timeline with a single source of progress. Keep direct manipulation responsive.
- For scroll, measure a stable trigger and animate its children. Pin only while the reader benefits from keeping something in view. Use function-based distances and `invalidateOnRefresh` for dimensions that change. After layout settles, [refresh positions](https://gsap.com/docs/v3/Plugins/ScrollTrigger/static.refresh()/) when new content or media changes the geometry. Avoid doing this on every scroll.
- Scope selectors and animations to the component. Use [gsap.matchMedia](https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/) for breakpoints and live motion preferences. On exit revert the owning context, remove listeners and cancel timers. Avoid killing other components' triggers. On a reduced path make the final content and controls available immediately.
- Keep semantic text and links usable. When line animation needs [SplitText](https://gsap.com/docs/v3/Plugins/SplitText/), handle font loading and reflow. On versions supporting `autoSplit`, return the animation from `onSplit` so a re-split replaces the previous animation. Revert on teardown. Inspect the accessible name and nested links independently.

## ThreeUI and other scene libraries

Start from a component or shader in the [Community source](https://github.com/MengTo/threeui) only after you know which job it has. Inspect its source, controls, attribution, asset paths and runtime needs. Browse variants as variations of an effect. Preserve license notices and confirm rights for individual fonts and images. Use only assets available to this project.

- Check the installed package exports. For example, ThreeUI Community 1.2.0 exposes `EmeraldHorizonBackground` from `@designcodeio/threeui/components/EmeraldHorizonBackground`. Import the smallest suitable component. A full-document scene may resolve files from the domain root. Test a production build at the real deployment subpath and supply the needed asset base when supported. Check for duplicate Three.js runtimes.
- Try a different input, silhouette or physical response using the project's own subject. Keep typography, actions and interaction semantics in the host. An ornamental layer should yield pointer, keyboard and touch input to the content.
- Keep a still until the first usable frame. Adapt the backing resolution to the actual display area and budget. Pause offscreen work. On unmount cancel the frame loop, disconnect observers and release owned GPU resources. See `rendering.md` for budgets and fallbacks.

## Keep effects attached to the interface

Choose the real element someone will follow. Measure its bounds in the old and new states once layout settles. For an image plane, match the content box, source crop and focal point first. Compare a fixed landmark before enabling distortion. Use `real-time-rendering` for the matching shader and input mapping. For a selectable model use `interactive-3d` to fit the moving bounds and raycast in the visible area. Keep one renderer. Leave semantic content and controls operable while the visual moves. Transfer visibility only after the replacement paints. Recheck registration during a fast reverse, after font load and on resize.

Try a hard case early. Can someone still hit the pictured control, read the changing value and recover on a narrow screen? Check the play position and a point between controls. Test the same action with the effect unavailable. If a treatment fails only because of its crop, focus order or timing, try to fix that before discarding the direction.

## Check the lifecycle

Exercise the transition forward, backward and with a sudden jump. Try a narrow and a short screen, a live change to reduced motion, resize while pinned, then leave and return. After pausing by keyboard, press Enter again without refocusing. Pin teardown can reparent the focused element and drop focus to the document. Keep essential controls in a stable parent or restore focus deliberately. Compare active triggers, pin spacers, canvases and interactive controls with the first visit. Watch for duplicate handlers, stale positions, trapped scrolling or content that stays invisible. Interrupt asset loading and deny WebGL. Repeat the main action on the fallback.

Use `finish.mjs` or `look.mjs` with `--motion` for captures. Add a quoted `--motion-block=GLOB` for scene-specific files. Check the blocked paths in the report. Exercise actual navigation and inputs with the host's E2E tools. Browser emulation cannot establish physical device frame pacing.
