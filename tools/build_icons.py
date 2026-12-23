#!/usr/bin/env python3
"""
Builds the site icon set (favicon / PWA / Apple touch) and a crisper version
of the KM monogram.

Usage:
    python3 tools/build_icons.py ["/path/to/JASOLIYA PARIVAR (SARVO).pdf"]

Requires: poppler-utils (pdfimages) and Pillow.
"""
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "assets", "img")

MAROON = (61, 13, 18, 255)
MAROON_LT = (106, 24, 32, 255)
GOLD = (233, 201, 124, 255)
GOLD_D = (154, 110, 29, 255)
CREAM = (246, 231, 188, 255)

OM_FONTS = [
    "/usr/share/fonts/truetype/lohit-devanagari/Lohit-Devanagari.ttf",
    "/usr/share/fonts/truetype/Sarai/Sarai.ttf",
]


# ----------------------------------------------------------------- monogram
def rebuild_monogram(pdf):
    """Re-extract the KM monogram, trim it and sharpen it."""
    if not pdf or not os.path.exists(pdf):
        print("  (pdf not supplied - keeping existing monogram)")
        return os.path.join(OUT, "monogram.webp")

    tmp = tempfile.mkdtemp(prefix="icon-")
    try:
        subprocess.run(["pdfimages", "-j", "-p", pdf, os.path.join(tmp, "x")],
                       check=True, stdout=subprocess.DEVNULL)
        files = sorted(os.listdir(tmp))
        small = sorted([f for f in files
                        if f.startswith("x-009-") and f.endswith(".jpg")],
                       key=lambda f: os.path.getsize(os.path.join(tmp, f)))
        mask = [f for f in files if f.endswith(".ppm")]
        if not small or not mask:
            print("  !! monogram not found in pdf")
            return os.path.join(OUT, "monogram.webp")

        base = Image.open(os.path.join(tmp, small[0])).convert("RGB")
        alpha = Image.open(os.path.join(tmp, mask[0])).convert("L")
        if alpha.size != base.size:
            alpha = alpha.resize(base.size, Image.LANCZOS)

        # harden the mask edge so there is no grey halo around the artwork
        alpha = alpha.point(lambda v: 0 if v < 26 else (255 if v > 215 else v))
        base.putalpha(alpha)

        # drop fully transparent margins
        bbox = base.getchannel("A").getbbox()
        if bbox:
            base = base.crop(bbox)

        # 2x is the most the 168px source can carry; then sharpen
        im = base.resize((base.width * 2, base.height * 2), Image.LANCZOS)
        rgb = im.convert("RGB").filter(
            ImageFilter.UnsharpMask(radius=1.8, percent=135, threshold=2))
        rgb.putalpha(im.getchannel("A"))

        dst = os.path.join(OUT, "monogram.webp")
        rgb.save(dst, "WEBP", quality=94, method=6)
        print("  monogram   %dx%d  %.1f KB" %
              (rgb.width, rgb.height, os.path.getsize(dst) / 1024))
        return dst
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


# --------------------------------------------------------------------- icons
def om_font(size):
    for path in OM_FONTS:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return None


def medallion(size, om=True, mono=None, pad_ratio=0.0):
    """A maroon medallion with a gold double ring, used for every icon size."""
    s = size * 4                       # supersample, then downscale
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    pad = int(s * pad_ratio)
    box = [pad, pad, s - 1 - pad, s - 1 - pad]

    # body: radial-ish maroon (two discs give a cheap gradient)
    d.ellipse(box, fill=MAROON)
    inset = int((s - 2 * pad) * 0.16)
    d.ellipse([box[0] + inset, box[1] + inset,
               box[2] - inset, box[3] - inset], fill=MAROON_LT)
    im = im.filter(ImageFilter.GaussianBlur(s * 0.02))
    d = ImageDraw.Draw(im)
    d.ellipse(box, outline=GOLD, width=max(2, int(s * 0.035)))
    r2 = int((s - 2 * pad) * 0.055)
    d.ellipse([box[0] + r2, box[1] + r2, box[2] - r2, box[3] - r2],
              outline=GOLD_D, width=max(1, int(s * 0.012)))

    if mono is not None:
        art = mono.copy()
        target = int((s - 2 * pad) * 0.74)
        scale = target / max(art.width, art.height)
        art = art.resize((max(1, int(art.width * scale)),
                          max(1, int(art.height * scale))), Image.LANCZOS)
        im.alpha_composite(art, ((s - art.width) // 2,
                                 (s - art.height) // 2 + int(s * 0.01)))
    elif om:
        f = om_font(int(s * 0.56))
        if f:
            d.text((s / 2, s / 2 + s * 0.03), "\u0950", font=f,
                   fill=CREAM, anchor="mm")
        else:                           # fallback: a gold bindu
            r = int(s * 0.17)
            d.ellipse([s / 2 - r, s / 2 - r, s / 2 + r, s / 2 + r], fill=CREAM)

    return im.resize((size, size), Image.LANCZOS)


def build_icons(mono_path):
    mono = None
    if os.path.exists(mono_path):
        mono = Image.open(mono_path).convert("RGBA")

    # small sizes: the ॐ stays legible where the artwork would turn to mush
    for size in (16, 32, 48):
        medallion(size, om=True).save(
            os.path.join(OUT, "icon-%d.png" % size), "PNG")

    # .ico bundles the small sizes for legacy browsers / bookmarks
    medallion(64, om=True).save(
        os.path.join(ROOT, "favicon.ico"), "ICO",
        sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])

    # large sizes carry the real monogram
    for size in (180, 192, 512):
        name = "apple-touch-icon.png" if size == 180 else "icon-%d.png" % size
        pad = 0.0 if size != 180 else 0.0
        medallion(size, om=False, mono=mono, pad_ratio=pad).save(
            os.path.join(OUT, name), "PNG")

    # maskable icon needs ~20% safe padding inside the full square
    msk = Image.new("RGBA", (512, 512), MAROON)
    inner = medallion(400, om=False, mono=mono)
    msk.alpha_composite(inner, (56, 56))
    msk.save(os.path.join(OUT, "icon-maskable-512.png"), "PNG")

    for f in ("icon-16.png", "icon-32.png", "icon-48.png",
              "apple-touch-icon.png", "icon-192.png", "icon-512.png",
              "icon-maskable-512.png"):
        p = os.path.join(OUT, f)
        print("  %-24s %6.1f KB" % (f, os.path.getsize(p) / 1024))
    print("  %-24s %6.1f KB" % ("favicon.ico",
                                os.path.getsize(os.path.join(ROOT,
                                                             "favicon.ico")) / 1024))


if __name__ == "__main__":
    pdf = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser(
        "~/Downloads/JASOLIYA PARIVAR (SARVO).pdf")
    os.makedirs(OUT, exist_ok=True)
    path = rebuild_monogram(pdf)
    build_icons(path)
