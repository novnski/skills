# Choose by constraints

Keep the existing runtime, parser, UI loop and packaging when suitable. Check installed versions and primary documentation. A small command may need only the standard library. Add a framework for a specific need. A native executable, a portable script and an agent interface are independent decisions.

| Situation | Options and tradeoffs |
|---|---|
| TypeScript | Node parseArgs for a small tool, [Commander](https://github.com/tj/commander.js) for subcommands, [oclif](https://oclif.io/) for extensible CLIs. Vercel Labs tui for cell drawing, headless journeys and possible scriptc builds. [Ink](https://github.com/vadimdemedes/ink) for an existing React component workflow. Check compiler support before promising a native build. |
| Python | argparse for minimal deployment, [Click](https://click.palletsprojects.com/) or [Typer](https://typer.tiangolo.com/) for grouped commands. [Rich](https://rich.readthedocs.io/) for formatted output or live progress, [Textual](https://textual.textualize.io/guide/testing/) for a stateful screen with Pilot interaction. Verify the installed console entry point outside the checkout. |
| Rust | [clap](https://docs.rs/clap/) for typed commands and help. [Ratatui](https://ratatui.rs/concepts/backends/) for immediate-mode frames, with a compatible terminal backend and TestBackend for buffers. Exercise raw mode and cleanup in the built binary. |
| Go | flag for small commands, [Cobra](https://cobra.dev/) for command trees and completion, [Bubble Tea](https://github.com/charmbracelet/bubbletea) for a model/update/view loop. Check module major versions. Test the compiled binary through redirected streams and a PTY. |
| Existing native or desktop product | Prefer the supported platform scripting interface or native library. For a tiny question use the host prompt facility. For a persistent command language consider readline or [prompt_toolkit](https://python-prompt-toolkit.readthedocs.io/). Keep batch execution independent of history and terminal state. |

For richer TypeScript terminal rendering consider [OpenTUI](https://github.com/anomalyco/opentui) and its [test renderer](https://opentui.com/docs/core-concepts/testing/). Check platform support for the native renderer and pin matching bindings. For a brief interactive step see [Clack](https://bomb.sh/docs/clack/packages/prompts) or [Gum](https://github.com/charmbracelet/gum). For API-derived commands see the adapter guide. Avoid adding a second event loop for one prompt.
