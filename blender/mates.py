"""Mate argentino de aluminio torneado y camionero uruguayo de cuero."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

V3 = Vector
# ------------------------------------------------------------ argentino
reset()
w, h = 2048, 1024
turned = noise(w, h, 3, 300, 1)
bands = noise(w, h, 1.5, 28, 2)
patina = noise(w, h, 7, 9, 3) * 0.6 + noise(w, h, 40, 40, 4) * 0.4
nicks = smooth(noise(w, h, 260, 130, 5), 2.5, 3.3)
tone = np.clip(0.5 + bands * 0.09 + turned * 0.05 - smooth(patina, 0.2, 2) * 0.22 - nicks * 0.3, 0, 1)
metal = material("aluminio", metal=1, rough=0.36, maps={
    "color": image("aluminio_c", ramp(tone, [(0, "#6d6a64"), (0.5, "#b3b1ab"), (1, "#dad9d4")])),
    "rough": image("aluminio_r", 0.31 + turned * 0.025 + smooth(patina, 0, 2) * 0.16 + nicks * 0.1, True),
    "normal": image("aluminio_n", normal_from_height(turned * 0.8 + bands * 1.2 - nicks * 3, 0.06), True)})
inside = material("aluminio_adentro", "#6f6c64", metal=1, rough=0.6)
outer = [(0.0, 0.0), (0.029, 0.0), (0.0318, 0.0012), (0.0328, 0.0042), (0.0318, 0.0075), (0.0292, 0.0092),
         (0.0297, 0.0112), (0.0290, 0.0132), (0.0262, 0.0150), (0.0252, 0.0180), (0.0270, 0.0220), (0.0320, 0.0295),
         (0.0378, 0.0390), (0.0408, 0.0500), (0.0409, 0.0590), (0.0386, 0.0690), (0.0358, 0.0780), (0.0346, 0.0860),
         (0.0358, 0.0930), (0.0398, 0.0995), (0.0432, 0.1030), (0.0446, 0.1056), (0.0438, 0.1078), (0.0414, 0.1084),
         (0.0394, 0.1070), (0.0385, 0.1040)]
curve = [(p.x, p.y) for p in catmull(outer, 5)]
def groove(r, z):
    for g in (0.0545, 0.0565, 0.0815):
        r -= 0.0005 * math.exp(-((z - g) / 0.0005) ** 2)
    return r
dense = []
for (r0, z0), (r1, z1) in zip(curve, curve[1:]):
    for s in range(2):
        t = s / 2
        dense.append((r0 + (r1 - r0) * t, z0 + (z1 - z0) * t))
dense.append(curve[-1])
revolve("cuerpo", [(groove(r, z) if r > 0.034 and 0.04 < z < 0.09 else r, z) for r, z in dense], metal,
        seg=160, repeat=(1, 0.17))
revolve("interior", [(p.x, p.y) for p in catmull([(0.0386, 0.1045), (0.0355, 0.097), (0.0312, 0.084), (0.0328, 0.073),
        (0.0372, 0.06), (0.0365, 0.046), (0.028, 0.03), (0.012, 0.022), (0, 0.021)], 5)], inside, seg=96)
occlude()
export("mate-argentino")

# ------------------------------------------------------------ camionero
reset()
w = h = 1024
# Grano de cuero: celdas irregulares con surcos finos.
rng = np.random.default_rng(12)
n = 2600
pts = rng.random((n, 2))
yy, xx = np.mgrid[0:h, 0:w] / w
grid = 40
cells = [[[] for _ in range(grid)] for _ in range(grid)]
for px, py in pts:
    cells[int(py * grid)][int(px * grid)].append((px, py))
first, second = np.full((h, w), 9.0), np.full((h, w), 9.0)
step = w / grid
for gy in range(grid):
    for gx in range(grid):
        y0, y1, x0, x1 = (round(v * step) for v in (gy, gy + 1, gx, gx + 1))
        near = [(px + (gx + dx) // grid, py + (gy + dy) // grid) for dy in range(-2, 3) for dx in range(-2, 3)
                for px, py in cells[(gy + dy) % grid][(gx + dx) % grid]]
        near = np.array(near)
        d = np.sort(np.hypot(xx[y0:y1, x0:x1, None] - near[:, 0], yy[y0:y1, x0:x1, None] - near[:, 1]), axis=-1)
        first[y0:y1, x0:x1], second[y0:y1, x0:x1] = d[..., 0], d[..., 1]
grain = smooth(second - first, 0, 0.007)
fold = noise(w, h, 9, 9, 13)
leather = material("cuero", rough=0.5, coat=0.15, coat_rough=0.4, maps={
    "color": image("cuero_c", ramp(0.45 + grain * 0.35 + fold * 0.02, [(0, "#0b0a0a"), (1, "#211e1d")])),
    "rough": image("cuero_r", 0.56 - grain * 0.13 + fold * 0.03, True),
    "normal": image("cuero_n", normal_from_height(grain * 1.0 + fold * 0.15, 0.45), True)})
alpaca = material("alpaca", "#bdbab3", metal=1, rough=0.37)
cream = material("tiento", "#d8c49c", rough=0.7)
gourd = material("calabaza", rough=0.85, maps={"color": image("calabaza_c", ramp(
    0.5 + noise(512, 512, 5, 40, 14) * 0.13 + noise(512, 512, 60, 60, 15) * 0.06,
    [(0, "#4f3219"), (0.5, "#8b5f35"), (1, "#b98a55")]))})
body = [(0, 0.0075), (0.020, 0.0078), (0.034, 0.0135), (0.0455, 0.0290), (0.0500, 0.0470), (0.0490, 0.0640),
        (0.0455, 0.0800), (0.0440, 0.0900), (0.0452, 0.0968), (0.0440, 0.0982)]
revolve("cuerpo", [(p.x, p.y) for p in catmull(body, 10)], leather, seg=160, repeat=(5, 0.06))
revolve("tiento", fillet([(0.044, 0.0962), (0.0474, 0.0964, 0.0007), (0.0474, 0.0984, 0.0007), (0.044, 0.0986)], 5),
        cream, seg=128)
revolve("virola", fillet([
    (0.0400, 0.0860), (0.0408, 0.0862), (0.0410, 0.0982, 0.001), (0.0535, 0.0982, 0.0006), (0.0556, 0.0976, 0.0009),
    (0.0570, 0.0990, 0.0010), (0.0564, 0.1014, 0.0012), (0.0535, 0.1024, 0.002), (0.0418, 0.1022, 0.0014),
    (0.0400, 0.1002, 0.0012), (0.0398, 0.0860)], 7), alpaca, seg=192, repeat=(1, 0.05))
revolve("interior", [(p.x, p.y) for p in catmull([(0.0402, 0.0885), (0.0405, 0.082), (0.0420, 0.066), (0.0425, 0.048),
        (0.037, 0.030), (0.022, 0.018), (0, 0.015)], 6)], gourd, seg=96, repeat=(2, 0.12))
for i, degrees in enumerate((-90, 30, 150)):
    a = math.radians(degrees)
    out, across = V3((math.cos(a), math.sin(a), 0)), V3((-math.sin(a), math.cos(a), 0))
    path = [out * r + V3((0, 0, z)) for r, z in [(0.0474, 0.069), (0.0492, 0.057), (0.0496, 0.045), (0.0478, 0.033),
            (0.0452, 0.022), (0.0446, 0.013), (0.0462, 0.0055)]]
    def strap(t):
        tongue = math.sin(math.pi * min(1, t / 0.62)) ** 1.5 if t < 0.31 else 1 - smooth(np.float64(t), 0.3, 0.8) * 0.84
        return max(0.0215 * tongue, 0.0006), 0.0006 + 0.0019 * smooth(np.float64(t), 0, 0.3) + 0.0008 * t
    tube(f"pata_{i}", catmull(path, 10), strap, leather, sides=36, side=across, square=0.8, uv=(1, 0.06))
    ring = [out * 0.0466 + out * 0.0046 * math.cos(q) + across * 0 + V3((0, 0, 0.0056 + 0.0046 * math.sin(q)))
            for q in np.linspace(0, 2 * math.pi, 28)]
    ball = revolve(f"pie_{i}", [(0.0062 * math.sin(q), -0.0056 * math.cos(q)) for q in np.linspace(0, math.pi, 20)],
                   leather, seg=36, repeat=(1, 0.03))
    ball.location = out * 0.0468 + V3((0, 0, 0.0056))
occlude()
export("mate-camionero")
