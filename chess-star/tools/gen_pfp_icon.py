#!/usr/bin/env python3
"""Renders the PFP item icon (public/icons/items/pfp.webp, 128x128)."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons', 'items', 'pfp.webp')
S = 512          # draw at 4x, then downscale to 128

img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# rounded-square background with a diagonal gradient
grad = np.zeros((S, S, 3), np.float32)
t = np.clip((np.linspace(0, 1, S)[:, None] * 0.65 + np.linspace(0, 1, S)[None, :] * 0.35), 0, 1)
c1 = np.array([52, 108, 224], np.float32)
c2 = np.array([122, 78, 214], np.float32)
grad = c1[None, None, :] * (1 - t)[:, :, None] + c2[None, None, :] * t[:, :, None]
bg = Image.fromarray(grad.astype(np.uint8), 'RGB').convert('RGBA')
mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([16, 16, S - 16, S - 16], radius=96, fill=255)
img.paste(bg, (0, 0), mask)

# soft glow behind the person
glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ImageDraw.Draw(glow).ellipse([96, 70, S - 96, S - 40], fill=(190, 220, 255, 120))
glow = glow.filter(ImageFilter.GaussianBlur(34))
img.alpha_composite(Image.composite(glow, Image.new('RGBA', (S, S), (0, 0, 0, 0)), mask))

# head + shoulders silhouette (clipped to the rounded square)
fg = Image.new('RGBA', (S, S), (0, 0, 0, 0))
fd = ImageDraw.Draw(fg)
fd.ellipse([176, 116, 336, 276], fill=(244, 248, 255, 255))          # head
fd.ellipse([106, 300, 406, 560], fill=(244, 248, 255, 255))          # shoulders
fd.ellipse([216, 150, 252, 186], fill=(255, 255, 255, 255))          # small shine
fg.putalpha(Image.composite(fg.split()[3], Image.new('L', (S, S), 0), mask))
img.alpha_composite(fg)

# frame
d = ImageDraw.Draw(img)
d.rounded_rectangle([16, 16, S - 16, S - 16], radius=96, outline=(168, 205, 255, 255), width=18)
d.rounded_rectangle([40, 40, S - 40, S - 40], radius=74, outline=(255, 255, 255, 70), width=6)

img.resize((128, 128), Image.LANCZOS).save(OUT, 'WEBP', quality=92, method=6)
print('saved', OUT)
