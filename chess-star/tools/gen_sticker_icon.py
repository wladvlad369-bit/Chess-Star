#!/usr/bin/env python3
"""Renders the Sticker item icon (public/icons/items/sticker.webp, 128x128)."""
import os, math
import numpy as np
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons', 'items', 'sticker.webp')
S = 512          # draw at 4x, then downscale to 128

img = Image.new('RGBA', (S, S), (0, 0, 0, 0))

# sticker body: rounded square with a diagonal pink -> orange gradient and a white die-cut border
grad = np.zeros((S, S, 3), np.float32)
t = np.clip((np.linspace(0, 1, S)[:, None] * 0.6 + np.linspace(0, 1, S)[None, :] * 0.4), 0, 1)
c1 = np.array([255, 92, 138], np.float32)
c2 = np.array([255, 178, 64], np.float32)
grad = c1[None, None, :] * (1 - t)[:, :, None] + c2[None, None, :] * t[:, :, None]
body = Image.fromarray(grad.astype(np.uint8), 'RGB').convert('RGBA')

def rounded_mask(box, radius):
    m = Image.new('L', (S, S), 0)
    ImageDraw.Draw(m).rounded_rectangle(box, radius=radius, fill=255)
    return m

# face (inner) + white border
face = Image.new('RGBA', (S, S), (0, 0, 0, 0))
face.paste(body, (0, 0), rounded_mask([44, 44, S - 44, S - 44], 78))
d = ImageDraw.Draw(face)
d.rounded_rectangle([44, 44, S - 44, S - 44], radius=78, outline=(255, 255, 255, 255), width=18)

# glossy highlight at the top-left
gloss = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ImageDraw.Draw(gloss).ellipse([92, 70, 360, 250], fill=(255, 255, 255, 70))
gloss.putalpha(Image.composite(gloss.split()[3], Image.new('L', (S, S), 0), rounded_mask([44, 44, S - 44, S - 44], 78)))
face.alpha_composite(gloss)

# white five-point star in the centre
d = ImageDraw.Draw(face)
cx, cy, ro, ri = 256, 262, 118, 50
pts = []
for i in range(10):
    a = -math.pi / 2 + i * math.pi / 5
    r = ro if i % 2 == 0 else ri
    pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
d.polygon(pts, fill=(255, 252, 236, 255), outline=(255, 210, 120, 255))
d.polygon(pts, outline=(255, 226, 166, 255))

# peeled corner at the bottom right (light back side of the sticker)
d.polygon([(S - 44, S - 180), (S - 180, S - 44), (S - 44, S - 44)], fill=(255, 246, 228, 255))
d.line([(S - 44, S - 180), (S - 180, S - 44)], fill=(220, 186, 140, 255), width=8)

# rotate slightly so it reads as a loose sticker
face = face.rotate(-9, resample=Image.BICUBIC, center=(S // 2, S // 2))
img.alpha_composite(face)

img.resize((128, 128), Image.LANCZOS).save(OUT, 'WEBP', quality=92, method=6)
print('saved', OUT)
