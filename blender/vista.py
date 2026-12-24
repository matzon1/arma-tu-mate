"""Foto de control de los objetos de la mesa: blender -b -P blender/vista.py -- salida.png

La cocina se mira con `cocina.py -- vista`.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

out = sys.argv[sys.argv.index("--") + 1]
reset()
S = bpy.context.scene
def load(name, x, y=0, z=0, turn=0):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, name + ".glb"))
    root = empty("g_" + name + str(x), (x, y, z)); root.rotation_euler[2] = turn
    new = [o for o in bpy.data.objects if o not in before and o != root]
    for o in new:
        if o.parent is None: o.parent = root
    return new
for o in load("termo", -0.17):
    if o.name.startswith("pico") and o.type == "EMPTY": o.rotation_mode = "XYZ"; o.rotation_euler = (0, math.radians(35), 0)
    if o.name.startswith("taza") and o.type == "EMPTY": o.location = (0.09, -0.07, 0)
load("pava", -0.40)
load("mate-argentino", 0.06); load("mate-camionero", 0.20)
load("bombilla-tradicional", 0.06, 0, 0.09); load("bombilla-camionera", 0.20, 0, 0.086)
for i, n in enumerate(("bombilla-camionera", "bombilla-tradicional", "bombilla-terere")): load(n, 0.32 + i * 0.09, 0.02, 0.075)
cam, look, lens = (0.02, -1.25, 0.36), (0.02, 0, 0.12), 50
floor = box("mesa", (6, 6, 0.02), (0, 0, -0.01), material("m", "#b9ab98", rough=0.6), 0.001)
c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); S.collection.objects.link(c); S.camera = c
c.data.lens = lens; c.location = cam; c.rotation_euler = (Vector(look) - Vector(cam)).to_track_quat("-Z", "Y").to_euler()
W = bpy.data.worlds.new("w"); W.use_nodes = True; S.world = W
next(n for n in W.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (0.35, 0.33, 0.3, 1)
for loc, size, power in (((-1.4, -0.6, 1.2), 0.8, 30), ((1.5, -0.8, 1.0), 0.4, 12), ((0, 0.8, 1.6), 1.2, 25)):
    L = bpy.data.lights.new("l", "AREA"); L.size = size; L.energy = power
    o = bpy.data.objects.new("l", L); o.location = Vector(loc); S.collection.objects.link(o)
    o.rotation_euler = (Vector(look) - o.location).to_track_quat("-Z", "Y").to_euler()
S.render.engine = "CYCLES"
p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "HIP"; p.get_devices()
for d in p.devices: d.use = "RX" in d.name
S.cycles.device = "GPU"; S.cycles.samples = 96
S.render.resolution_x, S.render.resolution_y = 1600, 800
S.render.filepath = out
bpy.ops.render.render(write_still=True)
