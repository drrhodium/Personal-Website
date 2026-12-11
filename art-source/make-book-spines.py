"""
make-book-spines.py
Draws the spines of the books on the office shelf into textures/books/. Needs Pillow. Run it only if the titles change;
night-shift.py reads BOOKS from here so the shelf and the artwork always agree.
The titles are the working documents of a maintenance organisation and a few generic histories. None is a real edition.
"""
import os, random
BOOKS = [   # name, width, height (scene units), cover, ink, title, style
    ('amm',     .17, .62, (22, 36, 66),    (212, 175, 98),  'MAINTENANCE MANUAL',          'classic'),
    ('ipc',     .15, .58, (92, 28, 30),    (212, 175, 98),  'ILLUSTRATED PARTS CATALOG',   'classic'),
    ('srm',     .13, .60, (232, 228, 216), (26, 52, 104),   'STRUCTURAL REPAIR MANUAL',    'manual'),
    ('notes',   .12, .56, (240, 238, 230), (20, 20, 22),    '',                            'spiral'),
    ('engines', .14, .61, (28, 58, 46),    (212, 175, 98),  'GAS TURBINE ENGINES',         'classic'),
    ('human',   .11, .57, (236, 196, 40),  (24, 24, 26),    'HUMAN FACTORS',               'manual'),
    ('ap',      .16, .63, (30, 64, 140),   (240, 240, 236), 'AIRFRAME & POWERPLANT',       'manual'),
    ('avionics', .12, .55, (70, 74, 80),   (236, 232, 220), 'AVIONICS FUNDAMENTALS',       'manual'),
]
STACK = [   # lying flat, bottom to top: name, length, thickness, cover, ink, title
    ('history',  .56, .10, (22, 36, 66),  (212, 175, 98), 'A HISTORY OF AVIATION'),
    ('pioneers', .52, .09, (86, 52, 30),  (212, 175, 98), 'PIONEERS OF FLIGHT'),
    ('jetage',   .48, .085, (30, 44, 74), (212, 175, 98), 'THE JET AGE'),
]
ROOT = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(ROOT, 'textures', 'books')
SERIF = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'; SANS = '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'

def draw(name, long_px, short_px, cover, ink, title, style):
    """Draws the spine lying on its side (title reading left to right), long_px by short_px."""
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new('RGB', (long_px, short_px), cover); d = ImageDraw.Draw(im); rnd = random.Random(name)
    for _ in range(long_px * short_px // 90):      # a little wear in the cloth
        x, y = rnd.randrange(long_px), rnd.randrange(short_px); k = rnd.randint(-9, 9)
        im.putpixel((x, y), tuple(max(0, min(255, c + k)) for c in im.getpixel((x, y))))
    m = short_px
    if style == 'spiral':
        for x in range(int(m * .25), long_px - int(m * .2), int(m * .2)):
            d.ellipse([x, m * .1, x + m * .13, m * .9], outline=ink, width=max(2, m // 22))
        return im
    if style == 'classic':
        for x in (m * .35, m * .5, long_px - m * .5, long_px - m * .35): d.line([x, 0, x, m], fill=ink, width=max(2, m // 30))
        font = SERIF; x0, x1 = m * .75, long_px - m * .75
        if len(title) < 20:      # room for a small pair of wings near the foot
            x1 = long_px - m * 1.5; cx = long_px - m * .95; s = m * .3
            d.polygon([(cx - s, m * .5), (cx - s * .2, m * .38), (cx, m * .26), (cx + s * .2, m * .38), (cx + s, m * .5), (cx + s * .2, m * .56), (cx, m * .74), (cx - s * .2, m * .56)], fill=ink)
    else:
        band = tuple(max(0, c - 60) for c in cover) if sum(cover) > 380 else tuple(min(255, c + 70) for c in cover)
        d.rectangle([0, 0, m * .55, m], fill=ink if sum(cover) > 380 else band); d.rectangle([long_px - m * .9, 0, long_px, m], fill=band)
        font = SANS; x0, x1 = m * .8, long_px - m * 1.1
    def fit(lines, top):
        size = int(top)
        while size > 8:
            f = ImageFont.truetype(font, size)
            if max(d.textbbox((0, 0), t, font=f)[2] for t in lines) <= x1 - x0: break
            size -= 1
        return size
    words = title.split(); one = fit([title], m * .5); lines = [title]; size = one
    if len(words) > 1 and one < m * .34:      # a long title sets better on two lines
        k = min(range(1, len(words)), key=lambda i: abs(len(' '.join(words[:i])) - len(' '.join(words[i:]))))
        two = [' '.join(words[:k]), ' '.join(words[k:])]; s2 = fit(two, m * .36)
        if s2 > one * 1.15: lines, size = two, s2
    f = ImageFont.truetype(font, size); step = size * 1.12
    for n, t in enumerate(lines): d.text(((x0 + x1) / 2, m / 2 + (n - (len(lines) - 1) / 2) * step), t, font=f, fill=ink, anchor='mm')
    return im

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, w, h, cover, ink, title, style in BOOKS:
        im = draw(name, 512, max(48, int(512 * w / h)), cover, ink, title, style)
        im.rotate(-90, expand=True).save(os.path.join(OUT, name + '.png'))       # upright: the title reads from the top down
    for name, l, t, cover, ink, title in STACK:
        draw(name, 512, max(48, int(512 * t / l)), cover, ink, title, 'classic').save(os.path.join(OUT, name + '.png'))
    print('book spines written to', OUT)
