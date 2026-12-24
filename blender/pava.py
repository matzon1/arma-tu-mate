"""Pava eléctrica cebadora: cuerpo de acero, pico cuello de cisne y base con luz."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

reset()
steel = brushed_steel(rough=0.21, seed=40, aniso=0)
polished = material("acero_pico", "#c9cbcc", metal=1, rough=0.2)
plastic = material("plastico", "#17181a", rough=0.46, maps={
    "normal": image("plastico_n", normal_from_height(noise(512, 512, 200, 200, 9), 0.05), True)})
light = material("luz", "#ff8a2b", rough=0.4, emit=(1, 0.32, 0.06))
V3 = Vector

base = empty("base")
revolve("base_disco", fillet([(0, 0), (0.078, 0, 0.002), (0.081, 0.003, 0.002), (0.081, 0.015, 0.004), (0.074, 0.0195, 0.002),
                              (0.05, 0.02), (0, 0.02)], 5), plastic, seg=160, parent=base, repeat=(10, 0.04))
button = fillet([(0, 0.0016), (0.0036, 0.0016, 0.0006), (0.0042, 0, 0.0004), (0.0042, -0.001)], 3)
for i, a in enumerate((-22, 0, 22)):
    r = math.radians(-90 + a)
    knob = revolve(f"boton_{i}", button, polished, seg=40, parent=base)
    knob.location = (0.0808 * math.cos(r), 0.0808 * math.sin(r), 0.0092)
    knob.rotation_euler = (math.pi / 2, 0, r + math.pi / 2)

pot = empty("jarra")
revolve("cuerpo", fillet([(0, 0.0235), (0.069, 0.0235, 0.002), (0.0735, 0.0215, 0.0015), (0.0755, 0.0245, 0.002),
                          (0.0745, 0.04, 0.04), (0.0585, 0.158, 0.01), (0.0545, 0.1665, 0.003), (0.047, 0.1675)], 8),
        steel, seg=192, parent=pot, repeat=(2, 0.12))
revolve("luz_aro", fillet([(0.070, 0.0185), (0.0722, 0.0185, 0.0004), (0.0722, 0.0225, 0.0004), (0.070, 0.0225)], 3),
        light, seg=160, parent=pot)
revolve("tapa", fillet([(0.0475, 0.166), (0.0495, 0.1665, 0.0008), (0.0495, 0.169, 0.0012), (0.044, 0.172, 0.006),
                        (0.012, 0.1755, 0.004), (0.0065, 0.18, 0.002), (0.0068, 0.184, 0.002), (0.0125, 0.188, 0.002),
                        (0.0135, 0.193, 0.003), (0.009, 0.1965, 0.003), (0, 0.197)], 5),
        plastic, seg=128, parent=pot, repeat=(8, 0.04))

neck = catmull([V3(p) for p in [(-0.060, 0, 0.052), (-0.080, 0, 0.053), (-0.099, 0, 0.064), (-0.111, 0, 0.088),
                                (-0.118, 0, 0.118), (-0.126, 0, 0.148), (-0.139, 0, 0.169), (-0.155, 0, 0.176),
                                (-0.166, 0, 0.173)]], 12)
size = lambda t: (0.0118 - 0.0062 * smooth(np.float64(t), 0.05, 0.8),) * 2
tube("pico", neck, size, polished, sides=40, parent=pot, caps=False)
tube("pico_boca", [neck[-1] - (neck[-1] - neck[-2]).normalized() * 0.0006, neck[-1]],
     lambda t: (0.0048, 0.0048), material("hueco", "#0a0a0a", rough=0.8), sides=32, parent=pot)
revolve_seat = fillet([(0.0125, -0.004), (0.0165, 0.0, 0.002), (0.0135, 0.004, 0.002), (0.0112, 0.0045)], 5)
seat = revolve("pico_union", revolve_seat, polished, seg=64, parent=pot)
seat.location, seat.rotation_euler = (-0.0705, 0, 0.0525), (0, -math.pi / 2, 0)

grip = catmull([V3(p) for p in [(0.052, 0, 0.157), (0.075, 0, 0.167), (0.100, 0, 0.169), (0.1185, 0, 0.158),
                                (0.124, 0, 0.136), (0.1205, 0, 0.105), (0.114, 0, 0.078), (0.110, 0, 0.064)]], 12)
def grip_size(t):
    k = 1 if t < 0.95 else math.sqrt(max(1 - ((t - 0.95) / 0.05) ** 2, 0.02))
    return (0.0085 + 0.0025 * math.sin(math.pi * t)) * k, (0.0062 + 0.0012 * math.sin(math.pi * t)) * k
tube("manija", grip, grip_size, plastic, sides=40, parent=pot, square=0.65, uv=(1, 0.04))
pieces = lambda root: [o for o in root.children_recursive if o.type == "MESH"]
occlude([(pieces(base), []), (pieces(pot), pieces(base))])
export("pava")
