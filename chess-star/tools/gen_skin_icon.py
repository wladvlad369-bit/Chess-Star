#!/usr/bin/env python3
"""Renders the Skin item icon (public/icons/items/skin.webp, 128x128)."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons', 'items', 'skin.webp')
S = 512

img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# rounded-square background with a teal -> blue diagonal gradient
grad = np.zeros((S, S, 3), np.float32)
t = np.clip((np.linspace(0, 1, S)[:, None] * 0.6 + np.linspace(0, 1, S)[None, :] * 0.4), 0, 1)
c1 = np.array([64, 180, 140], np.float32)
c2 = np.array([46, 124, 210], np.float32)
grad = c1[None, None, :] * (1 - t)[:, :, None] + c2[None, None, :] * t[:, :, None]
bg = Image.fromarray(grad.astype(np.uint8), 'RGB').convert('RGBA')
mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([16, 16, S - 16, S - 16], radius=96, fill=255)
img.paste(bg, (0, 0), mask)

# soft glow
glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ImageDraw.Draw(glow).ellipse([110, 90, S - 110, S - 90], fill=(200, 240, 230, 110))
glow = glow.filter(ImageFilter.GaussianBlur(34))
img.alpha_composite(Image.composite(glow, Image.new('RGBA', (S, S), (0, 0, 0, 0)), mask))

# hanger glyph (simple coat hanger)
fg = Image.new('RGBA', (S, S), (0, 0, 0, 0))
fd = ImageDraw.Draw(fg)
W = 30
WHITE = (244, 248, 255, 255)
# hook loop
fd.ellipse([226, 92, 286, 152], outline=WHITE, width=W)
# neck
fd.line([(256, 152), (256, 196)], fill=WHITE, width=W)
# bar
fd.line([(118, 196), (394, 196)], fill=WHITE, width=W)
# arms
fd.line([(118, 196), (168, 332)], fill=WHITE, width=W)
fd.line([(394, 196), (344, 332)], fill=WHITE, width=W)
# bottom bar
fd.line([(168, 332), (344, 332)], fill=WHITE, width=W)
# smooth joints
for (x, y) in [(256, 152), (256, 196), (118, 196), (394, 196), (168, 332), (344, 332)]:
    fd.ellipse([x - W//2, y - W//2, x + W//2, y + W//2], fill=WHITE)
fg.putalpha(Image.composite(fg.split()[3], Image.new('L', (S, S), 0), mask))
img.alpha_composite(fg)

# frame
d = ImageDraw.Draw(img)
d.rounded_rectangle([16, 16, S - 16, S - 16], radius=96, outline=(170, 220, 200, 255), width=18)
d.rounded_rectangle([40, 40, S - 40, S - 40], radius=74, outline=(255, 255, 255, 70), width=6)

img.resize((128, 128), Image.LANCZOS).save(OUT, 'WEBP', quality=92, method=6)
print('saved', OUT)
