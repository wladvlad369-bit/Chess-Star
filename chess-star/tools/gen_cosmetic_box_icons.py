#!/usr/bin/env python3
"""Renders the closed (icon) and open-top frames for Makeup Pouch and Cosmetic Bag.

Outputs (380x330 RGBA webp, same canvas as the other box frames):
  public/icons/box/makeup-pouch/box-closed.webp   (the pouch icon)
  public/icons/box/makeup-pouch/box-open.webp     (pouch unfolded in two, top open)
  public/icons/box/cosmetic-bag/box-closed.webp   (the bag icon)
  public/icons/box/cosmetic-bag/box-open.webp     (bag unzipped, top open)

Needs: pip install resvg-py pillow
Run:   python3 tools/gen_cosmetic_box_icons.py
"""
import io
import os
from PIL import Image
import resvg_py

HERE = os.path.dirname(os.path.abspath(__file__))
BOX = os.path.join(HERE, '..', 'public', 'icons', 'box')
OUT_M = os.path.join(BOX, 'makeup-pouch')
OUT_C = os.path.join(BOX, 'cosmetic-bag')
W, H = 380, 330


def wrap(inner, defs=''):
    """The 128x128 icon art centred on the 380x330 box canvas."""
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="380" height="330" viewBox="0 0 380 330">'
            '<svg x="25" y="0" width="330" height="330" viewBox="0 0 128 128">'
            + (('<defs>' + defs + '</defs>') if defs else '')
            + inner + '</svg></svg>')


def render(svg, name, out):
    png = resvg_py.svg_to_bytes(svg_string=svg)
    im = Image.open(io.BytesIO(bytes(png))).convert('RGBA')
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    im.save(os.path.join(out, name), 'WEBP', quality=92, method=6)


def icon_inner(path):
    """Inner markup of an icon.svg (its own <defs> included)."""
    txt = open(path, encoding='utf-8').read()
    a = txt.index('>', txt.index('<svg')) + 1
    b = txt.rindex('</svg>')
    return txt[a:b]


# ── Makeup Pouch, top unfolded in two halves ────────────────────────
MP_DEFS = '''
<linearGradient id="mpBody" x1="0" y1="0" x2="0.2" y2="1">
  <stop offset="0" stop-color="#ffb3cf"/><stop offset="0.55" stop-color="#ff7fae"/><stop offset="1" stop-color="#d14b7e"/>
</linearGradient>
<linearGradient id="mpBack" x1="0" y1="0" x2="0.2" y2="1">
  <stop offset="0" stop-color="#f58db6"/><stop offset="1" stop-color="#c03a6c"/>
</linearGradient>
<linearGradient id="mpZip" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#f1c40f"/>
</linearGradient>
<linearGradient id="mpStar" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#fff6c9"/><stop offset="1" stop-color="#f1c40f"/>
</linearGradient>
<radialGradient id="mpGlow" cx="0.5" cy="0.45" r="0.6">
  <stop offset="0" stop-color="#fffbe0"/><stop offset="0.45" stop-color="#ffe27a"/><stop offset="1" stop-color="#ffd15c" stop-opacity="0"/>
</radialGradient>
'''

MP_OPEN = '''
<ellipse cx="64" cy="114" rx="45" ry="7" fill="#000" opacity="0.18"/>
<!-- back half (inside wall) -->
<path d="M22 107 L22 64 Q22 20 64 20 Q106 20 106 64 L106 107 Q106 113 100 113 L28 113 Q22 113 22 107 Z"
      fill="url(#mpBack)" stroke="#3a1626" stroke-width="4.5" stroke-linejoin="round"/>
<!-- open mouth -->
<path d="M31 74 Q32 38 64 38 Q96 38 97 74 Q64 90 31 74 Z" fill="#4b1229" stroke="#3a1626" stroke-width="3.5" stroke-linejoin="round"/>
<ellipse cx="64" cy="64" rx="25" ry="14" fill="url(#mpGlow)"/>
<!-- front half folded open, lower than the back -->
<path d="M22 107 L22 90 Q26 74 64 80 Q102 74 106 90 L106 107 Q106 113 100 113 L28 113 Q22 113 22 107 Z"
      fill="url(#mpBody)" stroke="#3a1626" stroke-width="4.5" stroke-linejoin="round"/>
<path d="M32 90 Q64 102 96 90" fill="none" stroke="url(#mpZip)" stroke-width="5.5" stroke-linecap="round"/>
<path d="M86 94 L91 105" stroke="#3a1626" stroke-width="4" stroke-linecap="round"/>
<rect x="87" y="103" width="9" height="12" rx="3.5" fill="url(#mpZip)" stroke="#3a1626" stroke-width="3"/>
<g transform="translate(60 103) scale(0.82)">
  <path d="M0 -14 Q3 -3 14 0 Q3 3 0 14 Q-3 3 -14 0 Q-3 -3 0 -14 Z" fill="url(#mpStar)" stroke="#3a1626" stroke-width="3.4" stroke-linejoin="round"/>
</g>
'''

# ── Cosmetic Bag, zipper open at the top ────────────────────────────
CB_DEFS = '''
<linearGradient id="cbBody" x1="0" y1="0" x2="0.25" y2="1">
  <stop offset="0" stop-color="#ff9d8a"/><stop offset="0.55" stop-color="#ff6f7d"/><stop offset="1" stop-color="#d63f5c"/>
</linearGradient>
<linearGradient id="cbPocket" x1="0" y1="0" x2="0.2" y2="1">
  <stop offset="0" stop-color="#ffd0d6"/><stop offset="1" stop-color="#ff8fa3"/>
</linearGradient>
<linearGradient id="cbStar" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#fff6c9"/><stop offset="1" stop-color="#f1c40f"/>
</linearGradient>
<radialGradient id="cbGlow" cx="0.5" cy="0.45" r="0.6">
  <stop offset="0" stop-color="#fffbe0"/><stop offset="0.45" stop-color="#ffe27a"/><stop offset="1" stop-color="#ffd15c" stop-opacity="0"/>
</radialGradient>
'''

CB_OPEN = '''
<ellipse cx="66" cy="114" rx="48" ry="7" fill="#000" opacity="0.18"/>
<!-- handle -->
<path d="M40 56 Q40 24 64 24 Q88 24 88 56" fill="none" stroke="#3a1626" stroke-width="13" stroke-linecap="round"/>
<path d="M40 56 Q40 24 64 24 Q88 24 88 56" fill="none" stroke="url(#cbBody)" stroke-width="7.5" stroke-linecap="round"/>
<path d="M52 56 Q52 32 64 32 Q76 32 76 56" fill="none" stroke="#ffe0d6" stroke-width="4" stroke-linecap="round" opacity="0.6"/>
<!-- back wall of the bag -->
<path d="M18 100 L18 68 Q18 50 36 46 L92 46 Q110 50 110 68 L110 100 Z"
      fill="#c2334f" stroke="#3a1626" stroke-width="4.5" stroke-linejoin="round"/>
<!-- open zipper mouth -->
<ellipse cx="64" cy="58" rx="40" ry="12" fill="#4a1222" stroke="#3a1626" stroke-width="3.5"/>
<ellipse cx="64" cy="59" rx="28" ry="8.5" fill="url(#cbGlow)"/>
<!-- front body of the bag -->
<path d="M16 78 Q16 68 28 68 L100 68 Q112 68 112 78 L112 96 Q112 112 94 112 L34 112 Q16 112 16 96 Z"
      fill="url(#cbBody)" stroke="#3a1626" stroke-width="4.5" stroke-linejoin="round"/>
<!-- zipper line + slider -->
<path d="M22 78 Q64 68 106 78" fill="none" stroke="#ffe9a8" stroke-width="4.5" stroke-linecap="round" opacity="0.9"/>
<circle cx="107" cy="77" r="4.8" fill="#f1c40f" stroke="#3a1626" stroke-width="2.5"/>
<!-- side pocket -->
<rect x="12" y="80" width="44" height="34" rx="14" fill="url(#cbPocket)" stroke="#3a1626" stroke-width="4.5"/>
<g transform="translate(34 97) scale(0.8)">
  <path d="M0 -13 Q3 -3 13 0 Q3 3 0 13 Q-3 3 -13 0 Q-3 -3 0 -13 Z" fill="url(#cbStar)" stroke="#3a1626" stroke-width="3.2" stroke-linejoin="round"/>
</g>
'''


def main():
    render(wrap(icon_inner(os.path.join(OUT_M, 'icon.svg'))), 'box-closed.webp', OUT_M)
    render(wrap(MP_OPEN, MP_DEFS), 'box-open.webp', OUT_M)
    render(wrap(icon_inner(os.path.join(OUT_C, 'icon.svg'))), 'box-closed.webp', OUT_C)
    render(wrap(CB_OPEN, CB_DEFS), 'box-open.webp', OUT_C)
    print('cosmetic box icons ->', OUT_M, 'and', OUT_C)


if __name__ == '__main__':
    main()
