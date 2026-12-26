"""Small diffuse-only daylight control. Use in a fresh background process."""
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

folder = Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.render.resolution_x, scene.render.resolution_y = 640, 400
scene.unit_settings.system = 'METRIC'
scene.view_settings.view_transform = 'AgX'
scene.world = bpy.data.worlds.new("Skylight")
if not scene.world.node_tree:
    scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.35, .49, .72, 1)


def diffuse(name, rgb):
    mat = bpy.data.materials.new(name)
    if not mat.node_tree:
        mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    surface = tree.nodes.new("ShaderNodeBsdfDiffuse")
    surface.inputs["Color"].default_value = (*rgb, 1)
    tree.links.new(surface.outputs[0], tree.nodes.new("ShaderNodeOutputMaterial").inputs[0])
    return mat


chalk = diffuse("Lime", (.72, .72, .72))
clay = diffuse("Red clay", (.69, .095, .027))
slate = diffuse("Slate", (.14, .21, .23))


def block(name, center, size, material):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    obj.data.materials.append(material)


# Hold the cool sky fixed while a patch of sun illuminates the red wall.
block("Floor", (0, .5, -.1), (6, 10, .2), chalk)
block("West", (-3.1, .5, 2), (.2, 10, 4), chalk)
block("East", (3.1, .5, 2), (.2, 10, 4), clay)
for y in (-4.6, 5.6):
    block("End", (0, y, 2), (6.4, .2, 4), chalk)
block("Lintel", (0, 0, 3.45), (6, .32, 1.1), slate)
for x in (-2.54, 2.54):
    block("Pier", (x, 0, 1.45), (.92, .32, 2.9), slate)
for index, (x, y, w, d) in enumerate([(0,-2,6,5), (0,4.75,6,1.5),
                                       (1.41,2.25,3.18,3.5), (-2.8,2.25,.4,3.5)]):
    block(f"Roof {index}", (x, y, 4.08), (w, d, .16), chalk)
for y in (1.27, 2.14, 3.01):
    block("Rib", (-1.49, y, 4.08), (2.68, .086, .16), slate)
block("Plinth", (2.15, 2.67, .283), (.91, 3.34, .566), slate)
block("Shelf", (2.15, 2.67, .593), (1.05, 3.46, .054), chalk)
for y, scale in [(1.54, .74), (2.53, 1.16), (3.78, .96)]:
    profile = [(.19,0),(.22,.09),(.34,.39),(.33,.53),(.24,.65),(.12,.71),
               (.12,.81),(.14,.83),(.105,.83),(.10,.73),(.30,.51),(.16,.04)]
    verts = [(2.15+scale*r*cos(i*pi/24), y+scale*r*sin(i*pi/24), .62+scale*z)
             for r,z in profile for i in range(48)]
    faces = [(a+i, a+(i+1)%48, a+48+(i+1)%48, a+48+i)
             for a in range(0,len(verts)-48,48) for i in range(48)]
    mesh = bpy.data.meshes.new("Bisque")
    mesh.from_pydata(verts, [], faces)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    mesh.materials.append(chalk)
    scene.collection.objects.link(bpy.data.objects.new("Vessel",mesh))

bpy.ops.object.light_add(type="SUN")
sun = bpy.context.object
sun.data.energy, sun.data.angle = 6, .035
sun.rotation_euler = Vector((1, .34, -.87)).to_track_quat("-Z", "Y").to_euler()
bpy.ops.object.camera_add(location=(-.64, -2.1, 1.39))
eye = scene.camera = bpy.context.object
eye.name, eye.data.lens = "Entry", 22
eye.rotation_euler = (Vector((1.23, 2.89, 1.285))-eye.location).to_track_quat("-Z", "Y").to_euler()
bpy.ops.wm.save_as_mainfile(filepath=str(folder / "kiln.blend"))
