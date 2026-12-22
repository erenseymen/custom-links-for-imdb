# Renders icons/icon-*.png to match icons/icon.svg (ImageMagick does not draw it right). Usage: python3 icons/render.py icons
import sys
from PIL import Image, ImageDraw
out = sys.argv[1]
K = 16  # supersampling
def draw(size):
    S = 128 * K
    bg = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(bg).rounded_rectangle((0, 0, S - 1, S - 1), 26 * K, fill=(245, 197, 24, 255))
    chain = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(chain)
    w = 13 * K
    for x in (16, 56):  # stroke centered on the SVG rect outline
        d.rounded_rectangle(((x * K) - w / 2, 46 * K - w / 2, (x + 56) * K + w / 2, 82 * K + w / 2), 18 * K + w / 2, outline=(18, 18, 18, 255), width=w)
    chain = chain.rotate(45, resample=Image.BICUBIC, center=(S / 2, S / 2))
    bg.alpha_composite(chain)
    return bg.resize((size, size), Image.LANCZOS)
for s in (16, 32, 48, 128):
    draw(s).save(f'{out}/icon-{s}.png', optimize=True)
