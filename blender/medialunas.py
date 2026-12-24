"""Plato de cerámica con medialunas de manteca.

Cada medialuna es una tira de masa en triángulo, enrollada desde la base hasta la punta: en cada
lugar se ve la vuelta de más afuera, y donde termina una asoma la de abajo. De ahí salen los
escalones, sin dibujarlos a mano.

Uso: `blender -b -P blender/medialunas.py`
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

reset()
W, H = 1536, 768
#: Vueltas de la masa, medio largo de la punta y grosor de cada vuelta.
TURNS, TIP, LAYER, CORE = 3.1, 0.06, 0.0046, 0.0052
ARC, SPAN = 0.031, math.radians(196)
HALF = ARC * SPAN / 2


def blur(a, sx, sy):
    """Difumina en las dos direcciones; alrededor del rollo da la vuelta."""
    f = np.fft.fft(a, axis=0) * np.exp(-0.5 * (np.fft.fftfreq(a.shape[0]) * 2 * math.pi * sy) ** 2)[:, None]
    a = np.fft.ifft(f, axis=0).real
    k = np.arange(-int(3 * sx), int(3 * sx) + 1)
    g = np.exp(-0.5 * (k / sx) ** 2); g /= g.sum()
    return np.apply_along_axis(lambda v: np.convolve(np.pad(v, len(k) // 2, "edge"), g, "valid"), 1, a)


def dough(seed):
    """Radio en cada punto: a lo ancho, de una punta a la otra; a lo alto, la vuelta entera."""
    rng = np.random.default_rng(seed)
    u = (np.arange(W) + 0.5) / W * 2 - 1
    v = (np.arange(H) + 0.5) / H * 2 * math.pi
    s, a = np.meshgrid(u, v)
    warp = noise(W, H, 3, 3, seed) * 0.012 + noise(W, H, 9, 5, seed + 1) * 0.005
    lean = 0.05 * np.sin(a + rng.random() * 6)
    far = np.abs(s + lean * (1 - s * s) + warp)
    edge = lambda phi: TIP + (1.02 - TIP) * (phi / (2 * math.pi * TURNS)) ** 0.92
    radius = np.full((H, W), CORE)
    depth = np.zeros((H, W))
    lip = np.zeros((H, W))
    pending = np.ones((H, W), bool)
    for k in range(int(TURNS) + 1):
        phi = a + 2 * math.pi * k
        inside = edge(phi) - far
        seen = pending & (inside > 0) & (phi < 2 * math.pi * TURNS)
        # Cada vuelta es gordita y se cierra redonda en el borde.
        close = np.sqrt(np.clip(1 - np.clip(1 - inside / 0.05, 0, 1) ** 2, 0, 1))
        layers = TURNS - phi / (2 * math.pi)
        radius = np.where(seen, CORE + LAYER * (layers - 1 + 1.0 * close + 0.16 * np.sin(np.clip(inside / 0.24, 0, 1) * math.pi)), radius)
        lip = np.where(seen, np.exp(-((inside - 0.035) / 0.05) ** 2), lip)
        depth = np.where(seen, np.clip(inside / 0.24, 0, 1), depth)
        pending &= ~seen
    # Infla el medio y afina las puntas.
    belly = 1 + 0.10 * np.cos(s * math.pi / 2) - 0.25 * smooth(np.abs(s), 0.86, 1.0)
    end = np.sqrt(np.clip(1 - smooth(np.abs(s), 0.965, 1.0) ** 2, 0.002, 1))
    return (radius * belly + noise(W, H, 5, 3, seed + 2) * 0.00022) * end, lip, depth, s, a


def bake_look(name, seed):
    r, lip, depth, s, a = dough(seed)
    big = blur(r, 9, 7)
    # Hojaldre: hilachas finas que siguen la vuelta, ampollitas y algún quiebre del almíbar.
    flake = noise(W, H, 150, 12, seed + 3)
    fine = noise(W, H, 300, 130, seed + 4)
    blister = smooth(noise(W, H, 60, 40, seed + 5), 0.9, 2.3)
    cloud = noise(W, H, 7, 6, seed + 6)
    # La cáscara se cuartea finita al enfriarse.
    crack = lambda fx, fy, n: np.exp(-(noise(W, H, fx, fy, n) / 0.07) ** 2)
    cracks = np.maximum(crack(34, 13, seed + 7), 0.7 * crack(70, 30, seed + 8)) * smooth(noise(W, H, 9, 9, seed + 9), -0.6, 1.0)
    height = (r - blur(r, 20, 15)) / 0.0013 + flake * 0.09 + fine * 0.06 + blister * 0.36 - cracks * 0.34
    # El horno dora lo que sobresale; el pliegue que quedó tapado sigue claro.
    step = blur(r, 5, 4) - blur(r, 26, 20)
    top = 0.5 - 0.5 * np.cos(a)
    toast = 0.43 + np.clip(step / 0.0013, -1, 1) * 0.20 + lip * 0.05 + cloud * 0.065 + flake * 0.030 + fine * 0.024 + blister * 0.12
    toast += 0.10 * smooth(np.abs(s), 0.76, 1.0) + 0.06 * top + 0.10 * (1 - smooth(top, 0.0, 0.22)) - cracks * 0.10
    rgb = ramp(np.clip(toast, 0, 1), [(0, "#f8e3b0"), (0.18, "#f2cd86"), (0.36, "#e6ab54"), (0.54, "#cf8736"), (0.74, "#a86020"), (1, "#713a13")])
    rough = np.clip(0.50 + flake * 0.03 + fine * 0.03 - blister * 0.08 + cloud * 0.05 + cracks * 0.12 + 0.25 * (1 - smooth(top, 0.0, 0.2)), 0.3, 0.9)
    mat = material(name, rough=0.5, coat=0.34, coat_rough=0.24, maps={
        "color": image(name + "_c", rgb),
        "rough": image(name + "_r", rough, True),
        "normal": image(name + "_n", normal_from_height(height, 0.8), True)})
    return big, mat


ROWS, SIDES = 128, 52
def medialuna(name, look, place, turn, tilt=(0.0, 0.0), size=1.0, bend=1.0):
    """Curva el rollo en media luna y lo apoya: abajo se aplasta con su propio peso."""
    radius, mat = look
    parent = empty(name, place)
    parent.rotation_euler = (*tilt, turn)
    verts = []
    for i in range(ROWS + 1):
        t = i / ROWS
        col = min(W - 1, int(t * W))
        angle = (t - 0.5) * SPAN * bend
        arc = ARC / bend
        out = Vector((math.sin(angle), math.cos(angle), 0))
        center = Vector((out.x * arc, out.y * arc - arc * 0.62, 0))
        for j in range(SIDES):
            a = 2 * math.pi * j / SIDES
            r = radius[int(j / SIDES * H) % H, col]
            # La costura queda abajo; `a` crece hacia afuera de la luna.
            y, z = math.sin(a) * r, -math.cos(a) * r * 0.9
            floor = -0.0118
            if z < floor + 0.004:
                z = floor + 0.004 * math.exp((z - floor - 0.004) / 0.004) if z > floor - 0.03 else floor
            verts.append((center + out * y + Vector((0, 0, z - floor))) * size)
    faces, uvs = [], []
    for i in range(ROWS):
        for j in range(SIDES):
            k = (j + 1) % SIDES
            faces.append([i * SIDES + j, (i + 1) * SIDES + j, (i + 1) * SIDES + k, i * SIDES + k])
            uvs.append([(i / ROWS, j / SIDES), ((i + 1) / ROWS, j / SIDES), ((i + 1) / ROWS, (j + 1) / SIDES), (i / ROWS, (j + 1) / SIDES)])
    for ring in (list(range(SIDES)), [ROWS * SIDES + j for j in range(SIDES)][::-1]):
        faces.append(ring)
        uvs.append([(0.01, 0.5)] * SIDES)
    obj = build(name + "_masa", verts, faces, uvs, mat, parent, weighted=False)
    fix_normals(obj)
    return obj


# ------------------------------------------------------------------- el plato
s = 1024
speck = smooth(noise(s, s, 150, 150, 21), 2.35, 2.9)
cloudy = noise(s, s, 8, 8, 22)
glaze = ramp(0.5 + cloudy * 0.09, [(0, "#d9cfbb"), (0.5, "#e6ddcb"), (1, "#f1eadb")]) * (1 - speck * 0.55)[..., None]
glaze[..., 2] *= 1 - speck * 0.12
ceramic = material("loza", rough=0.3, coat=0.3, coat_rough=0.12, maps={
    "color": image("loza_c", glaze),
    "normal": image("loza_n", normal_from_height(cloudy * 0.6 + noise(s, s, 60, 60, 23) * 0.12, 0.10), True)})
clay = material("barro", rough=0.72, maps={
    "color": image("barro_c", ramp(0.5 + noise(512, 512, 40, 6, 24) * 0.14, [(0, "#7d5637"), (1, "#b08258")]))})
R = 0.108
turned = lambda points, steps: fillet(points, steps)[::-1]
revolve("plato", turned([(0, 0.0052), (0.03, 0.0052), (0.068, 0.0052, 0.02), (0.088, 0.0095, 0.02), (R - 0.0022, 0.0172)], 6), ceramic, seg=128, repeat=(6, 0.11))
revolve("plato_borde", turned([(R - 0.0024, 0.0171), (R - 0.0004, 0.0182, 0.0012), (R + 0.0006, 0.0168, 0.001), (R - 0.0004, 0.0152)], 3), clay, seg=128, repeat=(10, 0.02))
revolve("plato_abajo", turned([(R - 0.0006, 0.0154), (0.09, 0.0062, 0.015), (0.066, 0.0026, 0.004), (0.064, 0, 0.001), (0.058, 0, 0.001), (0.057, 0.0024)], 4), ceramic, seg=96, repeat=(6, 0.11))

# --------------------------------------------------------------- las medialunas
looks = [bake_look("medialuna_a", 11), bake_look("medialuna_b", 47)]
BED = 0.0050
medialuna("uno", looks[0], (-0.038, 0.028, BED), 0.55, (0.03, 0.02), 1.08, 1.0)
medialuna("dos", looks[1], (0.042, 0.022, BED), -0.75, (0.02, -0.03), 1.05, 1.04)
medialuna("tres", looks[1], (0.004, -0.048, BED), 2.95, (-0.02, 0.0), 1.10, 0.96)
medialuna("cuatro", looks[0], (0.002, 0.006, BED + 0.0305), 1.75, (0.10, -0.07), 1.06, 1.02)

# Miguitas de hojaldre que se fueron soltando.
rng = np.random.default_rng(6)
crumbs = material("miga", "#c98f45", rough=0.6)
verts, faces, uvs = [], [], []
for _ in range(26):
    way, far = rng.random() * 2 * math.pi, 0.062 + rng.random() * 0.026
    size = 0.0007 + rng.random() ** 2 * 0.0019
    lift = 0.0054 + max(0, far - 0.068) * 0.2
    n = len(verts)
    spin = rng.random() * 6.28
    corners = [(math.cos(spin + q) * size * (0.6 + rng.random() * 0.6), math.sin(spin + q) * size * (0.4 + rng.random() * 0.4)) for q in (0, 1.4, 2.9, 4.4)]
    for x, y in corners:
        verts.append((math.cos(way) * far + x, math.sin(way) * far + y, lift + rng.random() * 0.0006))
    verts.append((math.cos(way) * far, math.sin(way) * far, lift + size * 0.55))
    for i in range(4):
        faces.append([n + i, n + (i + 1) % 4, n + 4]); uvs.append([(0, 0), (1, 0), (0.5, 1)])
fix_normals(build("migas", verts, faces, uvs, crumbs, weighted=False))

occlude()
export("medialunas", 84)
