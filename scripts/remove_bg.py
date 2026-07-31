"""Remove near-gray / flat backgrounds from character PNGs → true RGBA transparency."""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image


def is_bg(r: int, g: int, b: int, a: int) -> bool:
    if a < 8:
        return True
    # light gray / white studio backgrounds
    if r > 200 and g > 200 and b > 200:
        return True
    # mid gray flat (#e8e8e8-ish)
    if abs(r - g) < 12 and abs(g - b) < 12 and r > 160:
        return True
    # checkerboard light/dark gray tiles (common export artifact)
    if abs(r - g) < 8 and abs(g - b) < 8 and 140 <= r <= 200:
        return True
    return False


def process(path: Path) -> None:
    im = Image.open(path).convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if is_bg(r, g, b, a):
                px[x, y] = (0, 0, 0, 0)
    # Crop to non-transparent content with padding, keep square-ish for sprites
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    # Normalize to max side 256 for desktop pet display quality
    max_side = max(im.size)
    if max_side > 256:
        scale = 256 / max_side
        im = im.resize(
            (max(1, int(im.width * scale)), max(1, int(im.height * scale))),
            Image.Resampling.NEAREST,
        )
    im.save(path, "PNG")
    print(f"ok {path} size={im.size}")


def main() -> None:
    roots = [Path("public/characters"), Path("assets/characters")]
    files: list[Path] = []
    for root in roots:
        if root.exists():
            files.extend(sorted(root.rglob("*.png")))
    if not files:
        print("no png files", file=sys.stderr)
        sys.exit(1)
    for f in files:
        process(f)


if __name__ == "__main__":
    main()
