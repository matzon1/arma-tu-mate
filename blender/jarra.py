"""Jarra de vidrio óptico para el tereré, con el pico estirado y el asa pegada en caliente.

Sale el modelo `jarra.glb` (el material de vidrio lo pone el juego) y las dos fotos del jugo:
`jugo-color.webp`, contra el vidrio, y `jugo-tapa.webp`, la superficie con su espumita.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

V3 = Vector
reset()
glass = material("vidrio", "#e8f4ef", rough=0.02)

# Por dentro coincide con `JUG_INNER` en `src/world/objects/Jug.tsx`.
INNER = [(0.0502, 0.2262), (0.0478, 0.208), (0.046, 0.19), (0.0492, 0.152), (0.0572, 0.102), (0.0598, 0.062), (0.055, 0.026), (0.046, 0.0135), (0, 0.0115)]
OUTER = [(0, 0.0026), (0.034, 0.0022), (0.0405, 0), (0.0478, 0.0012), (0.0545, 0.0085), (0.0602, 0.026), (0.0634, 0.062), (0.0608, 0.102),
         (0.0526, 0.152), (0.0492, 0.19), (0.0508, 0.208), (0.0528, 0.2256)]
RIM = [(0.0526, 0.2274), (0.0515, 0.2279), (0.0505, 0.2273)]
smoothed = lambda points, per: [(p.x, p.y) for p in catmull([V3(p) for p in points], per)]
outer = smoothed(OUTER, 6)
profile = outer + RIM + smoothed(INNER, 5)
SEG, RIBS = 216, 18
body = revolve("vidrio", profile, glass, seg=SEG)

n_outer = sum(1 if r < 1e-6 else SEG for r, _ in outer)
for v in body.data.vertices:
    x, y, z = v.co
    r, a = math.hypot(x, y), math.atan2(y, x)
    if v.index < n_outer and r > 0.02:
        # Canaletas suaves: son las que quiebran la luz en franjas.
        depth = 0.00115 * float(smooth(np.float64(z), 0.006, 0.04)) * (1 - float(smooth(np.float64(z), 0.15, 0.205)))
        k = 1 + depth * math.cos(a * RIBS) / r
        x, y = x * k, y * k
    # El pico: el borde se estira hacia -x, se afina y baja apenas en la punta.
    toward = max(0.0, -math.cos(a)) if r > 1e-6 else 0
    up = float(smooth(np.float64(z), 0.172, 0.228))
    pull = toward ** 7 * up ** 1.4
    pinch = math.exp(-((abs(a) - 2.42) / 0.26) ** 2) * up * 0.0028
    x, y, z = x - pull * 0.0165, y * (1 - pull * 0.34) - math.copysign(pinch, y) * (r > 0.02), z + pull * 0.0012 + 0.0035 * toward ** 3 * up ** 3
    v.co = (x, y, z)

handle = catmull([V3(p) for p in [(0.0495, 0, 0.1965), (0.062, 0, 0.2035), (0.079, 0, 0.2035), (0.0945, 0, 0.19), (0.101, 0, 0.162),
                                  (0.0995, 0, 0.13), (0.0915, 0, 0.1), (0.0775, 0, 0.0795), (0.0625, 0, 0.071)]], 12)
def grip(t):
    """Más ancha donde se pega al cuerpo, como una gota aplastada."""
    pad = math.exp(-(t / 0.055) ** 2) + math.exp(-((1 - t) / 0.06) ** 2)
    return 0.0074 + 0.0042 * pad, 0.0048 + 0.0022 * pad
tube("manija", handle, grip, glass, sides=36, square=0.82)
export("jarra")

# ---------------------------------------------------------------- el jugo
S = bpy.context.scene
S.render.image_settings.file_format, S.render.image_settings.quality = "WEBP", 88
S.view_settings.view_transform = "Raw"
hexes = lambda *cs: np.array([[int(c[i : i + 2], 16) / 255 for i in (1, 3, 5)] for c in cs])
def save(name, rgb):
    image("j_" + name, np.clip(rgb, 0, 1), True).save_render(os.path.join(TEXTURES, name + ".webp"), scene=S)
    print("LISTO", name)

rng = np.random.default_rng(12)
def pulp(size, count, long, wide, seed, wrap=True):
    """Bolsitas de pulpa: gotas alargadas, cada una más clara o más oscura que el jugo."""
    out = np.zeros((size, size), np.float32)
    for x, y, a, l, w, tone in zip(rng.random(count) * size, rng.random(count) * size, rng.normal(math.pi / 2, 0.7, count),
                                   long * (0.4 + rng.random(count)), wide * (0.5 + rng.random(count)), rng.normal(0, 1, count)):
        R = int(l * 1.6) + 2
        gy, gx = np.mgrid[-R:R + 1, -R:R + 1]
        u, v = gx * math.cos(a) + gy * math.sin(a), -gx * math.sin(a) + gy * math.cos(a)
        blob = np.exp(-(u / l) ** 2 * 2.2 - (v / (w * (1.15 - 0.4 * np.clip(u / l, -1, 1)))) ** 2 * 2.2) * tone
        out[np.ix_((int(y) + np.arange(-R, R + 1)) % size, (int(x) + np.arange(-R, R + 1)) % size)] += blob.astype(np.float32)
    return out

s = 1024
base, light, deep = hexes("#f59d18", "#ffc552", "#dd7f08")
cloud = noise(s, s, 5, 5, 3) * 0.6 + noise(s, s, 14, 14, 4) * 0.4
# El jugo colado es parejo: la pulpa son hebras finitas y sueltas, no manchas.
grain = pulp(s, 9000, 8, 1.7, 1) * 0.42 + pulp(s, 1500, 15, 2.6, 2) * 0.5 + noise(s, s, 200, 200, 6) * 0.05
t = np.clip(cloud * 0.035 + grain * 0.66, -1, 1)[..., None]
save("jugo-color", np.where(t > 0, base + (light - base) * t, base + (deep - base) * -t))

yy, xx = (np.mgrid[0:s, 0:s] / (s - 1) - 0.5) * 2
rr = np.hypot(xx, yy)
froth = np.zeros((s, s), np.float32)
for i in range(5200):
    # Burbujitas: muchas contra el vidrio, pocas sueltas en el medio.
    edge = rng.random() < 0.8
    q, a = (1 - abs(rng.normal(0, 0.05)) if edge else math.sqrt(rng.random())), rng.random() * 2 * math.pi
    size = (2.2 + rng.random() ** 3 * 9) * (1 if edge else 0.8)
    cx, cy, R = (q * math.cos(a) + 1) * s / 2, (q * math.sin(a) + 1) * s / 2, int(size) + 2
    x0, y0 = int(cx) - R, int(cy) - R
    if x0 < 0 or y0 < 0 or x0 + 2 * R >= s or y0 + 2 * R >= s:
        continue
    gy, gx = np.mgrid[y0:y0 + 2 * R + 1, x0:x0 + 2 * R + 1]
    d = np.hypot(gx - cx, gy - cy) / size
    ring = np.exp(-((d - 0.82) / 0.2) ** 2) * 0.75 + np.exp(-(((gx - cx + size * 0.3) ** 2 + (gy - cy + size * 0.3) ** 2) / (size * 0.22) ** 2)) * 0.9
    patch = froth[y0:y0 + 2 * R + 1, x0:x0 + 2 * R + 1]
    np.maximum(patch, np.where(d < 1.25, ring, 0), out=patch)
foam = hexes("#ffe3a6")[0]
top = pulp(s, 2600, 13, 4, 5) * 0.34 + cloud * 0.2
t = np.clip(top, -1, 1)[..., None]
rgb = np.where(t > 0, base + (light - base) * t, base + (deep - base) * -t * 0.7)
k = np.clip(froth * 0.62 + smooth(rr, 0.86, 1.0) * 0.45, 0, 0.92)[..., None]
save("jugo-tapa", rgb + (foam - rgb) * k)
