import bpy, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_models as bm

OUT = os.environ.get('OUT', '/tmp/sswy_render2')
os.makedirs(OUT, exist_ok=True)
ENGINE = os.environ.get('RENDER_ENGINE', 'CYCLES')
ONLY = os.environ.get('ONLY', '')

SCENES = [
    ('foxiangge', bm.build_foxiangge, 1.0),
    ('yufengta', bm.build_yufengta, 1.0),
    ('xiangshansi', bm.build_xiangshansi, 1.0),
    ('enyousi', bm.build_enyousi, 1.0),
    ('paiyundian', bm.build_paiyundian, 1.0),
    ('shiqikongqiao', bm.build_shiqikongqiao, 1.0),
    ('qinzhengdian', bm.build_qinzhengdian, 1.0),
    ('enmusi', bm.build_enmusi, 1.0),
    ('donggongmen', bm.build_donggongmen, 1.0),
    ('jianxinzhai', bm.build_jianxinzhai, 1.0),
    ('temple', bm.build_temple, 1.0),
    ('jiujingsanshi', bm.build_jiujingsanshi, 1.0),
    ('yudaiqiao', bm.build_yudaiqiao, 1.0),
    ('zhichunting', bm.build_zhichunting, 1.0),
    ('xiangshangate', bm.build_xiangshangate, 1.0),
    ('yuquanbaotu', bm.build_yuquanbaotu, 1.0),
    ('changlang', bm.build_changlang, 1.0),
    ('miaogaota', bm.build_miaogaota, 1.0),
    ('xihuayuan', bm.build_xihuayuan, 1.0),
    ('jingminglou', bm.build_jingminglou, 1.0),
]
VIEWS = [('hero', 35, 16, 1.0), ('oblique', -38, 26, 1.0), ('front', 0, 6, 1.02), ('side', 90, 7, 1.02)]


def add_detail(mat):
    """Procedural bump / tile ribs so surfaces don't look plastic."""
    if not mat or not mat.use_nodes:
        return
    nt = mat.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    if not bsdf:
        return
    name = (mat.name or '').lower()
    tc = nt.nodes.new('ShaderNodeTexCoord')
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.18
    bump.inputs['Distance'].default_value = 0.06
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    # subtle grime/tonal variation
    wn = nt.nodes.new('ShaderNodeTexNoise')
    wn.inputs['Scale'].default_value = 3.2
    wn.inputs['Detail'].default_value = 6.0
    wn.inputs['Roughness'].default_value = 0.65
    nt.links.new(tc.outputs['Object'], wn.inputs['Vector'])
    wramp = nt.nodes.new('ShaderNodeValToRGB')
    wramp.color_ramp.elements[0].position = 0.32
    wramp.color_ramp.elements[0].color = (0.74, 0.72, 0.68, 1)
    wramp.color_ramp.elements[1].position = 0.72
    wramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1)
    nt.links.new(wn.outputs['Fac'], wramp.inputs['Fac'])
    wmix = nt.nodes.new('ShaderNodeMixRGB')
    wmix.blend_type = 'MULTIPLY'
    wmix.inputs['Fac'].default_value = 0.75
    if bsdf.inputs['Base Color'].links:
        nt.links.new(bsdf.inputs['Base Color'].links[0].from_socket, wmix.inputs['Color1'])
    else:
        wmix.inputs['Color1'].default_value = bsdf.inputs['Base Color'].default_value
    nt.links.new(wramp.outputs['Color'], wmix.inputs['Color2'])
    nt.links.new(wmix.outputs['Color'], bsdf.inputs['Base Color'])
    is_roof = any(k in name for k in ('roof', 'glaze', 'tile', 'proof'))
    if is_roof:
        wave = nt.nodes.new('ShaderNodeTexWave')
        wave.wave_type = 'BANDS'
        wave.bands_direction = 'X'
        wave.inputs['Scale'].default_value = 2.6
        wave.inputs['Distortion'].default_value = 0.35
        wave.inputs['Detail'].default_value = 2.0
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position = 0.25
        ramp.color_ramp.elements[0].color = (0.72, 0.72, 0.72, 1)
        ramp.color_ramp.elements[1].position = 0.75
        ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1)
        nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
        nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
        mix = nt.nodes.new('ShaderNodeMixRGB')
        mix.blend_type = 'MULTIPLY'
        mix.inputs['Fac'].default_value = 0.85
        old = bsdf.inputs['Base Color'].links[0].from_socket if bsdf.inputs['Base Color'].links else None
        if old:
            nt.links.new(old, mix.inputs['Color1'])
        else:
            mix.inputs['Color1'].default_value = bsdf.inputs['Base Color'].default_value
        nt.links.new(ramp.outputs['Color'], mix.inputs['Color2'])
        nt.links.new(mix.outputs['Color'], bsdf.inputs['Base Color'])
        bump.inputs['Strength'].default_value = 0.45
        bump.inputs['Distance'].default_value = 0.16
        nt.links.new(wave.outputs['Fac'], bump.inputs['Height'])
        bsdf.inputs['Roughness'].default_value = 0.42
        try:
            bsdf.inputs['Coat Weight'].default_value = 0.15
        except Exception:
            pass
    else:
        noise = nt.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 6.0 if any(k in name for k in ('stone', 'white', 'wall')) else 8.0
        noise.inputs['Detail'].default_value = 5.0
        noise.inputs['Roughness'].default_value = 0.6
        nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
        nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
        if any(k in name for k in ('stone', 'white', 'wall', 'stone2')):
            bump.inputs['Strength'].default_value = 0.3
            bump.inputs['Distance'].default_value = 0.12
            bsdf.inputs['Roughness'].default_value = 0.78


def setup_env():
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES' if ENGINE == 'CYCLES' else 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 840
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.film_transparent = False
    if ENGINE == 'CYCLES':
        prefs = bpy.context.preferences.addons['cycles'].preferences
        try:
            prefs.compute_device_type = 'METAL'
            prefs.get_devices()
            for d in prefs.devices:
                d.use = True
            sc.cycles.device = 'GPU'
        except Exception:
            sc.cycles.device = 'CPU'
        sc.cycles.samples = 48
        sc.cycles.use_adaptive_sampling = True
        sc.cycles.adaptive_threshold = 0.03
        sc.cycles.use_denoising = True
        sc.cycles.max_bounces = 4
        sc.cycles.diffuse_bounces = 2
        sc.cycles.glossy_bounces = 2
        sc.cycles.transmission_bounces = 2
        sc.cycles.caustics_reflective = False
        sc.cycles.caustics_refractive = False
    else:
        try:
            sc.eevee.taa_render_samples = 48
        except Exception:
            pass
    try:
        sc.view_settings.view_transform = 'AgX'
        sc.view_settings.look = 'AgX - Medium High Contrast'
        sc.view_settings.exposure = 0.15
    except Exception:
        pass

    # World: sky gradient (Blender Sky texture is harsh; use soft gradient + sun)
    world = bpy.data.worlds.get('World') or bpy.data.worlds.new('World')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    bg = nt.nodes.new('ShaderNodeBackground')
    grad = nt.nodes.new('ShaderNodeTexGradient')
    grad.gradient_type = 'EASING'
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (0.78, 0.74, 0.64, 1)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.45, 0.62, 0.80, 1)
    tcw = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (math.radians(90), 0, 0)
    nt.links.new(tcw.outputs['Generated'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], grad.inputs['Vector'])
    nt.links.new(grad.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.62
    nt.links.new(bg.outputs[0], out.inputs['Surface'])

    # ground disc with procedural earth/grass mix
    bpy.ops.mesh.primitive_circle_add(vertices=96, radius=420, fill_type='NGON', location=(0, 0, -0.02))
    ground = bpy.context.active_object
    gm = bpy.data.materials.new('ground')
    gm.use_nodes = True
    gnt = gm.node_tree
    gb = gnt.nodes.get('Principled BSDF')
    gtc = gnt.nodes.new('ShaderNodeTexCoord')
    gn = gnt.nodes.new('ShaderNodeTexNoise')
    gn.inputs['Scale'].default_value = 0.045
    gn.inputs['Detail'].default_value = 6.0
    gn.inputs['Roughness'].default_value = 0.62
    gnt.links.new(gtc.outputs['Object'], gn.inputs['Vector'])
    gcol = gnt.nodes.new('ShaderNodeValToRGB')
    gcol.color_ramp.elements[0].position = 0.42
    gcol.color_ramp.elements[0].color = (0.20, 0.23, 0.15, 1)
    gcol.color_ramp.elements[1].position = 0.62
    gcol.color_ramp.elements[1].color = (0.33, 0.30, 0.21, 1)
    gnt.links.new(gn.outputs['Fac'], gcol.inputs['Fac'])
    gnt.links.new(gcol.outputs['Color'], gb.inputs['Base Color'])
    gn2 = gnt.nodes.new('ShaderNodeTexNoise')
    gn2.inputs['Scale'].default_value = 3.0
    gn2.inputs['Detail'].default_value = 5.0
    gbump = gnt.nodes.new('ShaderNodeBump')
    gbump.inputs['Strength'].default_value = 0.35
    gbump.inputs['Distance'].default_value = 0.15
    gnt.links.new(gtc.outputs['Object'], gn2.inputs['Vector'])
    gnt.links.new(gn2.outputs['Fac'], gbump.inputs['Height'])
    gnt.links.new(gbump.outputs['Normal'], gb.inputs['Normal'])
    gb.inputs['Roughness'].default_value = 0.92
    ground.data.materials.append(gm)

    # Warm sun, soft shadows
    bpy.ops.object.light_add(type='SUN', location=(70, -90, 120))
    sun = bpy.context.active_object
    sun.data.energy = 6.2
    sun.data.angle = math.radians(1.6)
    sun.data.color = (1.0, 0.93, 0.82)
    sun.rotation_euler = (math.radians(56), 0, math.radians(42))

    # cool fill
    bpy.ops.object.light_add(type='AREA', location=(-85, -50, 65))
    fill = bpy.context.active_object
    fill.data.energy = 2500
    fill.data.size = 90
    fill.data.color = (0.78, 0.86, 1.0)
    fill.rotation_euler = (math.radians(58), 0, math.radians(-58))

    cam_data = bpy.data.cameras.new('Cam')
    cam_data.lens = 50
    cam = bpy.data.objects.new('Cam', cam_data)
    bpy.context.collection.objects.link(cam)
    sc.camera = cam
    return cam


def mesh_bounds():
    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9)); mx = Vector((-1e9, -1e9, -1e9))
    for o in bpy.context.scene.objects:
        if o.type != 'MESH':
            continue
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn.x = min(mn.x, w.x); mn.y = min(mn.y, w.y); mn.z = min(mn.z, w.z)
            mx.x = max(mx.x, w.x); mx.y = max(mx.y, w.y); mx.z = max(mx.z, w.z)
    return mn, mx


for name, fn, _s in SCENES:
    if ONLY and name not in [x.strip() for x in ONLY.split(',')]:
        continue
    fn()
    # only use materials of objects above ground
    for mat in bpy.data.materials:
        if mat.name in ('ground', 'Dots Stroke'):
            continue
        try:
            add_detail(mat)
        except Exception as e:
            print('mat detail fail', mat.name, e)
    mn, mx = mesh_bounds()
    center = (mn + mx) / 2
    extent = mx - mn
    cam = setup_env()
    sc = bpy.context.scene
    aspect = sc.render.resolution_x / sc.render.resolution_y
    sensor_w = 36.0
    sensor_h = sensor_w / aspect
    lens = cam.data.lens
    tan_h = (sensor_w / 2) / lens
    tan_v = (sensor_h / 2) / lens
    fit_v = max(extent.x * math.sin(math.radians(35)), extent.y) / 2 / tan_v
    fit_h = max(extent.x, extent.y * math.sin(math.radians(35))) / 2 / tan_h
    fit = max(fit_v, fit_h, extent.z / 2 / tan_v, extent.z / 2 / tan_h) * 1.14
    for vname, az, el, extra in VIEWS:
        azr = math.radians(az); elr = math.radians(el)
        d = fit * extra + extent.z * 0.12
        pos = Vector((center.x + d * math.cos(elr) * math.sin(azr),
                      center.y - d * math.cos(elr) * math.cos(azr),
                      center.z + d * math.sin(elr)))
        cam.location = pos
        cam.rotation_euler = (center - pos).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(OUT, f'{name}-{vname}.png')
        bpy.ops.render.render(write_still=True)
        print('RENDERED', name, vname)
