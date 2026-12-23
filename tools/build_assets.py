#!/usr/bin/env python3
"""
Extracts the Ramayan artwork from the printed invitation PDF and converts it
into web-optimised assets for wedding-invite/assets/img/.

Usage:
    python3 tools/build_assets.py "/path/to/JASOLIYA PARIVAR (SARVO).pdf"

Requires: poppler-utils (pdfimages) and Pillow.
"""
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "assets", "img")

# page number in the PDF -> output asset name
PAGES = {
    1: "ganesh",      # Ganpati
    2: "varmala",     # Ram & Sita - varmala
    3: "vivah",       # Ram & Sita seated - vivah sanskar
    4: "nagari",      # temple city at dawn - mandap muhurat
    5: "sangeet",     # Ram, Lakshman, Sita with the vanar sena
    6: "prasthan",    # Ram with bow, temple & procession - jaan prasthan
    7: "mandir",      # carved temple interior - sneh bandhan + door backdrop
    8: "rangoli",     # lit street with rangoli - mosal paksh
    9: "aashirvad",   # Ram & Sita walking - e-invite
}

WIDTH = 820        # plenty for a 480px-wide card on a 2x screen
QUALITY = 74


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL)


def build(pdf):
    if not os.path.exists(pdf):
        sys.exit("PDF not found: %s" % pdf)
    os.makedirs(OUT, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="invx-")
    try:
        run(["pdfimages", "-j", "-p", pdf, os.path.join(tmp, "x")])
        files = sorted(os.listdir(tmp))

        # ---- full page backgrounds -------------------------------------
        for page, name in PAGES.items():
            match = [f for f in files
                     if f.startswith("x-%03d-" % page) and f.endswith(".jpg")]
            if not match:
                print("  !! page %d: no image found" % page)
                continue
            # the page background is always the largest file on that page
            match.sort(key=lambda f: os.path.getsize(os.path.join(tmp, f)),
                       reverse=True)
            im = Image.open(os.path.join(tmp, match[0])).convert("RGB")
            h = round(im.height * WIDTH / im.width)
            im = im.resize((WIDTH, h), Image.LANCZOS)
            dst = os.path.join(OUT, name + ".webp")
            im.save(dst, "WEBP", quality=QUALITY, method=6)
            print("  %-10s %4dx%-4d  %6.1f KB" %
                  (name, WIDTH, h, os.path.getsize(dst) / 1024))

        # ---- KM monogram (small image + its soft mask on page 9) --------
        small = [f for f in files
                 if f.startswith("x-009-") and f.endswith(".jpg")]
        small.sort(key=lambda f: os.path.getsize(os.path.join(tmp, f)))
        mask = [f for f in files if f.endswith(".ppm")]
        if small and mask:
            base = Image.open(os.path.join(tmp, small[0])).convert("RGB")
            alpha = Image.open(os.path.join(tmp, mask[0])).convert("L")
            if alpha.size != base.size:
                alpha = alpha.resize(base.size, Image.LANCZOS)
            base.putalpha(alpha)
            base = base.resize((base.width * 3, base.height * 3), Image.LANCZOS)
            dst = os.path.join(OUT, "monogram.webp")
            base.save(dst, "WEBP", quality=88, method=6)
            print("  %-10s %4dx%-4d  %6.1f KB" %
                  ("monogram", base.width, base.height,
                   os.path.getsize(dst) / 1024))

        # ---- social preview image --------------------------------------
        src = os.path.join(OUT, "varmala.webp")
        if os.path.exists(src):
            im = Image.open(src).convert("RGB")
            card = Image.new("RGB", (1200, 630), (61, 13, 18))
            scale = 630 / im.height
            im2 = im.resize((round(im.width * scale), 630), Image.LANCZOS)
            card.paste(im2, ((1200 - im2.width) // 2, 0))
            card.save(os.path.join(OUT, "share.jpg"), "JPEG", quality=80)
            print("  %-10s 1200x630" % "share")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    total = sum(os.path.getsize(os.path.join(OUT, f))
                for f in os.listdir(OUT))
    print("\n  total assets: %.2f MB" % (total / 1048576))


if __name__ == "__main__":
    pdf = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser(
        "~/Downloads/JASOLIYA PARIVAR (SARVO).pdf")
    build(pdf)
