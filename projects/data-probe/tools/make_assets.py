"""Generate bitmap labels and ASCII glyphs for the Band 7 image-only probe UI."""
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
assets = root / 'assets/l66/images/probe'
assets.mkdir(parents=True, exist_ok=True)
font_path = '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'

def image(name, text, size, dimensions, color='white', background='black'):
    im = Image.new('RGB', dimensions, background)
    draw = ImageDraw.Draw(im)
    font = ImageFont.truetype(font_path, size)
    box = draw.textbbox((0, 0), text, font=font)
    draw.text(((dimensions[0] - (box[2]-box[0]))/2-box[0],
               (dimensions[1] - (box[3]-box[1]))/2-box[1]), text, font=font, fill=color)
    im.save(assets / name)

source = (root / 'watchface/index.js').read_text()
labels = re.findall(r"\['([^']+)', '[A-Z_]+',", source)
for i, label in enumerate(labels):
    image(f'label_{i}.png', label, 23, (172, 48))
for code in range(32, 127):
    image(f'char_{code}.png', chr(code), 19, (11, 26))
for status in ['READY', 'OK', 'NO DATA', 'UNSUPPORTED', 'ERROR', 'VISUAL CHECK']:
    image(status.replace(' ', '_')+'.png', status, 18, (172, 32), '#55ddaa')
image('next.png', '下一项', 24, (160, 62), background='#245caa')
image('hint.png', '点击切换 · PROBE V5', 14, (172, 30), '#aaaaaa')
for digit in range(10):
    image(f'temp_{digit}.png', str(digit), 36, (24, 48))
image('temp_minus.png', '-', 32, (16, 48))
image('temp_degree.png', '°C', 22, (28, 48))
image('temp_invalid.png', '--', 36, (48, 48))
