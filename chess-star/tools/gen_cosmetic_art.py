"""Build cosmetic art from source renders.

- 3 PFP icons -> public/icons/pfp/*.webp (256x256)
- Santa hat + angel wings (magenta backdrop) -> transparent PNGs in
  public/icons/ornaments/

Run with a python that has pillow + numpy:
    /tmp/boxvenv/bin/python tools/gen_cosmetic_art.py
Source JPGs are expected in ../../../../work relative to the project root
(i.e. the chat work folder), or pass a source dir as argv[1].
"""
import os
import sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.abspath(os.path.join(ROOT, "..", "..", "..", "work"))
PFP_OUT = os.path.join(ROOT, "public", "icons", "pfp")
ORN_OUT = os.path.join(ROOT, "public", "icons", "ornaments")
os.makedirs(PFP_OUT, exist_ok=True)
os.makedirs(ORN_OUT, exist_ok=True)


def make_pfp(src, dst, size=256):
    im = Image.open(os.path.join(SRC, src)).convert("RGB")
    im = im.resize((size, size), Image.LANCZOS)
    im.save(dst, "WEBP", quality=90, method=6)
    print("pfp", os.path.basename(dst), im.size, os.path.getsize(dst))


def chroma_key(src, dst, max_w, thresh_lo=38.0, thresh_hi=95.0, keep_center_gap=False):
    """Remove a flat magenta backdrop and trim to content."""
    im = Image.open(os.path.join(SRC, src)).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    # Magenta-ness: both red and blue are well above green.
    m = np.minimum(r, b) - g
    alpha = np.clip((thresh_hi - m) / (thresh_hi - thresh_lo), 0.0, 1.0)
    # Despill semi-transparent / fringe pixels toward neutral.
    spill = np.clip((m - 12.0) / 60.0, 0.0, 1.0)
    gf = g + (np.minimum(r, b) - g) * spill
    g = np.where(spill > 0, np.maximum(g, gf), g)
    # Keep red velvet red: only push green up where green is not far below red.
    out = np.stack([r, np.minimum(g, 255), b, alpha * 255.0], axis=-1).astype(np.uint8)
    rgba = Image.fromarray(out, "RGBA")
    # Trim to alpha content.
    arr = np.asarray(rgba)
    ys, xs = np.where(arr[:, :, 3] > 24)
    box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    # Pad a little so feather edges are not cut.
    pad = 6
    box = (max(0, box[0] - pad), max(0, box[1] - pad),
           min(im.width, box[2] + pad), min(im.height, box[3] + pad))
    rgba = rgba.crop(box)
    if rgba.width > max_w:
        h = round(rgba.height * max_w / rgba.width)
        rgba = rgba.resize((max_w, h), Image.LANCZOS)
    rgba.save(dst, "PNG", optimize=True)
    print("orn", os.path.basename(dst), rgba.size, os.path.getsize(dst))


PFPS = {
    "xmas-tree": "pfp-tree.jpg",
    "snowman": "pfp-snowman.jpg",
    "cookie": "pfp-cookie.jpg",
    "archer": "pfp-archer.jpg",
    "trophy": "pfp-trophy.jpg",
    "swords": "pfp-swords.jpg",
    "beach": "pfp-beach.jpg",
    "moon": "pfp-moon.jpg",
    "book": "pfp-book.jpg",
}
for _pid, _src in PFPS.items():
    make_pfp(_src, os.path.join(PFP_OUT, _pid + ".webp"))
if "--ornaments" in sys.argv:
    chroma_key("orn-hat.jpg", os.path.join(ORN_OUT, "santa-hat.png"), 512)
    chroma_key("orn-wings.jpg", os.path.join(ORN_OUT, "angel-wings.png"), 768)
