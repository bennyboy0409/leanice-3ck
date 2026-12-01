"""Derive repeating 3D material maps from the studio food references."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent
REFERENCES = ROOT / "material-reference"
TEXTURES = ROOT / "food-textures"
TEXTURES.mkdir(exist_ok=True)
WIDTH, HEIGHT = 1024, 512

# The sample windows sit on the clear part of each scoop.
SAMPLES = {
    "lotus": ((.32, .31, .54, .50), "d7ac83"),
    "cookies": ((.34, .29, .53, .49), "e9dec9"),
    "smarties": ((.32, .27, .53, .49), "ebd9c0"),
    "berries": ((.32, .31, .58, .51), "dfa3ae"),
    "twix": ((.30, .29, .55, .49), "d8b38a"),
}


def field(name, window):
    with Image.open(REFERENCES / f"{name}.webp") as portrait:
        w, h = portrait.size
        left, top, right, bottom = window
        patch = portrait.crop((int(left*w), int(top*h), int(right*w), int(bottom*h))).convert("L")
        patch = patch.resize((180, 156), Image.Resampling.LANCZOS)
    values = np.asarray(patch, dtype=np.float32)
    lamp = np.asarray(patch.filter(ImageFilter.GaussianBlur(14)), dtype=np.float32)
    details = np.clip((values - lamp) / 54, -.92, .86)
    reflected_x = np.concatenate((details, details[:, ::-1]), axis=1)
    tile = np.concatenate((reflected_x, reflected_x[::-1, :]), axis=0)
    tiled = np.tile(tile, (2, 3))
    return np.asarray(Image.fromarray(tiled).resize((WIDTH, HEIGHT), Image.Resampling.BICUBIC))


def color(hexadecimal):
    return np.array([int(hexadecimal[x:x+2], 16) for x in (0, 2, 4)], dtype=np.float32)


def make_albedo(name, texture, base):
    u = np.arange(WIDTH, dtype=np.float32)[None, :] / WIDTH * np.pi * 2
    v = np.arange(HEIGHT, dtype=np.float32)[:, None] / HEIGHT * np.pi * 2
    drift = np.sin(u * 3 + v * .7) * .027 + np.sin(u * 5 - 1.8 * v) * .022
    colored = color(base) * (1 + texture[..., None] * .29 + drift[..., None])
    if name in ("berries", "lotus"):
        flow = np.sin(v * 2.72 - u + .93 * np.sin(u * 3.0 + v * .7) + .35 * np.sin(u * 7))
        stripes = np.maximum(flow - .64, 0) ** 1.75 * (4.65 if name == "berries" else 3.4)
        stripes *= .48 + .43 * (np.sin(2 * u - 2 * v) + 1) / 2
        glaze = color("8a294c" if name == "berries" else "9e572b")
        colored = colored * (1 - stripes[..., None]) + glaze * stripes[..., None]

    bitmap = Image.fromarray(np.clip(colored, 0, 255).astype(np.uint8))
    bitmap.save(TEXTURES / f"{name}.jpg", quality=89, subsampling=0, optimize=True)


for variant, (sample, base_color) in SAMPLES.items():
    make_albedo(variant, field(variant, sample), base_color)

# The shared tangent-space normal captures fine scoop grain under moving light.
height = field("twix", SAMPLES["twix"][0])
fine_grain = np.random.default_rng(41).normal(0, .032, height.shape).astype(np.float32)
height = height + fine_grain
du = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 1.9
dv = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 2.1
norm = np.sqrt(1 + du * du + dv * dv)
normal = np.stack((-du/norm, dv/norm, 1/norm), axis=-1)
Image.fromarray(np.clip((normal + 1) * 127.5, 0, 255).astype(np.uint8)).save(
    TEXTURES / "scoop-normal.jpg", quality=87, subsampling=0
)
