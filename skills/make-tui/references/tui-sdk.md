# Vercel Labs tui in TypeScript

[Repository](https://github.com/vercel-labs/tui) · [documentation index](https://tui-sdk.dev/llms.txt) · [examples](https://tui-sdk.dev/docs/examples) · [demo](https://x.com/ctatedev/status/2129033440440017207)

Experimental. This guide targets npm tui 0.2.0. Check installed declarations, exports and the lockfile before borrowing examples from main. Other libraries also use “TUI”. Honor the host package manager. Keep the version that works with the project.

## From source to a running app

[Installation](https://tui-sdk.dev/docs/installation) and [quick start](https://tui-sdk.dev/docs/quick-start). For a new npm app use Node 24+, ESM (`"type":"module"`), `npm install tui` and `node app.ts`. Use erasable TypeScript for direct execution. Keep the view importable without starting the process. A minimal shape, with the same view usable in a headless journey:

```ts
// view.ts
import { Listbox, split, text, type Frame } from "tui"
export function makeView() {
  let choice = "Select a take"
  const items = ["Reeds", "Rain"].map(value => ({value, label:value}))
  return (f: Frame) => {
    const [body, status] = split(f.rect, "rows", [-1, 1])
    Listbox.Root(f, {id:"takes", items, onValueChange:v => { choice = v }},
      root => Listbox.Content(root, body))
    text(f, 0, status.y, choice)
  }
}
```

```ts
// app.ts
import { runApp } from "tui"
import { makeView } from "./view.ts"
runApp({view:makeView()})
```

- [Rendering](https://tui-sdk.dev/docs/concepts/rendering-model), [app/frame](https://tui-sdk.dev/docs/reference/app), [layout](https://tui-sdk.dev/docs/concepts/layout). Draw the whole frame from current state. Let the renderer diff. Use frame.rect, split/inset and clipped regions. Request redraw after asynchronous changes. Avoid allocating timers or starting I/O in a view.
- [Input](https://tui-sdk.dev/docs/concepts/input), [components](https://tui-sdk.dev/docs/concepts/components), [component API](https://tui-sdk.dev/docs/reference/components). Compose Root and parts. Give focusable items stable IDs. Initial draw order affects focus. Focused components see keys before app shortcuts. Consume handled keys. For inline questions see [tui/prompt](https://tui-sdk.dev/docs/guides/prompts).
- [Cells](https://tui-sdk.dev/docs/reference/cells), [text widths](https://tui-sdk.dev/docs/reference/text), [utilities](https://tui-sdk.dev/docs/reference/utilities), [long lists](https://tui-sdk.dev/docs/guides/long-lists). Use widthOf, truncate and wrap. Draw only visible rows from ScrollArea offsets. createFilter can yield partial matches over successive frames for append-only data. Schedule continued updates until complete, and invalidate caches on replacement or reorder.
- [Drawing](https://tui-sdk.dev/docs/reference/drawing), [graphics](https://tui-sdk.dev/docs/guides/graphics), [motion](https://tui-sdk.dev/docs/guides/motion), [games](https://tui-sdk.dev/docs/guides/games). Explore canvas, charts, images, shaders and transitions when useful. Check fallback output.

**Exit is an app operation.** In 0.2.0, runApp returns the handle with stop() and exit(code). The Frame passed to view and keys has neither. For a custom quit key, inject an onQuit callback into the view/controller and wire it to the running handle. Keep quit out of printable text entry. Run the actual quit path and assert its process status. A disappearing screen can hide an exception. Node executing stripped TypeScript does not type-check member access. Run the project type checker when configured.

## Exercise it

[Testing](https://tui-sdk.dev/docs/guides/testing). Import createTestApp from tui. With the example above, pass {columns:80, rows:24, view:makeView()}, press("down"), press("enter") and inspect screen() for the selected take on the last row. Use resize and repeat. Inspect cell for style and focused for ownership. Use type for typing, input for raw paste, advance for simulated time, click/wheel with mouse enabled. A copied value here records intent. Verify actual terminal behavior separately.

[Agents](https://tui-sdk.dev/docs/guides/agents). Optional and opt-in. Import agentServer from tui/agent and supply it as runApp's agent with an appropriate allow policy. The app's mcp subcommand serves snapshot and act against a running instance. Snapshot exposes screen and component state. Act can invoke component actions or keys. createAgent also works in process. Identify meaningful controls, mark sensitive parts secret or hidden, and check raw screen text too. Default deny unsafe steps, including generic keys, paste and indirect confirmation paths. Enforce permission at the domain action boundary. Validate with a harmless snapshot, bounded action and readback on fixtures. Do not enable remote control or register a server merely to test drawing.

## Native delivery and measurement

When requested, try the riskiest import and a real interaction early. Install a compatible scriptc dev dependency and its platform tools under project policy. Compilation needs clang and a linker. Run the local equivalent of `npx scriptc build app.ts -o app`, then exercise `./app` through the same PTY journey. Verify files, signals, dependencies and assets away from the source tree. Node APIs, dynamic imports and native addons need individual checks. Report exact target and limitations. Node success alone says nothing about compilation.

[Published benchmark and reproduction commands](https://tui-sdk.dev/docs/guides/performance). At 200×60 on Apple Silicon the project reports scriptc 0.4.17 vs Node 24.22 medians of 1.7 vs 94 ms to first frame, peak RSS 3.6 vs 101 MB and measured executable/runtime 1.7 vs 123 MB. Typing draw/diff was 0.13 vs 0.16 ms and scrolling 0.24 vs 0.26 ms. These figures describe that workload. Recheck the guide as versions change. Measure your own app before making a speed claim.

## Optional demonstration when references are allowed

In [Tate's silent demo](https://x.com/ctatedev/status/2129033440440017207) the rollout around 00:16 uses a field of blocks, an isolated failure, exact updated/total and old → new versions. The field answers “where?” and text answers “how many, doing what?”. A useful extension would let selection explain the failure. Around 00:02–00:10, chat, fish and graphs demand different treatments. Around 00:18–00:30, timeline, radar and ink show the range of a cell canvas. See [running examples](https://tui-sdk.dev/docs/examples). Choose imagery for the specific brief. A quiet tool should remain quick.
