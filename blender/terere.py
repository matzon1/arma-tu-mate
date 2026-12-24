"""Lo que se ve de cerca en el tereré.

`yerba-vaso`: la yerba apretada contra el vidrio, con la hoja abierta y sus nervaduras.
`naranja.glb`: la rodaja, con los gajos llenos de bolsitas de jugo modeladas una por una.

Sin argumentos hace las dos; `-- yerba` o `-- naranja`, solo una.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from granos import *

wanted = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["yerba", "naranja"]


def torn(rng, slim, sides=18, rings=2):
    """Pedazo de hoja molida: el molino la corta derecho por dos o tres lados.

    Con muchos anillos trae también las nervaduras, en el tono y en el relieve.
    """
    a = (np.arange(sides) + rng.random(sides) * 0.4) / sides * 2 * math.pi
    r = 1 + rng.normal(0, 0.03, sides)
    for _ in range(rng.integers(3, 6)):
        # Un corte: nada queda más allá de esa recta.
        way, far = rng.random() * 2 * math.pi, 0.3 + rng.random() * 0.5
        toward = np.cos(a - way)
        r = np.where(toward > 0.05, np.minimum(r, far / np.maximum(toward, 0.05)), r)
    edge = np.stack([np.cos(a) * r, np.sin(a) * r * slim], 1) * (1 + rng.normal(0, 0.02, (sides, 1)))
    # Del borde al centro, anillo por anillo, y el centro.
    flat = np.concatenate([*(edge * (1 - k / rings) for k in range(rings)), [[0, 0]]])
    x, y = flat[:, 0], flat[:, 1]
    curl, wave, slant = 0.2 + rng.random() * 0.45, rng.random() * 6, 0.9 + rng.random() * 0.5
    z = 0.16 * x * x + curl * np.abs(y) + 0.05 * np.sin(x * 7 + y * 5 + wave)
    # La del medio y las que salen de ella, en diagonal hacia la punta.
    middle = np.exp(-((y / 0.045) ** 2))
    side = np.exp(-(((((x - np.abs(y) * slant) / 0.27 + wave) % 1) - 0.5) / 0.13) ** 2) * np.exp(-np.abs(y) * 0.8)
    vein = np.maximum(middle, 0.55 * side) if rings > 4 else middle * 0.6
    z = z + vein * 0.035 + rng.normal(0, 0.006, len(z))
    v = np.concatenate([np.column_stack([flat, z]), np.column_stack([edge, z[:sides] - 0.09])])
    tri, base = [], len(flat)
    for i in range(sides):
        j = (i + 1) % sides
        for k in range(rings - 1):
            p, q = k * sides, (k + 1) * sides
            tri += [(p + i, p + j, q + j), (p + i, q + j, q + i)]
        p = (rings - 1) * sides
        tri += [(p + i, p + j, base - 1), (i, base + i, j), (j, base + i, base + j)]
    mottled = 0.05 * np.sin(x * 11 + wave * 3) * np.sin(y * 13 + wave)
    shade = np.concatenate([0.94 + vein * 0.34 + mottled, np.full(sides, 0.62)])
    shade[:sides] *= 0.9
    return v, np.array(tri), shade


def twig(rng):
    """Palito: un caño algo torcido, con sus estrías y las puntas cortadas, más claras."""
    rows, sides = 9, 12
    bend, lean, knot = rng.normal(0, 0.28), rng.normal(0, 0.3), rng.random() * 1.4 - 0.7
    v, shade = [], []
    lines = 1 + rng.normal(0, 0.1, sides)
    for t in np.linspace(-1, 1, rows):
        thick = 0.5 * (1 + 0.22 * math.exp(-(((t - knot) / 0.09) ** 2)))
        for j in range(sides):
            q = 2 * math.pi * j / sides
            v.append((t + (0.012 * math.cos(q + lean) if abs(t) == 1 else 0), math.cos(q) * thick + bend * t * t + lean * t, math.sin(q) * thick))
            shade.append(lines[j] * (1.18 if abs(t) == 1 else 1))
    v += [(-1, bend - lean, 0), (1, bend + lean, 0)]
    shade += [1.3, 1.3]
    tri = []
    for i in range(rows - 1):
        for j in range(sides):
            p, q, k = i * sides, (i + 1) * sides, (j + 1) % sides
            tri += [(p + j, q + k, q + j), (p + j, p + k, q + k)]
    last = (rows - 1) * sides
    for j in range(sides):
        k = (j + 1) % sides
        tri += [(rows * sides, k, j), (rows * sides + 1, last + j, last + k)]
    return np.array(v), np.array(tri), np.array(shade)


def pressed_yerba():
    """1 lado = 13,3 cm: dos dan la vuelta al vaso, y de frente no se ve repetida."""
    rng = np.random.default_rng(8)
    setup(2048)
    # La luz viene de arriba, como en la mesa: cada hoja le hace sombra a la de abajo.
    sun = bpy.data.lights.new("sol", "SUN")
    sun.energy, sun.angle = 1.9, 0.5
    lamp = bpy.data.objects.new("sol", sun)
    lamp.rotation_euler = (-0.85, 0.12, 0)
    bpy.context.scene.collection.objects.link(lamp)
    next(n for n in bpy.context.scene.world.node_tree.nodes if n.type == "BACKGROUND").inputs["Strength"].default_value = 0.62

    leaf = ["#8d9646", "#a3a757", "#76823a", "#b8b570", "#657433", "#98994d", "#c3ba7c", "#56642d", "#aeb062", "#8c8344"]
    n = 90000
    s = (0.0014 + rng.random(n) ** 2 * 0.0024)[:, None]
    layers = [scatter([crumb(rng) for _ in range(5)], n, s * (0.6 + rng.random((n, 3)) * 0.6), pick(rng, leaf, n), rng.random(n) * 0.005, rng, 0.6)]
    slims = (0.34, 0.44, 0.52, 0.6, 0.68, 0.3, 0.26, 0.48, 0.56, 0.4, 0.64, 0.37)
    # De las más chicas, al fondo, a las grandes que quedan de plano contra el vidrio.
    for count, low, high, near, far, tilt, detail in [
        (34000, 0.0036, 0.009, 0.002, 0.009, 0.42, (16, 2)),
        (9500, 0.009, 0.0165, 0.007, 0.0145, 0.24, (28, 7)),
        (1150, 0.0165, 0.03, 0.0125, 0.019, 0.1, (64, 16)),
    ]:
        s = (low + rng.random(count) ** 1.6 * (high - low))[:, None]
        thick = np.column_stack([np.ones(count), 0.9 + rng.random(count) * 0.3, np.full(count, 0.36)])
        shapes = [torn(rng, slim, *detail) for slim in slims * (2 if detail[1] > 4 else 1)]
        layers.append(scatter(shapes, count, s * thick, pick(rng, leaf, count, 0.14), near + rng.random(count) * (far - near), rng, tilt, detail[1] > 4))
    k = 190
    wide = 0.0042 + rng.random(k) * 0.0042
    size = np.column_stack([0.014 + rng.random(k) ** 1.5 * 0.05, wide, wide * 0.8])
    layers.append(scatter([twig(rng) for _ in range(12)], k, size, pick(rng, ["#d3c08c", "#c2ab74", "#ddcc9f", "#b09a62", "#c9b27c"], k, 0.08), 0.0125 + rng.random(k) * 0.008, rng, 0.04, True))
    shoot("yerba-vaso", [floor(linear(["#262b12"])[0]), *layers], normal_quality=70)


# ------------------------------------------------------------------ la naranja
GAJOS = 10
PEEL, PITH, CORE = 0.945, 0.862, 0.075


def sac(rng):
    """Bolsita de jugo: una gota larga, gordita hacia la cáscara y en punta hacia el centro."""
    rows, sides = 9, 10
    v, shade = [], []
    lean = rng.normal(0, 0.1)
    for i in range(rows + 1):
        t = i / rows
        half = math.sin(math.pi * min(1, t ** 0.62)) ** 0.7 * 0.5 if 0 < t < 1 else 0.02
        for j in range(sides):
            q = 2 * math.pi * j / sides
            v.append((t - 0.5, math.cos(q) * half + lean * (t - 0.5) ** 2, math.sin(q) * half))
            shade.append(1)
    tri = []
    for i in range(rows):
        for j in range(sides):
            a, b, c, d = i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j
            tri += [(a, b, c), (a, c, d)]
    return np.array(v), np.array(tri)


def pulp_material():
    """De frente, clara y con luz adentro; hacia los bordes, naranja profundo."""
    mat = bpy.data.materials.new("pulpa")
    mat.use_nodes = True
    n, l = mat.node_tree.nodes, mat.node_tree.links
    n.clear()
    attr = n.new("ShaderNodeAttribute"); attr.attribute_name = "tono"
    facing = n.new("ShaderNodeLayerWeight"); facing.inputs["Blend"].default_value = 0.42
    ramp_node = n.new("ShaderNodeValToRGB")
    stops = ramp_node.color_ramp.elements
    colors = linear(["#ffac34", "#f58412", "#cc5203"])
    stops[0].position, stops[0].color = 0.0, (*colors[0], 1)
    stops[1].position, stops[1].color = 1.0, (*colors[2], 1)
    middle = stops.new(0.42); middle.color = (*colors[1], 1)
    tint = n.new("ShaderNodeMixRGB"); tint.blend_type, tint.inputs[0].default_value = "MULTIPLY", 1
    diffuse, light = n.new("ShaderNodeBsdfDiffuse"), n.new("ShaderNodeEmission")
    light.inputs["Strength"].default_value = 0.42
    both, out = n.new("ShaderNodeAddShader"), n.new("ShaderNodeOutputMaterial")
    l.new(facing.outputs["Facing"], ramp_node.inputs[0])
    l.new(ramp_node.outputs[0], tint.inputs[1]); l.new(attr.outputs["Color"], tint.inputs[2])
    for shader in (diffuse, light):
        l.new(tint.outputs[0], shader.inputs["Color"])
    l.new(diffuse.outputs[0], both.inputs[0]); l.new(light.outputs[0], both.inputs[1])
    l.new(both.outputs[0], out.inputs["Surface"])
    return mat


def orange_faces():
    """Una cara de la rodaja, fotografiada de frente: color y relieve."""
    rng = np.random.default_rng(31)
    setup(2048)
    scene = bpy.context.scene
    scene.camera.location = (0, 0, 2)
    scene.camera.data.ortho_scale = 2
    verts, faces, tones, offset = [], [], [], 0
    shapes = [sac(rng) for _ in range(9)]
    wide = 2 * math.pi / GAJOS
    for g in range(GAJOS):
        middle = (g + 0.5) * wide + rng.normal(0, 0.006)
        glow = 1 + rng.normal(0, 0.05)
        for _ in range(620):
            r = math.sqrt(rng.random() * (PITH ** 2 - CORE ** 2) + CORE ** 2)
            half = wide / 2 * r - 0.011
            if half <= 0.004:
                continue
            across = (rng.random() * 2 - 1)
            length = (0.075 + rng.random() * 0.13) * (0.55 + 0.45 * r)
            thick = length * (0.20 + rng.random() * 0.12)
            # Entera adentro del gajo, que tiene las puntas redondeadas.
            corner = 0.045 * max(0.0, abs(across) - 0.7) / 0.3
            r = min(max(r, CORE + length * 0.5), PITH - 0.012 - corner - length * 0.45)
            half = max(0.0, wide / 2 * r - 0.009 - thick * 0.38)
            angle = middle + across * half / max(r, 0.05)
            spin = angle + across * 0.16 + rng.normal(0, 0.07)
            base, tri = shapes[rng.integers(len(shapes))]
            v = base * (length, thick, thick)
            c, s = math.cos(spin), math.sin(spin)
            x, y = v[:, 0] * c - v[:, 1] * s + math.cos(angle) * r, v[:, 0] * s + v[:, 1] * c + math.sin(angle) * r
            verts.append(np.column_stack([x, y, v[:, 2] + rng.random() * 0.022]))
            faces.append(tri + offset); offset += len(v)
            tones.append(np.tile(np.append(np.array([1, 0.97 + rng.normal(0, 0.06), 0.92 + rng.normal(0, 0.12)]) * glow * (1 + rng.normal(0, 0.09)), 1), (len(v), 1)))
    v, f, t = map(np.concatenate, (verts, faces, tones))
    mesh = bpy.data.meshes.new("pulpa")
    mesh.from_pydata(v.tolist(), [], f.tolist())
    mesh.polygons.foreach_set("use_smooth", np.ones(len(f), dtype=bool))
    attr = mesh.color_attributes.new("tono", "FLOAT_COLOR", "POINT")
    attr.data.foreach_set("color", t.astype(np.float32).ravel())
    pulp = bpy.data.objects.new("pulpa", mesh)
    scene.collection.objects.link(pulp)
    world = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    world.inputs["Strength"].default_value = 0.72

    # Detrás de las bolsitas, el jugo; lo demás se pinta después sobre la foto.
    back = floor(linear(["#f0850f"])[0])
    back.location = (-0.5, -0.5, -0.03)
    back.scale = (2, 2, 1)
    normals, show = vertex_material()
    show(False)
    shots = {}
    for kind, view in (("color", "Standard"), ("normal", "Raw")):
        for obj in (pulp, back):
            obj.data.materials.clear()
            obj.data.materials.append(pulp_material() if kind == "color" and obj is pulp else normals)
        if kind == "color":
            flat, show_flat = vertex_material()
            show_flat(True)
            back.data.materials.clear(); back.data.materials.append(flat)
        scene.view_settings.view_transform = view
        scene.cycles.samples = 96 if kind == "color" else 24
        scene.render.image_settings.file_format = "PNG"
        scene.render.filepath = os.path.join(bpy.app.tempdir, f"naranja-{kind}.png")
        bpy.ops.render.render(write_still=True)
        picture = bpy.data.images.load(scene.render.filepath)
        s = picture.size[0]
        full = np.array(picture.pixels[:], np.float32).reshape(s, s, 4)[..., :3]
        shots[kind] = full.reshape(s // 2, 2, s // 2, 2, 3).mean(axis=(1, 3))
    return shots["color"], shots["normal"]


def slice_of_orange():
    pulp, relief = orange_faces()
    s = len(pulp)
    y, x = (np.mgrid[0:s, 0:s] + 0.5) / s * 2 - 1
    r, a = np.hypot(x, y), np.arctan2(y, x)
    fine, soft = noise(s, s, 120, 120, 8), noise(s, s, 26, 26, 9)
    # La tela entre gajo y gajo no es recta ni pareja: se afina hacia la cáscara.
    wave = 0.005 * np.sin(r * 9 + 1.3) + soft * 0.0022
    turn = ((a + wave / np.maximum(r, 0.1)) / (2 * math.pi) * GAJOS) % 1
    wall = np.minimum(turn, 1 - turn) * 2 * math.pi / GAJOS * r
    skin = 1 - smooth(wall + fine * 0.0012, 0.007, 0.0185)
    core = 1 - smooth(r + soft * 0.006, CORE * 0.72, CORE * 1.35)
    outer = smooth(r + soft * 0.005 + fine * 0.0015, PITH - 0.014, PITH + 0.012)
    pith = np.maximum(np.maximum(skin * 0.92, core), outer)
    # Fibras blancas que van de la cáscara hacia adentro.
    fibre = noise(s, s, 90, 90, 12) * 0.5 + np.sin(a * 220 + soft * 3) * 0.3
    white = ramp(0.62 + fibre * 0.10 + soft * 0.06 - smooth(r, 0.90, 0.95) * 0.25, [(0, "#e9b765"), (0.45, "#f6dfae"), (1, "#fff6e0")])
    thin = ramp(0.5 + fine * 0.1, [(0, "#f3b45a"), (1, "#fde0a6")])
    white = white * np.maximum(core, outer)[..., None] + thin * (1 - np.maximum(core, outer))[..., None]
    rgb = pulp * (1 - pith[..., None]) + white * pith[..., None]
    # Cáscara: por el corte se ven las glándulas, más oscuras.
    zest = smooth(r + soft * 0.004, PEEL - 0.012, PEEL + 0.006)[..., None]
    pores = smooth(noise(s, s, 95, 95, 17), 0.7, 1.7)[..., None]
    peel = np.array([0.95, 0.52, 0.07]) * (1 - pores * 0.07) + np.array([0.10, 0.10, 0.02]) * (1 - smooth(r, 0.95, 0.985))[..., None]
    rgb = rgb * (1 - zest) + peel * zest
    flat = normal_from_height(pith * 2.2 + fibre * pith * 0.35, 0.3)
    k = pith[..., None]
    bump = relief * (1 - k) + flat * k
    citrus = material("naranja", rough=0.36, coat=0.55, coat_rough=0.12, maps={
        "color": image("naranja_c", np.clip(rgb, 0, 1)), "normal": image("naranja_n", bump, True)}, normal=0.8)
    pits = noise(512, 256, 74, 37, 4)
    rind = material("cascara", rough=0.38, coat=0.25, coat_rough=0.3, maps={
        "color": image("cascara_c", ramp(0.55 + noise(512, 256, 6, 4, 5) * 0.12 - smooth(pits, 0.6, 1.9) * 0.3, [(0, "#d9660a"), (0.6, "#f0850f"), (1, "#fb9f2a")])),
        "normal": image("cascara_n", normal_from_height(-smooth(pits, 0.5, 2.0), 0.5), True)})
    return citrus, rind


def orange():
    citrus, rind = slice_of_orange()
    for obj in list(bpy.context.scene.collection.objects):
        bpy.data.objects.remove(obj)
    R, T, seg = 0.026, 0.0046, 96
    for k in (-1, 1):
        # La pulpa sobresale apenas: la cáscara y la tela tiran para adentro.
        rings = [0.0, 0.3, 0.6, PITH, PEEL, 0.985]
        lift = [0.0001, 0.0003, 0.0003, 0.00015, 0, 0]
        points = [(0.0, 0.0, k * (T / 2 + lift[0]))]
        for q, up in zip(rings[1:], lift[1:]):
            points += [(R * q * math.cos(a), R * q * math.sin(a), k * (T / 2 + up)) for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
        faces = [[0, 1 + j, 1 + (j + 1) % seg] for j in range(seg)]
        for i in range(len(rings) - 2):
            o = 1 + i * seg
            faces += [[o + j, o + seg + j, o + seg + (j + 1) % seg, o + (j + 1) % seg] for j in range(seg)]
        faces = [f[::k] for f in faces]
        build(f"cara_{k}", points, faces, [[(0.5 + points[i][0] / R / 2, 0.5 + points[i][1] / R / 2) for i in f] for f in faces], citrus, weighted=False)
    revolve("cascara", fillet([(R * 0.984, -T / 2), (R, -T / 2 + 0.0003, 0.0008), (R, T / 2 - 0.0003, 0.0008), (R * 0.984, T / 2)], 5), rind, seg=seg, repeat=(5, 0.0326))
    export("naranja", 90)


if "yerba" in wanted:
    pressed_yerba()
if "naranja" in wanted:
    orange()
