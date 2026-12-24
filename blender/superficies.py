"""Superficies de la cocina: maderas con veta calculada, revoque, piso y lino."""
from lib import *


def wood(name, size, meters, boards, palette, seed, rough=0.42, coat=0.0, ring=0.0042, joint=True, contrast=1.0):
    """Madera cortada de un tronco virtual: la veta sale de sus anillos.

    `size`: píxeles (ancho, largo). `meters`: lo que cubre. La fibra corre en V.
    """
    w, h = size
    across, along = meters
    rng = np.random.default_rng(seed)
    x = (np.arange(w) + 0.5) / w * across
    y = ((np.arange(h) + 0.5) / h * along)[:, None]
    warp = noise(w, h, 7 * across / 0.6, 3.0 * along, seed + 1)
    warp_fine = noise(w, h, 40 * across / 0.6, 9 * along, seed + 2)
    tone = np.zeros((h, w))
    early = np.zeros((h, w))
    tint = np.zeros((h, w))
    edge = np.ones((h, w))
    wide = across / boards
    for b in range(boards):
        cols = slice(round(b * w / boards), round((b + 1) * w / boards))
        local = x[cols][None, :] - (b + 0.5) * wide
        # El corazón del tronco pasa cerca de la tabla y se va alejando: arma las "catedrales".
        k = rng.uniform(1.5, 3.2)
        shift = rng.uniform(-0.45, 0.45) * wide + 0.010 * np.sin(y * k + rng.uniform(0, 6))
        depth = rng.uniform(0.012, 0.03) + rng.uniform(0.018, 0.05) * (1 + np.sin(y * rng.uniform(1.4, 2.6) + rng.uniform(0, 6)))
        r = np.hypot(local - shift, depth) + warp[:, cols] * 0.0022 + warp_fine[:, cols] * 0.00035
        turns = r / ring
        index = np.floor(turns).astype(int)
        frac = turns - index
        strength = rng.uniform(0.45, 1.0, 400)[index % 400]
        late = smooth(frac, 0.25, 0.93) * (1 - smooth(frac, 0.95, 1.0))
        tone[:, cols] = late * strength
        early[:, cols] = 1 - smooth(frac, 0.05, 0.45)
        tint[:, cols] = rng.normal(0, 1)
        if joint:
            # Las puntas del atlas son cantos a la vista: ahí no hay unión.
            gap = np.minimum(local + wide / 2 + (b == 0), wide / 2 - local + (b == boards - 1))
            edge[:, cols] = smooth(gap, 0.0001, 0.0009)
    px = w / across  # píxeles por metro
    fibre = noise(w, h, 0.42 * w, 5 * along, seed + 3)
    streak = noise(w, h, 90 * across, 1.6 * along, seed + 4)
    cloud = noise(w, h, 5 * across, 2.5 * along, seed + 5)
    pores = smooth(noise(w, h, 0.30 * w, 70 * along, seed + 6), 1.5, 2.4) * (0.35 + 0.65 * early)
    t = 0.40 + contrast * ((tone - 0.4) * 0.30 + fibre * 0.035 + streak * 0.05) + cloud * 0.03 + tint * 0.045
    rgb = ramp(np.clip(t, 0, 1), palette)
    rgb *= (1 - pores * 0.34)[..., None] * (0.45 + 0.55 * edge)[..., None]
    r = rough + pores * 0.2 - tone * 0.05 + fibre * 0.012 + cloud * 0.015
    height = -pores * 0.9 + fibre * 0.10 + tone * 0.25 - (1 - edge) * 5
    return material(name, rough=rough, coat=coat, coat_rough=0.25, maps={
        "color": image(name + "_c", rgb),
        "rough": image(name + "_r", r, True),
        "normal": image(name + "_n", normal_from_height(height, 0.25), True)})


OAK = [(0, "#cdaa80"), (0.35, "#b5916a"), (0.65, "#987350"), (1, "#725236")]
WALNUT = [(0, "#90704f"), (0.35, "#73563e"), (0.65, "#573f2d"), (1, "#38271c")]


def oak_table():
    return wood("roble", (2048, 4096), (0.84, 1.52), 6, OAK, 11, rough=0.36)


def oak():
    return wood("roble_liso", (1024, 2048), (0.42, 0.9), 1, OAK, 23, rough=0.45, joint=False)


def walnut_veneer():
    return wood("nogal", (2048, 2048), (0.62, 0.9), 1, WALNUT, 31, rough=0.42, ring=0.0055, joint=False, contrast=0.9)


def plaster(color="#d9cbb4"):
    n = 2048
    trowel = noise(n, n, 9, 5, 40) * 0.6 + noise(n, n, 30, 22, 41) * 0.4
    grain = noise(n, n, 420, 420, 42)
    cloud = noise(n, n, 3, 3, 43) * 0.6 + noise(n, n, 11, 11, 44) * 0.4
    base = ramp(np.zeros((n, n)), [(0, color), (1, color)])
    return material("pared", rough=0.9, maps={
        "color": image("pared_c", base * (1 + cloud * 0.018 + grain * 0.006)[..., None]),
        "normal": image("pared_n", normal_from_height(trowel * 5 + grain * 0.35, 0.16), True)})


def tiles():
    """Baldosas de barro grandes y lisas, 4 x 4 por textura (1,36 m)."""
    n, k = 2048, 4
    rng = np.random.default_rng(50)
    yy, xx = np.mgrid[0:n, 0:n] / n * k
    fx, fy = xx - np.floor(xx), yy - np.floor(yy)
    wobble = noise(n, n, 24, 24, 51) * 0.0022
    gap = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)) + wobble
    face = smooth(gap, 0.010, 0.022)
    ident = (np.floor(yy) * k + np.floor(xx)).astype(int)
    t = 0.45 + rng.normal(0, 0.11, k * k)[ident] + noise(n, n, 10, 10, 52) * 0.05 + noise(n, n, 60, 60, 53) * 0.03
    clay = ramp(np.clip(t, 0, 1), [(0, "#c99f7d"), (0.5, "#b08163"), (1, "#8f6249")])
    grout = ramp(0.5 + noise(n, n, 200, 200, 54) * 0.06, [(0, "#a8998a"), (1, "#8d8073")])
    rgb = clay * face[..., None] + grout * (1 - face)[..., None]
    height = face * 3 + noise(n, n, 14, 14, 55) * 0.5 + noise(n, n, 300, 300, 56) * 0.05
    return material("piso", rough=0.5, maps={
        "color": image("piso_c", rgb), "rough": image("piso_r", 0.85 - face * 0.38 + noise(n, n, 20, 20, 57) * 0.03, True),
        "normal": image("piso_n", normal_from_height(height, 0.28), True)})


def linen(color="#e6dcc9"):
    """Tejido a tela: 1 lado = 6 cm."""
    n, k = 1024, 72
    yy, xx = np.mgrid[0:n, 0:n] / n * k
    slub_x, slub_y = noise(n, n, 60, 2, 60) * 0.12, noise(n, n, 2, 60, 61) * 0.12
    over = (np.floor(xx) + np.floor(yy)) % 2
    a = np.sin((xx % 1) * math.pi) ** 0.7
    b = np.sin((yy % 1) * math.pi) ** 0.7
    height = np.where(over > 0, a, b * 0.92) + slub_x + slub_y
    rgb = ramp(np.zeros((n, n)), [(0, color), (1, color)]) * (0.80 + 0.22 * height)[..., None]
    return material("lino", rough=0.95, maps={
        "color": image("lino_c", rgb), "normal": image("lino_n", normal_from_height(height, 1.1), True)})
