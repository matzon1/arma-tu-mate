"""Texturas de yerba: miles de fragmentos modelados y fotografiados desde arriba.

`yerba-fina`: molienda uruguaya, casi polvo. `yerba-gruesa`: argentina, con hoja y palo.
La superficie del mate cebado está en `espuma.py` y la del vaso de tereré, en `terere.py`.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from granos import *

rng = np.random.default_rng(4)
clump = noise(256, 256, 14, 14, 30) * 0.6 + noise(256, 256, 40, 40, 31) * 0.4


def pile(count, depth, relief):
    """Alturas con montoncitos: junto con `scatter`, un relieve natural."""
    return rng.random(count) * depth + relief


# ---------------------------------------------------- fina: 1 lado = 2 cm
setup()
greens = ["#a5a25c", "#b3ad6a", "#97964f", "#c0b67c", "#87894a", "#aaa464"]
n = 60000
s = (0.0030 + rng.random(n) ** 3 * 0.0110)[:, None]
dust = scatter([crumb(rng) for _ in range(6)], n, s * (0.7 + rng.random((n, 3)) * 0.6), pick(rng, greens, n, 0.09),
               pile(n, 0.03, 0), rng, 0.6)
m = 2600
s = (0.010 + rng.random(m) ** 2 * 0.030)[:, None]
bits = scatter([shard(rng) for _ in range(8)], m, s * np.array([[1, 0.7, 0.35]]), pick(rng, greens + ["#74773a", "#d2c78e", "#5f6430"], m, 0.16),
               0.02 + rng.random(m) * 0.016, rng, 0.5)
shoot("yerba-fina", [floor(linear(["#8c9150"])[0]), dust, bits])

# -------------------------------------------------- gruesa: 1 lado = 4 cm
setup()
leaf = ["#7c7c38", "#8d8842", "#9d964f", "#676b2e", "#ada263", "#85823d", "#5a5f2a", "#b6aa70"]
n = 30000
s = (0.003 + rng.random(n) ** 3 * 0.008)[:, None]
dust = scatter([crumb(rng) for _ in range(5)], n, s * (0.6 + rng.random((n, 3)) * 0.6), pick(rng, leaf, n), rng.random(n) * 0.02, rng, 0.6)
m = 4200
s = (0.012 + rng.random(m) ** 1.5 * 0.052)[:, None]
leaves = scatter([shard(rng, 7) for _ in range(14)], m, s * np.column_stack([np.ones(m), 0.45 + rng.random(m) * 0.4, np.full(m, 0.12)]),
                 pick(rng, leaf, m, 0.16), 0.01 + rng.random(m) * 0.045, rng, 0.32)
k = 46
sticks = scatter([stick(rng) for _ in range(5)], k, np.column_stack([0.04 + rng.random(k) * 0.08, 0.010 + rng.random(k) * 0.009,
                 0.010 + rng.random(k) * 0.008]), pick(rng, ["#c2ab72", "#b39a5e", "#a88f58", "#cdbb88"], k), 0.035 + rng.random(k) * 0.022, rng, 0.12)
shoot("yerba-gruesa", [floor(linear(["#3f471c"])[0]), dust, leaves, sticks])
