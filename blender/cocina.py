"""La cocina entera. Modos: `vista <toma> <salida.png>` o, desde hornear.py, `armar()`.

Las medidas se escriben como en el juego (x, alto, z) y `at` las pasa a Blender.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import superficies as mat

LEFT, RIGHT, BACK, FRONT, HEIGHT = -2.3, 2.3, -1.5, 3.2, 2.75
TABLE_Y = 0.798
WALL = 0.18
at = lambda x, y, z: (x, -z, y)

# Ventana del fondo y ventana lateral (esta última fuera de cuadro, trae el sol).
BACK_WIN = dict(x0=-1.41, x1=-0.31, y0=1.02, y1=2.15)
SIDE_WIN = dict(z0=0.15, z1=1.25, y0=1.0, y1=2.25)


def slab(name, lo, hi, material, bevel=0.002, grain="x", tile=1.0, seed=1):
    """Caja entre dos esquinas en coordenadas del juego."""
    size = [abs(b - a) for a, b in zip(lo, hi)]
    mid = [(a + b) / 2 for a, b in zip(lo, hi)]
    axis = {"x": "x", "y": "z", "z": "y"}[grain]
    return box(name, (size[0], size[2], size[1]), at(*mid), material, bevel, axis, tile, seed=seed)


def shell():
    wall, floor = mat.plaster(), mat.tiles()
    white = material("blanco", "#e9e4d8", rough=0.5)
    w, s = BACK_WIN, SIDE_WIN
    b0, b1 = BACK - WALL, BACK
    parts = [
        ((LEFT, 0, b0), (w["x0"], HEIGHT, b1)), ((w["x1"], 0, b0), (RIGHT, HEIGHT, b1)),
        ((w["x0"], 0, b0), (w["x1"], w["y0"], b1)), ((w["x0"], w["y1"], b0), (w["x1"], HEIGHT, b1)),
        ((LEFT - WALL, 0, b0), (LEFT, HEIGHT, s["z0"])), ((LEFT - WALL, 0, s["z1"]), (LEFT, HEIGHT, FRONT)),
        ((LEFT - WALL, 0, s["z0"]), (LEFT, s["y0"], s["z1"])), ((LEFT - WALL, s["y1"], s["z0"]), (LEFT, HEIGHT, s["z1"])),
        ((RIGHT, 0, b0), (RIGHT + WALL, HEIGHT, FRONT)), ((LEFT, 0, FRONT), (RIGHT, HEIGHT, FRONT + WALL)),
    ]
    out = [slab(f"pared_{i}", lo, hi, wall, 0.003, "y", 1.6, seed=60) for i, (lo, hi) in enumerate(parts)]
    # Continuidad del revoque entre paños: la textura se ancla al mundo.
    for o in out:
        world_uv(o, 1.6)
    ground = slab("piso", (LEFT, -0.04, BACK), (RIGHT, 0, FRONT), floor, 0.001)
    world_uv(ground, 1.36)
    out += [ground, slab("techo", (LEFT, HEIGHT, BACK), (RIGHT, HEIGHT + 0.05, FRONT), white, 0.001)]
    # Zócalo.
    out.append(slab("zocalo", (LEFT, 0, BACK), (RIGHT, 0.075, BACK + 0.014), white, 0.004))
    return out


def world_uv(obj, tile):
    layer = obj.data.uv_layers.active.data
    for face in obj.data.polygons:
        n = face.normal
        axis = max(range(3), key=lambda i: abs(n[i]))
        a, b = [i for i in range(3) if i != axis]
        for li in face.loop_indices:
            p = obj.matrix_world @ obj.data.vertices[obj.data.loops[li].vertex_index].co if obj.matrix_world else None
            co = obj.data.vertices[obj.data.loops[li].vertex_index].co + obj.location
            layer[li].uv = (co[a] / tile, co[b] / tile)


def window():
    white = bpy.data.materials["blanco"]
    w = BACK_WIN
    t, z0, z1 = 0.05, BACK - 0.115, BACK - 0.06
    x0, x1, y0, y1 = w["x0"], w["x1"], w["y0"], w["y1"]
    mid = (x0 + x1) / 2
    out = [
        slab("marco_a", (x0, y0, z0), (x0 + t, y1, z1), white, 0.004), slab("marco_b", (x1 - t, y0, z0), (x1, y1, z1), white, 0.004),
        slab("marco_c", (x0, y0, z0), (x1, y0 + t, z1), white, 0.004), slab("marco_d", (x0, y1 - t, z0), (x1, y1, z1), white, 0.004),
        slab("marco_e", (mid - 0.036, y0, z0 - 0.004), (mid + 0.036, y1, z1 + 0.004), white, 0.004),
    ]
    for k in (0.52,):
        y = y0 + (y1 - y0) * k
        out.append(slab(f"travesano_{k}", (x0, y - 0.011, z0 + 0.012), (x1, y + 0.011, z1 - 0.012), white, 0.003))
    out.append(slab("alfeizar", (x0 - 0.06, y0 - 0.03, BACK - 0.10), (x1 + 0.06, y0, BACK + 0.10), bpy.data.materials["roble_liso"], 0.005, "x", 0.9))
    # Lateral: solo sombra y reflejos.
    s = SIDE_WIN
    X0, X1 = LEFT - 0.11, LEFT - 0.06
    zm = (s["z0"] + s["z1"]) / 2
    for i, (lo, hi) in enumerate([
        ((X0, s["y0"], s["z0"]), (X1, s["y1"], s["z0"] + t)), ((X0, s["y0"], s["z1"] - t), (X1, s["y1"], s["z1"])),
        ((X0, s["y0"], s["z0"]), (X1, s["y0"] + t, s["z1"])), ((X0, s["y1"] - t, s["z0"]), (X1, s["y1"], s["z1"])),
        ((X0, s["y0"], zm - 0.03), (X1, s["y1"], zm + 0.03)), ((X0, 1.62, s["z0"]), (X1, 1.65, s["z1"])),
    ]):
        out.append(slab(f"lateral_{i}", lo, hi, white, 0.004))
    return out


def curtains():
    """Lino liviano con caída natural, recogido a los costados."""
    cloth = mat.linen()
    out = []
    top, bottom = 2.30, 0.80
    for side, (x0, x1) in enumerate([(-1.72, -1.36), (-0.36, 0.0)]):
        nx, ny = 220, 60
        verts, faces, uvs = [], [], []
        rng = np.random.default_rng(80 + side)
        ph = rng.uniform(0, 6, 4)
        for j in range(ny + 1):
            v = j / ny
            for i in range(nx + 1):
                u = i / nx
                q = u * 2 * math.pi
                deep = 0.016 + 0.016 * v
                fold = math.sin(q * 6.5 + 0.5 * math.sin(q * 1.3 + ph[0]) + 0.35 * v * math.sin(q * 2 + ph[1]))
                fold = math.copysign(abs(fold) ** 0.8, fold)
                soft = 0.35 * math.sin(q * 3.1 + ph[2] + v * 1.2)
                x = x0 + (x1 - x0) * u + 0.010 * math.sin(q * 6.5 + ph[3]) * v
                verts.append(at(x, top - (top - bottom) * v, BACK + 0.07 + deep * (fold + soft)))
        for j in range(ny):
            for i in range(nx):
                a = j * (nx + 1) + i
                faces.append([a, a + nx + 1, a + nx + 2, a + 1])
                uvs.append([(c * 0.62 / nx / 0.06, -r * 1.5 / ny / 0.06) for r, c in ((j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1))])
        out.append(build(f"cortina_{side}", verts, faces, uvs, cloth, weighted=False))
    metal = material("barral", "#3b3129", metal=0.6, rough=0.4)
    rod = [Vector(at(x, 2.315, BACK + 0.075)) for x in np.linspace(-1.80, 0.08, 30)]
    out.append(tube("barral", rod, lambda t: (0.009, 0.009), metal, sides=20, side=(0, 0, 1)))
    return out


def table():
    """Mesa de roble: tapa de seis tablas, cantos suaves y patas torneadas."""
    top, frame = mat.oak_table(), bpy.data.materials["roble_liso"]
    W, D, T = 1.50, 0.82, 0.032
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(W, D, T), verts=bm.verts)
    upright = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 0.01]
    bmesh.ops.bevel(bm, geom=upright, offset=0.03, segments=8, profile=0.5, affect="EDGES")
    rims = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5 and len(e.link_faces) == 2 and
            abs(e.link_faces[0].normal.z - e.link_faces[1].normal.z) > 0.5]
    bmesh.ops.bevel(bm, geom=rims, offset=0.006, segments=5, profile=0.5, affect="EDGES")
    layer = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        f.smooth = True
        for l in f.loops:
            c = l.vert.co
            side = 0 if abs(f.normal.z) > 0.5 else c.z
            l[layer].uv = ((c.y + math.copysign(side, c.y) + 0.42) / 0.84, (c.x + 0.76) / 1.52)
    mesh = bpy.data.meshes.new("tapa")
    bm.to_mesh(mesh); bm.free()
    mesh.materials.append(top)
    obj = bpy.data.objects.new("mesa_tapa", mesh)
    obj.location = at(0, TABLE_Y - T / 2, 0)
    bpy.context.scene.collection.objects.link(obj)
    obj.modifiers.new("n", "WEIGHTED_NORMAL").weight = 100
    out = [obj]
    under = TABLE_Y - T
    for s in (-1, 1):
        out.append(slab(f"faja_x{s}", (-0.62, under - 0.075, s * 0.33 - 0.011), (0.62, under, s * 0.33 + 0.011), frame, 0.003, "x", 0.9, 3 + s))
        out.append(slab(f"faja_z{s}", (s * 0.655 - 0.011, under - 0.075, -0.30), (s * 0.655 + 0.011, under, 0.30), frame, 0.003, "z", 0.9, 7 + s))
        for q in (-1, 1):
            path = [Vector(at(s * (0.655 + 0.02 * (1 - t)), under * t, q * (0.33 + 0.01 * (1 - t)))) for t in np.linspace(0, 1, 16)]
            out.append(tube(f"pata_{s}{q}", path, lambda t: (0.015 + 0.013 * t,) * 2, frame, sides=32, uv=(0.2, 0.9)))
    return out


def chair(name, x, z, turn):
    """Silla de nogal con respaldo curvo y asiento de lino."""
    wood, cloth = bpy.data.materials["nogal"], bpy.data.materials["lino"]
    root = empty(name, at(x, 0, z))
    root.rotation_euler[2] = turn
    out = []
    seat = 0.455
    for s in (-1, 1):
        front = [Vector((s * (0.20 + 0.012 * (1 - t)), -0.19 - 0.01 * (1 - t), (seat - 0.03) * t)) for t in np.linspace(0, 1, 12)]
        out.append(tube(f"{name}_p{s}", front, lambda t: (0.010 + 0.007 * t,) * 2, wood, sides=24, uv=(0.15, 0.9), parent=root))
        back = catmull([Vector(p) for p in [(s * 0.205, 0.235, 0), (s * 0.19, 0.20, 0.25), (s * 0.185, 0.19, 0.46),
                                            (s * 0.19, 0.225, 0.68), (s * 0.20, 0.265, 0.83)]], 8)
        out.append(tube(f"{name}_r{s}", back, round_ends(lambda t: (0.012 + 0.005 * math.sin(math.pi * t),) * 2, 0.02), wood,
                        sides=24, uv=(0.15, 0.9), parent=root))
        out.append(tube(f"{name}_l{s}", [Vector((s * 0.198, y, seat - 0.05)) for y in np.linspace(-0.19, 0.195, 8)],
                        lambda t: (0.009, 0.017), wood, sides=24, side=(1, 0, 0), square=0.6, uv=(0.15, 0.9), parent=root))
    out.append(tube(f"{name}_f", [Vector((v, -0.19, seat - 0.05)) for v in np.linspace(-0.2, 0.2, 8)], lambda t: (0.017, 0.009), wood,
                    sides=24, side=(0, 0, 1), square=0.6, uv=(0.15, 0.9), parent=root))
    arc = lambda t, z, bow: Vector(((t - 0.5) * 0.47, 0.262 + bow * (1 - (2 * t - 1) ** 2), z))
    out.append(tube(f"{name}_b", [arc(t, 0.785, 0.045) for t in np.linspace(0, 1, 40)],
                    round_ends(lambda t: (0.052, 0.0095), 0.05), wood, sides=40, side=(0, 0.12, 1), square=0.55, uv=(0.15, 0.9), parent=root))
    # Asiento mullido.
    n, m = 40, 40
    verts, faces, uvs = [], [], []
    for layer in (1, -1):
        for j in range(n + 1):
            for i in range(m + 1):
                u, v = i / m * 2 - 1, j / n * 2 - 1
                k = (1 - abs(u) ** 7) * (1 - abs(v) ** 7)
                rx, ry = u * math.sqrt(1 - 0.16 * v * v), v * math.sqrt(1 - 0.16 * u * u)
                verts.append((rx * 0.222, ry * 0.215 - 0.005, seat + (0.018 * max(k, 0) ** 0.4 if layer > 0 else -0.016 * max(k, 0) ** 0.3)))
    off = (n + 1) * (m + 1)
    for l in (0, 1):
        for j in range(n):
            for i in range(m):
                a = l * off + j * (m + 1) + i
                q = [a, a + 1, a + m + 2, a + m + 1]
                faces.append(q if l == 0 else q[::-1])
                uv = [(c / m * 7, r / n * 7) for r, c in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))]
                uvs.append(uv if l == 0 else uv[::-1])
    out.append(build(f"{name}_asiento", verts, faces, uvs, cloth, root, weighted=False))
    return out


def cabinet():
    """Aparador liso de nogal con tiradores de latón, y dos estantes."""
    wood = bpy.data.materials["nogal"]
    gap = material("sombra", "#1c110a", rough=0.9)
    brass = material("laton", "#b08a52", metal=1, rough=0.3)
    root = empty("aparador", at(0.86, 0, BACK + 0.3))
    W, D, H = 1.20, 0.54, 1.181
    top, legs, side, front = 0.028, 0.17, 0.022, -D / 2
    low, high, inner = legs, H - top, W - 0.02 - 0.044
    drawer, g = 0.205, 0.0035
    split = high - 0.004 - drawer
    out = []
    add = lambda *a, **k: out.append(box(*a, parent=root, tile=0.9, **k))
    add("tapa", (W, D, top), (0, 0, H - top / 2), wood, 0.004, "x", seed=1)
    add("base", (W - 0.02, D - 0.015, 0.022), (0, 0.005, low + 0.011), wood, 0.002, "x", seed=2)
    for s in (-1, 1):
        add(f"lado_{s}", (side, D - 0.015, high - low), (s * (W / 2 - 0.01 - side / 2), 0.005, (low + high) / 2), wood, 0.002, "z", seed=5 + s)
    add("fondo", (W - 0.05, D - 0.05, high - low - 0.01), (0, 0.020, (low + high) / 2), gap, 0.001)
    def pull(name, a, b):
        a, b = Vector(a), Vector(b)
        axis = (b - a).normalized()
        lateral = (0, 0, 1) if abs(axis.x) > 0.5 else (1, 0, 0)
        out.append(tube(name, [a.lerp(b, t) for t in np.linspace(0, 1, 17)], round_ends(lambda t: (0.0042, 0.0042), 0.03), brass, sides=20, side=lateral, parent=root))
        for t in (0.12, 0.88):
            p = a.lerp(b, t)
            out.append(tube(f"{name}_{t}", [p + Vector((0, 0.0235, 0)), p], lambda t: (0.003, 0.003), brass, sides=14, side=lateral, parent=root))
    for i in range(2):
        w = inner / 2 - g * 1.5
        x = (i - 0.5) * (inner / 2 - g * 0.5)
        add(f"cajon_{i}", (w, 0.02, drawer), (x, front + 0.020, split + drawer / 2), wood, 0.002, "x", seed=10 + i)
        z = split + drawer * 0.62
        pull(f"tirador_{i}", (x - 0.08, front - 0.0135, z), (x + 0.08, front - 0.0135, z))
        tall = split - g - (low + 0.022 + g)
        add(f"puerta_{i}", (w, 0.02, tall), (x, front + 0.020, low + 0.022 + g + tall / 2), wood, 0.002, "z", seed=20 + i)
        s = 0.045 * (1 if i else -1)
        pull(f"tirador_p{i}", (s, front - 0.0135, split - 0.20), (s, front - 0.0135, split - 0.06))
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (W / 2 - 0.09), sy * (D / 2 - 0.08)
            leg = [Vector((x + sx * 0.03 * (1 - t), y + sy * 0.02 * (1 - t), legs * t)) for t in np.linspace(0, 1, 12)]
            out.append(tube(f"apoyo_{sx}{sy}", leg, lambda t: (0.011 + 0.010 * t,) * 2, wood, sides=28, uv=(0.18, 0.9), parent=root))
    for k, y in enumerate((1.86, 1.53)):
        out.append(slab(f"estante_{k}", (0.44, y - 0.026, BACK), (1.28, y, BACK + 0.20), wood, 0.004, "x", 0.9, 31 + k))
    return out


SCANS = [
    ("electric_stove", (1.82, 0, BACK + 0.36), 0, 1), ("pot_enamel_01", (1.72, 0.862, BACK + 0.36), 0.5, 1),
    ("potted_plant_02", (-1.86, 0, -1.02), 0, 1),
    ("potted_plant_04", (-1.16, 1.02, BACK + 0.02), 0, 1), ("wicker_basket_01", (-0.55, 0, -1.2), 0.4, 1.3),
    ("wall_clock", (0.17, 1.98, BACK + 0.004), 0, 1),
]


# Escaneos de Poly Haven que solo entran al juego dentro de cocina-cosas.glb.
SCAN_DIR = os.path.join(ROOT, "blender", "escaneos")


def load(name, where, turn=0, scale=1):
    before = set(bpy.data.objects)
    scan = os.path.join(SCAN_DIR, name + ".glb")
    bpy.ops.import_scene.gltf(filepath=scan if os.path.exists(scan) else os.path.join(MODELS, name + ".glb"))
    root = empty("g_" + name, where)
    root.rotation_euler[2] = turn
    root.scale = (scale,) * 3
    new = [o for o in bpy.data.objects if o not in before and o != root]
    for o in new:
        if o.parent is None:
            o.parent = root
    return [o for o in new if o.type == "MESH"]


def scans():
    groups = {}
    for name, where, turn, scale in SCANS:
        groups[name] = load(name, at(*where), turn, scale)
    groups["frutera"] = fruit_bowl(0.565, -0.245)
    return groups


def ripen(parts):
    """El limón escaneado es verdoso y oscuro: se lleva a amarillo."""
    for node in {n for o in parts for m in o.data.materials for n in m.node_tree.nodes
                 if n.type == "TEX_IMAGE" and n.image.colorspace_settings.name == "sRGB"}:
        px = np.empty(len(node.image.pixels), np.float32)
        node.image.pixels.foreach_get(px)
        rgb = px.reshape(-1, 4)
        rgb[:, :3] = np.clip(rgb[:, :3] ** 0.62 * (1.06, 0.98, 0.42), 0, 1)
        ripe = bpy.data.images.get("limon_maduro")
        if ripe is None:
            ripe = bpy.data.images.new("limon_maduro", *node.image.size)
            ripe.pixels.foreach_set(px)
            ripe.pack()
        node.image = ripe


def fruit_bowl(x, z):
    """Cuenco de cerámica con limones, al fondo de la mesa."""
    glaze = material("ceramica", "#ddd3c1", rough=0.32, coat=0.3)
    bowl = revolve("cuenco", fillet([(0, 0.004), (0.038, 0.004), (0.040, 0, 0.001), (0.046, 0, 0.002), (0.050, 0.007, 0.004),
                                     (0.095, 0.036, 0.03), (0.113, 0.068, 0.002), (0.1095, 0.0685, 0.0015), (0.091, 0.040, 0.03),
                                     (0.045, 0.013, 0.01), (0, 0.011)], 8), glaze, seg=128, repeat=(3, 0.1))
    bowl.location = at(x, TABLE_Y, z)
    out = [bowl]
    for i, (kind, dx, dy, dz, turn) in enumerate([("lemon", -0.036, 0.048, 0.012, 0.4), ("lemon", 0.034, 0.050, 0.022, 2.1),
                                                  ("food_lime_01", 0.012, 0.046, -0.038, 1.0), ("lemon", 0.0, 0.092, 0.004, 1.3)]):
        parts = load(kind, (0, 0, 0), turn)
        if kind == "lemon":
            ripen(parts)
        bpy.context.view_layer.update()
        corners = [o.matrix_world @ Vector(c) for o in parts for c in o.bound_box]
        mid = (Vector(map(min, zip(*corners))) + Vector(map(max, zip(*corners)))) / 2
        root = parts[0]
        while root.parent:
            root = root.parent
        root.location = Vector(at(x + dx, TABLE_Y + dy, z + dz)) - mid
        out += parts
    return out


def lights():
    """Cielo por las dos ventanas, sol por la lateral y el resplandor del ambiente contiguo."""
    scene = bpy.context.scene
    def area(name, where, look, size, power, color):
        data = bpy.data.lights.new(name, "AREA")
        data.shape, data.size, data.size_y = "RECTANGLE", *size
        data.energy, data.color = power, color
        obj = bpy.data.objects.new(name, data)
        obj.location = at(*where)
        obj.rotation_euler = (Vector(at(*look)) - Vector(at(*where))).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(obj)
        return obj
    w, s = BACK_WIN, SIDE_WIN
    area("cielo_fondo", (-0.86, 1.60, BACK - 0.20), (-0.86, 1.52, 0), (1.05, 1.08), 34, (0.86, 0.94, 1.0))
    area("cielo_lateral", (LEFT - 0.20, 1.63, 0.70), (0, 1.5, 0.70), (1.05, 1.2), 62, (0.90, 0.96, 1.0))
    area("sala", (0.9, 1.75, FRONT - 0.1), (0.3, 1.0, -0.5), (1.5, 1.7), 13, (1.0, 0.90, 0.78))
    sun = bpy.data.lights.new("sol", "SUN")
    sun.energy, sun.angle, sun.color = 9, math.radians(1.6), (1.0, 0.84, 0.64)
    obj = bpy.data.objects.new("sol", sun)
    a, b = Vector(at(LEFT, 1.72, 0.70)), Vector(at(0.14, 1.36, BACK))
    obj.rotation_euler = (b - a).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(obj)
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    next(n for n in world.node_tree.nodes if n.type == "BACKGROUND").inputs["Color"].default_value = (0.02, 0.02, 0.02, 1)
    scene.world = world


def garden():
    img = bpy.data.images.load(os.path.join(ROOT, "public", "env", "garden.webp"))
    m = bpy.data.materials.new("jardin")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    t, e, o = n.new("ShaderNodeTexImage"), n.new("ShaderNodeEmission"), n.new("ShaderNodeOutputMaterial")
    t.image = img
    e.inputs["Strength"].default_value = 5
    l.new(t.outputs[0], e.inputs[0]); l.new(e.outputs[0], o.inputs[0])
    plane = build("jardin", [at(-4.5, -0.6, -3.7), at(2, -0.6, -3.7), at(2, 4.2, -3.7), at(-4.5, 4.2, -3.7)], [[0, 1, 2, 3]],
                  [[(0, 0), (1, 0), (1, 1), (0, 1)]], m, weighted=False)
    return plane


def gpu(samples):
    S = bpy.context.scene
    S.render.engine = "CYCLES"
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "HIP"
    p.get_devices()
    for d in p.devices:
        d.use = "RX" in d.name
    S.cycles.device = "GPU"
    S.cycles.samples = samples
    S.cycles.max_bounces, S.cycles.diffuse_bounces = 10, 8
    S.cycles.sample_clamp_indirect = 6
    return S


def build_room():
    """Devuelve las piezas fijas por grupo."""
    mat.oak(); mat.walnut_veneer()
    house = shell() + window() + curtains()
    furniture = table() + chair("silla_a", -0.34, -0.60, 0.12) + chair("silla_b", -1.12, 0.12, math.pi / 2 - 0.2) + cabinet()
    return house, furniture, scans()


SHOTS = {
    "inicio": ((0.01, TABLE_Y + 0.17, 0), 5, 8, 0.29, 0.29), "estantes": ((0.86, 1.8, -1.35), -7, -2, 0.37, 0.33),
    "uruguay": ((0.56, 1.28, -1.12), -8, 8, 0.24, 0.2), "pava": ((0.29, TABLE_Y + 0.13, -0.05), 10, 13, 0.24, 0.25),
    "cebar": ((-0.08, TABLE_Y + 0.14, 0), 6, 26, 0.26, 0.25), "forma": ((-0.2, TABLE_Y + 0.09, 0.03), 6, 48, 0.1, 0.11),
    "ancha": ((0, 1.2, -0.6), 6, 6, 0.8, 0.75),
}


def camera(shot, size=(1280, 720)):
    S = bpy.context.scene
    target, az, el, w, h = SHOTS[shot]
    half = math.tan(math.radians(16))
    dist = max(h / half, w / (half * size[0] / size[1])) * 1.22
    a, e = math.radians(az), math.radians(el)
    pos = (target[0] + math.sin(a) * math.cos(e) * dist, target[1] + math.sin(e) * dist, target[2] + math.cos(a) * math.cos(e) * dist)
    data = bpy.data.cameras.new("cam")
    data.sensor_fit, data.angle_y = "VERTICAL", math.radians(32)
    data.clip_start = 0.02
    cam = bpy.data.objects.new("cam", data)
    cam.location = at(*pos)
    cam.rotation_euler = (Vector(at(*target)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    S.collection.objects.link(cam)
    S.camera = cam
    S.render.resolution_x, S.render.resolution_y = size


if __name__ == "__main__" and "--" in sys.argv:
    args = sys.argv[sys.argv.index("--") + 1 :]
    reset()
    build_room(); lights(); garden()
    load("termo", at(0.36, TABLE_Y, -0.22)); load("pava", at(-0.40, TABLE_Y, -0.20))
    load("mate-argentino", at(-0.21, TABLE_Y, 0.1)); load("mate-camionero", at(0, TABLE_Y, 0.13))
    load("bombilla-tradicional", at(-0.21, TABLE_Y + 0.07, 0.1), -0.35); load("bombilla-camionera", at(0, TABLE_Y + 0.07, 0.13), -0.35)
    S = gpu(96)
    S.view_settings.view_transform = "AgX"
    S.view_settings.look = "AgX - Medium High Contrast"
    S.view_settings.exposure = 0.0
    S.cycles.use_denoising = True
    for shot in args[1].split(","):
        camera(shot)
        S.render.filepath = os.path.join(args[2], f"cocina-{shot}.png")
        bpy.ops.render.render(write_still=True)
