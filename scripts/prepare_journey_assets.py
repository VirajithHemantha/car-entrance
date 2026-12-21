"""Cut the journey assets out of the reference boards in public/new.

Run: python -I scripts/prepare_journey_assets.py
Writes to public/journey/ and prints road centerlines to public/journey/roads.json
"""
import json
import os
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "public", "new")
OUT = os.path.join(ROOT, "public", "journey")
os.makedirs(OUT, exist_ok=True)

sheet = Image.open(os.path.join(SRC, "Romantic Wedding Journey Asset Collection.png")).convert("RGB")


def upscale(img, factor):
    w, h = img.size
    big = img.resize((w * factor, h * factor), Image.LANCZOS)
    return big.filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=2))


def cut_white(img, tol=34, feather=1.4):
    """Remove the near-white background reachable from the image border."""
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    h, w, _ = a.shape
    white = (a.min(axis=2) > 255 - tol) & ((a.max(axis=2) - a.min(axis=2)) < 26)
    bg = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if white[y, x] and not bg[y, x]:
                bg[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if white[y, x] and not bg[y, x]:
                bg[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))
    alpha = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8))
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(feather))
    rgba = img.convert("RGBA")
    rgba.putalpha(alpha)
    return rgba.crop(rgba.getbbox())


def save(img, name, q=90):
    path = os.path.join(OUT, name)
    if name.endswith(".webp"):
        img.save(path, "WEBP", quality=q, method=6)
    else:
        img.save(path)
    print("wrote", name, img.size)


# ---- Road strips: six top-down chapters along the top of the sheet ----
STRIPS = [  # (name, x0, x1)
    ("strip-1-gate", 2, 170),
    ("strip-2-tea", 177, 340),
    ("strip-3-waterfall", 349, 514),
    ("strip-4-bridge", 523, 688),
    ("strip-5-garden", 697, 862),
    ("strip-6-hotel", 871, 1022),
]
STRIP_Y0, STRIP_Y1 = 2, 544
roads = {}
for name, x0, x1 in STRIPS:
    crop = sheet.crop((x0, STRIP_Y0, x1, STRIP_Y1))
    # Road centerline: asphalt is dark, low-saturation grey
    a = np.asarray(crop).astype(np.int16)
    mx, mn = a.max(axis=2), a.min(axis=2)
    asphalt = (mx < 150) & (mx - mn < 30) & (mx > 45)
    h, w = asphalt.shape
    pts = []
    for y in range(0, h, 6):
        row = asphalt[max(0, y - 2): y + 3].any(axis=0)
        xs = np.nonzero(row)[0]
        if len(xs) < w * 0.12:
            pts.append(None)
            continue
        # take the widest run (the road), ignore stray dark pixels
        runs, start = [], xs[0]
        for i in range(1, len(xs)):
            if xs[i] - xs[i - 1] > 3:
                runs.append((start, xs[i - 1]))
                start = xs[i]
        runs.append((start, xs[-1]))
        s, e = max(runs, key=lambda r: r[1] - r[0])
        if e - s < w * 0.12:
            pts.append(None)
            continue
        pts.append([round(y / h, 4), round(((s + e) / 2) / w, 4), round((e - s) / w, 4)])
    roads[name] = pts
    big = upscale(crop, 4)
    if name == "strip-1-gate":
        # paint the closed gate out: animated SVG gates are drawn over this spot
        W, H = big.size
        gx0, gx1, gy0, gy1 = int(W * .22), int(W * .79), int(H * .075), int(H * .25)
        src = big.crop((gx0, gy1, gx1, gy1 + (gy1 - gy0))).transpose(Image.FLIP_TOP_BOTTOM)
        m = Image.new("L", src.size, 255).filter(ImageFilter.GaussianBlur(0))
        big.paste(src, (gx0, gy0), m)
    if name == "strip-4-bridge":
        big = big.crop((0, 0, big.width, int(big.height * .64)))
    save(big, name + ".webp", 88)

with open(os.path.join(OUT, "roads.json"), "w") as f:
    json.dump(roads, f)

# ---- The car with the couple (kept identical for the whole journey) ----
car = cut_white(sheet.crop((22, 556, 252, 1172)), tol=22, feather=1.1)
car = car.resize((car.width * 3, car.height * 3), Image.LANCZOS).filter(
    ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
save(car, "car.png")
car.save(os.path.join(OUT, "car.webp"), "WEBP", quality=90, method=6)

# ---- Small sprites ----
SPRITES = {
    "dove-1": (712, 560, 845, 668),
    "dove-2": (888, 564, 1022, 652),
    "butterfly-1": (774, 676, 842, 730),
    "butterfly-2": (848, 646, 912, 702),
    "petals": (490, 562, 762, 752),
    "arch": (730, 975, 1012, 1196),
    "envelope-closed": (252, 1082, 414, 1190),
    "envelope-open": (418, 1040, 560, 1190),
    "garland-1": (488, 750, 800, 840),
    "garland-2": (786, 676, 1012, 840),
    "flourish": (480, 980, 760, 1030),
}
for name, box in SPRITES.items():
    sp = cut_white(sheet.crop(box), tol=(6 if name.startswith(("dove", "envelope", "arch")) else 30))
    sp = sp.resize((sp.width * 3, sp.height * 3), Image.LANCZOS)
    save(sp, name + ".png")

# ---- Single petals (connected pieces of the petal cluster) ----
from scipy import ndimage
pet = Image.open(os.path.join(OUT, "petals.png"))
alpha = np.asarray(pet)[:, :, 3] > 40
lab, n = ndimage.label(alpha)
objs = ndimage.find_objects(lab)
sizes = sorted((((sl[0].stop - sl[0].start) * (sl[1].stop - sl[1].start)), i) for i, sl in enumerate(objs))
for k, (area, i) in enumerate(sorted(sizes, reverse=True)[:8]):
    sl = objs[i]
    piece = pet.crop((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
    m = Image.fromarray(((lab[sl] == i + 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8))
    piece.putalpha(Image.fromarray(np.minimum(np.asarray(piece)[:, :, 3], np.asarray(m))))
    piece.thumbnail((140, 140))
    save(piece, f"petal-{k}.png")

# ---- The same couple, framed for the finale ----
couple = Image.open(os.path.join(OUT, "car.png")).crop((95, 400, 590, 830))
save(couple.convert("RGB"), "couple.webp", 90)

# ---- Perspective scene plates (for the final scene / RSVP backdrop) ----
for name, box in {
    "scene-waterfall": (2, 1212, 256, 1534),
    "scene-bridge": (264, 1212, 508, 1534),
    "scene-fountain": (514, 1212, 748, 1534),
    "scene-hotel": (752, 1212, 1022, 1534),
}.items():
    save(upscale(sheet.crop(box), 3), name + ".webp", 86)

board = Image.open(os.path.join(SRC, "Luxury Garden Wedding Invitation Board.png")).convert("RGB")
save(upscale(board.crop((4, 4, 498, 936)), 2), "scene-panorama.webp", 86)
save(upscale(board.crop((1470, 4, 1668, 352)), 3), "scene-hotel-garden.webp", 86)
print("done", file=sys.stderr)


