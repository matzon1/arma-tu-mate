"""El mate recién cebado, fotografiado desde arriba.

`espuma`: yerba mojada flotando en el agua. 1 lado = 2,4 cm.
`espumita`: las burbujitas de la orilla. 1 lado = 1,3 cm. El color va en una foto; en la otra, el
relieve (rojo y verde) y el turno de cada burbuja (azul): el juego muestra las que tienen un turno
menor que la espuma que hay en ese lugar, y así el borde se corta burbuja por burbuja.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import granos
from granos import *

wanted = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["espuma", "espumita"]


def dome(rows=7, sides=18, tall=0.75, shade=None):
    """Media burbuja. `shade`: tono según lo parado que está el casco, de la orilla (0) a la punta (1)."""
    v, tone, tri = [], [], []
    for i in range(rows):
        q = i / (rows - 1) * math.pi / 2
        for j in range(sides):
            a = 2 * math.pi * j / sides
            v.append((math.cos(q) * math.cos(a), math.cos(q) * math.sin(a), math.sin(q) * tall))
            tone.append(shade(i / (rows - 1)) if shade else 1)
    for i in range(rows - 1):
        for j in range(sides):
            a, b, c, d = i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j
            tri += [(a, b, c), (a, c, d)]
    return np.array(v), np.array(tri), np.array(tone)


def floating():
    rng = np.random.default_rng(12)
    setup()
    wet = ["#6b7030", "#7b7f3a", "#5b6128", "#8a8c47", "#4d5422", "#757936", "#96955a"]
    n = 15000
    s = (0.0028 + rng.random(n) ** 3 * 0.009)[:, None]
    dust = scatter([crumb(rng) for _ in range(5)], n, s * (0.7 + rng.random((n, 3)) * 0.5), pick(rng, wet, n, 0.10), rng.random(n) * 0.006, rng, 0.5)
    m = 3900
    s = (0.012 + rng.random(m) ** 1.7 * 0.046)[:, None]
    leaves = scatter([shard(rng, 7) for _ in range(14)], m, s * np.column_stack([np.ones(m), 0.5 + rng.random(m) * 0.4, np.full(m, 0.12)]),
                     pick(rng, wet, m, 0.13), 0.004 + rng.random(m) * 0.022, rng, 0.16)
    k = 26
    sticks = scatter([stick(rng) for _ in range(5)], k, np.column_stack([0.05 + rng.random(k) * 0.08, 0.010 + rng.random(k) * 0.008, 0.010 + rng.random(k) * 0.006]),
                     pick(rng, ["#a8935c", "#94804a", "#b6a26a"], k), 0.02 + rng.random(k) * 0.01, rng, 0.05)
    shoot("espuma", [granos.floor(linear(["#3d421b"])[0]), dust, leaves, sticks], normal_quality=70)


def froth():
    setup(2048)
    scene = bpy.context.scene
    patches = noise(256, 256, 5, 5, 40)

    def layer(seed, count, sizes, shapes, colors, first, last, height):
        """Las mismas burbujas dos veces: con su color y con su turno."""
        spot = np.random.default_rng(seed).random((count, 2))
        rng = np.random.default_rng(seed + 100)
        order = rng.random(count) * 0.62 + patches[(spot[:, 1] * 256).astype(int), (spot[:, 0] * 256).astype(int)] * 0.16
        order = first + np.argsort(np.argsort(order)) / count * (last - first)
        tones = pick(rng, colors, count, 0.05)
        turns = np.repeat(order[:, None], 3, 1)
        s = np.repeat(sizes(rng, count)[:, None], 3, 1)
        z = np.full(count, height)
        flat = [(v, t) for v, t, _ in shapes]
        return (scatter(shapes, count, s, tones, z, np.random.default_rng(seed), 0.0, True),
                scatter(flat, count, s, turns, z, np.random.default_rng(seed), 0.0, True))

    milky = dome(shade=lambda t: 0.80 + 0.24 * t)
    # De las grandes se ve el borde claro y, adentro, el agua.
    clear = dome(9, 28, 0.66, lambda t: 1.10 - 0.50 * smooth(np.array(t), 0.10, 0.55))
    pale = ["#e6e3bd", "#dcd9ab", "#efecd0", "#d3d19c", "#e9e6c6"]
    layers = [
        layer(1, 15000, lambda r, n: 0.0085 + r.random(n) ** 3 * 0.011, [milky], pale, 0.06, 1.0, 0.0),
        layer(2, 620, lambda r, n: 0.017 + r.random(n) ** 2 * 0.011, [milky, milky, clear], pale, 0.10, 0.98, 0.002),
        layer(3, 46, lambda r, n: 0.028 + r.random(n) ** 2.4 * 0.034, [clear], ["#dcdba6", "#e2e0b4", "#d2d296"], 0.12, 0.92, 0.002),
    ]
    back = granos.floor(linear(["#a9a86a"])[0])
    mat, show = vertex_material()
    flat = bpy.data.materials.new("turno"); flat.use_nodes = True
    n, l = flat.node_tree.nodes, flat.node_tree.links
    n.clear()
    attr, light, out = n.new("ShaderNodeAttribute"), n.new("ShaderNodeEmission"), n.new("ShaderNodeOutputMaterial")
    attr.attribute_name = "tono"
    l.new(attr.outputs["Color"], light.inputs["Color"]); l.new(light.outputs[0], out.inputs["Surface"])
    for looks, turns in layers:
        looks.data.materials.append(mat); turns.data.materials.append(flat)
    back.data.materials.append(mat)
    shots = {}
    scene.render.image_settings.file_format = "PNG"
    for kind in ("color", "normal", "turno"):
        for looks, turns in layers:
            looks.hide_render, turns.hide_render = kind == "turno", kind != "turno"
        back.hide_render = kind == "turno"
        show(kind == "color")
        scene.view_settings.view_transform = "Standard" if kind == "color" else "Raw"
        scene.cycles.samples = 64 if kind == "color" else 24
        scene.render.filepath = os.path.join(bpy.app.tempdir, f"espumita-{kind}.png")
        bpy.ops.render.render(write_still=True)
        picture = bpy.data.images.load(scene.render.filepath)
        s = picture.size[0]
        full = np.array(picture.pixels[:], np.float32).reshape(s, s, 4)[..., :3]
        shots[kind] = full.reshape(s // 2, 2, s // 2, 2, 3).mean(axis=(1, 3))
    relief = shots["normal"].copy()
    relief[..., 2] = np.clip(shots["turno"][..., 0], 0, 1)
    scene.view_settings.view_transform = "Raw"
    scene.render.image_settings.file_format = "WEBP"
    for suffix, picture, quality in (("color", shots["color"], 88), ("normal", relief, 92)):
        scene.render.image_settings.quality = quality
        path = os.path.join(TEXTURES, f"espumita-{suffix}.webp")
        image("e_" + suffix, picture, True).save_render(path, scene=scene)
        print("LISTO espumita", suffix, os.path.getsize(path) // 1024, "KB")


if "espuma" in wanted:
    floating()
if "espumita" in wanted:
    froth()
