"""Tres bombillas. Origen: donde el tubo cruza la superficie de la yerba."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

V3 = Vector
at = lambda pts: [V3((x, 0, z)) for x, z in pts]


def ring_on(path, t, radius, height, mat, name):
    """Virola ajustada al tubo en el punto `t`."""
    i = int(t * (len(path) - 1))
    direction = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
    profile = fillet([(radius * 0.7, -height), (radius, -height * 0.7, height * 0.5), (radius, height * 0.7, height * 0.5),
                      (radius * 0.7, height)], 6)
    ring = revolve(name, profile, mat, seg=40)
    ring.location = path[i]
    ring.rotation_mode = "QUATERNION"
    ring.rotation_quaternion = direction.to_track_quat("Z", "Y")


def holes(path, radius, spots, size, mat):
    """Agujeritos del filtro. `spots`: (lugar a lo largo, ángulo alrededor), sobre un caño como el de `tube`."""
    side = V3((0, 1, 0))
    for k, (t, angle) in enumerate(spots):
        i = int(t * (len(path) - 1))
        tangent = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        normal = side.cross(tangent).normalized()
        w, d = radius(t)
        c, s = math.cos(angle), math.sin(angle)
        out = (side * (c / w) + normal * (s / d)).normalized()
        dot = revolve(f"agujero_{k}", [(0, 0.00012), (size * 0.8, 0.0001), (size, -0.0002)], mat, seg=14)
        dot.location = path[i] + side * (c * w) + normal * (s * d)
        dot.rotation_mode = "QUATERNION"
        dot.rotation_quaternion = out.to_track_quat("Z", "Y")


def flat_spots(rows, width):
    """Filas de agujeros en las dos caras de una paleta. `rows`: (lugar, cuántos); `width`: parte del ancho."""
    spots = []
    for t, count in rows:
        for j in range(count):
            u = 0 if count == 1 else (j / (count - 1) * 2 - 1) * width
            spots += [(t, math.acos(u)), (t, -math.acos(u))]
    return spots


# ------------------------------------- camionera: gruesa, con codo y cuchara
reset()
steel = material("acero", "#d0d1d1", metal=1, rough=0.15)
hole = material("agujero", "#0c0c0b", rough=0.9)
# La cuchara apoya en el fondo del mate, que está 6,3 cm por debajo de la yerba.
path = catmull(at([(0.0091, -0.0322), (0.0143, -0.0160), (0.0195, 0.0), (0.0320, 0.040), (0.0445, 0.080), (0.0520, 0.1040),
                   (0.0590, 0.1210), (0.0690, 0.1325), (0.0820, 0.1400), (0.0960, 0.1440), (0.1070, 0.1455)]), 14)
def stem(t):
    flat = smooth(np.float64(t), 0.84, 1.0)
    return 0.0043 + 0.0009 * flat, 0.0043 - 0.0021 * flat
tube("tubo", path, stem, steel, sides=36, uv=(1, 0.06))
tip = path[-1] - path[-2]
tube("boca", [path[-1] - tip * 0.1, path[-1] + tip.normalized() * 0.0002], lambda t: (0.0038, 0.0010), hole, sides=24)
for k, t in enumerate((0.515, 0.535, 0.555)):
    ring_on(path, t, 0.0052, 0.0013, steel, f"virola_{k}")
ring_on(path, 0.47, 0.0049, 0.0055, steel, "manga")
spoon = [path[0] + (path[0] - path[6]).normalized() * d for d in np.linspace(-0.006, 0.030, 26)]
blade = lambda t: (0.0045 + 0.0062 * smooth(np.float64(t), 0.1, 0.55), 0.0043 - 0.0017 * t)
tube("cuchara", spoon, round_ends(blade, 0.09), steel, sides=36)
holes(spoon, blade, flat_spots([(0.44, 3), (0.54, 4), (0.64, 5), (0.74, 4), (0.84, 3)], 0.66), 0.00075, hole)
export("bombilla-camionera")

# ----------------------------- tradicional: fina, curva, boquilla de bronce
reset()
w, h = 512, 1024
age = noise(w, h, 5, 9, 21)
lines = noise(w, h, 3, 200, 22)
silver = material("alpaca", metal=1, rough=0.34, maps={
    "color": image("alpaca_c", ramp(0.6 - smooth(age, 0, 2.2) * 0.35 + lines * 0.05, [(0, "#6b6459"), (0.6, "#b7b1a5"), (1, "#dcd8cf")])),
    "rough": image("alpaca_r", 0.32 + smooth(age, 0, 2) * 0.14 + lines * 0.02, True)})
bronze = material("bronce", "#8a6238", metal=1, rough=0.36)
path = catmull(at([(0.006, -0.060), (0.0150, -0.022), (0.0205, 0.0), (0.0270, 0.022), (0.0345, 0.042), (0.0450, 0.060),
                   (0.0585, 0.0755), (0.0740, 0.0890), (0.0900, 0.1020), (0.1010, 0.1110)]), 14)
cut = int(len(path) * 0.80)
tube("tubo", path[: cut + 2], lambda t: (0.0036 - 0.0004 * t,) * 2, silver, sides=32, uv=(1, 0.09))
tube("boquilla", path[cut:], lambda t: (0.0040 + 0.0008 * smooth(np.float64(t), 0.3, 1), 0.0039 - 0.0011 * smooth(np.float64(t), 0.3, 1)),
     bronze, sides=32)
end = path[-1] - path[-2]
tube("boca", [path[-1] - end * 0.1, path[-1] + end.normalized() * 0.0002], lambda t: (0.0033, 0.0013),
     material("agujero", "#0c0c0b", rough=0.9), sides=24)
for k, (t, r, s) in enumerate([(0.795, 0.0050, 0.0016), (0.765, 0.0045, 0.0010), (0.745, 0.0043, 0.0008), (0.36, 0.0044, 0.0010)]):
    ring_on(path, t, r, s, bronze if k in (0, 3) else silver, f"virola_{k}")
# Filtro de coco: la bocha calada que va enterrada en la yerba.
coco = [path[0] + (path[14] - path[0]).normalized() * d for d in np.linspace(-0.004, 0.022, 30)]
bulb = lambda t: (0.0076, 0.0076)
tube("coco", coco, round_ends(bulb, 0.42), silver, sides=40, uv=(2, 0.03))
swell = round_ends(bulb, 0.42)
spots = [(t, (k + shift) / 12 * math.tau) for t, shift in ((0.22, 0), (0.36, 0.5), (0.5, 0), (0.64, 0.5), (0.78, 0))
         for k in range(12)]
holes(coco, swell, spots, 0.00068, material("calado", "#141210", rough=0.9))
ring_on(coco, 0.99, 0.0050, 0.0014, bronze, "cuello")
export("bombilla-tradicional")

# ------------------------------------------- tereré: sorbete recto de acero
reset()
steel = material("acero", "#c4c6c6", metal=1, rough=0.13)
path = catmull(at([(0.010, -0.075), (0.0185, -0.020), (0.0215, 0.0), (0.0295, 0.052), (0.0350, 0.086), (0.0415, 0.1060),
                   (0.0520, 0.1250), (0.0640, 0.1430)]), 16)
tube("tubo", path[9:], lambda t: (0.0046, 0.0046), steel, sides=36, caps=False)
# Paleta: la punta aplastada y calada que filtra la yerba.
paddle = [path[0].lerp(path[10], s) for s in np.linspace(0, 1, 34)]
def shovel(t):
    flat = 1 - smooth(np.float64(t), 0.5, 0.95)
    return 0.0046 + 0.0042 * flat, 0.0046 - 0.0019 * flat
def shovel_end(t):
    k = math.sqrt(max(1 - (1 - min(t / 0.13, 1)) ** 2, 0.0004))
    return shovel(t)[0] * k, shovel(t)[1] * k
tube("paleta", paddle, shovel_end, steel, sides=36)
holes(paddle, shovel, flat_spots([(0.16, 3), (0.25, 4), (0.34, 5), (0.43, 4), (0.52, 3)], 0.68), 0.0007,
      material("calado", "#121211", rough=0.9))
end = (path[-1] - path[-2]).normalized()
tube("borde", [path[-1] - end * 0.0012, path[-1] - end * 0.0006, path[-1] + end * 0.0004],
     lambda t: (0.0049, 0.0049), steel, sides=36, caps=False)
tube("boca", [path[-1] - end * 0.0006, path[-1] - end * 0.0002], lambda t: (0.0044, 0.0044),
     material("agujero", "#141413", rough=0.6), sides=32)
export("bombilla-terere")
