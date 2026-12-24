"""Termo de acero cepillado con tapón cebador y pico rojo volcable."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

reset()
steel = brushed_steel(rough=0.2, aniso=0)
speck = noise(512, 512, 200, 200, 9)
plastic = material("plastico", "#17181a", rough=0.5, maps={
    "normal": image("plastico_n", normal_from_height(speck, 0.05), True)})
red = material("rojo", "#a3142c", rough=0.32, coat=0.3)
dark = material("hueco", "#050505", rough=0.9)
R = 0.043

body = empty("cuerpo")
revolve("camisa", fillet([
    (0, 0.0015), (R - 0.004, 0.0015, 0.001), (R - 0.0035, 0, 0.0015), (R - 0.0008, 0.0008, 0.002),
    (R - 0.0004, 0.0155, 0.0012), (R - 0.0012, 0.0172, 0.0010), (R, 0.0189, 0.0012),
    (R, 0.222, 0.03), (R - 0.0012, 0.236, 0.001), (R - 0.003, 0.238), (0.03, 0.238)], 8),
    steel, seg=192, parent=body, repeat=(2, 0.12))
revolve("collar", fillet([
    (0.0385, 0.2355), (R - 0.0002, 0.2355, 0.0008), (R + 0.0008, 0.238, 0.0008), (R + 0.0008, 0.2585, 0.002),
    (0.0408, 0.2602, 0.0008), (0.0403, 0.2625, 0.0005), (0.0392, 0.2628, 0.0004), (0.0392, 0.264, 0.0004),
    (0.0402, 0.2648, 0.0005), (0.0402, 0.2658, 0.0005), (0.0392, 0.2666, 0.0004), (0.0392, 0.2678, 0.0004),
    (0.0402, 0.2686, 0.0005), (0.0402, 0.2696, 0.0005), (0.0392, 0.2704, 0.0004), (0.0392, 0.2735, 0.0014),
    (0.031, 0.2738, 0.0012), (0.030, 0.262)], 4), plastic, seg=128, parent=body, repeat=(6, 0.04))
revolve("ampolla", [(0.0304, 0.268), (0.0296, 0.25), (0.028, 0.18), (0, 0.17)],
        material("interior", "#9a9da0", metal=1, rough=0.25), seg=96, parent=body)

V3 = Vector
handle = catmull([V3(p) for p in [(0.040, 0, 0.2475), (0.052, 0, 0.2478), (0.0615, 0, 0.2462),
                                  (0.0668, 0, 0.2395), (0.0682, 0, 0.226), (0.0682, 0, 0.19),
                                  (0.0676, 0, 0.155), (0.0668, 0, 0.142)]], 12)
def handle_size(t):
    k = 1 if t < 0.96 else math.sqrt(max(1 - ((t - 0.96) / 0.04) ** 2, 0.02))
    return 0.0092 * k, (0.0052 if t < 0.2 else 0.0046) * k
tube("manija", handle, handle_size, plastic, sides=40, parent=body, square=0.55, uv=(1, 0.04))

stopper = empty("tapon", (0, 0, 0.274))
ribs = 60
revolve("anillo", fillet([(0.02, 0), (0.0338, 0, 0.0008), (0.0342, 0.0012, 0.0006), (0.0342, 0.0098, 0.0008),
                          (0.0328, 0.0112)], 3), plastic, seg=ribs * 8, parent=stopper, repeat=(6, 0.04),
        wobble=lambda a, z: -0.0011 * smooth(np.float64(math.cos(a * ribs)), 0.35, 0.75) if 0.001 < z < 0.0102 else 0)
revolve("tapa", fillet([(0.0315, 0.0105), (0.0315, 0.0128, 0.0004), (0.0345, 0.0132, 0.0008), (0.0345, 0.0232, 0.0022),
                        (0.0325, 0.0238, 0.001), (0.0318, 0.0232, 0.0006), (0, 0.0234)], 5),
        plastic, seg=128, parent=stopper, repeat=(6, 0.04))
# La rosca que entra en el cuello. El hilo sube un paso por vuelta, igual que en `src/game/stopper.ts`:
# así, al desenroscar, se lo ve salir del cuello y no queda aire entre las dos piezas.
PITCH, PLUG = 0.0042, 0.0235
def helix(radius, bottom, top, start=0.0):
    turns = (top - bottom) / PITCH
    count = int(turns * 48)
    angle = lambda i: start + 2 * math.pi * turns * i / count
    return [V3((radius * math.cos(angle(i)), radius * math.sin(angle(i)), bottom + (top - bottom) * i / count)) for i in range(count + 1)]
fade = lambda w, d: lambda t: (w * min(1, t * 14 + 0.05, (1 - t) * 14 + 0.05), d * min(1, t * 14 + 0.05, (1 - t) * 14 + 0.05))
revolve("rosca", fillet([(0, -PLUG + 0.0012), (0.0225, -PLUG + 0.0012, 0.0004), (0.0228, -PLUG, 0.0005), (0.0258, -PLUG, 0.0012),
                         (0.0272, -PLUG + 0.0026, 0.0012), (0.0272, -0.0042, 0.0005), (0.0265, -0.0038, 0.0004), (0.0265, 0), (0.02, 0)], 5),
        plastic, seg=160, parent=stopper, repeat=(6, 0.04))
tube("rosca_hilo", helix(0.0274, -PLUG + 0.0042, -0.0058), fade(0.00095, 0.0013), plastic, sides=12, parent=stopper, side=(0, 0, 1))
rubber = material("junta", "#8d2430", rough=0.55)
revolve("rosca_junta", fillet([(0.0262, -0.0037), (0.0288, -0.0036, 0.0006), (0.0293, -0.0022, 0.0008), (0.0288, -0.0006, 0.0006), (0.0262, -0.0005)], 5),
        rubber, seg=128, parent=stopper)
tube("rosca_cuello", helix(0.0305, 0.2535, 0.2705), fade(0.0008, 0.0010), plastic, sides=10, parent=body, side=(0, 0, 1))
box("ranura", (0.034, 0.0135, 0.0012), (-0.011, 0, 0.0231), dark, bevel=0.0004, parent=stopper)

# Pico volcable: acostado apunta a -x; el juego lo levanta girándolo.
spout = empty("pico", (0.004, 0, 0.0238))
spout.parent = stopper
line = [V3((-0.0355 * i / 24, 0, 0.0012 + 0.0008 * math.sin(i / 24 * math.pi))) for i in range(25)]
tube("pico_rojo", line, lambda t: (0.0058 - 0.0008 * t, 0.0036), red, sides=36, parent=spout, square=0.5)
tube("pico_boca", [V3((-0.0354, 0, 0.0012)), V3((-0.0357, 0, 0.0012))], lambda t: (0.0034, 0.0019), dark,
     sides=24, parent=spout, square=0.6)

cup = empty("taza")
revolve("taza_acero", fillet([
    (0, 0.0665), (0.029, 0.0662, 0.02), (0.0412, 0.054, 0.016), (0.0433, 0.004, 0.001), (0.0433, 0.0022, 0.0005),
    (0.0418, 0.0022, 0.0005), (0.0418, 0.004, 0.001), (0.0398, 0.053, 0.015), (0.028, 0.0648, 0.018),
    (0, 0.065)], 12), brushed_steel("acero_taza", rough=0.2, seed=20, aniso=0.3), seg=192, parent=cup, repeat=(2, 0.12))
revolve("taza_goma", fillet([(0.0422, 0.0036), (0.0438, 0.0034, 0.0004), (0.0438, 0.0002, 0.0006), (0.0415, 0.0002, 0.0006),
                             (0.0415, 0.0036)], 4), plastic, seg=128, parent=cup, repeat=(6, 0.04))
pieces = lambda root: [o for o in root.children_recursive if o.type == "MESH"]
on_top = [o for o in pieces(stopper) if not o.name.startswith("rosca")]
occlude([(pieces(body), on_top), (pieces(stopper), []), (pieces(cup), [])])
export("termo")
