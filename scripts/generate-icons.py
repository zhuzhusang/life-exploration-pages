"""Build original PWA icons, with the compass entirely inside maskable safe area."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1] / 'public' / 'icons'
ROOT.mkdir(parents=True, exist_ok=True)

def make(size, name, maskable=False):
    ratio = 4
    canvas = Image.new('RGB', (size * ratio, size * ratio), '#24593f')
    draw = ImageDraw.Draw(canvas)
    s = size * ratio / 512
    def box(points):
        return tuple(round(p * s) for p in points)
    draw.ellipse(box((119,119,393,393)), outline='#daf0e3', width=round(14*s))
    draw.polygon([box(p) for p in [(300,171),(276,275),(172,341),(196,237)]], fill='#daf0e3')
    draw.polygon([box(p) for p in [(300,171),(276,275),(196,237)]], fill='#f5d875')
    draw.ellipse(box((243,243,269,269)), fill='#24593f')
    canvas.resize((size,size), Image.Resampling.LANCZOS).save(ROOT / name)

for size in [192, 512]:
    make(size, f'icon-{size}.png')
make(512, 'maskable-512.png', True)
make(180, 'apple-touch-icon.png')
