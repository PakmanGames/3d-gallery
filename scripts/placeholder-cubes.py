"""Makes ten cubes numbered 1 to 10, which stand in for the pieces until the real models exist.

`pnpm cubes` runs this in Blender without a window.
It writes a .blend file, a .glb file, and a poster for each cube to models/cubes/, which git ignores.
"""

import ast
import math
import re
from pathlib import Path

import bpy
from mathutils import Vector

REPO = Path(__file__).resolve().parents[1]
OUT = REPO / "models/cubes"

# The guide is the only list of export settings, so the cubes test the settings that the owner reads.
GUIDE = REPO / "docs/export-from-blender.md"
EXPORT_SETTINGS = {}
# The settings table is the only one in the guide with four columns, and a blank line ends it.
_, table = GUIDE.read_text().split("| --- | --- | --- | --- |\n")
for row in table.partition("\n\n")[0].splitlines():
	setting = re.search(r"`(\w+)=([^`]+)`", row)
	# Without this, Blender would export with its own default and say nothing.
	if not setting:
		raise ValueError(f"This row of {GUIDE.name} gives no setting: {row}")
	EXPORT_SETTINGS[setting[1]] = ast.literal_eval(setting[2])

QUARTER = math.pi / 2
# Text starts flat on the floor and faces up, so a side needs a quarter turn about X first.
NUMBER_PLACES = [
	((0, -0.5, 0.5), (QUARTER, 0, 0)),
	((0, 0.5, 0.5), (QUARTER, 0, math.pi)),
	((0.5, 0, 0.5), (QUARTER, 0, QUARTER)),
	((-0.5, 0, 0.5), (QUARTER, 0, -QUARTER)),
	((0, 0, 1), (0, 0, 0)),
]


def material(name, colour):
	mat = bpy.data.materials.new(name)
	bsdf = mat.node_tree.nodes["Principled BSDF"]
	bsdf.inputs["Base Color"].default_value = colour
	bsdf.inputs["Roughness"].default_value = 0.6
	return mat


def build_cube(number):
	bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.5))
	cube = bpy.context.object
	cube.name = f"cube-{number:02d}"
	cube.data.materials.append(material("body", (0.62, 0.66, 0.72, 1)))
	dark = material("number", (0.05, 0.06, 0.08, 1))

	for location, rotation in NUMBER_PLACES:
		bpy.ops.object.text_add(location=location, rotation=rotation)
		text = bpy.context.object.data
		text.body = str(number)
		text.align_x = "CENTER"
		text.align_y = "CENTER"
		text.size = 0.6
		# Half of the thickness is inside the cube, so the number never flickers against the face.
		text.extrude = 0.01
		text.materials.append(dark)
		bpy.ops.object.convert(target="MESH")

	# One object, so that each material costs one draw call.
	bpy.ops.object.select_all(action="SELECT")
	bpy.context.view_layer.objects.active = cube
	bpy.ops.object.join()


def render_poster(path):
	scene = bpy.context.scene
	bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(30)))
	bpy.context.object.data.energy = 3
	scene.world = bpy.data.worlds.new("poster")
	scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.8, 0.8, 0.82, 1)

	bpy.ops.object.camera_add(location=(1.9, -2.4, 1.5))
	scene.camera = bpy.context.object
	aim = Vector((0, 0, 0.5)) - scene.camera.location
	scene.camera.rotation_euler = aim.to_track_quat("-Z", "Y").to_euler()

	scene.render.resolution_x = 1600
	scene.render.resolution_y = 1200
	# The website uses the same view transform.
	scene.view_settings.view_transform = "Khronos PBR Neutral"
	scene.render.filepath = str(path)
	bpy.ops.render.render(write_still=True)


OUT.mkdir(parents=True, exist_ok=True)
for number in range(1, 11):
	bpy.ops.wm.read_factory_settings(use_empty=True)
	# Without this, a second run leaves a .blend1 backup beside each file.
	bpy.context.preferences.filepaths.save_version = 0
	path = OUT / f"cube-{number:02d}"
	build_cube(number)
	bpy.ops.export_scene.gltf(filepath=f"{path}.glb", **EXPORT_SETTINGS)
	render_poster(f"{path}.png")
	bpy.ops.wm.save_as_mainfile(filepath=f"{path}.blend")
