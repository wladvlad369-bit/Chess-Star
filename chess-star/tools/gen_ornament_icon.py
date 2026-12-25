#!/usr/bin/env python3
"""Renders the Ornament item icon (public/icons/items/ornament.webp, 128x128)."""
import os
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons', 'items', 'ornament.webp')
S = 512

img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# rounded-square background with a gold -> amber diagonal gradient
grad = np.zeros((S, S, 3), np.float32)
t = np.clip((np.linspace(0, 1, S)[:, None] * 0.55 + np.linspace(0, 1, S)[None, :] * 0.45), 0, 1)
c1 = np.array([255, 200, 92], np.float32)
c2 = np.array([210, 128, 46], np.float32)
grad = c1[None, None, :] * (1 - t)[:, :, None] + c2[None, None, :] * t[:, :, None]
bg = Image.fromarray(grad.astype(np.uint8), 'RGB').convert('RGBA')
mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([16, 16, S - 16, S - 16], radius=96, fill=255)
img.paste(bg, (0, 0), mask)

# soft glow
glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ImageDraw.Draw(glow).ellipse([110, 90, S - 110, S - 90], fill=(255, 235, 180, 120))
glow = glow.filter(ImageFilter.GaussianBlur(34))
img.alpha_composite(Image.composite(glow, Image.new('RGBA', (S, S), (0, 0, 0, 0)), mask))

# bracelet glyph: a bangle ring with a small gem
fg = Image.new('RGBA', (S, S), (0, 0, 0, 0))
fd = ImageDraw.Draw(fg)
WHITE = (244, 248, 255, 255)
cx, cy = 256, 260
ro, ri = 138, 92
# outer ring
fd.ellipse([cx - ro, cy - ro, cx + ro, cy + ro], outline=WHITE, width=34)
# inner hole (cut out by drawing background? instead draw inner circle outline faint)
fd.ellipse([cx - ri, cy - ri, cx + ri, cy + ri], outline=(255, 255, 255, 90), width=6)
# gem on top
fd.ellipse([cx - 26, cy - ro - 26, cx + 26, cy - ro + 26], fill=(255, 240, 240, 255), outline=(255, 180, 200, 255), width=6)
fg.putalpha(Image.composite(fg.split()[3], Image.new('L', (S, S), 0), mask))
img.alpha_composite(fg)

# frame
d = ImageDraw.Draw(img)
d.rounded_rectangle([16, 16, S - 16, S - 16], radius=96, outline=(240, 190, 110, 255), width=18)
d.rounded_rectangle([40, 40, S - 40, S - 40], radius=74, outline=(255, 255, 255, 70), width=6)

img.resize((128, 128), Image.LANCZOS).save(OUT, 'WEBP', quality=92, method=6)
print('saved', OUT)
