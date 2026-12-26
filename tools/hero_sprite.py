# Draws the player sprite sheet (assets/hero.png) from the text grids below.
# Each frame is 16 x 24 pixels, facing right. Run: python3 tools/hero_sprite.py
from PIL import Image
import sys

PAL = {
    '.': None,
    'k': (26, 18, 16),     # outline
    'h': (74, 42, 30),     # hair
    'H': (122, 70, 48),    # hair light
    's': (242, 194, 155),  # skin
    'S': (217, 154, 116),  # skin shade
    'e': (26, 18, 16),     # eye
    'b': (255, 140, 120),  # blush
    'd': (36, 25, 28),     # dress
    'D': (64, 46, 50),     # dress light
    'r': (224, 64, 58),    # tatreez red
    'g': (255, 201, 77),   # gold stitch
    'p': (241, 220, 182),  # trousers
    'P': (205, 179, 138),  # trousers shade
    'o': (107, 70, 48),    # shoes
}

HEAD = [
    '......kkkk......',
    '....kkhhhhkk....',
    '...khhHHhhhhk...',
    '..khhHhhhhhhhk..',
    '..khhhhhhhhhhhk.',
    '..khHhhhhhhshhk.',
    '.khhhhhhhssessk.',
    '.khhHhhhhssessk.',
    '.khhhhhhksbsssk.',
    '.khhhhhhhksSsk..',
    '.khhHhhhhkkkk...',
]
BODY = [
    '.khhhhhkdddddk..',
    '.khhHhkddrrrdDk.',
    '.khhhhkddrgrdDk.',
    'khhhHhkddrrrdsk.',
    'khkhhkkdddddDk..',
    '.k.kk.kdddddddk.',
    '......krdrdrdrk.',
]
LEGS = {
    'stand': [
        '.......kpppk....',
        '.......kpPpk....',
        '.......kpkpk....',
        '.......kpkpk....',
        '......kookook...',
        '......kkkkkkk...',
        '................',
    ],
    'stride': [
        '.......kpppk....',
        '......kpPkppk...',
        '.....kpPk.kpk...',
        '....kpk....kpk..',
        '...kook....kook.',
        '...kkkk....kkkk.',
        '................',
    ],
    'pass': [
        '.......kpppk....',
        '.......kpPpk....',
        '.......kppPk....',
        '........kpk.....',
        '.......kook.....',
        '.......kkkk.....',
        '................',
    ],
    'tuck': [
        '.......kpppk....',
        '......kpppPpk...',
        '......kookook...',
        '.......kkkkk....',
        '................',
        '................',
        '................',
    ],
    'sit': [
        '......kpppppppk.',
        '......kpppPppPok',
        '.......kkkkkkkkk',
        '................',
        '................',
        '................',
        '................',
    ],
}

def frame(head=HEAD, body=BODY, legs='stand', lift=0, arm=None, eyes='open', hair_swish=0):
    rows = [r for r in head] + [r for r in body] + LEGS[legs]
    rows = [list(r.ljust(16, '.')[:16]) for r in rows]
    if eyes == 'closed':
        rows[6][11] = 's'; rows[7][11] = 'k'
    if eyes == 'happy':
        rows[6][11] = 'k'; rows[7][11] = 's'; rows[6][10] = 's'
    if hair_swish:
        for y in range(11, 17):
            r = rows[y]
            if r[1] == 'k':
                r[0], r[1] = 'k', 'h'
            elif r[2] == 'k':
                r[1], r[2] = 'k', 'h'
    if arm == 'up':
        rows[12][13] = 'k'; rows[13][13] = 'k'; rows[14][13] = 'k'
        rows[12][14] = '.'; rows[13][14] = '.'; rows[14][14] = '.'
        for y, c in ((7, 's'), (8, 's'), (9, 'D'), (10, 'D'), (11, 'D')):
            rows[y][14] = c; rows[y][15] = 'k'
        rows[6][14] = 'k'; rows[6][15] = '.'; rows[11][13] = 'D'
    if lift:
        rows = rows[lift:] + [list('.' * 16)] * lift
    return rows

FRAMES = [
    ('idle', frame()),
    ('blink', frame(eyes='closed')),
    ('walk1', frame(legs='stride')),
    ('walk2', frame(legs='pass', lift=1, hair_swish=1)),
    ('walk3', frame(legs='stride', hair_swish=1)),
    ('walk4', frame(legs='pass', lift=1)),
    ('jump', frame(legs='tuck', arm='up', eyes='happy')),
    ('fall', frame(legs='stand', hair_swish=1)),
    ('cheer', frame(arm='up', eyes='happy')),
    ('sit', frame(legs='sit')),
    ('sleep', frame(legs='sit', eyes='closed')),
    ('breathe', frame(lift=0)),
]

def build(out, scale=1):
    img = Image.new('RGBA', (16 * len(FRAMES), 24), (0, 0, 0, 0))
    for n, (name, rows) in enumerate(FRAMES):
        for y, row in enumerate(rows[:24]):
            for x, c in enumerate(row):
                col = PAL.get(c)
                if col:
                    img.putpixel((n * 16 + x, y), col + (255,))
    if scale > 1:
        img = img.resize((img.width * scale, img.height * scale), Image.NEAREST)
    img.save(out)
    print(out, [f[0] for f in FRAMES])

if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else 'assets/hero.png', int(sys.argv[2]) if len(sys.argv) > 2 else 1)
