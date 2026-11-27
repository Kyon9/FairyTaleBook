"""Build browser textures and die lines from the project's illustrated PNG originals."""
from collections import defaultdict
import json
import math
from pathlib import Path
import sys

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'art'
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT
STORIES = ['prince', 'father', 'alice', 'red', 'puppet']

# Registered second cuts for details that would be glued on top of the print.
# Coordinates refer to the cropped original, before it is scaled onto the book.
RELIEF = {
    'prince-prince-chair': [[(0,0),(.61,0),(.58,.25),(.49,.33),(.31,.46),(.18,.40),(0,.33)],
                            [(.40,.34),(.59,.26),(.70,.28),(.83,.12),(1,.12),(1,.42),(.68,.50),(.43,.48)]],
    'prince-prince-sunset': [[(0,0),(.62,0),(.58,.25),(.48,.38),(.29,.43),(.08,.32)],
                             [(.23,.36),(.47,.34),(.55,.40),(.70,.40),(.82,.25),(1,.22),(1,.49),(.64,.62),(.28,.49)]],
    'prince-fox': [[(.20,.79),(.60,.69),(.72,.65),(1,.64),(1,1),(.15,1)]],
    'prince-rose-cloche': [[(.24,.27),(.45,.21),(.67,.23),(.78,.33),(.74,.44),(.57,.51),(.33,.47)]],
    'father-father': [[(.10,0),(.49,0),(.51,.25),(.38,.29),(.22,.23),(.19,.13)],
                     [(.13,.33),(.31,.37),(.44,.52),(.60,.56),(.62,.66),(.40,.66),(.20,.56)]],
    'father-son-stand': [[(0,0),(1,0),(1,.34),(.72,.44),(.48,.49),(.14,.42)]],
    'father-son-jump': [[(0,0),(1,0),(1,.32),(.66,.44),(.28,.43),(0,.32)]],
    'alice-hatter': [[(0,0),(.77,0),(.79,.19),(.67,.32),(.35,.49),(.04,.53)]],
    'alice-dormouse': [[(.07,.02),(.39,0),(.43,.27),(.25,.39),(.05,.30)]],
    'alice-march-hare': [[(0,0),(.66,0),(.70,.37),(.55,.44),(.28,.28),(0,.35)]],
    'alice-alice': [[(.29,0),(.89,0),(.91,.34),(.75,.46),(.63,.35),(.47,.31),(.32,.22)]],
    'red-red-knock': [[(.04,0),(.75,0),(.72,.21),(.61,.32),(.28,.35),(.08,.24)],
                      [(.52,.42),(.94,.37),(1,.43),(.94,.60),(.55,.61)]],
    'red-wolf-disguised': [[(0,0),(1,0),(.96,.22),(.73,.35),(.48,.31),(.09,.24)]],
    'red-wolf-asleep': [[(.58,0),(1,0),(1,.43),(.89,.49),(.68,.34),(.53,.22)]],
    'red-hunter-rest': [[(0,0),(.85,0),(.88,.18),(.48,.21),(.12,.17)]],
    'puppet-pinocchio': [[(0,0),(1,0),(.87,.17),(.74,.27),(.5,.19),(.19,.12)]],
    'puppet-fairy': [[(.21,.02),(.75,0),(.72,.17),(.56,.26),(.45,.44),(.23,.49),(.30,.27)]]
}


def simplify(points, tolerance):
    if len(points) < 3:
        return points
    a, b = points[0], points[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    length_sq = dx * dx + dy * dy
    best, split = 0, 0
    for index in range(1, len(points) - 1):
        x, y = points[index][0] - a[0], points[index][1] - a[1]
        u = min(1, max(0, (x * dx + y * dy) / length_sq)) if length_sq else 0
        dist = (x - u * dx) ** 2 + (y - u * dy) ** 2
        if dist > best:
            best, split = dist, index
    if best <= tolerance ** 2:
        return [a, b]
    return simplify(points[:split + 1], tolerance)[:-1] + simplify(points[split:], tolerance)


def contours(alpha):
    scale = min(1, 230 / max(alpha.size))
    w, h = [max(6, round(n * scale)) for n in alpha.size]
    mask = alpha.resize((w, h), Image.Resampling.LANCZOS).point(lambda v: 255 if v >= 39 else 0)
    data = mask.load()
    edges = defaultdict(list)
    for y in range(h):
        for x in range(w):
            if not data[x, y]:
                continue
            if y == 0 or not data[x, y - 1]:
                edges[x, y].append((x + 1, y))
            if x == w - 1 or not data[x + 1, y]:
                edges[x + 1, y].append((x + 1, y + 1))
            if y == h - 1 or not data[x, y + 1]:
                edges[x + 1, y + 1].append((x, y + 1))
            if x == 0 or not data[x - 1, y]:
                edges[x, y + 1].append((x, y))
    loops = []
    while edges:
        start = next(iter(edges))
        points, cur = [start], start
        while cur in edges:
            nxt = edges[cur].pop()
            if not edges[cur]:
                del edges[cur]
            points.append(nxt)
            cur = nxt
            if cur == start:
                break
        area = sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(points,points[1:])) / 2
        if abs(area) < 6:
            continue
        simple = simplify(points, .72)[:-1]
        if len(simple) >= 3:
            loops.append({'hole': area < 0, 'uv': [[round(x/w,5),round(y/h,5)] for x,y in simple]})
    return loops


def main():
    OUT.mkdir(exist_ok=True)
    catalog = {}
    entries = json.loads((SOURCE / 'index.json').read_text(encoding='utf-8'))['assets']
    for entry in entries:
        kind, ident = entry['type'], entry['id']
        if ident == 'blank-tab':
            continue
        number = int(entry['file'][:2])
        key = (STORIES[number-1]+'-' if number else '') + ident
        im = Image.open(SOURCE / entry['file'])
        item = {k:entry[k] for k in ('label','width','height','anchors','pivot') if k in entry}
        if kind in ('cutout','paper-label','fold-half'):
            im = im.convert('RGBA')
            item['loops'] = contours(im.getchannel('A'))
            if not item['loops']:
                raise ValueError(key)
            if key in RELIEF:
                item['relief'] = []
                for polygon in RELIEF[key]:
                    mask = Image.new('L', im.size)
                    ImageDraw.Draw(mask).polygon([(round(x*im.width),round(y*im.height)) for x,y in polygon],fill=255)
                    loops = contours(ImageChops.multiply(mask,im.getchannel('A')))
                    if loops:
                        item['relief'].append(loops)
        else:
            im = im.convert('RGB')
        im.save(OUT / (key+'.webp'), 'WEBP', quality=92, method=5, exact=True)
        catalog[key] = item
    (OUT / 'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(f'{len(catalog)} browser textures, {sum(len(a.get("loops",[])) for a in catalog.values())} die lines')


if __name__ == '__main__':
    main()

