"""Build a tiny TrueType font with two glyphs for the context meter's block characters. Standard library only.
Usage: python3 scripts/make-meter-font.py src/fonts/ReadmorphMeter.ttf

U+2588 FULL BLOCK  -> a 320-unit-tall bar (about 3.5px at 11px text), full advance width, so neighbours join into one bar.
U+2591 LIGHT SHADE -> a 100-unit-tall line (about 1px) on the same centre: the unfilled part of the track.
Every other character is absent, so text falls through to the next font in the stack.
"""
import struct, sys

UPM, ADV = 1000, 600
CENTER = 350  # about the middle of a digit's height in a sans face
GLYPHS = [  # (name, codepoint, (xMin, yMin, xMax, yMax) or None)
    ('.notdef', None, None),
    ('fullblock', 0x2588, (0, CENTER - 160, ADV, CENTER + 160)),
    ('lightshade', 0x2591, (0, CENTER - 50, ADV, CENTER + 50)),
]


def pad4(b):
    return b + b'\0' * (-len(b) % 4)


def checksum(b):
    b = pad4(b)
    return sum(struct.unpack('>%dI' % (len(b) // 4), b)) & 0xFFFFFFFF


def glyph(box):
    if box is None:
        return b''
    x0, y0, x1, y1 = box
    pts = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]  # clockwise: TrueType's filled direction
    out = struct.pack('>hhhhh', 1, x0, y0, x1, y1)  # one contour, bounding box
    out += struct.pack('>H', 3)  # last point of the contour
    out += struct.pack('>H', 0)  # no instructions
    out += bytes([0x01] * 4)  # on-curve, 16-bit deltas
    px = py = 0
    xs = ys = b''
    for x, y in pts:
        xs += struct.pack('>h', x - px)
        ys += struct.pack('>h', y - py)
        px, py = x, y
    out += xs + ys
    return out + b'\0' * (-len(out) % 4)


glyf, loca = b'', [0]
for _, _, box in GLYPHS:
    glyf += glyph(box)
    loca.append(len(glyf))
loca_tab = b''.join(struct.pack('>H', o // 2) for o in loca)  # short offsets: half the byte offset
boxes = [g[2] for g in GLYPHS if g[2]]
xMin, yMin = min(b[0] for b in boxes), min(b[1] for b in boxes)
xMax, yMax = max(b[2] for b in boxes), max(b[3] for b in boxes)

head = struct.pack('>IIIIHHqqhhhhHHhhh', 0x00010000, 0x00010000, 0, 0x5F0F3CF5, 0x000B, UPM, 0, 0,
                   xMin, yMin, xMax, yMax, 0, 8, 2, 0, 0)
hhea = struct.pack('>IhhhHhhhhhhhhhhhH', 0x00010000, 800, -200, 0, ADV, 0, 0, xMax, 1, 0, 0, 0, 0, 0, 0, 0, len(GLYPHS))
maxp = struct.pack('>IHHHHHHHHHHHHHH', 0x00010000, len(GLYPHS), 4, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)
hmtx = b''.join(struct.pack('>Hh', ADV, 0) for _ in GLYPHS)

# cmap format 4: one segment per mapped character, then the required 0xFFFF terminator.
segs = [(cp, cp, gid - cp) for gid, (_, cp, _) in enumerate(GLYPHS) if cp] + [(0xFFFF, 0xFFFF, 1)]
n = len(segs)
sr = 2 * (1 << (n.bit_length() - 1))
sub = struct.pack('>HHHHHHH', 4, 16 + 8 * n, 0, 2 * n, sr, (n.bit_length() - 1), 2 * n - sr)
sub += b''.join(struct.pack('>H', e) for _, e, _ in segs) + struct.pack('>H', 0)
sub += b''.join(struct.pack('>H', s) for s, _, _ in segs)
sub += b''.join(struct.pack('>H', d & 0xFFFF) for _, _, d in segs)
sub += b''.join(struct.pack('>H', 0) for _ in segs)
cmap = struct.pack('>HHHHI', 0, 1, 3, 1, 12) + sub

names = {1: 'Readmorph Meter', 2: 'Regular', 3: 'Readmorph Meter 1.0', 4: 'Readmorph Meter', 5: 'Version 1.0', 6: 'ReadmorphMeter-Regular'}
strs = b''
recs = b''
for nid, text in sorted(names.items()):
    raw = text.encode('utf-16-be')
    recs += struct.pack('>HHHHHH', 3, 1, 0x409, nid, len(raw), len(strs))
    strs += raw
name = struct.pack('>HHH', 0, len(names), 6 + 12 * len(names)) + recs + strs

os2 = struct.pack('>HhHHHhhhhhhhhhhh10sIIII4sHHHhhhHHIIhhHHH',
                  3, ADV, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0, b'\0' * 10,
                  0, 0, 0, 0, b'RDMF', 0x0040, 0x2588, 0x2591, 800, -200, 0, 800, 200, 0, 0, 500, 700, 0, 0x20, 0)
post = struct.pack('>IIhhIIIII', 0x00030000, 0, -100, 50, 1, 0, 0, 0, 0)

tables = {b'OS/2': os2, b'cmap': cmap, b'glyf': glyf, b'head': head, b'hhea': hhea, b'hmtx': hmtx, b'loca': loca_tab,
          b'maxp': maxp, b'name': name, b'post': post}
tags = sorted(tables)
nt = len(tags)
sr = 16 * (1 << (nt.bit_length() - 1))
header = struct.pack('>IHHHH', 0x00010000, nt, sr, nt.bit_length() - 1, 16 * nt - sr)
offset = 12 + 16 * nt
directory, body = b'', b''
for tag in tags:
    data = tables[tag]
    directory += struct.pack('>4sIII', tag, checksum(data), offset + len(body), len(data))
    body += pad4(data)
font = header + directory + body
adj = (0xB1B0AFBA - checksum(font)) & 0xFFFFFFFF
at = font.index(tables[b'head'][:8], 12 + 16 * nt) + 8  # head.checkSumAdjustment
font = font[:at] + struct.pack('>I', adj) + font[at + 4:]
open(sys.argv[1], 'wb').write(font)
print(len(font), 'bytes')
