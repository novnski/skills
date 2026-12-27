# Hands-on experiences

For a game, configurator or other interactive object, start with what someone can do, what changes and why they would try it again. Make the first useful action discoverable. The ideal amount of explanation depends on the object and the audience. Preserve any practical comparison, purchase or exit route.

Imagine the hardest state before designing the resting one. Check how the subject behaves during input, what stays stable, what needs to remain visible, and how to undo, reset or return. Give the object, its surroundings and the response a coherent visual character. Let the action determine what belongs together. A standard control remains useful when its behavior fits. Avoid automatically surrounding the subject with a title band and a separate instrument panel.

Size the experience by what someone needs to see and touch. There is no required stage rectangle, markup attribute or share of the viewport. Test real touch and keyboard routes, gesture alternatives, short screens, resizing in progress, reduced motion, interrupted loading and persistence. Do a complete run including a mistake and recovery. Inspect the most visually demanding state as well as the opening.

## Connect a product to a live model

For a configurator, select a part in the scene and open its details. Switch parts through the list while the first preview is loading. Resize, dismiss and return. Match the highlighted part, current price or value, accessible selection and restored focus by stable ID. Reject a late result for the old selection. If the model fails, keep available views, choices and the next useful action reachable. Test failure and retry in the actual host.

Keep the product's existing stack. When a new 3D calculation must travel across hosts, isolate the reusable math and data in engine-independent C++20. Supply explicit inputs such as part ID, pose and sample time. The host owns controls, scene resources, input conversion, rendering and navigation. Start with a Godot GDExtension for a new native integration. A browser can use the same calculation through WebAssembly and TypeScript. Compare the selected ID and sampled pose on the requested targets, then exercise the visible action in each build. When available, use `portable-3d` for the shared interface, `interactive-3d` for picking and `make-games` for gameplay.
