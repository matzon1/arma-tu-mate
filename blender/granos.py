"""Para fotografiar cosas sueltas desde arriba: miles de fragmentos modelados, con sus sombras.

Lo usan `yerba.py` y `terere.py`.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

SIZE = 1024
scene = None


def setup(size=SIZE):
    global scene
    reset()
    scene = bpy.context.scene
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (1, 1, 1, 1)
    scene.world = world
    cam = bpy.data.cameras.new("c")
    cam.type, cam.ortho_scale = "ORTHO", 1
    obj = bpy.data.objects.new("c", cam)
    obj.location = (0.5, 0.5, 2)
    scene.collection.objects.link(obj)
    scene.camera = obj
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "HIP"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = "RX" in d.name
        scene.cycles.device = "GPU"
    except Exception as error:
        print("Sin GPU:", error)
    scene.cycles.samples = 48
    scene.cycles.use_denoising = False
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 88
    scene.view_settings.view_transform = "Standard"


def vertex_material():
    """Color por fragmento, difuso para que las sombras de contacto queden en la foto."""
    mat = bpy.data.materials.new("m")
    mat.use_nodes = True
    n, l = mat.node_tree.nodes, mat.node_tree.links
    n.clear()
    attr = n.new("ShaderNodeAttribute"); attr.attribute_name = "tono"
    diffuse = n.new("ShaderNodeBsdfDiffuse")
    geo = n.new("ShaderNodeNewGeometry")
    scale = n.new("ShaderNodeVectorMath"); scale.operation = "MULTIPLY_ADD"
    scale.inputs[1].default_value = scale.inputs[2].default_value = (0.5, 0.5, 0.5)
    emission = n.new("ShaderNodeEmission")
    out = n.new("ShaderNodeOutputMaterial")
    l.new(attr.outputs["Color"], diffuse.inputs["Color"])
    l.new(geo.outputs["Normal"], scale.inputs[0])
    l.new(scale.outputs[0], emission.inputs["Color"])
    return mat, lambda color: l.new((diffuse if color else emission).outputs[0], out.inputs["Surface"])


def scatter(shapes, count, sizes, colors, heights, rng, tilt, smooth_shade=False):
    """Reparte copias; las que cruzan el borde se repiten del otro lado.

    Cada forma es `(vértices, triángulos)`, y puede llevar al final un tono por vértice.
    """
    pos = rng.random((count, 2))
    keep = []
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            p = pos + (dx, dy)
            inside = ((p > -0.1) & (p < 1.1)).all(axis=1)
            keep.append((np.nonzero(inside)[0], p[inside]))
    ids = np.concatenate([k[0] for k in keep])
    xy = np.concatenate([k[1] for k in keep])
    spin, lean, way = rng.random(count) * 2 * math.pi, rng.normal(0, tilt, count), rng.random(count) * 2 * math.pi
    which = rng.integers(len(shapes), size=count)
    verts, faces, tones, offset = [], [], [], 0
    for s, (base, tri, *shade) in enumerate(shapes):
        sel = which[ids] == s
        i, p = ids[sel], xy[sel]
        v = base[None] * sizes[i][:, None, :]
        c, k = np.cos(spin[i])[:, None], np.sin(spin[i])[:, None]
        x, y, z = v[..., 0] * c - v[..., 1] * k, v[..., 0] * k + v[..., 1] * c, v[..., 2]
        ax, ay = np.cos(way[i])[:, None], np.sin(way[i])[:, None]
        d = x * ax + y * ay
        cl, sl = np.cos(lean[i])[:, None], np.sin(lean[i])[:, None]
        nd, z = d * cl - z * sl, d * sl + z * cl
        x, y = x + (nd - d) * ax, y + (nd - d) * ay
        verts.append(np.stack([x + p[:, :1], y + p[:, 1:], z + heights[i][:, None]], -1).reshape(-1, 3))
        m = len(base)
        faces.append((tri[None] + np.arange(len(i))[:, None, None] * m + offset).reshape(-1, 3))
        tone = np.repeat(colors[i], m, axis=0)
        tones.append(tone * np.tile(shade[0], len(i))[:, None] if shade else tone)
        offset += len(i) * m
    v, f, t = map(np.concatenate, (verts, faces, tones))
    mesh = bpy.data.meshes.new("n")
    mesh.vertices.add(len(v)); mesh.vertices.foreach_set("co", v.astype(np.float32).ravel())
    mesh.loops.add(f.size); mesh.loops.foreach_set("vertex_index", f.astype(np.int32).ravel())
    mesh.polygons.add(len(f)); mesh.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype=np.int32))
    mesh.update(calc_edges=True)
    if smooth_shade:
        mesh.polygons.foreach_set("use_smooth", np.ones(len(f), dtype=bool))
    attr = mesh.color_attributes.new("tono", "FLOAT_COLOR", "POINT")
    attr.data.foreach_set("color", np.concatenate([t, np.ones((len(t), 1))], 1).astype(np.float32).ravel())
    obj = bpy.data.objects.new("n", mesh)
    scene.collection.objects.link(obj)
    return obj


def floor(color):
    mesh = bpy.data.meshes.new("p")
    mesh.from_pydata([(-1, -1, 0), (2, -1, 0), (2, 2, 0), (-1, 2, 0)], [], [(0, 1, 2, 3)])
    attr = mesh.color_attributes.new("tono", "FLOAT_COLOR", "POINT")
    attr.data.foreach_set("color", [*color, 1] * 4)
    obj = bpy.data.objects.new("p", mesh)
    scene.collection.objects.link(obj)
    return obj


def shoot(name, objects, normal_quality=88):
    mat, show = vertex_material()
    for o in objects:
        o.data.materials.clear(); o.data.materials.append(mat)
    for suffix, color in (("color", True), ("normal", False)):
        show(color)
        scene.view_settings.view_transform = "Standard" if color else "Raw"
        scene.cycles.samples = 64 if color else 24
        scene.render.image_settings.quality = 88 if color else normal_quality
        scene.render.filepath = os.path.join(TEXTURES, f"{name}-{suffix}.webp")
        bpy.ops.render.render(write_still=True)
    print("LISTO", name)


def linear(hexes):
    c = np.array([[int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)] for h in hexes])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def shard(rng, n=6):
    """Pedacito de hoja: polígono irregular, apenas doblado y con espesor."""
    a = np.sort(rng.random(n)) * 2 * math.pi
    r = 0.55 + rng.random(n) * 0.45
    ring = np.stack([np.cos(a) * r, np.sin(a) * r], 1)
    z = np.abs(ring[:, 0]) * 0.35 + rng.normal(0, 0.12, n)
    v = np.concatenate([np.column_stack([ring, z + 0.12]), [[0, 0, 0.14]], np.column_stack([ring, z - 0.12])])
    tri = [(i, (i + 1) % n, n) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        tri += [(i, n + 1 + i, j), (j, n + 1 + i, n + 1 + j)]
    return v, np.array(tri)


def crumb(rng):
    """Granito de polvo: piedrita de pocas caras."""
    t = (1 + 5 ** 0.5) / 2
    v = np.array([(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t),
                  (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]) / 1.9
    f = np.array([(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2),
                  (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11),
                  (6, 2, 10), (8, 6, 7), (9, 8, 1)])
    return v * (0.7 + rng.random((12, 1)) * 0.6), f


def stick(rng):
    n = 7
    a = np.arange(n) / n * 2 * math.pi
    ends = [np.column_stack([np.full(n, x), np.cos(a) * 0.5, np.sin(a) * 0.5 + rng.normal(0, 0.05, n)]) for x in (-1, 0, 1)]
    ends[1][:, 1] += rng.normal(0, 0.4)
    v = np.concatenate([*ends, [[-1, 0, 0], [1, 0, 0]]])
    tri = []
    for s in (0, 1):
        for i in range(n):
            j = (i + 1) % n
            p, q = s * n, (s + 1) * n
            tri += [(p + i, q + i, p + j), (p + j, q + i, q + j)]
    tri += [((i + 1) % n, i, 3 * n) for i in range(n)][::-1] + [(2 * n + i, 2 * n + (i + 1) % n, 3 * n + 1) for i in range(n)]
    return v, np.array(tri)


def pick(rng, palette, count, spread=0.12):
    base = linear(palette)[rng.integers(len(palette), size=count)]
    return base * (1 + rng.normal(0, spread, (count, 1)))
