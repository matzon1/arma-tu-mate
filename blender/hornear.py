"""Calcula con Cycles la luz de la cocina y la guarda para el juego.

  blender -b --factory-startup -P blender/hornear.py -- casa|muebles|cosas|entorno

Salen: `models/cocina-<grupo>.glb` (malla con dos juegos de UV), `luz/<grupo>.webp`
(irradiancia, codificada como cubo) y `luz/entorno.exr` (lo que refleja la mesa).
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
from lib import *
import cocina
from cocina import at, TABLE_Y

LIGHT = os.path.join(ROOT, "public", "luz")
RANGE = 4.0  # radiancia máxima que entra en el mapa; igual que en el juego
SIZES = {"casa": 2048, "muebles": 2048, "cosas": 1024}


def proxies():
    """Bultos que dejan su sombra en los estantes. No se exportan."""
    paper = material("papel", "#b9a35a", rough=0.6)
    glass = material("vidrio_sombra", "#c98f45", rough=0.5)
    out = []
    x, shelf, cab = 0.86, cocina.BACK + 0.11, cocina.BACK + 0.38
    for px, y, z in [(x - 0.27, 1.86, shelf), (x - 0.09, 1.86, shelf), (x + 0.09, 1.86, shelf), (x + 0.27, 1.86, shelf),
                     (x - 0.21, 1.53, shelf), (x, 1.53, shelf), (x + 0.21, 1.53, shelf),
                     (x - 0.4, 1.181, cab), (x - 0.23, 1.181, cab)]:
        out.append(box(f"paquete_{px}_{y}", (0.113, 0.066, 0.198), at(px, y + 0.1, z), paper, 0.004))
    for px, r, h, z in ((x + 0.17, 0.058, 0.22, cab), (x + 0.36, 0.043, 0.115, cab + 0.03)):
        o = revolve(f"jarra_{px}", [(0, 0), (r * 0.8, 0), (r, h * 0.4), (r * 0.85, h), (0, h)], glass, seg=48)
        o.location = at(px, 1.1812, z)
        out.append(o)
    return out


def join(name, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
        for layer in list(o.data.uv_layers)[1:]:
            o.data.uv_layers.remove(layer)
        o.data.uv_layers[0].name = "UVMap"
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.convert(target="MESH")
    # El tamaño de cada pieza en el mapa de luz.
    for o in bpy.context.selected_objects:
        attr = o.data.attributes.new("peso", "FLOAT", "FACE")
        attr.data.foreach_set("value", [WEIGHT.get(o.name.split(".")[0], 1.0)] * len(o.data.polygons))
    bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.name = name
    return obj


WEIGHT = {"mesa_tapa": 2.2, "techo": 0.15, "pared_8": 0.3, "pared_9": 0.2, "pared_4": 0.4, "pared_5": 0.3, "pared_6": 0.4, "pared_7": 0.4,
          "pared_1": 1.6, "pared_2": 1.4, "piso": 0.7, "cortina_0": 0.8, "cortina_1": 1.2, "tapa": 1.6, "estante_0": 1.6, "estante_1": 1.6}


def trim(house):
    """Saca lo que da al exterior: no se ve y ocupa mapa."""
    eps = 0.004
    for o in house:
        if not o.name.startswith(("pared", "piso", "techo", "zocalo")):
            continue
        bm = bmesh.new()
        bm.from_mesh(o.data)
        drop = []
        for f in bm.faces:
            c = f.calc_center_median() + o.location
            x, y, z = c.x, c.z, -c.y
            if (x < cocina.LEFT - cocina.WALL + eps or x > cocina.RIGHT + cocina.WALL - eps or z < cocina.BACK - cocina.WALL + eps
                    or z > cocina.FRONT + cocina.WALL - eps or y < -0.03 or y > cocina.HEIGHT + 0.03):
                drop.append(f)
        bmesh.ops.delete(bm, geom=drop, context="FACES")
        bm.to_mesh(o.data)
        bm.free()


def light_uv(obj, size):
    mesh = obj.data
    layer = mesh.uv_layers.new(name="Luz")
    mesh.uv_layers.active = layer
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, scale_to_bounds=False)
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    n = len(mesh.loops)
    uv = np.empty(n * 2, np.float32)
    mesh.uv_layers["Luz"].data.foreach_get("uv", uv)
    weight = np.empty(len(mesh.polygons), np.float32)
    mesh.attributes["peso"].data.foreach_get("value", weight)
    total = np.empty(len(mesh.polygons), np.int32)
    mesh.polygons.foreach_get("loop_total", total)
    uv = uv.reshape(-1, 2) * np.repeat(weight, total)[:, None]
    mesh.uv_layers["Luz"].data.foreach_set("uv", uv.ravel())
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=3 / size, shape_method="AABB")
    bpy.ops.object.mode_set(mode="OBJECT")
    mesh.attributes.remove(mesh.attributes["peso"])


def denoise(img, size):
    """Pasa el mapa por el limpiador de ruido de Blender."""
    S = bpy.context.scene
    tree = bpy.data.node_groups.new("limpiar", "CompositorNodeTree")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    n, l = tree.nodes, tree.links
    src, dn, out = n.new("CompositorNodeImage"), n.new("CompositorNodeDenoise"), n.new("NodeGroupOutput")
    src.image = img
    l.new(src.outputs[0], dn.inputs[0])
    l.new(dn.outputs[0], out.inputs[0])
    S.compositing_node_group = tree
    S.render.use_compositing = True
    S.render.resolution_x = S.render.resolution_y = size
    S.render.resolution_percentage = 100
    S.render.image_settings.file_format = "OPEN_EXR"
    S.render.image_settings.color_depth = "32"
    path = os.path.join(bpy.app.tempdir, "limpio.exr")
    S.render.filepath = path
    keep = {o: o.hide_render for o in bpy.data.objects}
    for o in bpy.data.objects:
        o.hide_render = True
    S.cycles.samples = 1
    if S.camera is None:
        S.camera = bpy.data.objects.new("c", bpy.data.cameras.new("c")); S.collection.objects.link(S.camera)
    bpy.ops.render.render(write_still=True)
    for o, h in keep.items():
        o.hide_render = h
    clean = bpy.data.images.load(path)
    clean.colorspace_settings.name = "Non-Color"
    return pixels(clean)


def pixels(img):
    w, h = img.size
    a = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(h, w, 4)[..., :3]


def save_encoded(path, rgb, power=3.0, quality=98):
    """Raíz cúbica: reparte los 256 niveles donde el ojo los nota."""
    rng = np.random.default_rng(1)
    code = np.clip(np.maximum(rgb, 0) / RANGE, 0, 1) ** (1 / power)
    code = code + (rng.random(code.shape) - 0.5) / 255
    img = image("salida", code, True)
    S = bpy.context.scene
    S.render.image_settings.file_format = "WEBP"
    S.render.image_settings.quality = quality
    S.view_settings.view_transform = "Raw"
    img.save_render(path, scene=S)
    print(f"LISTO {os.path.basename(path)}: {os.path.getsize(path) // 1024} KB, máx {rgb.max():.2f}, media {rgb.mean():.3f}")


def bake(obj, size, samples):
    img = bpy.data.images.new("luz", size, size, float_buffer=True, alpha=False)
    img.colorspace_settings.name = "Non-Color"
    keep = []
    for m in bpy.data.materials:
        if not m.use_nodes or m.name == "jardin":
            continue
        nodes = m.node_tree.nodes
        b = next((x for x in nodes if x.type == "BSDF_PRINCIPLED"), None)
        if b:  # Los metales no guardan luz difusa: para el cálculo son pintura.
            for link in list(b.inputs["Metallic"].links):
                keep.append((m, link.from_socket, "Metallic")); m.node_tree.links.remove(link)
            keep.append((m, b.inputs["Metallic"].default_value, "Metallic"))
            b.inputs["Metallic"].default_value = 0
            keep.append((m, b.inputs["Transmission Weight"].default_value, "Transmission Weight"))
            b.inputs["Transmission Weight"].default_value = 0
        t = nodes.new("ShaderNodeTexImage"); t.image = img; t.name = "destino"
        nodes.active = t
    S = cocina.gpu(samples)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    obj.data.uv_layers.active = obj.data.uv_layers["Luz"]
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=6, use_clear=True, uv_layer="Luz")
    for m, value, socket in keep:
        b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
        if hasattr(value, "links"):
            m.node_tree.links.new(value, b.inputs[socket])
        else:
            b.inputs[socket].default_value = value
    for m in bpy.data.materials:
        if m.use_nodes and "destino" in m.node_tree.nodes:
            m.node_tree.nodes.remove(m.node_tree.nodes["destino"])
    return img


def export_group(name, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
        o.data.uv_layers.active = o.data.uv_layers["UVMap"]
        o.data.uv_layers["UVMap"].active_render = True
    path = os.path.join(MODELS, f"cocina-{name}.glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_image_format="WEBP",
                              export_image_quality=92, export_yup=True, export_meshopt_compression_enable=True)
    print(f"LISTO cocina-{name}: {os.path.getsize(path) // 1024} KB, {sum(len(o.data.polygons) for o in objects)} caras")


def main(which, samples):
    os.makedirs(LIGHT, exist_ok=True)
    reset()
    house, furniture, scans = cocina.build_room()
    cocina.lights()
    trim(house)
    proxies()
    if which == "entorno":
        cocina.garden()
        S = cocina.gpu(samples)
        S.cycles.use_denoising = True
        # Las ventanas tienen que verse encendidas: son lo que hace brillar el metal.
        for o in bpy.data.objects:
            # La del fondo no: detrás ya se ve el jardín, y quemaría todo metal acostado.
            o.visible_camera = o.type != "LIGHT" or o.name in ("cielo_lateral", "sala")
        bpy.data.objects["sala"].location.y += 0.4  # despegada de la pared, para verla entera
        data = bpy.data.cameras.new("cam")
        data.type, data.panorama_type = "PANO", "EQUIRECTANGULAR"
        cam = bpy.data.objects.new("cam", data)
        cam.location = at(-0.05, TABLE_Y + 0.13, 0.02)
        cam.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
        S.collection.objects.link(cam); S.camera = cam
        S.render.resolution_x, S.render.resolution_y = 2048, 1024
        S.render.image_settings.file_format = "OPEN_EXR"
        S.render.image_settings.color_mode = "RGB"
        S.render.image_settings.color_depth = "16"
        S.render.image_settings.exr_codec = "DWAA"
        S.render.filepath = path = os.path.join(LIGHT, "entorno.exr")
        bpy.ops.render.render(write_still=True)
        print(f"LISTO entorno: {os.path.getsize(path) // 1024} KB")
        return
    clock = scans.pop("wall_clock")
    hands = [o for o in clock if any(k in o.name.lower() for k in ("hour", "minute", "second"))]
    for o in clock:
        print("RELOJ", o.name, [m.name for m in o.data.materials])
        if "glass" in o.name.lower() or all("glass" in m.name for m in o.data.materials):
            o.hide_render = True
    face = [o for o in clock if o not in hands and not o.hide_render]
    groups = {"casa": house, "muebles": furniture, "cosas": [o for g in scans.values() for o in g] + face}
    for o in hands:
        o.hide_render = True
    size = SIZES[which]
    obj = join(which, groups[which])
    light_uv(obj, size)
    img = bake(obj, size, samples)
    raw = pixels(img)
    covered = raw.sum(-1) > 0
    print("CUBIERTO", round(float(covered.mean()), 2))
    clean = denoise(img, size)
    save_encoded(os.path.join(LIGHT, which + ".webp"), clean)
    export_group(which, [obj])


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    main(args[0], int(args[1]) if len(args) > 1 else 512)
