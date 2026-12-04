# Desktop applications and wide workspaces

Design for the next operation in a real window. Identify the host, minimum supported size, resize behavior, input conventions and whether the same product runs in a browser. Use [apple.md](apple.md) on the Mac, [data-apps.md](data-apps.md) for analytical or dense work and [mobile.md](mobile.md) when space or input changes.

## Decide what stays in sight

Trace a frequent sequence and one exception. Note every time someone must compare, remember a value, return to a place or change the target of a command. Put simultaneous evidence together. Keep the point of action close to its result. Show detail progressively where the person can finish one step before beginning another.

- A destination changes the working collection. A view changes its presentation. A filter narrows it. A selection changes the target. Make those differences apparent through placement, wording and persistence. A tree is worthwhile when the hierarchy helps navigation. A short list may need no navigation pane.
- Use a second pane when it removes repeated trips or keeps a comparison stable. A property inspector follows selection, identifies what it edits and explains mixed values. It can be collapsible. Switching selection while a draft is dirty needs a defined outcome. A preview should share the same selected identity as the list.
- In document and creative work let the material set the scale. Keep handles, rulers, playheads, zoom, selection and guides registered to the same coordinate system. Zoom around the intended point. Keep the active tool and its effect apparent. Let people return to a known view. Design the unloved states too, including an empty document, a huge asset, loading a second item and an unavailable file.
- Use a dialog for a bounded decision. Use a pane, inline editor or separate window for work that needs continuing reference to the main view. Do not put every edit in a centered form. Preserve the parent context and focus on dismissal.
- Multiple windows need independent selection, navigation history, draft ownership and command routing. Share underlying document changes deliberately. Distinguish close, discard and quit. Restore meaningful geometry inside available displays.

## Give the window a hierarchy

Inspect a normal working size, a narrow tiled window, short height, maximized and a high-scale display. Choose a minimum useful width for each region from its real labels and commands. Let people adjust splits when priorities vary. Collapse the least essential region before labels collide. Keep the active object, visible focus and a way to reach displaced actions. On expansion restore the useful context. A hidden source list should reopen at the selected row. Avoid nested scrolling when one owner will do.

Align toolbar groups to the region they control. Group commands by scope and frequency. Keep urgent and repeated actions visible and move secondary ones into a labeled overflow menu. Check order and discoverability at the first pixel of overflow. Keep a visible route for keyboard newcomers. Stable labels, restrained backgrounds and well-cut symbols can make crowded software feel calm. Let the content carry the strongest contrast. Distinguish active window, focused pane, selected item, hovered target, insertion point and keyboard focus even when several coincide.

Treat title bars as system territory. Respect safe dragging space, window buttons, tabs, native menus, full screen, tiling, scaling, title truncation and double-click behavior. Do not draw imitation traffic lights or caption buttons inside a webpage. In a shell with a custom draggable region exclude real controls from it. Test resizing and dragging across display scales.

## Interaction details

1. Model each action once. Menus, context menus, toolbar items, command search and shortcuts call the same operation with the same target, disabled state and undo behavior. The active document or editor owns commands such as Delete. Do not intercept text editing, composition, browser shortcuts or reserved operating system keys globally. When a single-key command opens an editor, consume just that invocation before moving focus. Check that the triggering character never enters the new field or starts an unintended autosave. Try key repeat, composition and literal typing as well.
2. Follow platform conventions for click, secondary click, Shift ranges, Command or Ctrl toggles, Return, Escape, arrow navigation and type-ahead. Announce the selection count and scope of bulk actions. A context action must make its target unambiguous. Test right-click on an unselected row and on one of many selected rows. Distinguish focus from committed selection.
3. Make frequent keyboard work continuous. After an action, focus the next meaningful object or a stable neighbor. Keep it scrolled into view. Restore focus when a popover closes or an item disappears. Respect platform full-keyboard-access settings. In web composites use the correct roving focus pattern. A command palette complements visible menus.
4. For drag, show the actual payload or count, legal target, insertion position, copy/move effect and rejection. Preserve selection across autoscroll. Support cancellation, Undo and a non-drag path. Do not rely on hover to disclose the only action. Tooltips can clarify icon meaning and shortcuts.
5. Preserve editable values through validation, background refresh, temporary disconnection and recoverable errors. Expose whether changes are local, saving, saved or conflicted. Make an interrupted operation resumable where its cost warrants it. Keep foreground typing responsive during filtering, decoding or synchronization.

## Respect the host

- **macOS.** Use a real menu bar, responder chain, standard shortcuts, native toolbar groups, sidebar and inspector roles. Use sheets for window-scoped decisions and Settings for app preferences. Support the expected document and window lifecycle. See [Apple guidance](apple.md).
- **Windows.** Keep system caption controls, resizing, Snap and Alt navigation. Use established accelerators, access keys, command overflow and visible focus. Test keyboard-only navigation, touch where supported, display scaling and contrast themes. In [Windows App SDK](https://learn.microsoft.com/en-us/windows/apps/design/) prefer native commands and controls. Mica can supply a quiet window foundation. Acrylic is useful on transient layers. Honor opaque and inactive fallbacks. Do not paint translucency onto every pane.
- **Linux.** Match the target environment. GTK/libadwaita header bars, adaptive views, shortcuts and system appearance differ from Qt/KDE conventions. Respect compositor decorations, desktop portals, keyboard and scale. See [GNOME HIG](https://developer.gnome.org/hig/) and [KDE HIG](https://develop.kde.org/hig/).
- **Browser, Electron or Tauri.** Keep browser URLs, history, text selection, zoom and expected link behavior where applicable. In a desktop shell use the host for menus, files, dialogs, shortcuts and window management. Verify both the rendering engine and shell integration on the actual target. A 1440px browser screenshot proves only the browser layout.

## Review in use

Resize halfway through an edit. Invoke the same command by pointer and keyboard. Change focus to another pane or window and verify the target. Lose and regain selection. Try a long translated title, empty results, overflow, an unsaved close, dark or high-contrast appearance and return after relaunch. Capture the state that proves the interaction. See [app-review.md](app-review.md).

For contrasting evidence, study how [NetNewsWire](https://netnewswire.com/) balances navigation and reading, [Linear](https://linear.app/now/behind-the-latest-design-refresh) quiets chrome and [PowerToys](https://learn.microsoft.com/en-us/windows/powertoys/) makes commands discoverable. Borrow the reasoning that fits the work.
