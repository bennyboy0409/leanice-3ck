"""Draw the original LEANICE wrap artwork for the cup mesh."""
from io import BytesIO
from pathlib import Path
from random import Random

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
FONT_ROOT = ROOT / "node_modules/@fontsource/barlow-condensed/files"
MODEL = ROOT / "public/model"
MODEL.mkdir(parents=True, exist_ok=True)


def font(weight, style, size):
    original = FONT_ROOT / f"barlow-condensed-latin-{weight}-{style}.woff"
    typeface = TTFont(original)
    typeface.flavor = None
    buffer = BytesIO()
    typeface.save(buffer)
    buffer.seek(0)
    return ImageFont.truetype(buffer, size)


def label(name, accent, filename):
    random = Random(69)
    image = Image.new("RGB", (1800, 560))
    noise = [random.choice((0, 0, 0, 0, 0, 1, 2, 4, 7)) for _ in range(1800 * 560)]
    image.putdata([(13 + shade, 12 + shade, 12 + shade) for shade in noise])
    draw = ImageDraw.Draw(image)
    crown = [(841, 144), (828, 102), (874, 123), (900, 88), (926, 123), (972, 102), (959, 144), (841, 144)]
    draw.line(crown, fill=accent, width=7, joint="curve")
    draw.line([(846, 157), (954, 157)], fill=accent, width=4)
    draw.text((900, 256), "LEANICE", anchor="mm", font=font(800, "italic", 164), fill="#f8edde")
    draw.text((900, 338), "P R O T E I N   I C E   C R E A M", anchor="mm", font=font(600, "normal", 30), fill="#ded1c4")
    draw.rounded_rectangle((705, 380, 1095, 443), radius=8, fill=accent)
    draw.text((900, 408), name, anchor="mm", font=font(700, "normal", 43), fill="#191210")
    draw.line((759, 479, 1041, 479), fill="#695d53", width=2)
    draw.text((900, 505), "J U N I O R   C O M P A N Y", anchor="mm", font=font(600, "normal", 23), fill="#c3b4a6")
    image.save(MODEL / filename, quality=89, optimize=True)


label("LOTUS CARAMEL", "#f7aa5c", "lotus-label.jpg")
label("MIXED BERRIES", "#e98eae", "berries-label.jpg")
label("COOKIES & CREAM", "#cbb8a0", "cookies-label.jpg")
label("SMARTIES", "#ba9ee5", "smarties-label.jpg")
label("TWIX", "#e6bb76", "twix-label.jpg")
