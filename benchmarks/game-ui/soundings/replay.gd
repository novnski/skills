# A controller, keyboard and pointer play the actual scene. Save its viewport
# and a trace. All game input enters through the root viewport.
extends RefCounted

var game
var folder: String
var checks: Array = []
var frames: Array = []
var failures: Array = []

func expect(ok: bool, message: String) -> void:
	checks.append({"step": message, "pass": ok})
	if not ok:
		failures.append(message)
		push_error(message)

func key(code: Key, pressed := true, echo := false) -> void:
	var event := InputEventKey.new()
	event.keycode = code
	event.pressed = pressed
	event.echo = echo
	game.get_viewport().push_input(event, true)

func tap(code: Key, times := 1) -> void:
	for i in times:
		key(code)
		key(code, false)

func pad(code: JoyButton) -> void:
	var event := InputEventJoypadButton.new()
	event.button_index = code
	event.pressed = true
	game.get_viewport().push_input(event, true)
	var up := event.duplicate() as InputEventJoypadButton
	up.pressed = false
	game.get_viewport().push_input(up, true)

func pointer(p: Vector2, down: bool) -> void:
	var event := InputEventMouseButton.new()
	event.button_index = MOUSE_BUTTON_LEFT
	event.position = p
	event.global_position = p
	event.pressed = down
	event.button_mask = MOUSE_BUTTON_MASK_LEFT if down else 0
	game.get_viewport().push_input(event, true)

func click(id: String) -> void:
	if not game.actions.has(id):
		expect(false, "Missing pointer target " + id)
		return
	var p: Vector2 = game.actions[id].get_global_rect().get_center()
	pointer(p, true)
	pointer(p, false)
	await RenderingServer.frame_post_draw

func measure(id: String, picture: Image) -> void:
	var stem := folder.path_join(id)
	var regions := {}
	for label in game.text_bounds:
		regions[label] = game.text_bounds[label].slice(1,5)
	var file := FileAccess.open(stem + ".regions.json",FileAccess.WRITE)
	file.store_string(JSON.stringify(regions,"  ") + "\n")
	file.close()
	for pass_name in ["backing","mask"]:
		game.proof = pass_name
		game.queue_redraw()
		await game.get_tree().process_frame
		await RenderingServer.frame_post_draw
		var layer: Image = game.get_viewport().get_texture().get_image()
		expect(layer.save_png(stem + "." + pass_name + ".png") == OK, id + " " + pass_name)
	game.proof = "final"
	game.queue_redraw()
	await game.get_tree().process_frame
	await RenderingServer.frame_post_draw
	var restored: Image = game.get_viewport().get_texture().get_image()
	expect(picture.get_data() == restored.get_data(), id + " unchanged across measurement")

func capture(id: String) -> void:
	await game.get_tree().process_frame
	await RenderingServer.frame_post_draw
	var viewport: Viewport = game.get_viewport()
	var picture := viewport.get_texture().get_image()
	expect(picture.save_png(folder.path_join(id + ".png")) == OK, "Captured " + id)
	if id in ["01-chart","02-radio","08-off-course","14-large-denial"]:
		expect(picture.save_webp(folder.path_join(id + ".webp"),true,.94) == OK,"Preview " + id)
	var screen := Rect2(Vector2.ZERO, viewport.get_visible_rect().size)
	var rects: Array[Rect2] = []
	var targets: Dictionary = {}
	for action in game.actions:
		var control: Button = game.actions[action]
		var rect := control.get_global_rect()
		if not screen.encloses(rect) or not rect.has_area() or control.accessibility_name.is_empty():
			expect(false, id + " invalid command " + action)
		for prior in rects:
			if prior.intersects(rect):
				expect(false, id + " overlapping input at " + action)
		rects.append(rect)
		targets[action] = [rect.position.x, rect.position.y, rect.size.x, rect.size.y]
	for issue in game.layout_issues:
		expect(false, id + " " + issue)
	frames.append({"frame": id, "mode": game.mode, "phase": game.phase, "call": game.current,
		"input": game.input_kind, "orders": game.orders, "leg": game.leg,
		"heading": game.helm, "large": game.large, "targets": targets,
		"text": game.text_bounds})
	if OS.get_cmdline_user_args().has("--measure"):
		await measure(id,picture)

func run(host, destination: String) -> void:
	game = host
	folder = ProjectSettings.globalize_path(destination)
	if destination.is_empty() or DirAccess.dir_exists_absolute(folder) or \
			DirAccess.make_dir_recursive_absolute(folder) != OK:
		push_error("Give --replay a new directory for this run.")
		game.get_tree().quit(2)
		return
	await capture("01-chart")
	expect(game.current == 0 and game.mode == "chart" and game.phase == "browse", "Bell Head on the chart")
	tap(KEY_TAB)
	await capture("02-radio")
	expect(game.current == 0 and game.mode == "radio", "Same call on the radio")
	pad(JOY_BUTTON_DPAD_DOWN)
	var noise := InputEventMouseMotion.new()
	noise.relative = Vector2(0.1, 0.0)
	game.get_viewport().push_input(noise, true)
	expect(game.current == 1 and game.input_kind == "pad", "Minor pointer noise leaves the pad in control")
	pad(JOY_BUTTON_A)
	await capture("03-shoal")
	expect(game.phase == "denied" and game.orders == 0, "Shallow crossing denied before dispatch")
	pad(JOY_BUTTON_B)
	pad(JOY_BUTTON_Y)
	await capture("04-closed-chart")
	expect(game.mode == "chart" and game.current == 1 and game.phase == "browse", "Back keeps Needle Bar in focus")
	tap(KEY_DOWN)
	key(KEY_ENTER)
	key(KEY_ENTER, true, true)
	key(KEY_ENTER, false)
	await capture("05-review")
	expect(game.current == 2 and game.phase == "review" and game.orders == 0, "Preview survives held Enter")
	tap(KEY_ESCAPE)
	await capture("06-restored")
	expect(game.current == 2 and game.phase == "browse" and game.orders == 0, "Back restores Crow Haven without sending")
	var pos: Vector2 = game.actions["call2"].get_global_rect().get_center()
	pointer(pos, true)
	pointer(Vector2(2, 2), false)
	await RenderingServer.frame_post_draw
	expect(game.phase == "browse", "Release outside the call cancels the tap")
	pointer(pos, true)
	tap(KEY_TAB)
	pointer(pos, false)
	await RenderingServer.frame_post_draw
	expect(game.mode == "radio" and game.phase == "browse", "A release cannot cross a view change")
	await click("call2")
	expect(game.phase == "review" and game.input_kind == "mouse", "Mouse opens review")
	await click("confirm")
	await capture("07-underway")
	expect(game.phase == "pilot" and game.orders == 1 and game.leg == 0, "One dispatch")
	tap(KEY_ENTER)
	await capture("08-off-course")
	expect(game.leg == 0 and game.warning, "Wrong heading stops the advance")
	tap(KEY_RIGHT, 4)
	tap(KEY_ENTER)
	await capture("09-next-leg")
	expect(game.leg == 1 and game.helm == 100 and game.orders == 1, "First leg at 100 degrees")
	for i in 4:
		pad(JOY_BUTTON_DPAD_LEFT)
	pad(JOY_BUTTON_A)
	expect(game.leg == 2 and game.helm == 80, "Second leg at 080 degrees")
	for i in 3:
		pad(JOY_BUTTON_DPAD_RIGHT)
	pad(JOY_BUTTON_A)
	await capture("10-safe")
	expect(game.phase == "safe" and game.helm == 95 and game.orders == 1, "Rescue completes at 095 degrees")
	pad(JOY_BUTTON_A)
	await capture("11-return")
	expect(game.phase == "browse" and game.current == 2 and game.mode == "radio", "Return to the originating call")
	tap(KEY_F)
	tap(KEY_L)
	tap(KEY_UP)
	await capture("12-large-radio")
	if OS.get_cmdline_user_args().has("--measure"):
		game.whitewater = true
		game.queue_redraw()
		await capture("12b-whitewater")
		game.whitewater = false
		game.queue_redraw()
	expect(game.large and game.long_names and game.current == 1, "Large type and extended location")
	tap(KEY_TAB)
	await capture("13-large-chart")
	tap(KEY_ENTER)
	await capture("14-large-denial")
	tap(KEY_ESCAPE)
	tap(KEY_UP)
	tap(KEY_ENTER, 2)
	tap(KEY_ENTER)
	await capture("15-large-warning")
	expect(game.phase == "pilot" and game.warning and game.orders == 2, "Alternate route has its own warning")
	tap(KEY_ESCAPE)
	await capture("16-large-return")
	expect(game.phase == "browse" and game.mode == "chart" and game.current == 0, "Exit pilot to the same chart position")
	var report := {"size": [game.size.x, game.size.y], "engine": Engine.get_version_info().string,
		"frames": frames, "checks": checks, "failures": failures}
	var file := FileAccess.open(folder.path_join("receipt.json"), FileAccess.WRITE)
	if not file:
		game.get_tree().quit(3)
		return
	file.store_string(JSON.stringify(report, "  ") + "\n")
	file.close()
	print("SOUNDINGS ", frames.size(), " frames. ", checks.size(), " checks. ", failures.size(), " failures.")
	game.get_tree().quit(0 if failures.is_empty() else 1)
