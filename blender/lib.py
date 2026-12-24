"""Herramientas comunes para modelar en Blender y exportar a la web.

Unidades en metros. Blender usa Z hacia arriba; el exportador lo pasa a Y.
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = os.path.join(ROOT, "public", "models")
TEXTURES = os.path.join(ROOT, "public", "textures")


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------------------------------------------------------------- texturas


def noise(w, h, fx, fy, seed, power=1.0):
    """Ruido que se repite sin costura. `fx`, `fy`: frecuencias dominantes."""
    rng = np.random.default_rng(seed)
    spectrum = np.fft.rfft2(rng.standard_normal((h, w)))
    ky = np.fft.fftfreq(h)[:, None] * h
    kx = np.fft.rfftfreq(w)[None, :] * w
    k2 = (kx / fx) ** 2 + (ky / fy) ** 2
    field = np.fft.irfft2(spectrum * np.exp(-(k2 ** power)), s=(h, w))
    return (field - field.mean()) / field.std()


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ramp(t, stops):
    """Color sRGB interpolado entre `(posición, '#hex')`."""
    pos = [p for p, _ in stops]
    rgb = np.array([[int(c[i : i + 2], 16) / 255 for i in (1, 3, 5)] for _, c in stops])
    return np.stack([np.interp(t, pos, rgb[:, i]) for i in range(3)], axis=-1)


def normal_from_height(height, strength):
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * strength
    n = np.stack([-dx, -dy, np.ones_like(height)], axis=-1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def image(name, rgb, data=False):
    h, w = rgb.shape[:2]
    if rgb.ndim == 2:
        rgb = np.repeat(rgb[..., None], 3, axis=-1)
    img = bpy.data.images.new(name, w, h, alpha=False)
    if data:
        img.colorspace_settings.name = "Non-Color"
    rgba = np.ones((h, w, 4), np.float32)
    rgba[..., :3] = np.clip(rgb, 0, 1)
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


# -------------------------------------------------------------- materiales


def material(name, color="#ffffff", metal=0.0, rough=0.5, maps=None, normal=1.0,
             aniso=0.0, coat=0.0, coat_rough=0.1, emit=None):
    """`maps`: imágenes `color`, `rough` (gris) y `normal`."""
    maps = maps or {}
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")

    def tex(img):
        node = nodes.new("ShaderNodeTexImage")
        node.image = img
        return node

    srgb = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    bsdf.inputs["Base Color"].default_value = (*linear, 1)
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Anisotropic"].default_value = aniso
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Coat Roughness"].default_value = coat_rough
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1)
        bsdf.inputs["Emission Strength"].default_value = 1
    if "color" in maps:
        links.new(tex(maps["color"]).outputs["Color"], bsdf.inputs["Base Color"])
    if "rough" in maps:
        split = nodes.new("ShaderNodeSeparateColor")
        links.new(tex(maps["rough"]).outputs["Color"], split.inputs["Color"])
        links.new(split.outputs["Green"], bsdf.inputs["Roughness"])
    if "normal" in maps:
        node = nodes.new("ShaderNodeNormalMap")
        node.inputs["Strength"].default_value = normal
        links.new(tex(maps["normal"]).outputs["Color"], node.inputs["Color"])
        links.new(node.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


# --------------------------------------------------------------- geometría


def build(name, verts, faces, uvs, mat, parent=None, weighted=True):
    """`uvs` es una lista por cara, para que las costuras no corten el sombreado."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], faces)
    layer = mesh.uv_layers.new(name="UVMap")
    layer.data.foreach_set("uv", [c for face in uvs for uv in face for c in uv])
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.materials.append(mat)
    mesh.validate()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if weighted:
        mod = obj.modifiers.new("normales", "WEIGHTED_NORMAL")
        mod.weight = 100
    if parent:
        obj.parent = parent
    return obj


def empty(name, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    obj.location = location
    bpy.context.scene.collection.objects.link(obj)
    return obj


def fillet(points, steps=5):
    """Redondea los cantos de un perfil. Cada punto: (r, z) o (r, z, radio)."""
    out = []
    for i, p in enumerate(points):
        radius = p[2] if len(p) > 2 else 0
        here = Vector(p[:2])
        if radius == 0 or i in (0, len(points) - 1):
            out.append(here)
            continue
        a, b = Vector(points[i - 1][:2]) - here, Vector(points[i + 1][:2]) - here
        half = a.angle(b) / 2
        if half > math.pi / 2 - 0.01:
            out.append(here)
            continue
        cut = min(radius / math.tan(half), a.length * 0.49, b.length * 0.49)
        r = cut * math.tan(half)
        start, end = here + a.normalized() * cut, here + b.normalized() * cut
        center = here + (a.normalized() + b.normalized()).normalized() * (r / math.sin(half))
        u, v = start - center, end - center
        total = u.angle(v)
        for s in range(steps + 1):
            t = s / steps
            k = math.sin(total) or 1
            out.append(center + u * (math.sin((1 - t) * total) / k) + v * (math.sin(t * total) / k))
    return [(p.x, p.y) for p in out]


def catmull(points, per=8):
    """Curva suave que pasa por todos los puntos (2D o 3D)."""
    pts = [Vector(p) for p in points]
    pts = [pts[0] * 2 - pts[1], *pts, pts[-1] * 2 - pts[-2]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1 : i + 3]
        for s in range(per):
            t = s / per
            out.append(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    return out + [pts[-2]]


def revolve(name, profile, mat, seg=128, parent=None, repeat=(1, None), wobble=None):
    """Torno. `repeat`: vueltas de textura y metros que cubre en alto."""
    profile = [(max(p[0], 0), p[1]) for p in profile]
    along = [0.0]
    for a, b in zip(profile, profile[1:]):
        along.append(along[-1] + math.dist(a, b))
    scale = repeat[1] or along[-1]
    verts, index = [], []
    for r, z in profile:
        if r < 1e-6:
            index.append([len(verts)] * seg)
            verts.append((0, 0, z))
            continue
        index.append(list(range(len(verts), len(verts) + seg)))
        for j in range(seg):
            a = 2 * math.pi * j / seg
            rr = r + (wobble(a, z) if wobble else 0)
            verts.append((rr * math.cos(a), rr * math.sin(a), z))
    faces, uvs = [], []
    for i in range(len(profile) - 1):
        for j in range(seg):
            k = (j + 1) % seg
            corners = [(index[i][j], j, i), (index[i][k], j + 1, i),
                       (index[i + 1][k], j + 1, i + 1), (index[i + 1][j], j, i + 1)]
            seen, face = set(), []
            for c in corners:
                if c[0] not in seen:
                    seen.add(c[0])
                    face.append(c)
            if len(face) < 3:
                continue
            faces.append([c[0] for c in face])
            uvs.append([(c[1] / seg * repeat[0], along[c[2]] / scale) for c in face])
    return build(name, verts, faces, uvs, mat, parent)


def tube(name, path, radius, mat, sides=28, parent=None, side=(0, 1, 0), square=1.0, caps=True,
         uv=(1, 0.05)):
    """Caño a lo largo de `path`. `radius(t)` devuelve (ancho, espesor).

    `square` < 1 vuelve la sección un rectángulo redondeado.
    """
    side = Vector(side)
    n = len(path)
    lengths = [0.0]
    for a, b in zip(path, path[1:]):
        lengths.append(lengths[-1] + (b - a).length)
    verts, faces, uvs = [], [], []
    for i, p in enumerate(path):
        tangent = (path[min(i + 1, n - 1)] - path[max(i - 1, 0)]).normalized()
        normal = side.cross(tangent).normalized()
        w, d = radius(lengths[i] / lengths[-1])
        for j in range(sides):
            a = 2 * math.pi * j / sides
            c, s = math.cos(a), math.sin(a)
            u = math.copysign(abs(c) ** square, c) * w
            v = math.copysign(abs(s) ** square, s) * d
            verts.append(p + side * u + normal * v)
    for i in range(n - 1):
        for j in range(sides):
            k = (j + 1) % sides
            faces.append([i * sides + j, i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j])
            v0, v1 = lengths[i] / uv[1], lengths[i + 1] / uv[1]
            uvs.append([(j / sides * uv[0], v0), ((j + 1) / sides * uv[0], v0),
                        ((j + 1) / sides * uv[0], v1), (j / sides * uv[0], v1)])
    if caps:
        first, last = list(range(sides))[::-1], [(n - 1) * sides + j for j in range(sides)]
        for ring in (first, last):
            faces.append(ring)
            uvs.append([(0.5, 0.5)] * sides)
    obj = build(name, verts, faces, uvs, mat, parent)
    fix_normals(obj)
    return obj


def fix_normals(obj):
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()


def round_ends(radius, cap=0.06):
    """Afina las puntas de un caño como media esfera."""
    def shaped(t):
        w, d = radius(t)
        e = min(t, 1 - t) / cap
        k = math.sqrt(max(1 - (1 - min(e, 1)) ** 2, 0.0004))
        return w * k, d * k
    return shaped


def box(name, size, center, mat, bevel=0.003, grain="x", tile=0.7, parent=None, seed=0):
    """Tabla con cantos redondeados y la veta a escala real."""
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=4, profile=0.5, affect="EDGES")
    layer = bm.loops.layers.uv.new("UVMap")
    rng = np.random.default_rng(seed or abs(hash(name)) % 9999)
    ou, ov = rng.random(2)
    g = "xyz".index(grain)
    for face in bm.faces:
        axis = max(range(3), key=lambda i: abs(face.normal[i]))
        rest = [i for i in range(3) if i != axis]
        along = g if g in rest else rest[1]
        across = rest[0] if rest[1] == along else rest[1]
        for loop in face.loops:
            loop[layer].uv = (loop.vert.co[across] / tile + ou + axis * 0.31, loop.vert.co[along] / tile + ov)
        face.smooth = True
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = center
    bpy.context.scene.collection.objects.link(obj)
    obj.modifiers.new("normales", "WEIGHTED_NORMAL").weight = 100
    if parent:
        obj.parent = parent
    return obj


# --------------------------------------------------------------- superficies


def brushed_steel(name="acero", color="#c9cbcc", rough=0.3, seed=1, aniso=0.65):
    """Acero cepillado: rayas finísimas en el sentido del torno."""
    w, h = 1024, 1024
    lines = noise(w, h, 7, 470, seed) * 0.5 + noise(w, h, 30, 500, seed + 1) * 0.5
    smudge = noise(w, h, 4, 4, seed + 2)
    return material(
        name, color, metal=1, rough=rough, aniso=aniso,
        maps={"rough": image(name + "_r", rough + lines * 0.014 + smudge * 0.012, True),
              "normal": image(name + "_n", normal_from_height(lines, 0.012), True)},
    )


def walnut(name="nogal", size=2048):
    """Enchapado de nogal, mate y parejo. La veta corre en V."""
    w = h = size
    bend = noise(w, h, 1.6, 0.8, 3)
    drift = noise(w, h, 9, 1.0, 4)
    y, x = np.mgrid[0:h, 0:w] / size
    phase = x * 26 + bend * 0.55 + drift * 0.16
    rings = phase - np.floor(phase)
    rings = smooth(rings, 0, 0.7) * (1 - smooth(rings, 0.72, 1))
    fibre = noise(w, h, 420, 5, 5)
    streak = noise(w, h, 60, 1.5, 6)
    cloud = noise(w, h, 3, 2, 7)
    pores = smooth(noise(w, h, 520, 16, 8), 1.7, 2.6)
    tone = 0.52 + (rings - 0.5) * 0.10 + fibre * 0.03 + streak * 0.05 + cloud * 0.022
    rgb = ramp(1 - tone, [(0, "#8d6c52"), (0.35, "#72553f"), (0.6, "#5a4130"), (1, "#38261b")])
    rgb *= (1 - pores * 0.3)[..., None]
    rough = 0.44 + pores * 0.2 + fibre * 0.012 - rings * 0.04
    height = -pores * 1.0 + fibre * 0.12
    return material(name, rough=0.45, coat=0.12, coat_rough=0.35, maps={
        "color": image(name + "_c", rgb),
        "rough": image(name + "_r", rough, True),
        "normal": image(name + "_n", normal_from_height(height, 0.22), True),
    })


# ------------------------------------------------------------------- oclusión


def occlude(groups=None, distance=0.22, floor=0.18):
    """Guarda en los vértices cuánta luz ambiente les llega, apoyados en la mesa.

    `groups`: listas (piezas a calcular, piezas que además estorban). Sin nada, todo junto.
    `floor`: lo que devuelven los rebotes en el rincón más cerrado.
    """
    S = bpy.context.scene
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.convert(target="MESH")
    ground = build("apoyo", [(-2, -2, 0), (2, -2, 0), (2, 2, 0), (-2, 2, 0)], [[0, 1, 2, 3]], [[(0, 0)] * 4], material("apoyo"), weighted=False)
    world = bpy.data.worlds.new("w")
    world.light_settings.distance = distance
    S.world = world
    S.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "HIP"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = "RX" in d.name
    S.cycles.device, S.cycles.samples = "GPU", 256
    for targets, others in groups or [(meshes, [])]:
        for o in meshes:
            o.hide_render = o not in targets and o not in others
        bpy.ops.object.select_all(action="DESELECT")
        for o in targets:
            attr = o.data.color_attributes.new("Luz", "FLOAT_COLOR", "POINT")
            o.data.color_attributes.active_color = attr
            o.data.color_attributes.render_color_index = o.data.color_attributes.active_color_index
            o.select_set(True)
        bpy.context.view_layer.objects.active = targets[0]
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        for o in targets:
            data = o.data.color_attributes["Luz"].data
            c = np.empty(len(data) * 4, np.float32)
            data.foreach_get("color", c)
            c = c.reshape(-1, 4)
            c[:, :3] = floor + (1 - floor) * np.clip(c[:, :3], 0, 1)
            c[:, 3] = 1
            data.foreach_set("color", c.ravel())
    for o in meshes:
        o.hide_render = False
    bpy.data.objects.remove(ground)


# ------------------------------------------------------------------ salida


def export(name, compress=82):
    os.makedirs(MODELS, exist_ok=True)
    path = os.path.join(MODELS, name + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_apply=True,
                              export_image_format="WEBP", export_image_quality=compress,
                              export_yup=True, export_tangents=False, export_vertex_color="ACTIVE",
                              export_meshopt_compression_enable=True)
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons)
    print(f"LISTO {name}: {os.path.getsize(path) // 1024} KB, {tris} triángulos")
