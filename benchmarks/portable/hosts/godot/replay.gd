extends SceneTree

func _initialize():
	call_deferred("start")

func start():
	var args := OS.get_cmdline_user_args()
	var ok = await replay(args[0], args[1], args[2] == "capture")
	quit(0 if ok else 1)

func failed(message):
	push_error(message)
	return false

# Load the GLB at runtime. Keep the importer’s source order, including empty nodes.
func import_actor(path, spec, clip) -> Dictionary:
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	state.create_animations = false
	if doc.append_from_file(path, state) != OK:
		return {}
	var imported := state.get_nodes()
	if imported.size() != spec.names.size():
		return {}
	var scene := doc.generate_scene(state)
	if not scene:
		return {}
	var placement := Node3D.new()
	root.add_child(placement)
	placement.add_child(scene)
	if not scene.find_children("*", "AnimationPlayer", true, false).is_empty():
		return {}
	var nodes := []
	var parent := scene
	for index in spec.names.size():
		# Mesh conversion can replace importer objects. Resolve the final scene by source index.
		var node := scene.get_node_or_null(imported[index].get_scene_node_path(state))
		if not node is Node3D or state.json.nodes[index].get("name") != spec.names[index]:
			return {}
		if state.json.nodes[index].has("mesh") and (not node is MeshInstance3D or not node.mesh):
			return {}
		nodes.append(node)
		if scene == node:
			parent = placement
	var actor := PoseActor.new()
	if not actor.attach(clip, nodes, parent):
		return {}
	return {"player": actor, "nodes": nodes, "placement": placement, "parent": parent}

# Serialize transforms from the live scene tree. No sampler views are read here.
func append_matrix(out, transform: Transform3D):
	for v in [transform.basis.x, transform.basis.y, transform.basis.z, transform.origin]:
		out.append_array([v.x, v.y, v.z, 0.0])
	out[-1] = 1.0

func read_pose(nodes) -> Dictionary:
	var local := []
	var world := []
	for node in nodes:
		append_matrix(local, node.transform)
		append_matrix(world, node.global_transform)
	return {"local": local, "world": world}

func check_lifetime(a, b):
	var rest := read_pose(b.nodes)
	if not b.player.sample(0.5, false):
		return false
	var half := read_pose(b.nodes)
	if half == rest or read_pose(a.nodes) != rest or b.player.sample(NAN, false) or read_pose(b.nodes) != half:
		return false
	if not b.player.sample(1.5, false) or not b.player.sample(0.5, false) or read_pose(b.nodes) != half:
		return false
	if not b.player.sample(-1.5, true) or read_pose(b.nodes) != half or not b.player.reset():
		return false
	var reset_pose := read_pose(b.nodes)
	for i in rest.local.size():
		if abs(reset_pose.local[i] - rest.local[i]) > 0.00001:
			return false
	b.placement.position.x = 3.0
	if not b.player.sample(0.5, false):
		return false
	var placed := read_pose(b.nodes)
	if placed.local != half.local or not is_equal_approx(placed.world[12], half.world[12] + 3.0):
		return false
	b.placement.position.x = 0.0
	var tail = b.nodes.back()
	if tail.get_child_count() != 0:
		return false
	var original_name = tail.name
	tail.name = "Renamed"
	if b.player.sample(1.0, false) or read_pose(b.nodes) != half:
		return false
	tail.name = original_name
	var original_parent = tail.get_parent()
	var temporary := Node3D.new()
	root.add_child(temporary)
	tail.reparent(temporary, false)
	if b.player.sample(1.0, false) or read_pose(b.nodes).local != half.local:
		return false
	tail.reparent(original_parent, false)
	temporary.free()
	b.nodes.pop_back()
	tail.free()
	var before := read_pose(b.nodes)
	return not b.player.sample(1.0, false) and read_pose(b.nodes) == before

func setup_view(viewport, width, height):
	var camera := Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = maxf(5.0, 8.0 * height / width)
	camera.near = 0.1
	camera.far = 50.0
	camera.position = Vector3(0, 1.65, 9)
	viewport.add_child(camera)
	camera.make_current()

func save_frame(viewport, size, filename):
	var image: Image = viewport.get_texture().get_image()
	return image and image.get_size() == size and image.save_png(filename) == OK

func narrow_frame(output):
	var small := SubViewport.new()
	small.size = Vector2i(360, 480)
	small.world_3d = root.find_world_3d()
	small.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	root.add_child(small)
	setup_view(small, 360, 480)
	await RenderingServer.frame_post_draw
	var saved = save_frame(small, small.size, output.path_join("narrow.png"))
	small.free()
	return saved

# Time moving frames without image transfers. Includes engine scheduling and pacing.
func time_frames(player) -> Dictionary:
	var warmup := 15
	for i in warmup:
		if not player.sample((i + 1 - warmup) / 60.0, true):
			return {}
		await RenderingServer.frame_post_draw
	var intervals: Array[int] = []
	var begin := Time.get_ticks_usec()
	var previous := begin
	for i in 120:
		if not player.sample((i + 1) / 60.0, false):
			return {}
		await RenderingServer.frame_post_draw
		var now := Time.get_ticks_usec()
		intervals.append(now - previous)
		previous = now
	var ordered := intervals.duplicate()
	ordered.sort()
	return {"warmup": warmup, "count": intervals.size(), "totalUsec": previous - begin,
		"p50Usec": ordered[59], "p95Usec": ordered[113], "maxUsec": ordered[-1],
		"intervalsUsec": intervals}

func replay(input, output, capture):
	var base := Performance.get_monitor(Performance.MEMORY_STATIC)
	var spec = JSON.parse_string(FileAccess.get_file_as_string(input.path_join("mobile.json")))
	var clip := PoseClip.new()
	if not spec is Dictionary or spec.version != 1 or not clip.load_clip(spec):
		return failed("Invalid clip")
	var duplicate = spec.duplicate(true)
	duplicate.names[-1] = duplicate.names[0]
	if PoseClip.new().load_clip(duplicate):
		return failed("Accepted duplicate fixture names")
	var path = input.path_join("mobile.glb")
	var a := import_actor(path, spec, clip)
	var b := import_actor(path, spec, clip)
	if a.is_empty() or b.is_empty():
		return failed("Could not map GLB nodes")
	var wrong = a.nodes.duplicate()
	wrong[-1] = wrong[0]
	if PoseActor.new().attach(clip, wrong, a.parent):
		return failed("Accepted an aliased binding")
	clip = null # Both players must retain the data independently.
	if not check_lifetime(a, b):
		return failed("Player isolation, invalidation, reset or placement failed")
	b.placement.free()
	b.clear()
	if capture:
		RenderingServer.set_default_clear_color(Color.html("#101820"))
		setup_view(root, 960, 600)
	var samples := []
	var indices := PackedInt32Array(spec.captureIndices)
	var selected := 0
	var frame_count := 0
	for i in spec.samples.size():
		var request = spec.samples[i]
		if not a.player.sample(request.seconds, request.loop):
			return failed("Sample failed")
		var pose := read_pose(a.nodes)
		samples.append(pose)
		if selected < indices.size() and indices[selected] == i:
			selected += 1
			if not capture:
				continue
			await RenderingServer.frame_post_draw
			if read_pose(a.nodes) != pose:
				return failed("Another writer changed the pose")
			var filename = output.path_join("frame-%d.png" % frame_count)
			if not save_frame(root, Vector2i(960, 600), filename):
				return failed("Capture failed")
			if frame_count == 1 and not await narrow_frame(output):
				return failed("Narrow capture failed")
			frame_count += 1
	if selected != indices.size() or (capture and frame_count != indices.size()):
		return failed("Missing frames")
	var render := {}
	if capture:
		render = await time_frames(a.player)
		if render.is_empty():
			return failed("Render timing failed")
	# Main-thread cost including GDScript dispatch and binding checks, excluding readback and drawing.
	for i in 128:
		if not a.player.sample(i / 60.0, true):
			return failed("Warmup failed")
	var count := 4096
	var start_us := Time.get_ticks_usec()
	for i in count:
		if not a.player.sample(i / 60.0, true):
			return failed("Timed sample failed")
	var elapsed_us := Time.get_ticks_usec() - start_us
	var active := Performance.get_monitor(Performance.MEMORY_STATIC)
	a.placement.free()
	a.clear()
	var result := {
		"samples": samples, "godot": Engine.get_version_info().string,
		"display": DisplayServer.get_name(), "frames": frame_count,
		"sampleApplyCount": count, "sampleApplyUsec": elapsed_us,
		"staticBytesBefore": base, "staticBytesActive": active,
		"staticBytesAfterFree": Performance.get_monitor(Performance.MEMORY_STATIC),
		"staticBytesPeak": Performance.get_monitor(Performance.MEMORY_STATIC_MAX),
	}
	if capture:
		result["render"] = render
	var file := FileAccess.open(output.path_join("result.json"), FileAccess.WRITE)
	if not file:
		return failed("Cannot write scene readback")
	file.store_string(JSON.stringify(result, "", true, true))
	file.close()
	return true
