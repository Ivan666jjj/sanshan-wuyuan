import bpy, math, os, sys
from mathutils import Vector

OUT = '/Users/Admin/Desktop/01_学术研究/yuanmingyuan-ops/sanshan-wuyuan-site/map3d/models'

def srgb(c):
    return c/12.92 if c <= 0.04045 else ((c+0.055)/1.055)**2.4

def hexlin(h):
    h = h.lstrip('#')
    return tuple(srgb(int(h[i:i+2], 16)/255) for i in (0,2,4)) + (1.0,)

MATS = {}
def mat(name, hexcolor, rough=0.82, metal=0.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = hexlin(hexcolor)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    MATS[name] = m
    return m

COL = {
    'stone': '#d9d1be',
    'stone2': '#c7bda7',
    'white': '#ece7da',
    'red': '#9c3a2a',
    'red2': '#863124',
    'wall': '#b7b0a0',
    'wall2': '#a7a090',
    'tile': '#4f5c58',
    'tile2': '#5b6a63',
    'glaze': '#a97f34',
    'glaze2': '#b68b3d',
    'green': '#5f7d5f',
    'wood': '#5b3b2b',
    'gold': '#c79b45',
    'dark': '#3c3832',
}

def clear():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for m in list(bpy.data.meshes):
        if m.users == 0:
            bpy.data.meshes.remove(m)
    MATS.clear()

def add_box(size, loc, m, rot=(0,0,0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    if bevel > 0:
        mod = o.modifiers.new('Bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 1
    return o

def add_cyl(radius, depth, loc, m, vertices=8, rot=(0,0,0), r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.data.materials.append(m)
    return o

def roof_ring(w, d, h, z0, m, ov=1.0, r2=0.12, rot45=True):
    """Frustum hip roof (4-sided), rotated 45 to align; plus thin eave slab."""
    # cone 4 sides: corner radius -> scale so half width = 0.7071 * radius*scale
    rad = 0.7071  # normalized
    ang = math.radians(45) if rot45 else 0
    o = bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=1.0, radius2=r2, depth=1.0, location=(0,0,z0 + h/2), rotation=(0,0,ang))
    o = bpy.context.active_object
    o.scale = ((w/2 + ov) * 1.4142, (d/2 + ov) * 1.4142, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    # eave slab
    e = add_box((w + ov*2, d + ov*2, 0.24), (0, 0, z0), m)
    return o, e

def add_curved_roof(w, d, h, z0, m, lift=0.55, ridge_ratio=0.46, cx=0.0, cy=0.0, rot=0.0):
    """Curved Chinese hip roof: concave profile (t^1.5), upturned corners, proper ridge."""
    hw = w * 0.5; hd = d * 0.5
    rl = max(0.25, hw * ridge_ratio)
    ts = [0.0, 0.10, 0.24, 0.42, 0.62, 0.82, 1.0]
    verts = []; faces = []
    def prof(t):
        # 清式举折：三次 Hermite，檐口平缓（斜率 0.35）、近脊陡峻（斜率 1.9）
        return (t*t*t - 2*t*t + t) * 0.35 + (-2*t*t*t + 3*t*t) + (t*t*t - t*t) * 1.9
    def pt(x, y, t, edgeU, is_ridge=False):
        z = h * prof(t)
        # upturned eave corners
        if t < 0.5:
            lift_w = (1.0 - t * 2.0) ** 2
            z += lift * lift_w * (abs(edgeU - 0.5) * 2.0) ** 2.6
            # slight outward flare at eave
            k = 1.0 + 0.06 * lift_w
            x *= k; y *= k
        return (x, y, z0 + z)
    # four slopes: (baseA, baseB, topA, topB, is_tri)
    slopes = [
        ((-hw, -hd), (hw, -hd), (-rl, 0), (rl, 0)),      # front (-Y)
        ((hw, hd), (-hw, hd), (rl, 0), (-rl, 0)),        # back (+Y)
        ((hw, -hd), (hw, hd), (rl, 0), (rl, 0)),         # right (+X)
        ((-hw, hd), (-hw, -hd), (-rl, 0), (-rl, 0)),     # left (-X)
    ]
    for (a, b, ta, tb) in slopes:
        base_idx = len(verts)
        nt = len(ts)
        nu = 6
        for it, t in enumerate(ts):
            for iu in range(nu + 1):
                u = iu / nu
                bx = a[0] + (b[0] - a[0]) * u
                by = a[1] + (b[1] - a[1]) * u
                tx = ta[0] + (tb[0] - ta[0]) * u
                ty = ta[1] + (tb[1] - ta[1]) * u
                x = bx + (tx - bx) * t
                y = by + (ty - by) * t
                verts.append(pt(x, y, t, u))
        for it in range(nt - 1):
            for iu in range(nu):
                i0 = base_idx + it * (nu + 1) + iu
                i1 = i0 + 1
                i2 = i0 + (nu + 1)
                i3 = i2 + 1
                faces.append((i0, i1, i3, i2))
    # ridge cap (thin box-ish along ridge)
    rl2 = rl
    cap = [
        (-rl2, -0.12, z0 + h), (rl2, -0.12, z0 + h), (rl2, 0.12, z0 + h), (-rl2, 0.12, z0 + h),
        (-rl2, -0.12, z0 + h + 0.22), (rl2, -0.12, z0 + h + 0.22), (rl2, 0.12, z0 + h + 0.22), (-rl2, 0.12, z0 + h + 0.22),
    ]
    bi = len(verts); verts.extend(cap)
    faces += [(bi, bi+1, bi+2, bi+3), (bi+4, bi+7, bi+6, bi+5), (bi, bi+4, bi+5, bi+1), (bi+1, bi+5, bi+6, bi+2), (bi+2, bi+6, bi+7, bi+3), (bi+3, bi+7, bi+4, bi)]
    mesh = bpy.data.meshes.new('roof'); mesh.from_pydata(verts, [], faces); mesh.update()
    obj = bpy.data.objects.new('roof', mesh); bpy.context.collection.objects.link(obj)
    if rot:
        obj.rotation_euler = (0, 0, rot)
    obj.location = (cx, cy, 0)
    obj.data.materials.append(m)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def hall(name, w, d, h, roof_mat, wall_mat, opts=None):
    opts = opts or {}
    base_h = opts.get('base_h', 1.2)
    double = opts.get('double', False)
    steps = opts.get('steps', True)
    # platform
    add_box((w*1.25, d*1.3, base_h), (0, 0, base_h/2), mat('stone', COL['stone']), bevel=0.08)
    add_box((w*1.32, d*1.38, 0.22), (0, 0, 0.11), mat('stone2', COL['stone2']))
    if steps:
        n = 5
        for i in range(n):
            add_box((w*0.32, 0.7, 0.2), (0, -d*0.65 - 0.5 - i*0.55, base_h - (i+1)*(base_h/n) + 0.1), mat('stone2', COL['stone2']))
    z = base_h
    # body
    body_h = h * 0.62
    add_box((w*0.86, d*0.8, body_h), (0, 0, z + body_h/2), mat('wall', wall_mat))
    # columns
    cols_x = 5
    for i in range(cols_x):
        x = -w*0.43 + i * (w*0.86/(cols_x-1))
        for y in (-d*0.42, d*0.42):
            add_cyl(0.34, body_h, (x, y, z + body_h/2), mat('col', COL['red']), vertices=10)
    # door panels
    for i in (-1, 0, 1):
        add_box((w*0.14, 0.12, body_h*0.7), (i*w*0.2, -d*0.405, z + body_h*0.42), mat('wood', COL['wood']))
    # bracket band
    add_box((w*0.96, d*0.9, 0.5), (0, 0, z + body_h + 0.25), mat('dark', COL['dark']))
    # roof
    rh = h * 0.46
    add_curved_roof(w + 2.6, d + 2.6, rh, z + body_h + 0.5, mat('roof', roof_mat), lift=0.55)
    if double:
        add_curved_roof(w*0.74 + 2.0, d*0.72 + 2.0, rh*0.72, z + body_h + 0.5 + rh*0.62, mat('roof', roof_mat), lift=0.45)
    return z + body_h + 0.5 + rh + (rh*0.5 if double else 0)

def pagoda(name, tiers, radius, totalH, body_hex, roof_hex, base_h=2.0, base_w=None):
    add_box((base_w or radius*3.2, base_w or radius*3.2, base_h), (0,0,base_h/2), mat('stone', COL['stone']), bevel=0.1)
    add_box(((base_w or radius*3.2)+1.6, (base_w or radius*3.2)+1.6, 0.35), (0,0,0.175), mat('stone2', COL['stone2']))
    y = base_h
    usable = totalH - base_h
    tierH = usable / (tiers + 0.7)
    for i in range(tiers):
        r = radius * (1 - i*0.075)
        bh = tierH * 0.60
        add_cyl(r, bh, (0,0,y+bh/2), mat('pbody', body_hex), vertices=8)
        # eave (wider, thin, slightly cone)
        add_cyl(r*1.52, tierH*0.22, (0,0,y+bh+tierH*0.11), mat('proof', roof_hex), vertices=8, r2=r*1.15)
        y += bh + tierH*0.22
    # spire
    add_cyl(radius*0.26, tierH*0.9, (0,0,y+tierH*0.3), mat('gold', COL['gold'], rough=0.35, metal=0.6), vertices=8, r2=0.02)
    add_cyl(radius*0.12, tierH*0.6, (0,0,y+tierH*0.9), mat('gold', COL['gold'], rough=0.35, metal=0.6), vertices=8, r2=0.01)

# ---------------- individual models ----------------
def build_foxiangge():
    clear()
    # stone terrace 3 tiers
    for i, (w, h) in enumerate([(26, 4), (22, 4), (18, 4)]):
        z0 = sum([4,4,4][:i])
        add_box((w, w, h), (0,0,z0+h/2), mat('stone', COL['stone']), bevel=0.2)
        add_box((w+1.2, w+1.2, 0.3), (0,0,z0+0.15), mat('stone2', COL['stone2']))
    # simple stair stack at front (negative y)
    for i in range(12):
        add_box((6, 0.8, 0.4), (0, -13 - (12-i)*0.55, 0.25 + i*0.95*0.5), mat('stone2', COL['stone2']))
    # balustrade posts around top terrace
    for x in range(-8, 9, 2):
        for y in (-9, 9):
            add_box((0.5, 0.5, 1.6), (x, y, 12.8), mat('stone2', COL['stone2']))
    for y in range(-8, 9, 2):
        for x in (-9, 9):
            add_box((0.5, 0.5, 1.6), (x, y, 12.8), mat('stone2', COL['stone2']))
    z = 12.0
    # tower base octagon
    add_cyl(9.5, 1.4, (0,0,z+0.7), mat('stone', COL['stone']), vertices=8)
    z += 1.4
    tiers = 3
    for i in range(tiers):
        r = 7.0 - i*1.25
        bh = 5.2
        add_cyl(r, bh, (0,0,z+bh/2), mat('red', COL['red']), vertices=8)
        # columns at corners
        for k in range(8):
            a = math.pi/8 + k*math.pi/4
            add_cyl(0.34, bh, (math.cos(a)*r, math.sin(a)*r, z+bh/2), mat('red2', COL['red2']), vertices=8)
        # eave (double)
        add_cyl(r*1.58, 1.1, (0,0,z+bh+0.55), mat('glaze', COL['glaze']), vertices=8, r2=r*1.2)
        # windows band dark
        add_cyl(r*0.86, bh*0.34, (0,0,z+bh*0.55), mat('wood', COL['wood']), vertices=8)
        z += bh + 1.1
    # top eave & roof
    add_cyl(4.2*1.5, 1.0, (0,0,z+0.5), mat('glaze', COL['glaze']), vertices=8, r2=4.2)
    roof_ring(4.2*1.4, 4.2*1.4, 3.4, z+1.0, mat('glaze', COL['glaze']), ov=0.6, r2=0.05, rot45=True)
    z += 4.4
    add_cyl(0.5, 2.4, (0,0,z+1.0), mat('gold', COL['gold'], rough=0.35, metal=0.65), vertices=8, r2=0.12)
    add_cyl(0.28, 1.4, (0,0,z+2.6), mat('gold', COL['gold'], rough=0.35, metal=0.65), vertices=8, r2=0.01)
    finish('foxiangge')

def build_paiyundian():
    clear()
    top = hall('paiyundian', 26, 13, 12, COL['glaze'], COL['red'], {'base_h': 2.4, 'double': True, 'steps': True})
    # side halls flanking
    for sx in (-19, 19):
        before = set(o.name for o in bpy.context.scene.objects)
        hall('side', 10, 7, 6.5, COL['glaze'], COL['red'], {'base_h': 1.2, 'steps': False})
        for o in bpy.context.scene.objects:
            if o.name not in before:
                o.location.x += sx
                o.location.y += 1.5
    finish('paiyundian')

def build_yufengta():
    clear()
    pagoda('yufengta', 7, 4.0, 47.7, COL['white'], COL['tile2'], base_h=2.2, base_w=12)
    finish('yufengta')

def build_qinzhengdian():
    clear()
    hall('qinzhengdian', 24, 12, 11, COL['tile'], COL['red'], {'base_h': 1.8, 'steps': True})
    # side walls
    for sx in (-15, 15):
        add_box((0.6, 9, 3.4), (sx, 0, 1.7), mat('wall', COL['wall']))
    finish('qinzhengdian')

def build_xiangshansi():
    clear()
    # front gate
    hall('gate', 12, 6, 6, COL['tile'], COL['red'], {'base_h': 0.8, 'steps': True})
    # main hall behind
    # shift objects created by main hall using collection offset trick: build directly at y=18
    for o in [o for o in bpy.context.scene.objects]:
        pass
    # build main hall manually shifted: use helper by moving all current objects? simpler: construct after tracking
    before = set(o.name for o in bpy.context.scene.objects)
    hall('main', 22, 12, 10, COL['tile'], COL['red'], {'base_h': 1.6, 'steps': True})
    for o in bpy.context.scene.objects:
        if o.name not in before:
            o.location.y += 18
            o.location.z += 0.6
    before = set(o.name for o in bpy.context.scene.objects)
    hall('left', 10, 7, 7, COL['tile'], COL['red'], {'base_h': 1.0, 'steps': False})
    for o in bpy.context.scene.objects:
        if o.name not in before:
            o.location.x -= 17; o.location.y += 8
    before = set(o.name for o in bpy.context.scene.objects)
    hall('right', 10, 7, 7, COL['tile'], COL['red'], {'base_h': 1.0, 'steps': False})
    for o in bpy.context.scene.objects:
        if o.name not in before:
            o.location.x += 17; o.location.y += 8
    # courtyard wall
    add_box((44, 0.8, 2.4), (0, 2, 1.2), mat('wall', COL['wall']))
    add_box((0.8, 30, 2.4), (-22, 10, 1.2), mat('wall', COL['wall']))
    add_box((0.8, 30, 2.4), (22, 10, 1.2), mat('wall', COL['wall']))
    finish('xiangshansi')

def build_jianxinzhai():
    clear()
    # hex pavilion with pond-like base
    add_cyl(7.5, 1.0, (0,0,0.5), mat('stone', COL['stone']), vertices=6)
    for k in range(6):
        a = k*math.pi/3
        add_cyl(0.35, 5.0, (math.cos(a)*4.6, math.sin(a)*4.6, 3.5), mat('col', COL['red']), vertices=10)
    add_cyl(4.8, 0.7, (0,0,6.3), mat('dark', COL['dark']), vertices=6)
    add_cyl(7.0, 1.4, (0,0,7.2), mat('tile', COL['tile']), vertices=6, r2=5.0)
    add_cyl(6.2, 1.1, (0,0,8.3), mat('tile', COL['tile']), vertices=6, r2=4.2)
    add_cyl(3.6, 2.4, (0,0,10.0), mat('tile2', COL['tile2']), vertices=6, r2=0.03)
    add_cyl(0.5, 1.4, (0,0,11.9), mat('gold', COL['gold'], rough=0.4, metal=0.5), vertices=8, r2=0.05)
    finish('jianxinzhai')

def build_jiujingsanshi():
    clear()
    # plain hall with low platform, grey tile, plain walls
    hall('jiujingsanshi', 24, 11, 9, COL['tile'], '#b6b1a2', {'base_h': 1.4, 'steps': True})
    finish('jiujingsanshi')

def build_shanchumen():
    clear()
    # gate: platform + brick wall with arch opening + glazed roof
    add_box((16, 7, 1.0), (0,0,0.5), mat('stone', COL['stone']), bevel=0.1)
    # wall block with arch cut via boolean
    w = add_box((14, 5, 7.5), (0,0,1+3.75), mat('wall', '#a7a091'))
    cutter = add_cyl(2.6, 12, (0,0,1+2.4), mat('dark', COL['dark']), vertices=24, rot=(math.pi/2, 0, 0))
    # move cutter slightly up so arch top
    cutter.location.z = 1 + 2.6
    boo = w.modifiers.new('Cut', 'BOOLEAN')
    boo.operation = 'DIFFERENCE'
    boo.object = cutter
    bpy.context.view_layer.objects.active = w
    try:
        bpy.ops.object.modifier_apply(modifier=boo.name)
    except Exception:
        pass
    bpy.data.objects.remove(cutter, do_unlink=True)
    # door leaves dark inside
    add_box((4.4, 0.3, 4.6), (0, 0.9, 1+2.3), mat('wood', COL['wood']))
    # plaque
    add_box((2.8, 0.2, 1.2), (0, -2.62, 1+6.2), mat('stone', COL['white']))
    # roof
    add_curved_roof(16.5, 8.5, 3.4, 8.5, mat('glaze', COL['glaze']), lift=0.5)
    add_box((0.6, 7.8, 0.5), (0, 0, 8.8), mat('dark', COL['dark']))
    finish('shanchumen')

def build_shiqikongqiao():
    clear()
    L = 150.0
    W = 8.0
    # deck (slightly arched via 5 segments)
    seg = 5
    for i in range(seg):
        x = -L/2 + (i+0.5)*L/seg
        angle = (i - (seg-1)/2) * 0.012
        add_box((L/seg + 0.2, W, 1.1), (x, 0, 5.2 - abs(i-(seg-1)/2)*0.25), mat('stone', COL['stone']), rot=(0, angle, 0))
    # piers + arches: 17 spans -> 18 piers
    spans = 17
    span_w = L / spans
    for i in range(spans + 1):
        x = -L/2 + i*span_w
        add_box((span_w*0.34, W*0.95, 4.4), (x, 0, 2.4), mat('stone2', COL['stone2']))
    # arch rings (half cylinders between piers)
    for i in range(spans):
        x = -L/2 + (i+0.5)*span_w
        # dark opening panel + arch shape
        add_box((span_w*0.58, 0.3, 3.0), (x, -W*0.47, 2.3), mat('dark', COL['dark']))
        add_box((span_w*0.58, 0.3, 3.0), (x,  W*0.47, 2.3), mat('dark', COL['dark']))
        add_cyl(span_w*0.36, W*0.98, (x, 0, 4.1), mat('stone2', COL['stone2']), vertices=16, rot=(math.pi/2, 0, 0))
        add_cyl(span_w*0.30, W*1.02, (x, 0, 4.1), mat('dark', COL['dark']), vertices=16, rot=(math.pi/2, 0, 0))
    # balustrade posts & rails
    for i in range(spans*2 + 1):
        x = -L/2 + i*(L/(spans*2))
        for y in (-W*0.48, W*0.48):
            add_box((0.55, 0.55, 1.4), (x, y, 6.3), mat('white', COL['white']))
    for y in (-W*0.48, W*0.48):
        add_box((L, 0.28, 0.32), (0, y, 6.6), mat('white', COL['white']))
    finish('shiqikongqiao')

def build_donggongmen():
    clear()
    add_box((30, 11, 1.2), (0,0,0.6), mat('stone', COL['stone']), bevel=0.1)
    # red wall body with 3 doorways cut (simplify: red wall + dark doors + column bays)
    add_box((26, 8, 7.5), (0,0,1.2+3.75), mat('red', COL['red']))
    for dx in (-8, 0, 8):
        add_box((5.2, 0.4, 5.4), (dx, -4.1, 1.2+2.7), mat('wood', COL['wood']))
        add_box((4.4, 0.45, 4.6), (dx, -4.15, 1.2+2.3), mat('dark', COL['dark']))
    # columns in front
    for dx in (-13, -4, 4, 13):
        add_cyl(0.5, 7.5, (dx, -4.6, 1.2+3.75), mat('red2', COL['red2']), vertices=10)
    add_box((28, 9, 0.6), (0,0,1.2+7.5+0.3), mat('dark', COL['dark']))
    add_curved_roof(29, 11.5, 4.4, 1.2+7.5+0.6, mat('glaze', COL['glaze']), lift=0.65)
    add_curved_roof(20, 8.5, 2.8, 1.2+7.5+0.6+2.5, mat('glaze', COL['glaze']), lift=0.5)
    # steps
    for i in range(4):
        add_box((12, 0.6, 0.3), (0, -5.4 - i*0.5, 1.0 - i*0.25), mat('stone2', COL['stone2']))
    finish('donggongmen')

def build_temple():
    clear()
    hall('temple', 14, 9, 8, COL['tile'], COL['red'], {'base_h': 1.2, 'steps': True})
    finish('temple')

def finish(name):
    # join all mesh objects
    bpy.ops.object.select_all(action='SELECT')
    objs = [o for o in bpy.context.selected_objects if o.type == 'MESH']
    if objs:
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        joined = bpy.context.active_object
        joined.name = name
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        xs = [v.co.x for v in joined.data.vertices]
        ys = [v.co.y for v in joined.data.vertices]
        zs = [v.co.z for v in joined.data.vertices]
        cx = (min(xs) + max(xs)) / 2
        cy = (min(ys) + max(ys)) / 2
        mz = min(zs)
        for v in joined.data.vertices:
            v.co.x -= cx
            v.co.y -= cy
            v.co.z -= mz
        joined.data.update()
    out = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_yup=True)
    print('EXPORTED', out)

BUILDERS = [
    ('foxiangge', build_foxiangge),
    ('paiyundian', build_paiyundian),
    ('yufengta', build_yufengta),
    ('qinzhengdian', build_qinzhengdian),
    ('xiangshansi', build_xiangshansi),
    ('jianxinzhai', build_jianxinzhai),
    ('jiujingsanshi', build_jiujingsanshi),
    ('shanchumen', build_shanchumen),
    ('shiqikongqiao', build_shiqikongqiao),
    ('donggongmen', build_donggongmen),
    ('temple', build_temple),
]

os.makedirs(OUT, exist_ok=True)
for nm, fn in BUILDERS:
    try:
        fn()
    except Exception as e:
        import traceback; traceback.print_exc()
        print('FAILED', nm, e)
