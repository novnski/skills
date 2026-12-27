extends Control

# The routes are the single source for the chart, the radio and the helm.
# Positions are fictional chart points. One nautical mile spans 159 points.
const DEPART := Vector2(424, 506)
const DRAFT := 2.2
const CALLS := [
	{"name": "Bell Head", "long": "Bell Head Light", "vessel": "The Mavis", "issue": "Taking on water",
		"clock": "18:42", "depth": 2.8, "points": [DEPART, Vector2(645,329), Vector2(897,238), Vector2(1145,147)]},
	{"name": "Needle Bar", "long": "Needle Bar Narrows", "vessel": "Gannet", "issue": "Caught on the reef",
		"clock": "18:45", "depth": 1.8, "points": [DEPART, Vector2(698,410), Vector2(920,380)]},
	{"name": "Crow Haven", "long": "Crow Haven Point", "vessel": "Starling", "issue": "Engine failure",
		"clock": "18:51", "depth": 3.0, "points": [DEPART, Vector2(695,544), Vector2(928,504), Vector2(1243,527)]},
]
const Art := preload("res://presentation.gd")
const Replay := preload("res://replay.gd")
var art
var chart_paper: ColorRect
var mode := "chart"
var phase := "browse"
var current := 0
var orders := 0
var leg := 0
var helm := 80
var warning := false
var large := false
var long_names := false
var input_kind := "keys"
var actions: Dictionary = {}
var text_bounds: Dictionary = {}
# Extra passes are opt-in and only run from the capture harness.
var proof := "final"
var whitewater := false
var glyphs: Array = []
var layout_issues: Array[String] = []
var generation := 0
var press_id := ""
var hover_id := ""
var replay

func _ready() -> void:
	get_window().min_size = Vector2i(800, 540)
	chart_paper = ColorRect.new()
	chart_paper.show_behind_parent = true
	chart_paper.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chart_paper.material = ShaderMaterial.new()
	chart_paper.material.shader = preload("res://survey.gdshader")
	add_child(chart_paper)
	art = Art.new()
	resized.connect(refresh)
	get_window().focus_exited.connect(refresh)
	refresh()
	var args := OS.get_cmdline_user_args()
	var index := args.find("--replay")
	if index != -1:
		if index + 1 == args.size():
			get_tree().quit(2)
			return
		replay = Replay.new()
		replay.call_deferred("run", self, args[index + 1])

func location(index: int) -> String:
	return CALLS[index]["long" if long_names else "name"]

func clearance(index: int) -> float:
	return CALLS[index].depth - DRAFT

func remaining(index: int, start := 0) -> float:
	var points: Array = CALLS[index].points
	var distance := 0.0
	for i in range(start, points.size() - 1):
		distance += points[i].distance_to(points[i + 1])
	return distance / 159.0

func target() -> int:
	var points: Array = CALLS[current].points
	var direction: Vector2 = points[leg + 1] - points[leg]
	return posmod(roundi(rad_to_deg(atan2(direction.x, -direction.y)) / 5.0) * 5, 360)

func command(action: String) -> void:
	if action == "size":
		large = not large
	elif action == "names":
		long_names = not long_names
	elif action == "change" and phase == "browse":
		mode = "radio" if mode == "chart" else "chart"
	elif action == "back" and phase != "browse":
		phase = "browse"
		warning = false
		leg = 0
	elif action == "prev" or action == "next":
		var step := 1 if action == "next" else -1
		if phase == "browse":
			current = posmod(current + step, CALLS.size())
		elif phase == "pilot":
			helm = posmod(helm + step * 5, 360)
			warning = false
		else:
			return
	elif action == "confirm":
		match phase:
			"browse":
				phase = "denied" if clearance(current) < 0 else "review"
			"review":
				if clearance(current) < 0:
					phase = "denied"
				else:
					orders += 1
					leg = 0
					helm = 80
					phase = "pilot"
					warning = false
			"denied", "safe":
				phase = "browse"
				leg = 0
			"pilot":
				warning = helm != target()
				if not warning:
					leg += 1
					if leg == CALLS[current].points.size() - 1:
						phase = "safe"
	else:
		return
	refresh()

func action_at(point: Vector2) -> String:
	for id in actions:
		if actions[id].get_global_rect().has_point(point):
			return id
	return ""

func _input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		var inside := action_at(event.position)
		if event.pressed:
			press_id = inside
		else:
			# Button hover may be one event behind a fast release. Confirm
			# the actual up coordinate and the current surface independently.
			if press_id.is_empty() or inside != press_id:
				get_viewport().set_input_as_handled()
				if not press_id.is_empty():
					refresh()
			press_id = ""
		return
	if event is InputEventMouseMotion:
		if event.relative.length() >= 2 and press_id.is_empty():
			var id := action_at(event.position)
			if id != hover_id or input_kind != "mouse":
				hover_id = id
				input_kind = "mouse"
				if id.begins_with("call"):
					current = id.trim_prefix("call").to_int()
					actions[id].grab_focus()
				queue_redraw()
		return
	var action := ""
	var kind := ""
	if event is InputEventKey:
		action = {KEY_UP: "prev", KEY_LEFT: "prev", KEY_DOWN: "next", KEY_RIGHT: "next",
			KEY_TAB: "change", KEY_ENTER: "confirm", KEY_KP_ENTER: "confirm",
			KEY_ESCAPE: "back", KEY_F: "size", KEY_L: "names"}.get(event.keycode, "")
		kind = "keys"
	elif event is InputEventJoypadButton:
		action = {JOY_BUTTON_DPAD_UP: "prev", JOY_BUTTON_DPAD_LEFT: "prev",
			JOY_BUTTON_DPAD_DOWN: "next", JOY_BUTTON_DPAD_RIGHT: "next",
			JOY_BUTTON_A: "confirm", JOY_BUTTON_B: "back",
			JOY_BUTTON_Y: "change", JOY_BUTTON_X: "size"}.get(event.button_index, "")
		kind = "pad"
	if action.is_empty():
		return
	get_viewport().set_input_as_handled()
	if not event.is_pressed() or event.is_echo():
		return
	input_kind = kind
	command(action)

func activate(id: String, epoch: int) -> void:
	if epoch != generation:
		return
	input_kind = "mouse"
	if id.begins_with("call") and phase == "browse":
		current = id.trim_prefix("call").to_int()
		command("confirm")
	else:
		command(id)

func refresh() -> void:
	generation += 1
	press_id = ""
	hover_id = ""
	for button in actions.values():
		button.disabled = true
		button.queue_free()
	actions.clear()
	queue_redraw()

func _draw() -> void:
	if not art or size.x < 1 or size.y < 1:
		return
	layout_issues.clear()
	text_bounds = {}
	glyphs.clear()
	art.paint(self)
	if proof == "mask":
		art.box(0,0,art.w,art.h,Color.BLACK)
		for glyph in glyphs:
			draw_string(glyph[0],glyph[1],glyph[2],HORIZONTAL_ALIGNMENT_LEFT,-1,glyph[3],Color.WHITE)

# Real native buttons handle pointer capture and expose names. Styling and
# focus marks are drawn together with the instrument that they operate.
func bind(id: String, rect: Rect2, label: String) -> void:
	# Snap shared edges exactly once, including at fractional viewport scales.
	var start := rect.position.round()
	var end := rect.end.round()
	if actions.has(id):
		actions[id].position = start
		actions[id].size = end - start
		return
	var button := Button.new()
	button.name = id
	button.accessibility_name = label
	button.text = label
	button.self_modulate.a = 0
	button.focus_mode = Control.FOCUS_ALL
	button.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	button.pressed.connect(activate.bind(id, generation))
	button.clip_text = true
	button.add_theme_stylebox_override("normal", StyleBoxEmpty.new())
	add_child(button)
	button.position = start
	button.size = end - start
	actions[id] = button
	if id == ("call%d" % current if phase == "browse" else "confirm"):
		button.grab_focus()
