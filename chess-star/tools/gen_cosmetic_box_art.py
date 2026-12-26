#!/usr/bin/env python3
"""Renders the opening frames for the two cosmetic boxes.

Outputs:
  public/icons/box/makeup-pouch/  box-closed.webp + s1_1..s4_6.webp
  public/icons/box/cosmetic-bag/  box-closed.webp + s1_1..s4_6.webp

Same 3D box shape and flap animation as gen_box_art.py, with their own colours
and a round 3D badge with the letters "M" (Makeup Pouch) and "C" (Cosmetic Bag).
Run:  python3 tools/gen_cosmetic_box_art.py
"""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons', 'box')
OUT_M = os.path.join(OUT, 'makeup-pouch')
OUT_C = os.path.join(OUT, 'cosmetic-bag')
os.makedirs(OUT_M, exist_ok=True)
os.makedirs(OUT_C, exist_ok=True)

# ── geometry (same as gen_box_art.py) ───────────────────────────────
W, D, H = 1.00, 0.62, 0.66
YAW, PITCH = math.radians(33), math.radians(25)
FOCAL = 6.0
CW, CH = 380, 330
SS = 3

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

FLAPS = {
    'left':  dict(A=(0, 0, H), E=(0, 1, 0), C=(1, 0, 0),  L=D, FH=W / 2 - 0.006),
    'right': dict(A=(W, 0, H), E=(0, 1, 0), C=(-1, 0, 0), L=D, FH=W / 2 - 0.006),
    'back':  dict(A=(0, D, H), E=(1, 0, 0), C=(0, -1, 0), L=W, FH=D / 2 - 0.006),
    'front': dict(A=(0, 0, H), E=(1, 0, 0), C=(0, 1, 0),  L=W, FH=D / 2 - 0.006),
}
ORDER = ['left', 'right', 'back', 'front']
OPEN_ANGLE = 152.0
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

def grad_poly(img, pts, c1, c2, outline=None, ow=1):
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

# ── badges: round 3D disc with a bold letter ────────────────────────
#   M = Makeup Pouch (gold disc, dark plum "M")
#   C = Cosmetic Bag (cream-gold disc, dark plum "C")
BADGE_STYLES = {
    'M': dict(base=(241, 196, 15), hi=(255, 240, 178), outline=(122, 90, 8),
              letter=(58, 22, 38), rim=(246, 200, 25), rim_outline=(102, 76, 8)),
    'C': dict(base=(255, 224, 158), hi=(255, 246, 220), outline=(140, 96, 20),
              letter=(88, 28, 40), rim=(252, 214, 150), rim_outline=(120, 82, 16)),
}

def letter_mask(letter, S):
    k = S / 512.0
    m = Image.new('L', (S, S), 0); md = ImageDraw.Draw(m)
    if letter == 'M':
        md.polygon([
            (146 * k, 134 * k), (212 * k, 134 * k), (256 * k, 252 * k),
            (300 * k, 134 * k), (366 * k, 134 * k), (366 * k, 392 * k),
            (306 * k, 392 * k), (306 * k, 232 * k), (256 * k, 336 * k),
            (206 * k, 232 * k), (206 * k, 392 * k), (146 * k, 392 * k),
        ], fill=255)
    else:
        # bold geometric "C": thick ring, open on the right side
        md.ellipse([112 * k, 112 * k, 400 * k, 400 * k], fill=255)
        md.ellipse([176 * k, 176 * k, 336 * k, 336 * k], fill=0)
        md.rectangle([268 * k, 90 * k, 440 * k, 262 * k], fill=0)
    return m

def badge_image(letter, S=768):
    st = BADGE_STYLES[letter]
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = S / 512.0
    d.ellipse([4 * k, 4 * k, S - 4 * k, S - 4 * k], fill=st['base'] + (255,), outline=st['outline'] + (255,), width=max(2, int(16 * k)))
    d.ellipse([26 * k, 26 * k, S - 26 * k, S - 26 * k], outline=st['hi'] + (255,), width=max(1, int(8 * k)))
    ink = Image.new('RGBA', (S, S), st['letter'] + (255,))
    im.paste(ink, (0, 0), letter_mask(letter, S))
    a = np.array(im).astype(np.float32)
    yy = np.linspace(0, 1, S)[:, None]
    light = 1.04 - 0.18 * yy
    a[:, :, :3] = np.clip(a[:, :, :3] * light[:, :, None], 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

FRONT_SHADE = 0.62 + 0.52 * abs(float(LIGHT[1]))
BADGE_R = 0.19 * W
BADGE_X = 0.31 * W
BADGE_Z = 0.40 * H
BADGE_TH = 0.055

def homography(src, dst):
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); B.append(v)
    return np.linalg.solve(np.array(A, float), np.array(B, float))

def disc_ring(u, y, z, r, n=56):
    return [(u + r * math.cos(2 * math.pi * i / n), y, z + r * math.sin(2 * math.pi * i / n)) for i in range(n)]

def paste_badge(img, letter):
    u0, z0, r, th = BADGE_X, BADGE_Z, BADGE_R, BADGE_TH
    st = BADGE_STYLES[letter]
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
    sh_pts = [P(p) for p in disc_ring(u0 + 0.045, 0.0, z0 - 0.045, r * 1.02)]
    ImageDraw.Draw(sh).polygon(sh_pts, fill=(28, 14, 2, 140))
    sh = sh.filter(ImageFilter.GaussianBlur(5 * SS))
    img.alpha_composite(sh)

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

def draw_box(img, opened, theme, badge=None):
    EDGE = theme['EDGE']
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    base = [P((x, y, 0)) for x, y in [(-0.04, -0.06), (W + 0.06, -0.08), (W + 0.10, D + 0.06), (-0.06, D + 0.04)]]
    sd.polygon(base, fill=(0, 0, 0, 90))
    sh = sh.filter(ImageFilter.GaussianBlur(7 * SS))
    img.alpha_composite(sh)

    items = []
    def add(pts3, color, top_boost=10):
        pts = [P(p) for p in pts3]
        d = sum(depth_of(p) for p in pts3) / len(pts3)
        c_top = tuple(min(255, c + top_boost) for c in color)
        items.append((d, lambda pts=pts, ct=c_top, cb=color: grad_poly(img, pts, ct, cb, outline=EDGE + (255,), ow=max(1, SS))))

    CH_ = 0.36
    add([(0, D - 0.004, H), (W, D - 0.004, H), (W, D - 0.004, H - CH_), (0, D - 0.004, H - CH_)], theme['CAV_B'], top_boost=26)
    add([(0.004, 0, H), (0.004, D, H), (0.004, D, H - CH_), (0.004, 0, H - CH_)], theme['CAV_L'], top_boost=18)
    add([(W, 0, H), (W, D, H), (W, D, 0), (W, 0, 0)], theme['RIGHT'], top_boost=8)
    add([(0, 0, H), (W, 0, H), (W, 0, 0), (0, 0, 0)], theme['FRONT'], top_boost=8)
    if badge:
        fd = sum(depth_of(p) for p in [(0, 0, H), (W, 0, H), (W, 0, 0), (0, 0, 0)]) / 4
        items.append((fd - 0.02, lambda: paste_badge(img, badge)))

    for nm in ORDER:
        ang = opened.get(nm, 0.0)
        q = flap_quad(nm, ang)
        col = shade_col(theme['FLAP'], q)
        pts = [P(p) for p in q]
        d = sum(depth_of(p) for p in q) / 4
        ct = tuple(min(255, c + 8) for c in col)
        cb = tuple(max(0, c - 10) for c in col)
        def fn(pts=pts, ct=ct, cb=cb, ang=ang):
            grad_poly(img, pts, ct, cb, outline=EDGE + (255,), ow=max(1, SS))
            if ang > 8:
                m0 = (pts[0][0] * .78 + pts[3][0] * .22, pts[0][1] * .78 + pts[3][1] * .22)
                m1 = (pts[1][0] * .78 + pts[2][0] * .22, pts[1][1] * .78 + pts[2][1] * .22)
                ImageDraw.Draw(img).line([m0, m1], fill=EDGE + (70,), width=max(1, SS))
        items.append((d, fn))

    items.sort(key=lambda it: -it[0])
    for _, fn in items:
        fn()

def finish(img):
    small = img.resize((CW, CH), Image.LANCZOS)
    a = np.array(small).astype(np.int16)
    rng = np.random.default_rng(7)
    n = rng.normal(0, 3.0, (CH, CW, 1)).astype(np.int16)
    a[:, :, :3] = np.clip(a[:, :, :3] + n, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

def render(opened, theme, badge=None):
    img = Image.new('RGBA', (CW * SS, CH * SS), (0, 0, 0, 0))
    draw_box(img, opened, theme, badge)
    return finish(img)

def save(im, name, out):
    im.save(os.path.join(out, name), 'WEBP', quality=92, method=6)

CLOSED = {nm: 0.0 for nm in ORDER}
STEPS = len(STAGE_ANGLES)

def gen_box(out, theme, letter):
    save(render(CLOSED, theme, letter), 'box-closed.webp', out)
    opened = dict(CLOSED)
    for st, nm in enumerate(ORDER, 1):
        for i in range(1, STEPS + 1):
            opened[nm] = STAGE_ANGLES[i - 1]
            save(render(opened, theme, letter), 's%d_%d.webp' % (st, i), out)
        opened[nm] = OPEN_ANGLE
    print('cosmetic box frames ->', os.path.abspath(out), len(os.listdir(out)), 'files')

# Makeup Pouch: pink pouch colours + gold "M" disc
THEME_M = dict(
    FRONT=(255, 127, 174), RIGHT=(209, 75, 126),
    CAV_B=(80, 22, 46), CAV_L=(112, 34, 64),
    FLAP=(255, 162, 197), EDGE=(96, 30, 56),
)
# Cosmetic Bag: coral bag colours + cream-gold "C" disc
THEME_C = dict(
    FRONT=(255, 111, 125), RIGHT=(214, 63, 92),
    CAV_B=(86, 22, 34), CAV_L=(120, 34, 50),
    FLAP=(255, 140, 144), EDGE=(102, 30, 42),
)

gen_box(OUT_M, THEME_M, 'M')
gen_box(OUT_C, THEME_C, 'C')
