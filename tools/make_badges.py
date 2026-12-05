"""Make Ada's Achievements badges starring your own character.

  python3 tools/make_badges.py prompts "a small green dragon in a hoodie" > prompts.txt
      One image prompt per achievement. Generate each with any image tool and save it
      as POSES/<id>.png (the id starts each line).

  python3 tools/make_badges.py build POSES OUT
      Turns POSES/<id>.png into OUT/aura/<id>.png and OUT/ring/<id>.png, sized and
      compressed like the built-in set. Point the plugin's badgeDir option at OUT.

Poses may be a transparent PNG or sit on a flat magenta (#FF00FF) background.
A missing pose is skipped; the plugin shows Ada for it. Needs Pillow and numpy.
"""
import colorsys, json, os, re, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
CATALOG = os.path.join(HERE, '..', 'hooks', 'catalog.ts')
N = 512      # working size; badges are saved at SIZE
SIZE = 256

STYLE = ('cute cartoon mascot illustration, bold clean outlines, flat colors, whole figure centered '
         'with a little margin, on a flat solid magenta #FF00FF background, no text, no shadow on the background')

AURA = {  # inner, outer colors; rays?
    'Bronze': ((255, 160, 80), (170, 80, 30), False),
    'Silver': ((235, 242, 255), (120, 135, 160), False),
    'Gold': ((255, 226, 110), (215, 140, 10), True),
    'Legendary': (None, None, True),
}
RING = {'Bronze': 'bronze', 'Silver': 'silver', 'Gold': 'gold', 'Legendary': 'prism'}
CREAM = (244, 236, 218)
RI = 0.80 * 0.47 * N   # inside edge of the ring frames in tools/frames


def tiers():
    src = open(CATALOG).read()
    t = {m[1]: 'Bronze' for m in re.finditer(r"first\('(\w+)'", src)}
    t.update({m[1]: m[2] for m in re.finditer(r"many\('(\w+)', '(\w+)'", src)})
    t.update({m[1]: m[2] for m in re.finditer(r"\{ id: '(\w+)', tier: '(\w+)'", src)})
    return t


def cutout(path):
    """The figure on transparency, squared around it; a body cut off at the bottom fades out."""
    src = Image.open(path)
    im = np.asarray(src.convert('RGB'), dtype=float)
    if src.mode in ('RGBA', 'LA', 'P') and np.asarray(src.convert('RGBA'))[..., 3].min() < 250:
        a = np.asarray(src.convert('RGBA'), dtype=float)[..., 3] / 255
    else:   # magenta key with a soft edge, and leftover magenta pulled off the edge pixels
        r, g, b = im[..., 0], im[..., 1], im[..., 2]
        key = np.minimum(r, b) - g
        a = np.clip((150 - key) / 60, 0, 1)
        spill = np.clip(key - 20, 0, None)[..., None] * (1 - a[..., None])
        im = np.clip(im - spill * np.array([1, 0, 1]), 0, 255)
    a = a.copy()
    h = a.shape[0]
    if a[-3:].mean() > 0.05:
        k = h // 7
        a[-k:] *= np.linspace(1, 0, k)[:, None]
    ys, xs = np.nonzero(a > 0.5)
    if len(xs) == 0:
        raise ValueError('no figure found (is the background magenta or transparent?)')
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    side = max(x1 - x0, y1 - y0) + 8
    cx = (x0 + x1) // 2
    box = (cx - side // 2, y0 - 4, cx - side // 2 + side, y0 - 4 + side)
    return Image.fromarray(np.dstack([im, a * 255]).astype(np.uint8), 'RGBA').crop(box)


def aura(tier):
    inner, outer, rays = AURA[tier]
    yy, xx = np.mgrid[0:N, 0:N].astype(float)
    rr = np.hypot(xx - N / 2, yy - N / 2) / (N / 2)
    th = np.arctan2(yy - N / 2, xx - N / 2)
    t = np.clip(rr, 0, 1)[..., None]
    if inner is None:   # Legendary: the hue sweeps around the circle
        hue = th / (2 * np.pi) + 0.5
        rgb = np.stack(np.vectorize(lambda v: colorsys.hsv_to_rgb(v, 0.8, 1.0), otypes=[float] * 3)(hue), -1) * 255
        rgb = rgb * (1 - 0.5 * t) + 255 * 0.5 * (1 - t) * (rr[..., None] < 0.3)
    else:
        rgb = np.array(inner) * (1 - t) + np.array(outer) * t
    alpha = np.clip(1 - rr, 0, 1) ** 0.7 * 255
    if rays:
        ray = (np.cos(th * 12) > 0.55) * np.clip(1 - rr, 0, 1) * 140
        alpha = np.clip(alpha + ray * (rr > 0.35), 0, 255)
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha]).astype(np.uint8), 'RGBA')


def outline(fig, color, px=6):
    a = fig.getchannel('A').filter(ImageFilter.MaxFilter(px * 2 + 1)).filter(ImageFilter.GaussianBlur(1.2))
    o = Image.new('RGBA', fig.size, color + (0,))
    o.putalpha(a)
    return o


def aura_badge(fig, tier):
    canvas = aura(tier)
    f = fig.resize((int(N * 0.84),) * 2, Image.LANCZOS)
    off = ((N - f.width) // 2, (N - f.height) // 2 + N // 40)
    canvas.alpha_composite(outline(f, (255, 250, 240)), off)
    canvas.alpha_composite(f, off)
    return canvas


def ring_badge(fig, tier):
    rad = RI + 2
    yy, xx = np.mgrid[0:N, 0:N]
    disc = np.clip(rad - np.hypot(xx - N / 2, yy - N / 2), 0, 1)
    base = Image.new('RGBA', (N, N), CREAM + (0,))
    base.putalpha(Image.fromarray((disc * 255).astype(np.uint8)))
    # Fit the actual silhouette inside the frame; tall boots and wide props must survive whole.
    ys, xs = np.nonzero(np.asarray(fig.getchannel('A')) > 2)
    radius = np.hypot(xs - (fig.width - 1) / 2, ys - (fig.height - 1) / 2).max()
    size = max(1, int(fig.width * (RI - 4) / max(radius, 1)))
    f = fig.resize((size,) * 2, Image.LANCZOS)
    layer = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    layer.alpha_composite(f, ((N - f.width) // 2, (N - f.height) // 2))
    alpha = np.asarray(layer.getchannel('A'), float)
    assert not np.any((alpha > 128) & (disc < .99)), 'ring frame would clip the figure'
    la = alpha * disc
    layer.putalpha(Image.fromarray(la.astype(np.uint8)))
    base.alpha_composite(layer)
    base.alpha_composite(Image.open(os.path.join(HERE, 'frames', f'ring-{RING[tier]}.png')).convert('RGBA'))
    return base


def save(im, path):
    small = im.resize((SIZE, SIZE), Image.LANCZOS)
    try:   # 256 colors keeps each badge near 30 KB, small enough for every Claude Code surface
        small = small.quantize(256, method=Image.Quantize.LIBIMAGEQUANT, dither=Image.Dither.FLOYDSTEINBERG)
    except (ValueError, OSError):
        small = small.quantize(256, method=Image.Quantize.FASTOCTREE)
    small.save(path, optimize=True)


def prompts(character):
    poses = json.load(open(os.path.join(HERE, 'poses.json')))
    for i, tier in tiers().items():
        print(f'{i}\t{character}, {poses[i]}. {STYLE}')


def build(poses_dir, out):
    for style in ('aura', 'ring'):
        os.makedirs(os.path.join(out, style), exist_ok=True)
    made = 0
    for i, tier in sorted(tiers().items()):
        src = next((os.path.join(poses_dir, f'{i}{ext}') for ext in ('.png', '.webp', '.jpg', '.jpeg')
                    if os.path.exists(os.path.join(poses_dir, f'{i}{ext}'))), None)
        if not src:
            print(f'skip {i}: no pose (Ada stays)')
            continue
        fig = cutout(src)
        save(aura_badge(fig, tier), os.path.join(out, 'aura', f'{i}.png'))
        save(ring_badge(fig, tier), os.path.join(out, 'ring', f'{i}.png'))
        made += 1
        print(f'{i} ({tier})')
    print(f'{made} badges in {os.path.abspath(out)}: set badgeDir to that folder')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'prompts':
        prompts(sys.argv[2])
    elif len(sys.argv) == 4 and sys.argv[1] == 'build':
        build(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
