"""Relieve del papel de los paquetes: quiebres largos, facetas y arruguitas.

    blender -b --factory-startup -P blender/papel.py

Escribe `public/textures/papel-normal.webp`, que se repite sin que se note el borde.
"""

from pathlib import Path

import bpy
import numpy as np

SIZE = 1024
OUT = Path(__file__).resolve().parent.parent / "public" / "textures" / "papel-normal.webp"
random = np.random.default_rng(11)

axis = (np.arange(SIZE) + 0.5) / SIZE
x, y = np.meshgrid(axis, axis)


def wrap(delta):
    """Distancia más corta en una hoja que se repite."""
    return delta - np.round(delta)


def crease(height, depth, length, width):
    """Un quiebre: filoso de un lado y tendido del otro, y se pierde en las puntas."""
    cx, cy, angle = random.random(), random.random(), random.random() * np.pi
    dx, dy = wrap(x - cx), wrap(y - cy)
    along = dx * np.cos(angle) + dy * np.sin(angle)
    bend = (random.random() - 0.5) * 1.6
    across = -dx * np.sin(angle) + dy * np.cos(angle) + bend * along**2
    fade = np.exp(-((along / length) ** 2) * 3)
    side = np.where(across > 0, np.exp(-across / width), np.exp(across / (width * 0.35)))
    height += depth * fade * side * random.choice([-1, 1])


def facets(cells, warp):
    """Papel aplastado: cada pedacito queda como un plano, con cantos entre uno y otro."""
    points = random.random((cells, 2))
    slopes = random.normal(size=(cells, 2))
    near = np.full((SIZE, SIZE), 9.0)
    tilt = np.zeros((SIZE, SIZE))
    for (px, py), (sx, sy) in zip(points, slopes):
        dx, dy = wrap(x - px + warp), wrap(y - py - warp)
        distance = np.hypot(dx, dy)
        closer = distance < near
        tilt = np.where(closer, dx * sx + dy * sy - distance * 0.9, tilt)
        near = np.where(closer, distance, near)
    return tilt


def blur(field, sigma):
    freq = np.fft.fftfreq(SIZE) * SIZE
    fx, fy = np.meshgrid(freq, freq)
    kernel = np.exp(-2 * (np.pi * sigma / SIZE) ** 2 * (fx**2 + fy**2))
    return np.real(np.fft.ifft2(np.fft.fft2(field) * kernel))


warp = blur(random.normal(size=(SIZE, SIZE)), 60)
warp *= 0.02 / np.abs(warp).max()

height = blur(facets(46, warp), 9) * 0.026 + blur(facets(210, warp), 5) * 0.014
for _ in range(26):
    crease(height, 0.0016, 0.16 + 0.22 * random.random(), 0.016)
for _ in range(90):
    crease(height, 0.0006, 0.04 + 0.08 * random.random(), 0.006)
fiber = blur(random.normal(size=(SIZE, SIZE)), 1.1)
height += fiber / np.abs(fiber).max() * 0.00012

gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * SIZE / 2
gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * SIZE / 2
normal = np.dstack([-gx * 4, -gy * 4, np.ones_like(gx)])
normal /= np.linalg.norm(normal, axis=2, keepdims=True)

image = bpy.data.images.new("papel", SIZE, SIZE, alpha=False, float_buffer=False)
image.colorspace_settings.name = "Non-Color"
pixels = np.ones((SIZE, SIZE, 4), dtype=np.float32)
pixels[..., :3] = normal * 0.5 + 0.5
image.pixels.foreach_set(pixels.ravel())
scene = bpy.context.scene
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 90
scene.view_settings.view_transform = "Raw"
image.save_render(str(OUT), scene=scene)
print("papel", OUT, float(np.abs(gx).mean()))
