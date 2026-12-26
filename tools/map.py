"""Convert a local OpenStreetMap extract to the play area's centre lines and frontage.
Run python tools/map.py PATH_TO_MAP_JSON (requires shapely 2). Data is ODbL.
See reference/README.md for the exact bounding box, projection and manual edits.
"""
import json
import sys
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import unary_union
d = json.load(open(sys.argv[1]))['elements']
t = {e['id']: [round((e['lon']-74.805086)*92265, 1), round((34.097011-e['lat'])*110930, 1)]
     for e in d if e['type'] == 'node'}
ways = {e['id']: [t[i] for i in e['nodes']] for e in d if e['type'] == 'way'}
roads = []
for w, r, start, end in [(55667569, 6.9, 2, -1), (55964273, 3.65, 0, None), (55964274, 4.15, 0, 3), (541803928, 3.95, 0, None), (541803927, 3.3, 0, None), (541803926, 3.3, 0, None)]:
    p = ways[w][start:end]
    roads.append(dict(way=w, r=r, p=p))
park = ways[1466795090][:-1]
# Optional courtyard next to the market is an inset, never a through-route
court = [[-15, 19], [-4, 12], [7, 28], [-4, 36]]
# frontages step back at entrance to park, court and market junction
extra = [LineString([(-23, 98), (-12, 120)]).buffer(4), Polygon(park).buffer(4), Polygon(
    court), Point(0, 79.4).buffer(10, quad_segs=3), Point(85, 186.7).buffer(8, quad_segs=3)]
shape = unary_union([LineString(w['p']).buffer(
    w['r'], cap_style=2, join_style=2) for w in roads]+extra)
print(shape.geom_type, [p.bounds for p in getattr(shape, "geoms", [])])
def line(ring): return [[round(x, 2), round(y, 2)]
                        for x, y in ring.coords][:-1]


def rings(poly): return [line(poly.exterior)]+[line(r) for r in poly.interiors]


# Trim unbuildable slivers
blocks = rings(shape.simplify(1.35))
print([(len(a), a[:2]) for a in blocks])
print(park)
json.dump(dict(roads=roads, blocks=blocks, park=park, court=court,
          tomb=t[14041517201]), open('src/map.json', 'w'), separators=(',', ':'))
