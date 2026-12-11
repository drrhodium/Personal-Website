"""make-safety-notice.py
Draws textures/hangar-safety-notice.png, the notice on the office board: an original hangar notice in the style of a
standard site safety sign. Needs Pillow and a bold condensed sans (Liberation Sans Narrow Bold by default; change FB).
Run it before night-shift.py if you change the wording. Text is fitted to its panel, so nothing runs past an edge.
"""
from PIL import Image, ImageDraw, ImageFont
import math, os
W, H = 1200, 1600
S = 2
im = Image.new('RGB', (W * S, H * S), '#f4f3ee'); d = ImageDraw.Draw(im)
FB = '/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf'
font = lambda px: ImageFont.truetype(FB, int(px * S))
RED, BLUE, YEL, BLK, WHT = '#c8202b', '#1f56a6', '#f6d417', '#161616', '#ffffff'
def R(x0, y0, x1, y1, r, fill, outline=None, width=0): d.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], r * S, fill=fill, outline=outline, width=int(width * S))
def circ(cx, cy, r, fill=None, outline=None, width=0): d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=fill, outline=outline, width=int(width * S))
def poly(pts, fill): d.polygon([(x * S, y * S) for x, y in pts], fill=fill)
def line(pts, fill, w): d.line([(x * S, y * S) for x, y in pts], fill=fill, width=int(w * S), joint='curve')
def text_block(cx, cy, lines, px, fill, maxw=None):
    f = font(px)
    while maxw and max(d.textlength(t, font=f) / S for t in lines) > maxw and px > 12: px -= 1; f = font(px)   # nothing may run past its panel
    lh = px * 1.08; y = cy - lh * len(lines) / 2
    for t in lines:
        w = d.textlength(t, font=f) / S; d.text(((cx - w / 2) * S, y * S), t, font=f, fill=fill); y += lh
R(14, 14, W - 14, H - 14, 10, '#fbfaf6', outline='#b9b8b2', width=3)
text_block(W / 2, 112, ['HANGAR SAFETY NOTICE'], 112, BLK, W - 110)
def bang(cx, cy, r, col):
    poly([(cx - r * .17, cy - r * .62), (cx + r * .17, cy - r * .62), (cx + r * .1, cy + r * .2), (cx - r * .1, cy + r * .2)], col); circ(cx, cy + r * .46, r * .14, fill=col)
def prohibit(cx, cy, r, draw):
    circ(cx, cy, r, fill=WHT); draw(cx, cy, r * .62)
    circ(cx, cy, r, outline=RED, width=r * .17); a = math.radians(45)
    line([(cx - math.cos(a) * r * .86, cy - math.sin(a) * r * .86), (cx + math.cos(a) * r * .86, cy + math.sin(a) * r * .86)], RED, r * .16)
def hand(cx, cy, r):
    R(cx - r * .42, cy - r * .1, cx + r * .42, cy + r * .78, r * .2, BLK)
    for i, h in enumerate((.72, .92, .86, .66)):
        x = cx - r * .42 + i * r * .22; R(x, cy - r * h, x + r * .18, cy + r * .1, r * .09, BLK)
    poly([(cx - r * .42, cy + r * .25), (cx - r * .82, cy - r * .12), (cx - r * .7, cy - r * .28), (cx - r * .42, cy - r * .02)], BLK)
def smoke(cx, cy, r):
    R(cx - r * .85, cy + r * .1, cx + r * .55, cy + r * .36, r * .04, BLK); R(cx + r * .62, cy + r * .1, cx + r * .85, cy + r * .36, r * .04, BLK)
    for k in (0, .3): line([(cx + r * (.5 + k), cy - r * .05), (cx + r * (.36 + k), cy - r * .3), (cx + r * (.6 + k), cy - r * .52), (cx + r * (.44 + k), cy - r * .8)], BLK, r * .09)
def tri(cx, cy, r, draw):
    p = [(cx, cy - r), (cx + r * 1.08, cy + r * .86), (cx - r * 1.08, cy + r * .86)]; poly(p, BLK)
    q = [(cx, cy - r * .72), (cx + r * .84, cy + r * .72), (cx - r * .84, cy + r * .72)]; poly(q, YEL); draw(cx, cy + r * .22, r * .5)
def plane(cx, cy, r):
    d.ellipse([(cx - r * .16) * S, (cy - r * 1.05) * S, (cx + r * .16) * S, (cy + r * .95) * S], fill=BLK)
    poly([(cx, cy - r * .35), (cx + r * 1.05, cy + r * .32), (cx + r * 1.05, cy + r * .5), (cx, cy + r * .22), (cx - r * 1.05, cy + r * .5), (cx - r * 1.05, cy + r * .32)], BLK)
    poly([(cx, cy + r * .55), (cx + r * .42, cy + r * .88), (cx + r * .42, cy + r * 1.0), (cx, cy + r * .86), (cx - r * .42, cy + r * 1.0), (cx - r * .42, cy + r * .88)], BLK)
def mand(cx, cy, r, draw): circ(cx, cy, r, fill=BLUE); draw(cx, cy, r)
def helmet(cx, cy, r):
    circ(cx + r * .02, cy + r * .2, r * .36, outline=WHT, width=r * .08)
    d.pieslice([(cx - r * .5) * S, (cy - r * .62) * S, (cx + r * .5) * S, (cy + r * .38) * S], 180, 360, fill=WHT); R(cx - r * .66, cy - r * .16, cx + r * .5, cy - r * .04, r * .04, WHT)
def boot(cx, cy, r):
    poly([(cx - r * .3, cy - r * .6), (cx + r * .12, cy - r * .6), (cx + r * .14, cy + r * .05), (cx + r * .6, cy + r * .28), (cx + r * .62, cy + r * .5), (cx - r * .32, cy + r * .5)], WHT)
    R(cx - r * .36, cy + r * .5, cx + r * .66, cy + r * .62, r * .03, WHT)
def vest(cx, cy, r):
    poly([(cx - r * .5, cy - r * .55), (cx - r * .2, cy - r * .62), (cx, cy - r * .3), (cx + r * .2, cy - r * .62), (cx + r * .5, cy - r * .55), (cx + r * .46, cy + r * .6), (cx - r * .46, cy + r * .6)], WHT)
    for y in (.12, .36): R(cx - r * .47, cy + r * y, cx + r * .47, cy + r * (y + .1), 0, BLUE)
    line([(cx, cy - r * .3), (cx, cy + r * .6)], BLUE, r * .05)
def ears(cx, cy, r):
    circ(cx, cy + r * .12, r * .34, fill=WHT); d.arc([(cx - r * .5) * S, (cy - r * .58) * S, (cx + r * .5) * S, (cy + r * .5) * S], 180, 360, fill=WHT, width=int(r * .1 * S))
    for sx in (-1, 1): R(cx + sx * r * .5 - r * .14, cy - r * .12, cx + sx * r * .5 + r * .14, cy + r * .4, r * .1, WHT)
def bangw(cx, cy, r): bang(cx, cy, r * .8, WHT)
def bangk(cx, cy, r): bang(cx, cy, r * 1.25, BLK)
rows = [
    (('p', hand, RED, ['No unauthorised', 'entry beyond', 'the bay line']), ('m', vest, BLUE, ['High visibility', 'clothing must be worn', 'on the hangar floor'])),
    (('p', smoke, RED, ['No smoking', 'or naked flames', 'in the hangar']), ('m', ears, BLUE, ['Hearing protection', 'must be worn', 'during engine runs'])),
    (('w', plane, YEL, ['Caution', 'Aircraft movement']), ('m', bangw, BLUE, ['All tools must be', 'signed out', 'and signed back in'])),
    (('w', bangk, YEL, ['Warning', 'Foreign object debris']), ('m', bangw, BLUE, ['Walk the floor for', 'foreign objects', 'before every shift'])),
    (('m', helmet, BLUE, ['Bump caps', 'must be worn', 'under the aircraft']), ('m', bangw, BLUE, ['All visitors must', 'report to the', 'shift office'])),
    (('m', boot, BLUE, ['Protective', 'footwear', 'must be worn']), ('m', bangw, BLUE, ['Report every', 'incident and', 'every near miss'])),
]
top, rh = 196, 225
for i, row in enumerate(rows):
    cy = top + rh * i + rh / 2
    for j, (kind, glyph, col, lines) in enumerate(row):
        x0 = 44 + j * 572; cx = x0 + 84
        if kind == 'p': prohibit(cx, cy, 80, glyph)
        elif kind == 'w': tri(cx, cy - 4, 84, glyph)
        else: mand(cx, cy, 82, glyph)
        R(x0 + 186, cy - 86, x0 + 540, cy + 86, 12, col)
        if kind == 'w':
            text_block(x0 + 363, cy - 34, lines[:1], 58, BLK, 316); text_block(x0 + 363, cy + 36, lines[1:], 38, BLK, 316)
        else: text_block(x0 + 363, cy, lines, 40 if len(lines) > 2 else 44, WHT, 316)
text_block(W / 2, H - 46, ['BAY 04  ·  SHIFT OFFICE'], 26, '#77766f')
im = im.resize((W, H), Image.LANCZOS)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "textures/hangar-safety-notice.png"); os.makedirs(os.path.dirname(out), exist_ok=True); im.save(out); print(out)
