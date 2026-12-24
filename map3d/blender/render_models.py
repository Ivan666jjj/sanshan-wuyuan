import bpy, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_models as bm

OUT = '/tmp/sswy_render'
os.makedirs(OUT, exist_ok=True)

SCENES = [
    ('foxiangge', bm.build_foxiangge, 1.0),
    ('yufengta', bm.build_yufengta, 1.0),
    ('xiangshansi', bm.build_xiangshansi, 0.9),
    ('enyousi', bm.build_enyousi, 1.0),
]
VIEWS = [('hero', 35, 18, 3.45), ('oblique', -38, 26, 3.5), ('front', 0, 7, 3.55), ('side', 90, 8, 3.55)]

def setup_env():
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 840
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.film_transparent = False
    try:
        sc.eevee.taa_render_samples = 32
    except Exception:
        pass
    try:
        sc.view_settings.view_transform = 'AgX'
        sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        pass

    # world: soft sky gradient look
    world = bpy.data.worlds.get('World') or bpy.data.worlds.new('World')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    if bg:
        bg.inputs[0].default_value = (0.62, 0.72, 0.82, 1.0)
        bg.inputs[1].default_value = 0.85

    # ground
    bpy.ops.mesh.primitive_plane_add(size=260, location=(0, 0, -0.02))
    ground = bpy.context.active_object
    gm = bpy.data.materials.new('ground')
    gm.use_nodes = True
    bs = gm.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (0.58, 0.56, 0.48, 1.0)
    bs.inputs['Roughness'].default_value = 0.95
    ground.data.materials.append(gm)

    # sun key light
    bpy.ops.object.light_add(type='SUN', location=(60, -80, 110))
    sun = bpy.context.active_object
    sun.data.energy = 4.2
    sun.data.angle = math.radians(4.0)
    sun.data.color = (1.0, 0.94, 0.84)
    sun.rotation_euler = (math.radians(52), 0, math.radians(32))

    # soft fill area light
    bpy.ops.object.light_add(type='AREA', location=(-70, -40, 60))
    fill = bpy.context.active_object
    fill.data.energy = 2500
    fill.data.size = 70
    fill.data.color = (0.78, 0.86, 1.0)
    fill.rotation_euler = (math.radians(58), 0, math.radians(-58))

    cam_data = bpy.data.cameras.new('Cam')
    cam_data.lens = 35
    cam = bpy.data.objects.new('Cam', cam_data)
    bpy.context.collection.objects.link(cam)
    sc.camera = cam
    return cam

def scene_bbox():
    bpy.context.view_layer.update()
    xs, ys, zs = [], [], []
    for o in bpy.context.scene.objects:
        if o.type != 'MESH' or o.name == 'ground' or o.name.startswith('Plane'):
            continue
        if o.data.name.startswith('ground'):
            continue
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            xs.append(w.x); ys.append(w.y); zs.append(w.z)
    minv = Vector((min(xs), min(ys), min(zs)))
    maxv = Vector((max(xs), max(ys), max(zs)))
    return minv, maxv

def place_cam(cam, center, radius, az, el, distf):
    az = math.radians(az); el = math.radians(el)
    d = radius * distf
    pos = Vector((center.x + d * math.cos(el) * math.sin(az),
                  center.y - d * math.cos(el) * math.cos(az),
                  center.z + d * math.sin(el)))
    cam.location = pos
    direction = center - pos
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

for name, fn, scale in SCENES:
    fn()
    # remove ground from bbox calc: temporarily compute only meshes with height>0.5
    bpy.context.view_layer.update()
    xs, ys, zs = [], [], []
    for o in bpy.context.scene.objects:
        if o.type != 'MESH':
            continue
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        if max(v.z for v in bb) < 0.05:
            continue
        for v in bb:
            xs.append(v.x); ys.append(v.y); zs.append(v.z)
    minv = Vector((min(xs), min(ys), min(zs))); maxv = Vector((max(xs), max(ys), max(zs)))
    center = (minv + maxv) / 2
    radius = max((maxv - minv).x, (maxv - minv).y, (maxv - minv).z) * 0.5
    cam = setup_env()
    for vname, az, el, df in VIEWS:
        place_cam(cam, center, radius, az, el, df)
        bpy.context.scene.render.filepath = os.path.join(OUT, f'{name}-{vname}.png')
        bpy.ops.render.render(write_still=True)
        print('RENDERED', name, vname)
