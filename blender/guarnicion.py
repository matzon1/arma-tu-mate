"""Menta para el tereré. La rodaja de naranja está en `terere.py`."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

V3 = Vector
reset()
# Hoja: v a lo largo, u a lo ancho, con nervaduras.
s = 512
y, x = np.mgrid[0:s, 0:s] / s
u, side = (x - 0.5) * 2, np.abs(x - 0.5) * 2
veins = np.exp(-((((y * 7 - side * 2.0) % 1) - 0.5) / 0.09) ** 2) * (1 - side * 0.7)
rib = np.exp(-(u / 0.05) ** 2)
mottled = noise(s, s, 26, 26, 3)
height = -veins * 0.9 - rib * 1.6 + mottled * 0.22
leaf_mat = material("menta", rough=0.5, maps={
    "color": image("menta_c", ramp(0.42 + mottled * 0.07 + veins * 0.18 + rib * 0.32, [(0, "#1f4a1c"), (0.5, "#3f7f2f"), (1, "#a5c77b")])),
    "normal": image("menta_n", normal_from_height(height, 0.6), True)})
stem_mat = material("tallo", "#5d7f3a", rough=0.6)


def leaf(name, length, width, place, turn, lift):
    """Lámina con borde dentado, plegada por el nervio y arqueada."""
    rows, cols = 40, 13
    verts, faces, uvs = [], [], []
    for i in range(rows + 1):
        t = i / rows
        half = width * (math.sin(math.pi * t ** 0.78) ** 0.8) * (1 + 0.10 * (abs((t * 9) % 1 - 0.5) - 0.25)) + 0.0002
        for j in range(cols + 1):
            q = j / cols * 2 - 1
            z = abs(q) * half * 0.42 - (t ** 2) * length * 0.32 + 0.0006 * math.sin(t * 22 + q * 3) * abs(q)
            p = V3((t * length * math.cos(lift), q * half, t * length * math.sin(lift) + z))
            verts.append(p)
    for i in range(rows):
        for j in range(cols):
            a = i * (cols + 1) + j
            faces.append([a, a + cols + 1, a + cols + 2, a + 1])
            uvs.append([(j / cols, i / rows), (j / cols, (i + 1) / rows), ((j + 1) / cols, (i + 1) / rows), ((j + 1) / cols, i / rows)])
    obj = build(name, verts, faces, uvs, leaf_mat, weighted=False)
    obj.location, obj.rotation_euler = place, (0, 0, turn)
    return obj


leaf_mat.use_backface_culling = False
stem = catmull([V3((0, 0, -0.022)), V3((0.001, 0, -0.008)), V3((0, 0.0008, 0.006)), V3((-0.0012, 0, 0.018))], 8)
tube("tallo", stem, lambda t: (0.0012 - 0.0005 * t,) * 2, stem_mat, sides=12)
rng = np.random.default_rng(5)
for level, (z, size, lift) in enumerate([(0.001, 0.021, 0.15), (0.009, 0.018, 0.5), (0.0155, 0.012, 0.9), (0.018, 0.007, 1.2)]):
    for k in range(2):
        leaf(f"hoja_{level}_{k}", size * (0.92 + rng.random() * 0.16), size * 0.36, V3((0, 0, z)),
             level * 1.45 + k * math.pi + rng.normal(0, 0.15), lift + rng.normal(0, 0.08))
export("menta")
