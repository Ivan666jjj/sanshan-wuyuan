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
    'glaze': '#c2922f',
    'glaze2': '#d2a43d',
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

def roof_oct_ring(r, h, z0, m, over=1.0, segs=((1.0, 0.88, 0.42), (0.88, 0.68, 0.34), (0.68, 0.46, 0.24))):
    """Octagonal curved eave profile: stacked 8-gon frusta (steep near top)."""
    z = z0
    for a, b, f in segs:
        hh = h * f
        add_cyl(r * over * a, hh, (0, 0, z + hh / 2), m, vertices=8, r2=r * over * b)
        z += hh
    return z


def add_rail_line(x0, y0, x1, y1, zbase, h, m, every=2.2, pw=0.28):
    L = math.hypot(x1 - x0, y1 - y0)
    if L < 0.2:
        return
    ang = math.atan2(y1 - y0, x1 - x0)
    add_box((L, pw * 0.8, pw * 0.7), ((x0 + x1) / 2, (y0 + y1) / 2, zbase + h * 0.78), m, rot=(0, 0, ang))
    n = max(1, int(round(L / every)))
    for i in range(n + 1):
        t = i / n
        add_box((pw, pw, h), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, zbase + h / 2), m, rot=(0, 0, ang))


def add_oct_balustrade(r, z, m, n=16, h=1.05, every=2):
    pts = [(math.cos((k / n) * 2 * math.pi) * r, math.sin((k / n) * 2 * math.pi) * r) for k in range(n)]
    for k in range(n):
        a = pts[k]; b = pts[(k + 1) % n]
        add_rail_line(a[0], a[1], b[0], b[1], z, h, m, every=every, pw=0.24)


def add_stairs_front(w, n, rise, run, yfront, zbase, m, x=0.0):
    for i in range(n):
        add_box((w, run + 0.04, rise), (x, yfront + i * run, zbase + rise * (i + 0.5)), m)


def add_pine(x, y, z, sc, m_trunk, m_leaf):
    add_cyl(0.16 * sc, 1.6 * sc, (x, y, z + 0.8 * sc), m_trunk, vertices=6)
    for k, (rr, hh, zz) in enumerate(((0.9, 1.4, 1.9), (0.72, 1.2, 2.75), (0.5, 1.0, 3.5))):
        add_cyl(rr * sc, hh * sc, (x, y, z + zz * sc), m_leaf, vertices=7, r2=0.02)


def place_hall(w, d, h, roof_hex, wall_hex, opts, dx=0.0, dy=0.0, dz=0.0):
    before = set(o.name for o in bpy.context.scene.objects)
    hall('h', w, d, h, roof_hex, wall_hex, opts)
    for o in bpy.context.scene.objects:
        if o.name not in before:
            o.location.x += dx; o.location.y += dy; o.location.z += dz


def add_lion(x, y, z, m_stone, m_dark, sc=1.0):
    # 石狮：须弥座 + 蹲狮（示意）
    add_box((2.6 * sc, 2.2 * sc, 2.0 * sc), (x, y, z + 1.0 * sc), m_stone, bevel=0.08)
    add_box((2.1 * sc, 1.7 * sc, 0.35 * sc), (x, y, z + 2.15 * sc), m_dark)
    add_cyl(0.85 * sc, 1.5 * sc, (x, y + 0.1 * sc, z + 3.0 * sc), m_dark, vertices=10, r2=0.6 * sc)
    add_cyl(0.75 * sc, 1.0 * sc, (x, y - 0.35 * sc, z + 4.1 * sc), m_dark, vertices=10, r2=0.55 * sc)
    add_cyl(0.5 * sc, 0.7 * sc, (x, y - 0.55 * sc, z + 4.85 * sc), m_dark, vertices=10, r2=0.22 * sc)

def build_foxiangge():
    clear()
    # 三层石台基（参考 1890 Photoglob：佛香阁高踞石台，正面长阶）
    terrace = [(30, 3.3), (25.5, 3.1), (21, 2.9)]
    z = 0.0
    for i, (w, h) in enumerate(terrace):
        add_box((w, w, h), (0, 0, z + h / 2), mat('stone', COL['stone']), bevel=0.15)
        add_box((w + 1.2, w + 1.2, 0.28), (0, 0, z + 0.14), mat('stone2', COL['stone2']))
        if i == 2:
            # 台顶石栏（前面留出踏跺口）
            half = w / 2 - 0.5
            add_rail_line(-half, -half, -3.6, -half, z + h, 1.15, mat('white', COL['white']))
            add_rail_line(3.6, -half, half, -half, z + h, 1.15, mat('white', COL['white']))
            add_rail_line(-half, half, half, half, z + h, 1.15, mat('white', COL['white']))
            add_rail_line(-half, -half, -half, half, z + h, 1.15, mat('white', COL['white']))
            add_rail_line(half, -half, half, half, z + h, 1.15, mat('white', COL['white']))
        z += h
    top_z = z
    # 正面长阶
    add_stairs_front(6.4, 13, 0.24, 0.62, -15.2 - 13 * 0.62, 0.0, mat('stone2', COL['stone2']))
    # 塔基八角石座
    add_cyl(10.2, 1.7, (0, 0, top_z + 0.85), mat('stone', COL['stone']), vertices=8)
    add_cyl(11.0, 0.4, (0, 0, top_z + 0.2), mat('stone2', COL['stone2']), vertices=8)
    z = top_z + 1.7
    # 三重檐（三层四重檐）楼阁式塔身
    radii = [7.5, 6.4, 5.3]
    bhs = [5.6, 4.9, 4.3]
    for i in range(3):
        r = radii[i]; bh = bhs[i]
        add_cyl(r, bh, (0, 0, z + bh / 2), mat('red', COL['red']), vertices=8)
        # 八角柱
        for k in range(8):
            a = math.pi / 8 + k * math.pi / 4
            add_cyl(0.36, bh, (math.cos(a) * (r + 0.04), math.sin(a) * (r + 0.04), z + bh / 2), mat('red2', COL['red2']), vertices=8)
        # 四面隔扇窗（木格）
        face_d = r * 0.92
        panel_w = 2 * r * math.sin(math.pi / 8) * 0.72
        for k in range(4):
            a = k * math.pi / 2
            px, py = math.cos(a) * face_d, math.sin(a) * face_d
            add_box((panel_w, 0.18, bh * 0.46), (px, py, z + bh * 0.46), mat('wood', COL['wood']), rot=(0, 0, a + math.pi / 2))
            for j in (-1, 1):
                add_box((0.11, 0.24, bh * 0.46), (px + math.cos(a + math.pi / 2) * j * panel_w * 0.28, py + math.sin(a + math.pi / 2) * j * panel_w * 0.28, z + bh * 0.46), mat('gold', COL['gold'], rough=0.5), rot=(0, 0, a + math.pi / 2))
        # 平座栏杆
        if i > 0:
            add_oct_balustrade(r + 0.9, z + 0.1, mat('red2', COL['red2']), n=16, h=0.95)
        # 檐（底层做重檐）
        ez = z + bh
        if i == 0:
            ez = roof_oct_ring(r, 1.35, ez, mat('glaze', COL['glaze']), over=1.72)
            ez = roof_oct_ring(r, 1.05, ez + 0.15, mat('glaze', COL['glaze']), over=1.42)
            # 重檐之间的绿色腰檐
            add_cyl(r * 1.18, 0.5, (0, 0, ez - 0.55), mat('green', COL['green']), vertices=8, r2=r * 1.22)
        elif i == 1:
            ez = roof_oct_ring(r, 1.2, ez, mat('glaze', COL['glaze']), over=1.56)
            add_cyl(r * 1.12, 0.45, (0, 0, ez + 0.2), mat('green', COL['green']), vertices=8)
            ez += 0.45
        else:
            z_top_body = ez
        z = ez + 0.35
    # 顶部攒尖大屋顶 + 宝顶
    r_top = radii[2]
    rz = roof_oct_ring(r_top, 4.6, z_top_body, mat('glaze', COL['glaze']), over=1.62,
                       segs=((1.0, 0.86, 0.36), (0.86, 0.62, 0.3), (0.62, 0.34, 0.2), (0.34, 0.06, 0.14)))
    # 檐角起翘小脊（八个角）
    for k in range(8):
        a = math.pi / 8 + k * math.pi / 4
        rr = r_top * 1.62
        add_box((1.1, 0.34, 0.34), (math.cos(a) * rr * 0.94, math.sin(a) * rr * 0.94, z_top_body + 0.42), mat('glaze2', COL['glaze2']), rot=(0, 0, a + math.pi / 4))
    # 宝顶
    add_cyl(0.62, 2.6, (0, 0, rz + 1.3), mat('gold', COL['gold'], rough=0.35, metal=0.65), vertices=8, r2=0.28)
    add_cyl(0.42, 1.0, (0, 0, rz + 3.1), mat('gold', COL['gold'], rough=0.35, metal=0.65), vertices=8, r2=0.36)
    add_cyl(0.22, 1.8, (0, 0, rz + 4.5), mat('gold', COL['gold'], rough=0.35, metal=0.65), vertices=8, r2=0.02)
    finish('foxiangge')


def build_paiyundian():
    clear()
    # 大石台基 + 石栏（1890 照片：排云殿踞高台，重檐黄琉璃，左右配殿）
    TW, TD, TH = 46, 26, 2.2
    add_box((TW, TD, TH), (0, 0, TH / 2), mat('stone', COL['stone']), bevel=0.15)
    add_box((TW + 1.2, TD + 1.2, 0.3), (0, 0, 0.15), mat('stone2', COL['stone2']))
    hx, hy = TW / 2 - 0.6, TD / 2 - 0.6
    zt = TH
    mw = mat('white', COL['white'])
    add_rail_line(-hx, hy, hx, hy, zt, 1.1, mw)
    add_rail_line(-hx, -hy, -hx, hy, zt, 1.1, mw)
    add_rail_line(hx, -hy, hx, hy, zt, 1.1, mw)
    add_rail_line(-hx, -hy, -4.6, -hy, zt, 1.1, mw)
    add_rail_line(4.6, -hy, hx, -hy, zt, 1.1, mw)
    add_stairs_front(8.4, 7, 0.315, 0.56, -TD / 2 - 7 * 0.56, 0.0, mat('stone2', COL['stone2']))

    def place(w, d, h, dx, dy, dz, opts, roof_hex=None, wall_hex=None):
        before = set(o.name for o in bpy.context.scene.objects)
        hall('h', w, d, h, roof_hex or COL['glaze'], wall_hex or COL['red'], opts)
        for o in bpy.context.scene.objects:
            if o.name not in before:
                o.location.x += dx; o.location.y += dy; o.location.z += dz

    place(24, 12, 11.5, 0, 0.5, TH, {'base_h': 1.4, 'steps': True, 'double': True})
    # 东西配殿
    place(8.5, 11, 6.0, -18.5, 1.0, TH, {'base_h': 0.8, 'steps': False})
    place(8.5, 11, 6.0, 18.5, 1.0, TH, {'base_h': 0.8, 'steps': False})
    # 连接游廊（低矮廊庑 + 灰瓦顶）
    for sx in (-14.2, 14.2):
        add_box((3.2, 3.0, 3.0), (sx, 1.5, TH + 1.5), mat('red', COL['red']))
        add_curved_roof(4.0, 3.6, 0.9, TH + 3.0, mat('tile', COL['tile']), lift=0.35, ridge_ratio=0.5, cx=sx, cy=1.5)
    # 殿前铜香炉/石灯（示意）
    for sx in (-7.0, 7.0):
        add_cyl(0.55, 1.1, (sx, -8.0, TH + 0.55), mat('dark', COL['dark']), vertices=8, r2=0.45)
        add_cyl(0.28, 0.9, (sx, -8.0, TH + 1.55), mat('gold', COL['gold'], rough=0.45, metal=0.5), vertices=8, r2=0.3)
    finish('paiyundian')


def build_yufengta():
    clear()
    # 石基座 + 八角须弥座
    add_box((11.5, 11.5, 2.2), (0, 0, 1.1), mat('stone', COL['stone']), bevel=0.1)
    add_box((12.6, 12.6, 0.45), (0, 0, 0.225), mat('stone2', COL['stone2']))
    add_cyl(5.0, 1.5, (0, 0, 2.2 + 0.75), mat('stone', COL['stone']), vertices=8)
    z = 3.7
    tiers = 7
    r0 = 3.55
    total_h = 48.0
    usable = total_h - z
    tierH = usable / (tiers + 1.1)
    for i in range(tiers):
        r = r0 * (1 - i * 0.072)
        bh = tierH * 0.56
        eh = tierH * 0.30
        # 八角塔身（砖石仿木）
        add_cyl(r, bh, (0, 0, z + bh / 2), mat('pbody', COL['white']), vertices=8, rot=(0, 0, math.pi / 8))
        # 转角倚柱
        for k in range(8):
            a = math.pi / 8 + k * math.pi / 4
            add_cyl(0.16, bh * 0.96, (math.cos(a) * r * 0.98, math.sin(a) * r * 0.98, z + bh / 2), mat('stone2', COL['stone2']), vertices=6)
        # 四面券门/窗（暗色）
        for k in range(4):
            a = k * math.pi / 2
            add_box((r * 0.42, 0.16, bh * 0.52), (math.cos(a) * r * 0.93, math.sin(a) * r * 0.93, z + bh * 0.46), mat('wood', COL['wood']), rot=(0, 0, a + math.pi / 2))
        # 腰檐（叠涩出檐，八角）
        roof_oct_ring(r, eh, z + bh, mat('proof', COL['tile2']), over=1.45)
        # 檐下斗栱带
        add_cyl(r * 1.04, 0.22, (0, 0, z + bh + 0.04), mat('dark', COL['dark']), vertices=8)
        z += bh + eh * 0.5
    # 塔刹：覆钵 + 相轮 + 宝珠
    add_cyl(1.25, 1.0, (0, 0, z + 0.5), mat('gold', COL['gold'], rough=0.4, metal=0.5), vertices=8, r2=0.85)
    for k in range(5):
        add_cyl(0.8 - k * 0.09, 0.2, (0, 0, z + 1.3 + k * 0.56), mat('gold', COL['gold'], rough=0.4, metal=0.5), vertices=12)
    add_cyl(0.42, 3.4, (0, 0, z + 4.5), mat('gold', COL['gold'], rough=0.35, metal=0.6), vertices=8, r2=0.06)
    add_cyl(0.16, 1.6, (0, 0, z + 6.9), mat('gold', COL['gold'], rough=0.35, metal=0.6), vertices=8, r2=0.01)
    finish('yufengta')


def build_qinzhengdian():
    clear()
    # 台基与石栏
    TW, TD, TH = 38, 20, 1.5
    add_box((TW, TD, TH), (0, 0, TH / 2), mat('stone', COL['stone']), bevel=0.12)
    add_box((TW + 1.1, TD + 1.1, 0.26), (0, 0, 0.13), mat('stone2', COL['stone2']))
    hx, hy = TW / 2 - 0.6, TD / 2 - 0.6
    zt = TH
    mw = mat('white', COL['white'])
    add_rail_line(-hx, hy, hx, hy, zt, 1.0, mw)
    add_rail_line(-hx, -hy, -hx, hy, zt, 1.0, mw)
    add_rail_line(hx, -hy, hx, hy, zt, 1.0, mw)
    add_rail_line(-hx, -hy, -3.8, -hy, zt, 1.0, mw)
    add_rail_line(3.8, -hy, hx, -hy, zt, 1.0, mw)
    add_stairs_front(7.2, 5, 0.3, 0.58, -TD / 2 - 5 * 0.58, 0.0, mat('stone2', COL['stone2']))

    def place(w, d, h, dx, dy, dz, opts):
        before = set(o.name for o in bpy.context.scene.objects)
        hall('h', w, d, h, COL['tile'], COL['red'], opts)
        for o in bpy.context.scene.objects:
            if o.name not in before:
                o.location.x += dx; o.location.y += dy; o.location.z += dz

    # 勤政殿：单檐歇山，五开间（示意）
    place(21, 10.5, 9.2, 0, 0.6, TH, {'base_h': 1.0, 'steps': True})
    # 东西配殿
    place(7.4, 11.5, 5.4, -15.0, 0.8, TH, {'base_h': 0.8, 'steps': False})
    place(7.4, 11.5, 5.4, 15.0, 0.8, TH, {'base_h': 0.8, 'steps': False})
    # 殿前松柏与铜鼎
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (px, py, sc) in [(-11.5, -6.8, 1.05), (11.5, -6.8, 0.95), (-13.5, 7.4, 1.0), (13.5, 7.4, 1.1)]:
        add_pine(px, py, TH, sc, mt, ml)
    add_cyl(0.6, 1.0, (0, -7.2, TH + 0.5), mat('dark', COL['dark']), vertices=8, r2=0.5)
    add_cyl(0.3, 0.9, (0, -7.2, TH + 1.45), mat('gold', COL['gold'], rough=0.45, metal=0.5), vertices=8, r2=0.32)
    finish('qinzhengdian')


def build_xiangshansi():
    clear()
    roof = COL['tile']
    wall = COL['red']
    # 三级台地（依山就势：山门低、后殿高）
    plat = [(46, 54, 1.0, -4), (40, 38, 1.0, 2), (34, 22, 1.0, 10)]
    for i, (w, d, h, cy) in enumerate(plat):
        add_box((w, d, h), (0, cy, i * h + h / 2), mat('stone', COL['stone']), bevel=0.1)
        add_box((w + 0.9, d + 0.9, 0.22), (0, cy, i * h + 0.11), mat('stone2', COL['stone2']))
    # 踏跺
    add_stairs_front(8, 4, 0.25, 0.62, -31 - 4 * 0.62, 0.0, mat('stone2', COL['stone2']))
    add_stairs_front(6, 4, 0.25, 0.6, -17 - 4 * 0.6, 1.0, mat('stone2', COL['stone2']))
    add_stairs_front(5, 4, 0.25, 0.6, -1 - 4 * 0.6, 2.0, mat('stone2', COL['stone2']))

    def place(w, d, h, dx, dy, dz, opts):
        before = set(o.name for o in bpy.context.scene.objects)
        hall('h', w, d, h, roof, wall, opts)
        for o in bpy.context.scene.objects:
            if o.name not in before:
                o.location.x += dx; o.location.y += dy; o.location.z += dz

    # 山门（三开间）· 天王殿 · 大雄宝殿（重檐）· 后殿
    place(12, 6.2, 6.4, 0, -25, 1.0, {'base_h': 0.7, 'steps': True})
    place(16, 9, 7.8, 0, -11, 2.0, {'base_h': 0.9, 'steps': True})
    place(20, 11, 9.6, 0, 5, 3.0, {'base_h': 1.2, 'steps': True, 'double': True})
    place(15, 8.5, 7.2, 0, 16, 3.0, {'base_h': 0.8, 'steps': True})
    # 配殿（东西）
    place(7, 12, 5.4, -15.5, -12, 2.0, {'base_h': 0.6, 'steps': False})
    place(7, 12, 5.4, 15.5, 2, 3.0, {'base_h': 0.6, 'steps': False})
    place(7, 11, 5.2, 15.5, -12, 2.0, {'base_h': 0.6, 'steps': False})
    place(7, 11, 5.2, -15.5, 2, 3.0, {'base_h': 0.6, 'steps': False})
    # 院墙（第一级台地）
    mw = mat('wall', COL['wall'])
    add_box((16.5, 0.9, 3.4), (-15.2, -30.6, 1.0 + 1.7), mw)
    add_box((16.5, 0.9, 3.4), (15.2, -30.6, 1.0 + 1.7), mw)
    add_box((0.9, 50.0, 3.4), (-22.6, -5.5, 1.0 + 1.7), mw)
    add_box((0.9, 50.0, 3.4), (22.6, -5.5, 1.0 + 1.7), mw)
    add_box((46, 0.9, 3.4), (0, 21.5, 1.0 + 1.7), mw)
    # 松柏
    mt = mat('trunk', COL['wood'])
    ml = mat('pine', COL['green'])
    for (px, py, pz, sc) in [(-19, -27, 1.0, 1.25), (19, -27, 1.0, 1.15), (-20, 3, 1.0, 1.2), (20, 4, 1.0, 1.05), (-11, 19, 1.0, 1.1), (11, 19, 1.0, 0.95), (-4, -19, 2.0, 0.9), (4, -19, 2.0, 0.85)]:
        add_pine(px, py, pz, sc, mt, ml)
    finish('xiangshansi')


def build_jianxinzhai():
    clear()
    # 见心斋：正殿 + 半圆水池 + 半圆回廊 + 后侧小楼（依 2012 现状照片）
    # 水池石岸与水面（半圆：圆心在正殿前）
    add_cyl(10.6, 0.55, (0, -10.5, 0.27), mat('stone', COL['stone']), vertices=32)
    add_cyl(9.6, 0.12, (0, -10.5, 0.56), mat('water', '#4f8188', rough=0.25, metal=0.05), vertices=32)
    # 正殿（三开间灰瓦，红柱格扇）
    place_hall(15, 7.2, 5.2, COL['tile'], COL['red'], {'base_h': 1.0, 'steps': True}, dx=0, dy=0.0, dz=0.0)
    # 半圆回廊：沿池外缘 200°..340° 布置
    rc = (0.0, -10.5)
    R = 11.7
    posts = []
    for k in range(11):
        ang = math.radians(202 + k * (136 / 10))
        posts.append((rc[0] + math.cos(ang) * R, rc[1] + math.sin(ang) * R, ang))
    mred = mat('red2', COL['red2']); mtile = mat('tile', COL['tile']); mwhite = mat('white', COL['white'])
    for (px, py, ang) in posts:
        add_cyl(0.22, 3.1, (px, py, 0.6 + 1.55), mred, vertices=8)
        add_box((0.3, 0.3, 3.1), (px, py, 0.6 + 1.55), mred)
    for k in range(len(posts) - 1):
        x0, y0, a0 = posts[k]; x1, y1, a1 = posts[k + 1]
        xm, ym = (x0 + x1) / 2, (y0 + y1) / 2
        L = math.hypot(x1 - x0, y1 - y0)
        ang = math.atan2(y1 - y0, x1 - x0)
        # 栏板与矮墙
        add_box((L * 0.92, 0.18, 0.85), (xm, ym, 1.15), mred, rot=(0, 0, ang))
        add_box((L * 0.92, 0.22, 0.1), (xm, ym, 1.62), mwhite, rot=(0, 0, ang))
        # 廊顶（两坡灰瓦，随弧线分段）
        add_box((L + 0.5, 2.6, 0.28), (xm, ym, 3.95), mtile, rot=(0, 0, ang))
        add_box((L + 0.5, 1.9, 0.22), (xm, ym, 4.28), mtile, rot=(0, 0, ang))
    # 后侧小楼（听松楼示意，重檐）
    place_hall(7.0, 6.0, 5.0, COL['tile'], COL['red'], {'base_h': 0.7, 'steps': False}, dx=10.5, dy=6.5, dz=0.0)
    place_hall(4.6, 4.0, 2.8, COL['tile'], COL['red'], {'base_h': 0.2, 'steps': False}, dx=10.5, dy=6.5, dz=5.4)
    # 右侧假山石墙
    mrock = mat('rock', COL['stone2'])
    add_box((4.0, 12.0, 2.6), (15.0, -4.0, 1.3), mrock)
    for (qx, qy, s) in [(13.0, 1.5, 1.4), (13.4, -3.0, 1.1), (12.8, -8.0, 1.2)]:
        add_cyl(1.2 * s, 2.2 * s, (qx, qy, 1.1 * s), mrock, vertices=7, r2=0.5 * s)
    # 松柏、池畔树
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (px, py, sc) in [(-12.5, 4.0, 1.15), (-14.5, -1.5, 1.0), (4.0, 9.0, 1.25), (-4.5, 8.5, 1.05)]:
        add_pine(px, py, 0.0, sc, mt, ml)
    finish('jianxinzhai')


def build_jiujingsanshi():
    clear()
    # 畅春园正殿九经三事殿：朴素灰瓦院落（山门—正殿—东西配殿—院墙）
    # 主殿台基与石栏
    TW, TD, TH = 32, 17, 1.4
    add_box((TW, TD, TH), (0, 0, TH / 2), mat('stone', COL['stone']), bevel=0.1)
    add_box((TW + 1.0, TD + 1.0, 0.24), (0, 0, 0.12), mat('stone2', COL['stone2']))
    hx, hy = TW / 2 - 0.6, TD / 2 - 0.6
    zt = TH
    mw = mat('white', COL['white'])
    add_rail_line(-hx, hy, hx, hy, zt, 0.95, mw)
    add_rail_line(-hx, -hy, -hx, hy, zt, 0.95, mw)
    add_rail_line(hx, -hy, hx, hy, zt, 0.95, mw)
    add_stairs_front(7.0, 5, 0.28, 0.56, -TD / 2 - 5 * 0.56, 0.0, mat('stone2', COL['stone2']))
    # 正殿：单檐歇山灰瓦，素木柱，清淡红墙（康熙早期朴素风格）
    place_hall(23, 10.8, 9.0, COL['tile'], COL['red'], {'base_h': 0.9, 'steps': True}, dx=0, dy=0.4, dz=zt)
    # 东西配殿
    place_hall(7.2, 11.5, 5.2, COL['tile'], '#a4513d', {'base_h': 0.7, 'steps': False}, dx=-15.0, dy=0.8, dz=0.0)
    place_hall(7.2, 11.5, 5.2, COL['tile'], '#a4513d', {'base_h': 0.7, 'steps': False}, dx=15.0, dy=0.8, dz=0.0)
    # 山门（前）
    place_hall(12, 5.6, 5.8, COL['tile'], COL['red'], {'base_h': 0.7, 'steps': True}, dx=0, dy=-24.0, dz=0.0)
    # 院墙
    mwall = mat('wall', COL['wall'])
    add_box((14.5, 0.9, 3.2), (-14.5, -20.5, 1.6), mwall)
    add_box((14.5, 0.9, 3.2), (14.5, -20.5, 1.6), mwall)
    add_box((0.9, 36.0, 3.2), (-22.0, -2.5, 1.6), mwall)
    add_box((0.9, 36.0, 3.2), (22.0, -2.5, 1.6), mwall)
    add_box((44.5, 0.9, 3.2), (0, 15.5, 1.6), mwall)
    # 松柏
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (px, py, sc) in [(-18.5, -16.5, 1.15), (18.5, -16.5, 1.05), (-11.5, -13.0, 0.95), (11.5, -13.0, 0.9), (-19.0, 8.5, 1.1), (19.0, 8.5, 1.0)]:
        add_pine(px, py, 0.0, sc, mt, ml)
    # 殿前铜鼎
    add_cyl(0.55, 1.0, (0, -8.6, zt + 0.5), mat('dark', COL['dark']), vertices=8, r2=0.45)
    add_cyl(0.28, 0.85, (0, -8.6, zt + 1.42), mat('gold', COL['gold'], rough=0.45, metal=0.5), vertices=8, r2=0.3)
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
    W = 9.0
    n_seg = 15
    span = L / 17.0
    deck = mat('stone', COL['stone'])
    stone2 = mat('stone2', COL['stone2'])
    white = mat('white', COL['white'])
    dark = mat('dark', COL['dark'])

    def zdeck(x):
        return 5.4 + 1.5 * math.cos(math.pi * x / L)

    # 桥面（分段隆起）
    for i in range(n_seg):
        x0 = -L / 2 + i * L / n_seg
        x1 = x0 + L / n_seg
        xm = (x0 + x1) / 2
        ang = -math.atan2(zdeck(x1) - zdeck(x0), x1 - x0)
        add_box((L / n_seg + 0.18, W, 0.9), (xm, 0, zdeck(xm)), deck, rot=(0, ang, 0))
    # 桥墩与 17 孔（中央孔最大）
    for i in range(18):
        x = -L / 2 + i * span
        top = zdeck(x) - 0.38
        add_box((2.3, W - 0.4, top + 0.6), (x, 0, (top - 0.6) / 2), stone2)
    for i in range(17):
        xc = -L / 2 + (i + 0.5) * span
        zbot = zdeck(xc) - 0.38
        r = 4.2 - 0.27 * abs(i - 8)
        zc = zbot - r
        add_cyl(r + 0.55, W + 0.25, (xc, 0, zc), stone2, vertices=20, rot=(math.pi / 2, 0, 0))
        add_cyl(r, W + 0.6, (xc, 0, zc), dark, vertices=20, rot=(math.pi / 2, 0, 0))
    # 望柱与栏板（随桥面起伏）
    xs = [-L / 2 + k * (L / 30) for k in range(31)]
    for y in (-W / 2 + 0.28, W / 2 - 0.28):
        for k, x in enumerate(xs):
            z = zdeck(x) + 0.45
            add_box((0.52, 0.52, 1.35), (x, y, z + 0.675), white)
            add_box((0.66, 0.66, 0.18), (x, y, z + 1.44), white)
            if k < len(xs) - 1:
                x2 = xs[k + 1]
                ang = -math.atan2(zdeck(x2) - zdeck(x), x2 - x)
                xm = (x + x2) / 2
                add_box((x2 - x - 0.3, 0.26, 0.36), (xm, y, zdeck(xm) + 0.45 + 0.98), white, rot=(0, ang, 0))
    # 桥头抱鼓石与引桥
    for sx in (-1, 1):
        add_box((5.0, W + 1.6, 1.0), (sx * (L / 2 + 2.2), 0, zdeck(L / 2) - 0.1), stone2)
        for y in (-W / 2 + 0.28, W / 2 - 0.28):
            add_box((0.9, 0.9, 2.0), (sx * (L / 2 + 0.3), y, zdeck(L / 2) + 0.55), white)
    finish('shiqikongqiao')


def build_enyousi():
    clear()
    # 石台基与踏跺
    add_box((16, 8, 0.9), (0, 0, 0.45), mat('stone', COL['stone']), bevel=0.08)
    add_stairs_front(5.2, 4, 0.22, 0.6, -4.4 - 4 * 0.6, 0.0, mat('stone2', COL['stone2']))
    arch_r = 1.95
    arch_z = 0.9 + 2.7

    def cut_arch(obj, y_off=0.0, depth=12.0):
        c1 = add_cyl(arch_r, depth, (0, y_off, arch_z), mat('dark', COL['dark']), vertices=28, rot=(math.pi / 2, 0, 0))
        b1 = obj.modifiers.new('CutC', 'BOOLEAN'); b1.operation = 'DIFFERENCE'; b1.object = c1
        bpy.context.view_layer.objects.active = obj
        try: bpy.ops.object.modifier_apply(modifier=b1.name)
        except Exception: pass
        bpy.data.objects.remove(c1, do_unlink=True)
        c2 = add_box((arch_r * 2, depth, arch_z - 0.85), (0, y_off, (arch_z + 0.85) / 2), mat('dark', COL['dark']))
        b2 = obj.modifiers.new('CutB', 'BOOLEAN'); b2.operation = 'DIFFERENCE'; b2.object = c2
        bpy.context.view_layer.objects.active = obj
        try: bpy.ops.object.modifier_apply(modifier=b2.name)
        except Exception: pass
        bpy.data.objects.remove(c2, do_unlink=True)

    # 红墙 + 券门（圆拱接直边）
    w = add_box((13.6, 5.0, 7.2), (0, 0, 0.9 + 3.6), mat('red', COL['red']))
    cut_arch(w, 0.0, 12.0)
    # 券内暗门
    add_box((4.2, 0.3, 5.4), (0, 0.9, 0.9 + 2.7), mat('wood', COL['wood']))
    # 石券脸（前脸）
    frame = add_box((5.5, 0.55, 5.1), (0, -2.62, 0.9 + 2.55), mat('white', COL['white']))
    cut_arch(frame, -2.62, 2.5)
    # 石匾「敕建恩佑寺」（示意）
    add_box((4.4, 0.28, 1.7), (0, -2.55, 0.9 + 6.85), mat('glaze2', COL['glaze2']))
    add_box((3.8, 0.36, 1.3), (0, -2.68, 0.9 + 6.85), mat('stone', COL['white']))
    # 檐下黄砖/琉璃带
    add_box((14.3, 5.6, 0.6), (0, 0, 0.9 + 7.2 + 0.3), mat('glaze2', COL['glaze2']))
    # 黄琉璃庑殿顶（举折 + 翘角）
    add_curved_roof(15.2, 7.4, 3.6, 0.9 + 7.2 + 0.6, mat('glaze', COL['glaze']), lift=0.6)
    zr = 0.9 + 7.2 + 0.6 + 3.6
    for sx in (-1, 1):
        add_box((0.5, 0.56, 1.05), (sx * 3.44, 0, zr + 0.52), mat('glaze2', COL['glaze2']))
    for ix in range(-2, 3):
        add_box((0.3, 0.42, 0.42), (ix * 1.15, 0, zr + 0.24), mat('glaze2', COL['glaze2']))
    # 两侧翼墙（红墙延伸）
    for sx in (-1, 1):
        add_box((1.6, 5.2, 5.2), (sx * 7.3, 0, 0.9 + 2.6), mat('red2', COL['red2']))
    finish('enyousi')


def build_enmusi():
    clear()
    add_box((16.5, 8.2, 0.9), (0, 0, 0.45), mat('stone', COL['stone']), bevel=0.08)
    add_stairs_front(5.4, 4, 0.22, 0.6, -4.5 - 4 * 0.6, 0.0, mat('stone2', COL['stone2']))
    arch_r = 2.05
    arch_z = 0.9 + 2.75

    def cut_arch(obj, y_off=0.0, depth=12.0):
        c1 = add_cyl(arch_r, depth, (0, y_off, arch_z), mat('dark', COL['dark']), vertices=28, rot=(math.pi / 2, 0, 0))
        b1 = obj.modifiers.new('CutC', 'BOOLEAN'); b1.operation = 'DIFFERENCE'; b1.object = c1
        bpy.context.view_layer.objects.active = obj
        try: bpy.ops.object.modifier_apply(modifier=b1.name)
        except Exception: pass
        bpy.data.objects.remove(c1, do_unlink=True)
        c2 = add_box((arch_r * 2, depth, arch_z - 0.85), (0, y_off, (arch_z + 0.85) / 2), mat('dark', COL['dark']))
        b2 = obj.modifiers.new('CutB', 'BOOLEAN'); b2.operation = 'DIFFERENCE'; b2.object = c2
        bpy.context.view_layer.objects.active = obj
        try: bpy.ops.object.modifier_apply(modifier=b2.name)
        except Exception: pass
        bpy.data.objects.remove(c2, do_unlink=True)

    w = add_box((14.2, 5.2, 7.3), (0, 0, 0.9 + 3.65), mat('red', COL['red']))
    cut_arch(w, 0.0, 12.0)
    add_box((4.4, 0.3, 5.5), (0, 0.95, 0.9 + 2.75), mat('wood', COL['wood']))
    frame = add_box((5.8, 0.55, 5.3), (0, -2.72, 0.9 + 2.6), mat('white', COL['white']))
    cut_arch(frame, -2.72, 2.5)
    add_box((4.5, 0.28, 1.75), (0, -2.66, 0.9 + 6.9), mat('glaze2', COL['glaze2']))
    add_box((3.9, 0.36, 1.35), (0, -2.78, 0.9 + 6.9), mat('stone', COL['white']))
    add_box((14.9, 5.8, 0.6), (0, 0, 0.9 + 7.3 + 0.3), mat('glaze2', COL['glaze2']))
    add_curved_roof(15.9, 7.7, 3.7, 0.9 + 7.3 + 0.6, mat('glaze', COL['glaze']), lift=0.64)
    zr = 0.9 + 7.3 + 0.6 + 3.7
    for sx in (-1, 1):
        add_box((0.52, 0.58, 1.1), (sx * 3.6, 0, zr + 0.55), mat('glaze2', COL['glaze2']))
    for ix in range(-2, 3):
        add_box((0.3, 0.44, 0.44), (ix * 1.2, 0, zr + 0.25), mat('glaze2', COL['glaze2']))
    for sx in (-1, 1):
        add_box((1.7, 5.4, 5.3), (sx * 7.7, 0, 0.9 + 2.65), mat('red2', COL['red2']))
    finish('enmusi')


def build_donggongmen():
    clear()
    # 石台基与踏跺（东宫门：五开间单檐歇山，三明两暗，前立铜狮）
    TW, TD, TH = 34, 15, 1.4
    add_box((TW, TD, TH), (0, 0, TH / 2), mat('stone', COL['stone']), bevel=0.12)
    add_box((TW + 1.0, TD + 1.0, 0.26), (0, 0, 0.13), mat('stone2', COL['stone2']))
    add_stairs_front(10.0, 6, 0.233, 0.58, -TD / 2 - 6 * 0.58, 0.0, mat('stone2', COL['stone2']))
    zt = TH
    # 殿身（五开间）
    W, D, H = 28, 10, 8.6
    bh = H * 0.62
    add_box((W * 0.92, D * 0.8, bh), (0, 0, zt + bh / 2), mat('wall', COL['red']))
    # 檐柱（前后各 6 根）
    for i in range(6):
        x = -W * 0.44 + i * (W * 0.88 / 5)
        for y in (-D * 0.44, D * 0.44):
            add_cyl(0.36, bh, (x, y, zt + bh / 2), mat('col', COL['red2']), vertices=10)
    # 三明两暗：中间三间开门（暗），两端开间设槛墙与木格窗
    bays = [-W * 0.44 + (i + 0.5) * (W * 0.88 / 5) for i in range(5)]
    for bi, bx in enumerate(bays):
        if bi in (1, 2, 3):
            add_box((W * 0.88 / 5 * 0.62, 0.18, bh * 0.7), (bx, -D * 0.405, zt + bh * 0.42), mat('dark', COL['dark']))
        else:
            add_box((W * 0.88 / 5 * 0.72, 0.18, bh * 0.42), (bx, -D * 0.405, zt + bh * 0.32), mat('wood', COL['wood']))
            for j in (-1, 1):
                add_box((0.12, 0.24, bh * 0.42), (bx + j * W * 0.88 / 5 * 0.16, -D * 0.415, zt + bh * 0.32), mat('gold', COL['gold'], rough=0.5))
    # 正中匾额（素面示意）
    add_box((3.6, 0.3, 1.5), (0, -D * 0.46, zt + bh + 0.15), mat('glaze2', COL['glaze2']))
    add_box((3.0, 0.36, 1.1), (0, -D * 0.48, zt + bh + 0.15), mat('dark', COL['dark']))
    # 斗栱与额枋
    add_box((W * 0.96, D * 0.88, 0.55), (0, 0, zt + bh + 0.28), mat('dark', COL['dark']))
    for yy in (-D * 0.45, D * 0.45):
        add_box((W * 0.92, 0.34, 0.34), (0, yy, zt + bh + 0.14), mat('green', COL['green']))
    # 单檐歇山灰瓦顶（带黄琉璃剪边/正脊）
    rh = 4.2
    add_curved_roof(W + 4.2, D + 4.2, rh, zt + bh + 0.55, mat('roof', COL['tile']), lift=0.6)
    add_box((W * 0.46, 0.68, 0.42), (0, 0, zt + bh + 0.55 + rh + 0.1), mat('glaze2', COL['glaze2']))
    for sx in (-1, 1):
        add_box((0.55, 0.6, 0.9), (sx * W * 0.23, 0, zt + bh + 0.55 + rh + 0.42), mat('glaze2', COL['glaze2']))
    # 两侧红墙/翼墙
    for sx in (-1, 1):
        add_box((5.0, 4.2, 4.8), (sx * (W / 2 + 2.5), 0.4, zt + 2.4), mat('red2', COL['red2']))
    # 铜狮一对
    for sx in (-1, 1):
        add_lion(sx * 8.5, -9.6, zt * 0.0, mat('stone', COL['stone2']), mat('dark', COL['dark']), sc=1.05)
    # 殿后松柏
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (px, py, sc) in [(-16, 4, 1.1), (16, 4, 1.0), (-19, -2, 1.0), (19, -1, 0.95)]:
        add_pine(px, py, 0.0, sc, mt, ml)
    finish('donggongmen')


def build_temple():
    clear()
    # 静明园东岳庙：石台地 + 山门 + 正殿 + 东西配殿 + 院墙 + 松柏
    add_box((34, 34, 1.0), (0, 0, 0.5), mat('stone', COL['stone']), bevel=0.1)
    add_box((35, 35, 0.24), (0, 0, 0.12), mat('stone2', COL['stone2']))
    add_stairs_front(7.0, 5, 0.2, 0.5, -17 - 5 * 0.5, 0.0, mat('stone2', COL['stone2']))
    place_hall(10.5, 5.4, 5.6, COL['tile'], COL['red'], {'base_h': 0.7, 'steps': True}, dx=0, dy=-11.5, dz=1.0)
    place_hall(18.5, 10.0, 8.4, COL['tile'], COL['red'], {'base_h': 1.0, 'steps': True}, dx=0, dy=1.5, dz=1.0)
    place_hall(6.6, 10.5, 5.2, COL['tile'], COL['red'], {'base_h': 0.6, 'steps': False}, dx=-12.5, dy=0.5, dz=1.0)
    place_hall(6.6, 10.5, 5.2, COL['tile'], COL['red'], {'base_h': 0.6, 'steps': False}, dx=12.5, dy=0.5, dz=1.0)
    # 院墙
    mw = mat('wall', '#a89f8d')
    add_box((11.5, 0.9, 3.0), (-11.2, -15.2, 1.0 + 1.5), mw)
    add_box((11.5, 0.9, 3.0), (11.2, -15.2, 1.0 + 1.5), mw)
    add_box((0.9, 28.5, 3.0), (-16.0, -1.0, 1.0 + 1.5), mw)
    add_box((0.9, 28.5, 3.0), (16.0, -1.0, 1.0 + 1.5), mw)
    add_box((32.5, 0.9, 3.0), (0, 13.5, 1.0 + 1.5), mw)
    # 松柏与铜鼎
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (px, py, sc) in [(-13.5, -12.0, 1.0), (13.5, -12.0, 1.05), (-14.0, 9.5, 1.1), (14.0, 9.5, 0.95)]:
        add_pine(px, py, 1.0, sc, mt, ml)
    add_cyl(0.55, 1.0, (0, -6.5, 1.0 + 0.5), mat('dark', COL['dark']), vertices=8, r2=0.45)
    add_cyl(0.28, 0.85, (0, -6.5, 1.0 + 1.42), mat('gold', COL['gold'], rough=0.45, metal=0.5), vertices=8, r2=0.3)
    finish('temple')



def build_yudaiqiao():
    clear()
    # 清漪园西堤·玉带桥：单孔高拱汉白玉石桥（1879 赖阿芳照片）
    L = 30.0
    W = 6.6
    nseg = 13
    white = mat('white', COL['white'])
    stone2 = mat('stone2', COL['stone2'])
    dark = mat('dark', COL['dark'])

    def zd(x):
        c = max(0.0, math.cos(math.pi * x / L))
        return 0.5 + 7.0 * (c ** 1.35)

    for i in range(nseg):
        x0 = -L / 2 + i * L / nseg; x1 = x0 + L / nseg; xm = (x0 + x1) / 2
        ang = -math.atan2(zd(x1) - zd(x0), x1 - x0)
        add_box((L / nseg + 0.15, W, 0.85), (xm, 0, zd(xm)), white, rot=(0, ang, 0))
    # 单孔大拱：按拱券剖面逐段填充拱肩（避免整圆外筒）
    r_in = 5.8
    zc = zd(0) - 0.42 - r_in
    nwall = 28
    for i in range(nwall):
        xm = -L / 2 + (i + 0.5) * L / nwall
        ztop = zd(xm) - 0.4
        if abs(xm) < r_in:
            zarch = zc + math.sqrt(max(0.0, r_in * r_in - xm * xm))
        else:
            zarch = 0.0
        if ztop > zarch + 0.05:
            h = ztop - zarch
            add_box((L / nwall + 0.12, W, h), (xm, 0, zarch + h / 2), white)
    # 拱券石圈（细带）
    for k in range(20):
        a0 = math.pi * k / 20; a1 = math.pi * (k + 1) / 20
        am = (a0 + a1) / 2
        x = math.cos(am) * (r_in + 0.32); z = zc + math.sin(am) * (r_in + 0.32)
        add_box((0.62, W + 0.35, 0.7), (x, 0, z), stone2, rot=(0, am - math.pi / 2, 0))
    # 两端桥台
    for sx in (-1, 1):
        add_box((6.0, W + 1.4, 1.0), (sx * (L / 2 + 2.6), 0, 0.5), stone2)
        add_box((2.2, W + 1.8, 2.0), (sx * (L / 2 + 1.0), 0, 1.0), white)
    # 汉白玉望柱栏板
    xs = [-L / 2 + k * (L / 26) for k in range(27)]
    for y in (-W / 2 + 0.25, W / 2 - 0.25):
        for k, x in enumerate(xs):
            z = zd(x) + 0.4
            add_box((0.36, 0.36, 1.05), (x, y, z + 0.52), white)
            add_box((0.48, 0.48, 0.16), (x, y, z + 1.12), white)
            if k < len(xs) - 1:
                x2 = xs[k + 1]; ang = -math.atan2(zd(x2) - zd(x), x2 - x); xm = (x + x2) / 2
                add_box((x2 - x - 0.22, 0.2, 0.3), (xm, y, zd(xm) + 0.4 + 0.72), white, rot=(0, ang, 0))
    finish('yudaiqiao')


def build_zhichunting():
    clear()
    # 清漪园·知春亭：重檐四角攒尖方亭，立于湖中小岛，石桥连岸
    add_cyl(9.2, 1.1, (0, 0, 0.55), mat('stone', COL['stone']), vertices=18)
    add_cyl(10.4, 0.3, (0, 0, 0.15), mat('stone2', COL['stone2']), vertices=18)
    # 岛上叠石
    mr = mat('rock', COL['stone2'])
    for (rx, ry, sc) in [(-7.5, 2.0, 1.4), (7.2, 3.0, 1.2), (3.0, -7.4, 1.3), (-4.0, -6.8, 1.1), (-8.0, -2.5, 1.0)]:
        add_cyl(1.2 * sc, 2.0 * sc, (rx, ry, 0.9 + 0.8 * sc), mr, vertices=7, r2=0.45 * sc)
    zt = 1.1
    # 亭基与石栏
    add_box((8.4, 8.4, 0.9), (0, 0, zt + 0.45), mat('stone', COL['stone']), bevel=0.08)
    hx = 3.8
    mw = mat('white', COL['white'])
    for a, b, c, d in [(-hx, -hx, hx, -hx), (hx, -hx, hx, hx), (hx, hx, -hx, hx), (-hx, hx, -hx, -hx)]:
        add_rail_line(a, b, c, d, zt + 0.9, 0.85, mw, every=1.9)
    z0 = zt + 0.9
    # 12 根红柱
    cols = []
    for cx in (-3.0, -1.0, 1.0, 3.0):
        for cy in (-3.0, 3.0):
            cols.append((cx, cy))
    for cy in (-1.0, 1.0):
        for cx in (-3.0, 3.0):
            cols.append((cx, cy))
    for (cx, cy) in cols:
        add_cyl(0.28, 5.0, (cx, cy, z0 + 2.5), mat('red2', COL['red2']), vertices=8)
    add_box((6.8, 6.8, 0.45), (0, 0, z0 + 5.0), mat('dark', COL['dark']))
    # 重檐攒尖顶（下檐 + 上檐 + 宝顶）
    add_curved_roof(9.8, 9.8, 2.3, z0 + 5.15, mat('glaze', COL['glaze']), lift=0.55, ridge_ratio=0.08)
    add_cyl(3.5, 1.1, (0, 0, z0 + 7.2), mat('green', COL['green']), vertices=8, r2=3.4)
    add_curved_roof(7.0, 7.0, 3.2, z0 + 7.6, mat('glaze', COL['glaze']), lift=0.5, ridge_ratio=0.04)
    add_cyl(0.5, 2.2, (0, 0, z0 + 12.0), mat('gold', COL['gold'], rough=0.35, metal=0.65), vertices=8, r2=0.08)
    # 连岸石桥（西侧）
    add_box((12.0, 4.2, 0.9), (-14.5, 0, 1.15), mat('stone', COL['stone']))
    for yy in (-1.8, 1.8):
        add_box((12.0, 0.26, 0.34), (-14.5, yy, 2.2), mw)
        for k in range(6):
            add_box((0.34, 0.34, 1.0), (-20.0 + k * 2.2, yy, 1.6 + 0.5 + 0.3), mw)
    # 垂柳与松柏
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (px, py, sc) in [(-8.6, -4.5, 1.0), (8.8, -3.5, 1.05), (1.5, 8.5, 0.95), (-19.0, 3.5, 1.1)]:
        add_pine(px, py, 0.0, sc, mt, ml)
    finish('zhichunting')


def build_xiangshangate():
    clear()
    # 静宜园·香山公园东宫门：五开间单檐歇山灰瓦门殿，三明两暗，铜狮一对
    TW, TD, TH = 28, 12, 1.0
    add_box((TW, TD, TH), (0, 0, TH / 2), mat('stone', COL['stone']), bevel=0.1)
    add_box((TW + 0.9, TD + 0.9, 0.22), (0, 0, 0.11), mat('stone2', COL['stone2']))
    add_stairs_front(9.0, 5, 0.2, 0.55, -TD / 2 - 5 * 0.55, 0.0, mat('stone2', COL['stone2']))
    zt = TH
    W, D, H = 22, 8.2, 7.0
    bh = H * 0.58
    add_box((W * 0.9, D * 0.8, bh), (0, 0, zt + bh / 2), mat('wall', COL['red']))
    for i in range(6):
        x = -W * 0.43 + i * (W * 0.86 / 5)
        for y in (-D * 0.42, D * 0.42):
            add_cyl(0.3, bh, (x, y, zt + bh / 2), mat('col', COL['red2']), vertices=9)
    bays = [-W * 0.43 + (i + 0.5) * (W * 0.86 / 5) for i in range(5)]
    for bi, bx in enumerate(bays):
        if bi in (1, 2, 3):
            add_box((W * 0.86 / 5 * 0.62, 0.16, bh * 0.68), (bx, -D * 0.385, zt + bh * 0.42), mat('dark', COL['dark']))
        else:
            add_box((W * 0.86 / 5 * 0.7, 0.16, bh * 0.4), (bx, -D * 0.385, zt + bh * 0.34), mat('wood', COL['wood']))
    add_box((W * 0.9, D * 0.82, 0.42), (0, 0, zt + bh + 0.22), mat('dark', COL['dark']))
    rh = 3.6
    add_curved_roof(W + 3.2, D + 3.2, rh, zt + bh + 0.45, mat('roof', COL['tile']), lift=0.5)
    add_box((W * 0.42, 0.55, 0.34), (0, 0, zt + bh + 0.45 + rh + 0.06), mat('tile2', COL['tile2']))
    for sx in (-1, 1):
        add_box((4.2, 3.6, 4.0), (sx * (W / 2 + 2.0), 0.3, zt + 2.0), mat('red2', COL['red2']))
    for sx in (-1, 1):
        add_lion(sx * 6.8, -7.8, 0.0, mat('stone', COL['stone2']), mat('dark', COL['dark']), sc=0.9)
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (px, py, sc) in [(-12.0, 3.5, 1.15), (12.0, 3.5, 1.05), (-14.0, -1.5, 1.0), (14.0, -1.0, 1.1)]:
        add_pine(px, py, 0.0, sc, mt, ml)
    finish('xiangshangate')


def build_yuquanbaotu():
    clear()
    # 静明园·玉泉趵突：汉白玉方池 + 泉眼 + 碑亭（示意）
    add_box((18, 14, 0.6), (0, 0, 0.3), mat('stone', COL['stone']), bevel=0.08)
    add_box((19, 15, 0.2), (0, 0, 0.1), mat('stone2', COL['stone2']))
    zt = 0.6
    # 方池石栏
    mw = mat('white', COL['white'])
    pool_w = 8.0
    for (cx, cy, w, d) in [(0, -pool_w / 2, pool_w + 1.2, 0.9), (0, pool_w / 2, pool_w + 1.2, 0.9), (-pool_w / 2, 0, 0.9, pool_w - 0.9), (pool_w / 2, 0, 0.9, pool_w - 0.9)]:
        add_box((w, d, 0.75), (cx, cy, zt + 0.375), mw)
        add_box((w + 0.2, d + 0.2, 0.16), (cx, cy, zt + 0.82), mat('stone2', COL['stone2']))
    # 池水面与泉眼
    add_box((pool_w - 0.6, pool_w - 0.6, 0.12), (0, 0, zt + 0.55), mat('water', '#4f8188', rough=0.2, metal=0.05))
    for k in range(9):
        ang = k * 0.7
        rr = 0.4 + 0.5 * (k % 3)
        add_cyl(0.28 + 0.12 * (k % 2), 0.5, (math.cos(ang) * rr, math.sin(ang) * rr, zt + 0.8), mat('white', '#e8f2f0'), vertices=8, r2=0.02)
    # 池畔小桥
    add_box((3.6, 5.2, 0.35), (0, -6.4, zt + 0.12), mat('white', COL['white']))
    # 碑亭（方亭重檐）
    py = 5.6
    pz = zt
    add_box((5.6, 5.6, 0.8), (0, py, pz + 0.4), mat('stone', COL['stone']))
    for cx in (-2.2, 2.2):
        for cy in (-2.2, 2.2):
            add_cyl(0.26, 4.2, (cx, py + cy, pz + 0.8 + 2.1), mat('red2', COL['red2']), vertices=8)
    add_box((4.6, 4.6, 0.35), (0, py, pz + 5.0), mat('dark', COL['dark']))
    add_curved_roof(6.8, 6.8, 2.3, pz + 5.15, mat('glaze', COL['glaze']), lift=0.5, ridge_ratio=0.05)
    add_box((1.5, 0.35, 2.2), (0, py - 0.4, pz + 1.9), mat('stone', COL['white']))
    add_box((1.9, 0.6, 0.35), (0, py - 0.4, pz + 0.75), mat('stone2', COL['stone2']))
    add_cyl(0.28, 0.9, (0, py, pz + 6.2), mat('gold', COL['gold'], rough=0.4, metal=0.5), vertices=8, r2=0.06)
    # 松柏与叠石
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (px, py2, sc) in [(-7.8, 3.5, 1.05), (7.8, 3.5, 1.0), (-8.0, -3.5, 0.9), (8.2, -4.0, 1.1)]:
        add_pine(px, py2, 0.0, sc, mt, ml)
    mr = mat('rock', COL['stone2'])
    for (rx, ry, sc) in [(6.6, -5.6, 1.0), (-6.6, -5.2, 1.1), (7.4, 1.2, 0.8)]:
        add_cyl(1.1 * sc, 1.9 * sc, (rx, ry, 0.8 * sc), mr, vertices=7, r2=0.45 * sc)
    finish('yuquanbaotu')


def build_changlang():
    clear()
    # 清漪园·长廊（一段）：柱枋彩画、灰瓦顶、临湖石基
    L = 56.0
    add_box((L + 3.0, 7.2, 0.5), (0, 0, 0.25), mat('stone', COL['stone']))
    add_box((L + 3.4, 7.6, 0.2), (0, 0, 0.1), mat('stone2', COL['stone2']))
    for i in range(15):
        x = -L / 2 + i * (L / 14)
        for y in (-2.4, 2.4):
            add_cyl(0.24, 4.2, (x, y, 0.5 + 2.1), mat('red2', COL['red2']), vertices=8)
        # 坐凳栏杆
        for y in (-2.4, 2.4):
            if i < 14:
                x2 = x + L / 14
                add_box((L / 14 - 0.3, 0.16, 0.5), ((x + x2) / 2, y, 0.5 + 0.52), mat('red', COL['red']))
    # 额枋彩画带（绿/蓝/金）
    add_box((L + 0.8, 5.4, 0.42), (0, 0, 0.5 + 4.35), mat('green', COL['green']))
    add_box((L + 1.0, 5.6, 0.22), (0, 0, 0.5 + 4.72), mat('glaze2', COL['glaze2']))
    for i in range(14):
        x = -L / 2 + (i + 0.5) * (L / 14)
        for y in (-2.62, 2.62):
            add_box((2.4, 0.18, 0.32), (x, y, 0.5 + 4.3), mat('gold', COL['gold'], rough=0.55))
            add_box((1.2, 0.16, 0.2), (x, y, 0.5 + 4.55), mat('red2', COL['red2']))
    # 灰瓦卷棚廊顶
    add_curved_roof(L + 2.0, 7.4, 1.85, 0.5 + 4.95, mat('roof', COL['tile']), lift=0.32, ridge_ratio=0.92)
    for sx in (-1, 1):
        add_box((1.6, 7.8, 1.0), (sx * (L / 2 + 0.8), 0, 0.5 + 4.3), mat('red', COL['red']))
    # 廊端垂柳
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (px, py, sc) in [(-L / 2 - 5, -3.0, 1.05), (L / 2 + 5, 3.0, 1.0)]:
        add_pine(px, py, 0.0, sc, mt, ml)
    finish('changlang')


def build_miaogaota():
    clear()
    # 静明园·妙高塔（金刚宝座塔示意）：方形高台 + 五塔
    stone = mat('stone', COL['stone'])
    white = mat('white', COL['white'])
    tile = mat('tile', COL['tile2'])
    add_box((13, 13, 0.8), (0, 0, 0.4), mat('stone2', COL['stone2']))
    add_stairs_front(5.2, 6, 0.22, 0.55, -6.5 - 6 * 0.55, 0.0, mat('stone2', COL['stone2']))
    # 宝座台身（收分两层）
    add_box((11, 11, 7.6), (0, 0, 0.8 + 3.8), stone, bevel=0.15)
    add_box((9.5, 9.5, 1.2), (0, 0, 8.4 + 0.6), white)
    add_box((8.4, 8.4, 0.6), (0, 0, 9.6 + 0.3), stone)
    # 四面券龛（暗）
    for k in range(4):
        a = k * math.pi / 2
        px, py = math.cos(a) * 5.1, math.sin(a) * 5.1
        add_box((2.4, 0.2, 3.4), (px, py, 0.8 + 3.6), mat('dark', COL['dark']), rot=(0, 0, a + math.pi / 2))
        add_cyl(1.2, 0.25, (px, py, 0.8 + 5.3), mat('dark', COL['dark']), vertices=12, rot=(math.pi / 2, 0, a))
    # 五塔
    def mini_pagoda(x, y, z, sc, tiers=3):
        # 方形塔身 + 层层出檐 + 塔刹
        w = 2.0 * sc
        base = add_box((w * 1.25, w * 1.25, 0.5 * sc), (x, y, z + 0.25 * sc), white)
        zz = z + 0.5 * sc
        for t in range(tiers):
            rr = w * (1 - t * 0.13)
            add_box((rr, rr, 1.0 * sc), (x, y, zz + 0.5 * sc), stone)
            add_box((rr * 1.45, rr * 1.45, 0.28 * sc), (x, y, zz + 1.0 * sc + 0.14 * sc), tile)
            zz += 1.28 * sc
        add_cyl(0.36 * sc, 1.5 * sc, (x, y, zz + 0.75 * sc), mat('gold', COL['gold'], rough=0.4, metal=0.55), vertices=8, r2=0.05)
    mini_pagoda(0, 0, 10.2, 1.7, tiers=4)
    for sx in (-1, 1):
        for sy in (-1, 1):
            mini_pagoda(sx * 2.75, sy * 2.75, 10.2, 0.92, tiers=2)
    # 松柏与叠石
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (px, py, sc) in [(-8.6, 2.0, 1.05), (8.6, -1.5, 1.0), (2.0, 8.8, 0.95)]:
        add_pine(px, py, 0.0, sc, mt, ml)
    finish('miaogaota')


def build_xihuayuan():
    clear()
    # 畅春园·西花园（今海淀公园湖一带示意）：湖池 + 水榭 + 曲桥 + 柳岸
    add_cyl(15.0, 0.5, (0, 0, 0.25), mat('stone', COL['stone']), vertices=28)
    add_cyl(13.6, 0.12, (0, 0, 0.54), mat('water', '#4f8188', rough=0.2, metal=0.05), vertices=28)
    # 水榭（临湖方亭 + 平台）
    px, py = 0.0, 11.0
    add_box((12, 7, 0.9), (px, py, 0.55), mat('stone', COL['stone']))
    for cx in (-4.6, -1.6, 1.6, 4.6):
        for cy in (-2.4, 2.4):
            add_cyl(0.26, 4.4, (px + cx, py + cy, 1.0 + 2.2), mat('red2', COL['red2']), vertices=8)
    add_box((10.4, 5.2, 0.4), (px, py, 1.0 + 4.5), mat('dark', COL['dark']))
    add_curved_roof(13.0, 7.4, 2.4, 1.0 + 4.7, mat('roof', COL['tile']), lift=0.5, ridge_ratio=0.55)
    for a, b, c, d in [(px - 5.6, py - 3.1, px + 5.6, py - 3.1), (px - 5.6, py + 3.1, px + 5.6, py + 3.1)]:
        add_rail_line(a, b, c, d, 1.0, 0.9, mat('red2', COL['red2']), every=2.0)
    # 曲桥（跨水）
    pts = [(-10.5, 4.0), (-4.0, 2.0), (2.5, -2.0), (9.0, -5.0)]
    for i in range(len(pts) - 1):
        x0, y0 = pts[i]; x1, y1 = pts[i + 1]
        L2 = math.hypot(x1 - x0, y1 - y0); ang = math.atan2(y1 - y0, x1 - x0)
        add_box((L2 + 0.4, 2.4, 0.28), ((x0 + x1) / 2, (y0 + y1) / 2, 1.0), mat('white', COL['white']), rot=(0, 0, ang))
        for off in (-1.0, 1.0):
            ox, oy = -math.sin(ang) * off, math.cos(ang) * off
            add_box((L2, 0.16, 0.45), ((x0 + x1) / 2 + ox, (y0 + y1) / 2 + oy, 1.35), mat('red2', COL['red2']), rot=(0, 0, ang))
    # 岸石、垂柳松柏、小亭（西岸）
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (tx, ty, sc) in [(-13.5, 9.0, 1.05), (13.0, 9.5, 1.0), (-13.8, -7.5, 0.95), (12.6, -8.5, 1.05), (0.0, -15.2, 0.9)]:
        add_pine(tx, ty, 0.0, sc, mt, ml)
    mr = mat('rock', COL['stone2'])
    for (rx, ry, sc) in [(-12.0, 4.6, 1.1), (11.5, 3.5, 1.0), (6.0, -11.5, 1.2), (-8.0, 11.5, 0.9)]:
        add_cyl(1.2 * sc, 2.0 * sc, (rx, ry, 0.8 * sc), mr, vertices=7, r2=0.45 * sc)
    finish('xihuayuan')


def build_jingminglou():
    clear()
    # 清漪园·西堤景明楼（示意）：两层临湖楼阁 + 石台 + 柳岸
    add_box((18, 12, 0.9), (0, 0, 0.45), mat('stone', COL['stone']), bevel=0.08)
    add_box((19, 13, 0.24), (0, 0, 0.12), mat('stone2', COL['stone2']))
    add_stairs_front(5.6, 4, 0.22, 0.55, -6.0 - 4 * 0.55, 0.0, mat('stone2', COL['stone2']))
    zt = 0.9
    place_hall(13, 7.6, 5.2, COL['tile'], COL['red'], {'base_h': 0.5, 'steps': False}, dx=0, dy=0.3, dz=zt)
    place_hall(8.6, 5.4, 3.6, COL['tile'], COL['red'], {'base_h': 0.3, 'steps': False}, dx=0, dy=0.3, dz=zt + 4.9)
    # 台基栏杆
    mw = mat('white', COL['white'])
    for y in (-5.6, 5.6):
        add_rail_line(-8.6, y, 8.6, y, zt, 0.95, mw, every=2.0)
    for x in (-8.6, 8.6):
        add_rail_line(x, -5.6, x, 5.6, zt, 0.95, mw, every=2.0)
    # 临湖石栏与垂柳
    add_box((20, 1.4, 0.35), (0, -8.5, 0.35), mat('stone', COL['stone']))
    mt = mat('trunk', COL['wood']); ml = mat('pine', COL['green'])
    for (px, py, sc) in [(-11.0, -4.0, 1.1), (11.0, -4.0, 1.05), (-12.5, 5.0, 1.0), (12.5, 5.0, 1.1)]:
        add_pine(px, py, 0.0, sc, mt, ml)
    finish('jingminglou')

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
    ('enyousi', build_enyousi),
    ('enmusi', build_enmusi),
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
    ('yudaiqiao', build_yudaiqiao),
    ('zhichunting', build_zhichunting),
    ('xiangshangate', build_xiangshangate),
    ('yuquanbaotu', build_yuquanbaotu),
    ('changlang', build_changlang),
    ('miaogaota', build_miaogaota),
    ('xihuayuan', build_xihuayuan),
    ('jingminglou', build_jingminglou),
]

def main():
    os.makedirs(OUT, exist_ok=True)
    for nm, fn in BUILDERS:
        try:
            fn()
        except Exception as e:
            import traceback; traceback.print_exc()
            print('FAILED', nm, e)

if __name__ == '__main__':
    main()
