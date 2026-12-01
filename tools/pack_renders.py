"""Convert matching Blender renders into the front, mini and rotation assets."""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1])
destination = ROOT / "public/art/studio"
destination.mkdir(parents=True, exist_ok=True)

for name in ("lotus", "cookies", "smarties", "berries", "twix"):
    if "--spin" not in sys.argv:
        with Image.open(source / f"{name}.png") as image:
            image.save(destination / f"{name}.webp", quality=89, alpha_quality=97, method=6)
            left, top, right, bottom = image.getchannel("A").getbbox()
            inset = 13
            cup = image.crop((left-inset, top-inset, right+inset, bottom+inset))
            cup.thumbnail((104, 144), Image.Resampling.LANCZOS)
            thumb = Image.new("RGBA", (104, 144))
            thumb.paste(cup, ((104 - cup.width) // 2, (144 - cup.height) // 2))
            thumb.save(destination / f"mini-{name}.webp", quality=90, alpha_quality=100, method=6)
        continue

    tile_size = 480
    columns, rows = 6, 4
    atlas = Image.new("RGBA", (columns * tile_size, rows * tile_size))
    for index in range(columns * rows):
        with Image.open(source / f"{name}-{index:02d}.png") as tile:
            assert tile.size == (tile_size, tile_size)
            atlas.paste(tile, (index % columns * tile_size, index // columns * tile_size))
    atlas.save(destination / f"spin-{name}.webp", quality=81, alpha_quality=94, method=6)
