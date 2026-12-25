#!/usr/bin/env python3
"""Renders the cardboard box assets for the claim-box opening animation.

Outputs (public/icons/box/):
  box-closed.webp            closed box (claim icon + first opening frame)
  big/                       Big Box: same box + orange "B" badge (3D disc)
  giant/                     Giant Box: same box + yellow "G" badge (3D disc)
  s1_1..s1_6.webp            flap 1 (left) opening frames, last frame = fully open
  s2_1..s2_6.webp            flap 2 (right)
  s3_1..s3_6.webp            flap 3 (back)
  s4_1..s4_6.webp            flap 4 (front), last frame = all flaps open
  glow.webp                  interior light / sparkle burst
  noise-top.webp             three small curved strokes (top corner noise)
  noise-bottom.webp          three small curved strokes (bottom corner noise)
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons', 'box')
os.makedirs(OUT, exist_ok=True)
OUT_BIG = os.path.join(OUT, 'big')
os.makedirs(OUT_BIG, exist_ok=True)
OUT_GIANT = os.path.join(OUT, 'giant')
os.makedirs(OUT_GIANT, exist_ok=True)

# ── geometry ────────────────────────────────────────────────────────
W, D, H = 1.00, 0.62, 0.66          # box width (x), depth (y), height (z)
YAW, PITCH = math.radians(33), math.radians(25)
FOCAL = 6.0
CW, CH = 380, 330                   # CSS canvas size
SS = 3                              # supersampling

ca, sa = math.cos(YAW), math.sin(YAW)
cp, sp = math.cos(PITCH), math.sin(PITCH)

def project(p, fit):
    x, y, z = p
    x1 = x * ca + y * sa
    y1 = -x * sa + y * ca
    depth = y1 * cp - z * sp
    k = FOCAL / (FOCAL + depth)
    sx = x1 * k
    sy = -(z * cp + y1 * sp) * k
    ox, oy, s = fit
    return (ox + sx * s, oy + sy * s)

def depth_of(p):
    x, y, z = p
    y1 = -x * sa + y * ca
    return y1 * cp - z * sp

# ── flaps ───────────────────────────────────────────────────────────
# each flap: hinge point A, hinge direction E, closed direction C, length, height
FLAPS = {
    'left':  dict(A=(0, 0, H), E=(0, 1, 0), C=(1, 0, 0),  L=D, FH=W / 2 - 0.006),
    'right': dict(A=(W, 0, H), E=(0, 1, 0), C=(-1, 0, 0), L=D, FH=W / 2 - 0.006),
    'back':  dict(A=(0, D, H), E=(1, 0, 0), C=(0, -1, 0), L=W, FH=D / 2 - 0.006),
    'front': dict(A=(0, 0, H), E=(1, 0, 0), C=(0, 1, 0),  L=W, FH=D / 2 - 0.006),
}
ORDER = ['left', 'right', 'back', 'front']
OPEN_ANGLE = 152.0                  # degrees; flaps end slightly above horizontal, pointing out
# Angles of the 6 frames of one flap. The first frame is already clearly lifted, so the
# flap never looks like a thin "ghost" sliver lying flat on the lid while it starts to open.
STAGE_ANGLES = [55.0, 75.0, 95.0, 115.0, 134.0, OPEN_ANGLE]

def flap_quad(name, ang_deg):
    f = FLAPS[name]
    t = math.radians(ang_deg)
    A = np.array(f['A'], float); E = np.array(f['E'], float)
    C = np.array(f['C'], float); Z = np.array([0, 0, 1.0])
    dirv = C * math.cos(t) + Z * math.sin(t)
    p0 = A
    p1 = A + E * f['L']
    p2 = p1 + dirv * f['FH']
    p3 = A + dirv * f['FH']
    return [tuple(p0), tuple(p1), tuple(p2), tuple(p3)]

# ── colours ─────────────────────────────────────────────────────────
TOP   = (224, 183, 132)
FRONT = (199, 146, 90)
RIGHT = (170, 117, 68)
CAV_B = (58, 38, 22)
CAV_L = (82, 56, 34)
FLAP  = (213, 168, 114)
EDGE  = (98, 64, 34)
DARK  = (74, 48, 26)

LIGHT = np.array([-0.38, -0.52, 0.76]); LIGHT /= np.linalg.norm(LIGHT)

def shade_col(base, pts3, k_amb=0.62, k_dif=0.52):
    a = np.array(pts3[0]); b = np.array(pts3[1]); c = np.array(pts3[2])
    n = np.cross(b - a, c - a)
    ln = np.linalg.norm(n)
    if ln < 1e-9:
        return base
    n /= ln
    d = abs(float(np.dot(n, LIGHT)))
    s = k_amb + k_dif * d
    return tuple(min(255, max(0, int(v * s))) for v in base)

# ── fit: canvas mapping ─────────────────────────────────────────────
_all_pts = [(x, y, z) for x in (0, W) for y in (0, D) for z in (0, H)]
for nm in ORDER:
    _all_pts += flap_quad(nm, 0) + flap_quad(nm, OPEN_ANGLE) + [
        (FLAPS[nm]['A'][0], FLAPS[nm]['A'][1], H + 0.40),
        (FLAPS[nm]['A'][0] + FLAPS[nm]['C'][0] * FLAPS[nm]['FH'],
         FLAPS[nm]['A'][1] + FLAPS[nm]['C'][1] * FLAPS[nm]['FH'], H + 0.40),
    ]

def raw_screen(p):
    x, y, z = p
    x1 = x * ca + y * sa
    y1 = -x * sa + y * ca
    depth = y1 * cp - z * sp
    k = FOCAL / (FOCAL + depth)
    return (x1 * k, -(z * cp + y1 * sp) * k)

_raw = [raw_screen(p) for p in _all_pts]
_minx = min(p[0] for p in _raw); _maxx = max(p[0] for p in _raw)
_miny = min(p[1] for p in _raw); _maxy = max(p[1] for p in _raw)
MARGIN = 12
_fit_s = min((CW - 2 * MARGIN) / (_maxx - _minx), (CH - 2 * MARGIN) / (_maxy - _miny))
_fit_ox = (CW - (_maxx - _minx) * _fit_s) / 2 - _minx * _fit_s
_fit_oy = (CH - (_maxy - _miny) * _fit_s) / 2 - _miny * _fit_s
FIT = (_fit_ox, _fit_oy, _fit_s)

def P(p):
    x, y = project(p, FIT)
    return (x * SS, y * SS)

def anchor(p):
    """Normalised (0..1) canvas coordinates of a 3D point, for CSS overlays."""
    x, y = project(p, FIT)
    return round(x / CW, 4), round(y / CH, 4)

# ── drawing helpers ─────────────────────────────────────────────────
def grad_poly(img, pts, c1, c2, outline=None, ow=1):
    """Filled polygon with a vertical gradient c1 (top) -> c2 (bottom)."""
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    x0 = max(0, int(math.floor(min(xs))) - 1); x1 = min(img.width, int(math.ceil(max(xs))) + 2)
    y0 = max(0, int(math.floor(min(ys))) - 1); y1 = min(img.height, int(math.ceil(max(ys))) + 2)
    if x1 <= x0 or y1 <= y0:
        return
    w, h = x1 - x0, y1 - y0
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).polygon([(p[0] - x0, p[1] - y0) for p in pts], fill=255)
    t = np.linspace(0, 1, h)[:, None]
    c1 = np.array(c1, float); c2 = np.array(c2, float)
    arr = (c1[None, None, :] * (1 - t)[:, :, None] + c2[None, None, :] * t[:, :, None])
    arr = np.broadcast_to(arr, (h, w, 3)).astype(np.uint8)
    grad = Image.fromarray(arr, 'RGB').convert('RGBA')
    img.paste(grad, (x0, y0), mask)
    if outline:
        ImageDraw.Draw(img).line([tuple(p) for p in pts] + [tuple(pts[0])], fill=outline, width=ow, joint='curve')

# ── Box badges: round 3D disc with a bold letter ────────────────────
#   B = Big Box  (orange disc, dark blue "B")
#   G = Giant Box (yellow disc, dark green "G")
BADGE_STYLES = {
    'B': dict(base=(242, 138, 30), hi=(255, 190, 100), outline=(126, 62, 8),
              letter=(13, 32, 72), rim=(246, 142, 34), rim_outline=(96, 46, 6)),
    'G': dict(base=(250, 206, 44), hi=(255, 240, 156), outline=(122, 90, 8),
              letter=(16, 74, 40), rim=(252, 210, 52), rim_outline=(102, 76, 8)),
}

def letter_mask(letter, S):
    k = S / 512.0
    m = Image.new('L', (S, S), 0); md = ImageDraw.Draw(m)
    if letter == 'B':
        md.rounded_rectangle([150 * k, 112 * k, 228 * k, 400 * k], radius=12 * k, fill=255)
        md.ellipse([188 * k, 112 * k, 358 * k, 268 * k], fill=255)   # top bowl
        md.ellipse([188 * k, 244 * k, 376 * k, 400 * k], fill=255)   # bottom bowl
        md.ellipse([234 * k, 158 * k, 304 * k, 222 * k], fill=0)     # top hole
        md.ellipse([238 * k, 290 * k, 318 * k, 354 * k], fill=0)     # bottom hole
    else:
        # bold geometric "G": thick ring, open at the upper right, with a bar into the centre
        md.ellipse([112 * k, 112 * k, 400 * k, 400 * k], fill=255)
        md.ellipse([176 * k, 176 * k, 336 * k, 336 * k], fill=0)
        md.rectangle([256 * k, 90 * k, 424 * k, 236 * k], fill=0)                     # opening
        md.rounded_rectangle([252 * k, 230 * k, 398 * k, 296 * k], radius=8 * k, fill=255)  # bar
        md.ellipse([330 * k, 230 * k, 414 * k, 314 * k], fill=255)                    # rounded bar end
    return m

def badge_image(letter='B', S=768):
    st = BADGE_STYLES[letter]
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = S / 512.0
    d.ellipse([4 * k, 4 * k, S - 4 * k, S - 4 * k], fill=st['base'] + (255,), outline=st['outline'] + (255,), width=max(2, int(16 * k)))
    d.ellipse([26 * k, 26 * k, S - 26 * k, S - 26 * k], outline=st['hi'] + (255,), width=max(1, int(8 * k)))
    ink = Image.new('RGBA', (S, S), st['letter'] + (255,))
    im.paste(ink, (0, 0), letter_mask(letter, S))
    # Match the cardboard front-face light (ambient + diffuse) and add a soft top-down gradient,
    # so the badge sits in the same light as the box instead of looking pasted on.
    a = np.array(im).astype(np.float32)
    yy = np.linspace(0, 1, S)[:, None]
    light = FRONT_SHADE * (1.10 - 0.20 * yy)
    a[:, :, :3] = np.clip(a[:, :, :3] * light[:, :, None], 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

# front-face light factor (see shade_col): normal (0,1,0) -> |n . LIGHT|
FRONT_SHADE = 0.62 + 0.52 * abs(float(LIGHT[1]))
BADGE_R  = 0.19 * W                 # badge radius on the front face
BADGE_X  = 0.31 * W                 # centre x on the front face
BADGE_Z  = 0.40 * H                 # centre height
BADGE_TH = 0.055                    # how far the badge sticks out of the box (3D thickness)

def homography(src, dst):
    """8 coefficients mapping dst (screen) points to src (badge) points for PIL PERSPECTIVE."""
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); B.append(v)
    return np.linalg.solve(np.array(A, float), np.array(B, float))

def disc_ring(u, y, z, r, n=56):
    return [(u + r * math.cos(2 * math.pi * i / n), y, z + r * math.sin(2 * math.pi * i / n)) for i in range(n)]

def paste_badge(img, letter='B'):
    """Draws the badge as a 3D disc standing on the front face (y = 0): a soft shadow on the
    cardboard, a visible side wall (rim) that sticks out toward the viewer, and the letter
    face warped with the same perspective as the box front."""
    u0, z0, r, th = BADGE_X, BADGE_Z, BADGE_R, BADGE_TH
    st = BADGE_STYLES[letter]

    # 1) soft drop shadow on the cardboard (light comes from the upper left, so it falls right/down)
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
    sh_pts = [P(p) for p in disc_ring(u0 + 0.045, 0.0, z0 - 0.045, r * 1.02)]
    ImageDraw.Draw(sh).polygon(sh_pts, fill=(28, 14, 2, 140))
    sh = sh.filter(ImageFilter.GaussianBlur(5 * SS))
    img.alpha_composite(sh)

    # 2) side wall (rim) of the disc: only the half whose outward normal faces the camera
    cam = np.array([sa * cp, -ca * cp, sp]); cam /= np.linalg.norm(cam)
    n = 64
    rim = []
    for i in range(n):
        t0 = 2 * math.pi * i / n; t1 = 2 * math.pi * (i + 1) / n; tm = (t0 + t1) / 2
        nrm = np.array([math.cos(tm), 0.0, math.sin(tm)])
        if float(np.dot(nrm, cam)) <= 0.02:
            continue
        q3 = [(u0 + r * math.cos(t0), -th, z0 + r * math.sin(t0)),
              (u0 + r * math.cos(t1), -th, z0 + r * math.sin(t1)),
              (u0 + r * math.cos(t1), 0.0, z0 + r * math.sin(t1)),
              (u0 + r * math.cos(t0), 0.0, z0 + r * math.sin(t0))]
        d = sum(depth_of(p) for p in q3) / 4
        lum = FRONT_SHADE * (0.50 + 0.42 * max(0.0, float(np.dot(nrm, LIGHT))))
        col = tuple(max(0, min(255, int(v * lum))) for v in st['rim']) + (255,)
        rim.append((d, [P(p) for p in q3], col))
    rim.sort(key=lambda it: -it[0])
    rd = ImageDraw.Draw(img)
    for _, pts, col in rim:
        rd.polygon(pts, fill=col, outline=st['rim_outline'] + (255,))

    # 3) front face of the badge at y = -th, perspective-warped onto the box front
    c3 = [(u0 - r, -th, z0 + r), (u0 + r, -th, z0 + r), (u0 + r, -th, z0 - r), (u0 - r, -th, z0 - r)]
    pts = [P(p) for p in c3]
    badge = badge_image(letter)
    S = badge.width
    coeffs = homography([(0, 0), (S, 0), (S, S), (0, S)], pts)
    warped = badge.transform(img.size, Image.PERSPECTIVE, tuple(coeffs), Image.BICUBIC)
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).polygon([P(p) for p in disc_ring(u0, -th, z0, r)], fill=255)
    r_, g_, b_, a_ = warped.split()
    warped.putalpha(ImageChops.multiply(a_, mask))
    img.alpha_composite(warped)

def draw_box(img, opened, badge=None):
    """opened: dict name -> angle (degrees). badge: None, 'B' (Big Box) or 'G' (Giant Box).
    Draws box + flaps far to near."""
    # shadow under the box
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    base = [P((x, y, 0)) for x, y in [(-0.04, -0.06), (W + 0.06, -0.08), (W + 0.10, D + 0.06), (-0.06, D + 0.04)]]
    sd.polygon(base, fill=(0, 0, 0, 90))
    sh = sh.filter(ImageFilter.GaussianBlur(7 * SS))
    img.alpha_composite(sh)

    items = []  # (depth, draw_fn)
    def add(pts3, color, top_boost=10):
        pts = [P(p) for p in pts3]
        d = sum(depth_of(p) for p in pts3) / len(pts3)
        c_top = tuple(min(255, min(255, c + top_boost)) for c in color)
        items.append((d, lambda pts=pts, ct=c_top, cb=color: grad_poly(img, pts, ct, cb, outline=EDGE + (255,), ow=max(1, SS))))

    # cavity interior: inner back wall + inner left wall
    CH_ = 0.36
    add([(0, D - 0.004, H), (W, D - 0.004, H), (W, D - 0.004, H - CH_), (0, D - 0.004, H - CH_)], CAV_B, top_boost=26)
    add([(0.004, 0, H), (0.004, D, H), (0.004, D, H - CH_), (0.004, 0, H - CH_)], CAV_L, top_boost=18)
    # outer right + front faces
    add([(W, 0, H), (W, D, H), (W, D, 0), (W, 0, 0)], RIGHT, top_boost=8)
    add([(0, 0, H), (W, 0, H), (W, 0, 0), (0, 0, 0)], FRONT, top_boost=8)
    if badge:
        fd = sum(depth_of(p) for p in [(0, 0, H), (W, 0, H), (W, 0, 0), (0, 0, 0)]) / 4
        items.append((fd - 0.02, lambda: paste_badge(img, badge)))

    # flaps
    for nm in ORDER:
        ang = opened.get(nm, 0.0)
        q = flap_quad(nm, ang)
        col = shade_col(FLAP, q)
        pts = [P(p) for p in q]
        d = sum(depth_of(p) for p in q) / 4
        ct = tuple(min(255, c + 8) for c in col)
        cb = tuple(max(0, c - 10) for c in col)
        def fn(pts=pts, ct=ct, cb=cb, q=q, ang=ang, nm=nm):
            grad_poly(img, pts, ct, cb, outline=EDGE + (255,), ow=max(1, SS))
            # soft crease near the hinge so the flap reads as folded cardboard
            if ang > 8:
                e0, e1 = P(q[0]), P(q[1])
                mid = lambda a, b, t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
                m0 = (pts[0][0] * .78 + pts[3][0] * .22, pts[0][1] * .78 + pts[3][1] * .22)
                m1 = (pts[1][0] * .78 + pts[2][0] * .22, pts[1][1] * .78 + pts[2][1] * .22)
                ImageDraw.Draw(img).line([m0, m1], fill=EDGE + (70,), width=max(1, SS))
        items.append((d, fn))

    items.sort(key=lambda it: -it[0])
    for _, fn in items:
        fn()

def finish(img):
    """Downscale, add subtle cardboard grain, save ready RGBA."""
    small = img.resize((CW, CH), Image.LANCZOS)
    a = np.array(small).astype(np.int16)
    rng = np.random.default_rng(7)
    n = rng.normal(0, 3.2, (CH, CW, 1)).astype(np.int16)
    rgb = np.clip(a[:, :, :3] + n, 0, 255)
    a[:, :, :3] = rgb
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

def render(opened, badge=None):
    img = Image.new('RGBA', (CW * SS, CH * SS), (0, 0, 0, 0))
    draw_box(img, opened, badge)
    return finish(img)

def save(im, name, out=OUT):
    path = os.path.join(out, name)
    im.save(path, 'WEBP', quality=92, method=6)
    return path

# ── frames ──────────────────────────────────────────────────────────
CLOSED = {nm: 0.0 for nm in ORDER}
save(render(CLOSED), 'box-closed.webp')

STEPS = len(STAGE_ANGLES)
opened = dict(CLOSED)
for st, nm in enumerate(ORDER, 1):
    for i in range(1, STEPS + 1):
        opened[nm] = STAGE_ANGLES[i - 1]
        save(render(opened), 's%d_%d.webp' % (st, i))
    opened[nm] = OPEN_ANGLE
    print('stage', st, nm, '->', 's%d_%d.webp' % (st, STEPS))

# ── Big Box / Giant Box frames: same box + the letter badge on the front face ──
def gen_badged_box(out, letter):
    save(render(CLOSED, letter), 'box-closed.webp', out)
    opened = dict(CLOSED)
    for st, nm in enumerate(ORDER, 1):
        for i in range(1, STEPS + 1):
            opened[nm] = STAGE_ANGLES[i - 1]
            save(render(opened, letter), 's%d_%d.webp' % (st, i), out)
        opened[nm] = OPEN_ANGLE
    # reward-card icon: closed box with its badge, 128x128. Crop to the drawn box first,
    # so the box is as big in the icon as the simple box icon.
    _full = render(CLOSED, letter)
    _bb = _full.getbbox() or (0, 0, _full.width, _full.height)
    _side = int(max(_bb[2] - _bb[0], _bb[3] - _bb[1]) * 1.12)
    _ico = Image.new('RGBA', (_side, _side), (0, 0, 0, 0))
    _ico.alpha_composite(_full.crop(_bb), ((_side - (_bb[2] - _bb[0])) // 2, (_side - (_bb[3] - _bb[1])) // 2))
    save(_ico.resize((128, 128), Image.LANCZOS), 'icon.webp', out)
    print('box frames ->', out, len(os.listdir(out)), 'files')

gen_badged_box(OUT_BIG, 'B')
gen_badged_box(OUT_GIANT, 'G')

# ── glow ────────────────────────────────────────────────────────────
GS = 360
yy, xx = np.mgrid[0:GS, 0:GS].astype(np.float32)
cx = cy = (GS - 1) / 2.0
dx = (xx - cx) / (GS / 2.0); dy = (yy - cy) / (GS / 2.0)
r = np.sqrt(dx * dx + dy * dy)
ang = np.arctan2(dy, dx)
rays = np.abs(np.sin(ang * 9 + 0.6)) ** 6 * 0.45 + np.abs(np.sin(ang * 5 - 1.1)) ** 10 * 0.25
fall = np.clip(1 - r, 0, 1) ** 1.8
a = np.clip(fall * (0.80 + rays) * 1.05, 0, 1)
core = np.clip(1 - r * 2.2, 0, 1) ** 2
col_r = 255 * np.ones_like(a)
col_g = np.clip(226 + 26 * core, 0, 255)
col_b = np.clip(150 + 90 * core, 0, 255)
g = np.dstack([col_r, col_g, col_b, a * 255]).astype(np.uint8)
save(Image.fromarray(g, 'RGBA'), 'glow.webp')

# ── corner noise strokes (3 curved ticks per group) ─────────────────
def noise_group(name, flip):
    sw, shh = 150, 120
    img = Image.new('RGBA', (sw * 4, shh * 4), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    def curve(p0, p1, p2, wd):
        pts = []
        for i in range(41):
            t = i / 40.0
            x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0]
            y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1]
            pts.append((x * 4, y * 4))
        dr.line(pts, fill=(245, 228, 196, 215), width=int(round(wd * 4)), joint='curve')
        for p in (pts[0], pts[-1]):
            dr.ellipse([p[0] - wd * 2, p[1] - wd * 2, p[0] + wd * 2, p[1] + wd * 2], fill=(245, 228, 196, 215))
    # three short, slightly bent strokes fanning out
    specs = [((12, 74), (54, 84), (86, 110), 3.8),
             ((24, 38), (70, 50), (108, 74), 4.2),
             ((58, 10), (100, 22), (134, 42), 3.8)]
    if flip:
        specs = [((sw - p0[0], shh - p0[1]), (sw - p1[0], shh - p1[1]), (sw - p2[0], shh - p2[1]), w)
                 for p0, p1, p2, w in specs]
    for p0, p1, p2, wd in specs:
        curve(p0, p1, p2, wd)
    img = img.resize((sw, shh), Image.LANCZOS)
    save(img, name)

noise_group('noise-top.webp', False)
noise_group('noise-bottom.webp', True)

# ── anchors for the game code ───────────────────────────────────────
print('anchors', {
    'openCenter': anchor((W / 2, D / 2, H)),
    'frontTop': anchor((W / 2, 0, H)),
    'backTop': anchor((W / 2, D, H)),
    'bottom': anchor((W / 2, D / 2, 0)),
    'leftTop': anchor((0, D / 2, H)),
    'rightTop': anchor((W, D / 2, H)),
    'boxTopLeft': anchor((0, 0, H)),
    'boxTopRight': anchor((W, D, H)),
    'boxBottomLeft': anchor((0, 0, 0)),
    'boxBottomRight': anchor((W, 0, 0)),
})
print('done', len(os.listdir(OUT)), 'files in', OUT)
