"""Sombra que deja cada objeto sobre la mesa, con la luz de la cocina.

Es la división entre la mesa con el objeto y la mesa vacía: el juego la multiplica
debajo del objeto y la desvanece cuando se levanta.

Uso: `blender -b -P blender/sombras.py [-- pava base]`
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Matrix
from lib import *
import cocina
from cocina import at, load, TABLE_Y

OUT = os.path.join(ROOT, "public", "luz")
SIDE, PX = 0.64, 384
reset()
_, _, loose = cocina.build_room()
for o in loose["frutera"]:  # queda fija: su huella no es sombra de nadie
    bpy.data.objects.remove(o)
cocina.lights()


def through(name, color, clear):
    """Vidrio lleno: deja pasar parte de la luz."""
    m = material(name, color, rough=0.4)
    n, l = m.node_tree.nodes, m.node_tree.links
    out = next(x for x in n if x.type == "OUTPUT_MATERIAL")
    mix, t = n.new("ShaderNodeMixShader"), n.new("ShaderNodeBsdfTransparent")
    t.inputs[0].default_value = (1, 0.86, 0.62, 1)
    mix.inputs[0].default_value = clear
    l.new(next(x for x in n if x.type == "BSDF_PRINCIPLED").outputs[0], mix.inputs[1])
    l.new(t.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], out.inputs[0])
    return m


def termo(p):
    parts = load("termo", at(*p))
    for o in list(parts):
        if o.name.startswith("taza"):
            bpy.data.objects.remove(o); parts.remove(o)
    return parts

def tapon(p):
    """Suelto, parado sobre su rosca."""
    parts = load("termo", at(p[0], p[1] - 0.274 + 0.0235, p[2]))
    for o in list(parts):
        if not o.name.startswith(("anillo", "tapa", "rosca", "ranura", "pico")) or o.name.startswith("rosca_cuello"):
            bpy.data.objects.remove(o); parts.remove(o)
    return parts

def taza(p):
    parts = load("termo", at(*p))
    for o in list(parts):
        if not o.name.startswith("taza"):
            bpy.data.objects.remove(o); parts.remove(o)
    return parts

def pava(p): return load("pava", at(*p))

def base(p):
    parts = load("pava", at(*p))
    for o in list(parts):
        if not o.name.startswith(("base", "boton")):
            bpy.data.objects.remove(o); parts.remove(o)
    return parts

def mate(which, straw, turn, y):
    return lambda p: load(which, at(*p)) + load(straw, at(p[0], p[1] + y, p[2]), turn)

LEGS = ("pata", "pie")

def only_legs(p):
    """Las patas del camionero van aparte: su sombra gira con el mate."""
    parts = load("mate-camionero", at(*p))
    for o in list(parts):
        if not o.name.startswith(LEGS):
            bpy.data.objects.remove(o); parts.remove(o)
    return parts

def without_legs(make):
    def inner(p):
        parts = make(p)
        for o in list(parts):
            if o.name.startswith(LEGS):
                bpy.data.objects.remove(o); parts.remove(o)
        return parts
    return inner

# Las bombillas acostadas al lado del mate. Punta y boca, en el plano del modelo, y medio ancho
# de cada una: las mismas medidas que `LYING` en `src/world/strawPose.ts`.
LYING = {
    "bombilla-camionera": ((0.0002, -0.0585), (0.107, 0.1455), 0.0107, 0.0052),
    "bombilla-tradicional": ((0.0045, -0.0637), (0.101, 0.111), 0.0076, 0.0048),
    "bombilla-terere": ((0.010, -0.075), (0.064, 0.143), 0.0088, 0.0049),
}
LYING_YAW = -0.16

def lying(which):
    def make(p):
        (ax, az), (bx, bz), low, high = LYING[which]
        chord, length = math.atan2(bz - az, bx - ax), math.hypot(bx - ax, bz - az)
        pose = (Matrix.Translation(at(*p)) @ Matrix.Rotation(LYING_YAW, 4, "Z")
                @ Matrix.Translation((0, 0, (low + high) / 2)) @ Matrix.Rotation(math.asin((low - high) / length), 4, "Y")
                @ Matrix.Rotation(-math.pi / 2, 4, "X") @ Matrix.Rotation(chord, 4, "Y")
                @ Matrix.Translation((-(ax + bx) / 2, 0, -(az + bz) / 2)))
        parts = load(which, (0, 0, 0))
        bpy.data.objects["g_" + which].matrix_world = pose
        bpy.context.view_layer.update()
        lowest = min((o.matrix_world @ Vector(c)).z for o in parts for c in o.bound_box)
        print(f"{which}: apoya a {(lowest - TABLE_Y) * 1000:.1f} mm de la mesa")
        return parts
    return make

def paquete(p):
    o = box("paquete", (0.115, 0.068, 0.2), at(p[0], p[1] + 0.1, p[2]), material("papel", "#c9b25a"), 0.004)
    o.rotation_euler[2] = 0.22
    return [o]

def vaso(p):
    o = revolve("vaso", [(0, 0), (0.026, 0.0004), (0.034, 0.006), (0.0415, 0.022), (0.0445, 0.045), (0.0452, 0.068), (0.042, 0.095), (0, 0.095)],
                through("lleno", "#5d6a2c", 0.12), seg=64)
    o.location = at(*p)
    return [o] + load("bombilla-terere", at(p[0], p[1] + 0.09, p[2]), 0.95)

def jarra(p):
    o = revolve("jarra", [(0, 0), (0.044, 0.0005), (0.057, 0.02), (0.063, 0.06), (0.061, 0.1), (0.053, 0.15), (0.05, 0.18), (0, 0.18)],
                through("jugo", "#e39a35", 0.35), seg=64)
    o.location = at(*p)
    return [o]

OBJECTS = {
    "medialunas": (lambda p: load("medialunas", at(*p)), (-0.07, -0.265)),
    "termo": (termo, (0.05, -0.05)), "taza": (taza, (0.17, 0.05)), "tapon": (tapon, (-0.035, 0.05)), "pava": (pava, (0.35, -0.06)), "base": (base, (0.35, -0.06)),
    "argentino": (mate("mate-argentino", "bombilla-tradicional", 0.6, 0.07), (-0.2, 0.03)),
    "camionero": (without_legs(mate("mate-camionero", "bombilla-camionera", 0.6, 0.07)), (-0.2, 0.03)),
    "patas": (only_legs, (-0.2, 0.03)),
    "terere": (vaso, (-0.2, 0.03)), "paquete": (paquete, (-0.42, -0.05)), "jarra": (jarra, (0.08, 0.0)),
    **{which: (lying(which), (-0.2, 0.12)) for which in LYING},
}

S = cocina.gpu(768)
img = bpy.data.images.new("sombra", PX, PX, float_buffer=True, alpha=False)
img.colorspace_settings.name = "Non-Color"
white = material("blanco_puro", "#cbb59a", rough=1)
node = white.node_tree.nodes.new("ShaderNodeTexImage"); node.image = img
white.node_tree.nodes.active = node


def measure(x, z):
    h = SIDE / 2
    patch = build("muestra", [(-h, -h, 0), (h, -h, 0), (h, h, 0), (-h, h, 0)], [[0, 1, 2, 3]], [[(0, 0), (1, 0), (1, 1), (0, 1)]], white, weighted=False)
    patch.location = at(x, TABLE_Y + 0.0003, z)
    bpy.ops.object.select_all(action="DESELECT")
    patch.select_set(True)
    bpy.context.view_layer.objects.active = patch
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=0, use_clear=True)
    bpy.data.objects.remove(patch)
    a = np.empty(PX * PX * 4, np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(PX, PX, 4)[..., :3].mean(-1)


def blur(a, sigma):
    k = np.exp(-0.5 * (np.arange(-6, 7) / sigma) ** 2); k /= k.sum()
    for axis in (0, 1):
        a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 6, "edge"), k, "valid"), axis, a)
    return a


yy, xx = np.mgrid[0:PX, 0:PX] / (PX - 1) * 2 - 1
window = 1 - smooth(np.hypot(xx, yy), 0.72, 1.0)
only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else list(OBJECTS)
for name in only:
    make, (x, z) = OBJECTS[name]
    empty_table = measure(x, z)
    parts = make((x, TABLE_Y, z))
    ratio = measure(x, z) / np.maximum(empty_table, 1e-4)
    for o in parts:
        bpy.data.objects.remove(o)
    ratio = blur(np.clip(ratio, 0, 1), 1.0)
    ratio = 1 - (1 - ratio) * window
    linear = np.clip(ratio, 0, 1)
    code = np.where(linear <= 0.0031308, linear * 12.92, 1.055 * linear ** (1 / 2.4) - 0.055)
    out = image("s_" + name, code, True)
    S.render.image_settings.file_format, S.render.image_settings.quality = "WEBP", 90
    S.view_settings.view_transform = "Raw"
    path = os.path.join(OUT, f"sombra-{name}.webp")
    out.save_render(path, scene=S)
    print(f"LISTO sombra {name}: {os.path.getsize(path) // 1024} KB, mínimo {ratio.min():.2f}")
