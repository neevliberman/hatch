# Where an insect sits on each plant: its highest solid part, or a third of the way down a grass; and where its foot is. 0-1, from the top left.
# python3 scripts/plants/crowns.py public/journal > src/journal/art/crowns.json
import glob, json, os, sys
import numpy as np
from PIL import Image
TRUNKS = ('snag', 'birch', 'hackberry', 'pine', 'boxelder', 'locust')
SEATS = json.load(open(os.path.join(os.path.dirname(__file__), 'seats.json')))  # of the flowers from grow.mjs
out = {}
for p in sorted(glob.glob(sys.argv[1] + '/plants/*.webp')):
    m = Image.open(p).convert('RGBA'); w = 84; h = round(w * m.height / m.width)
    on = np.asarray(m.resize((w, h), Image.BOX))[..., 3] > 130; n = on.sum(1); name = os.path.basename(p)[:-5]
    top = next(y for y in range(h) if n[y] >= 4); foot = max(y for y in range(h) if n[y]) + 1
    if name[:-1] in ('grass', 'bigbluestem', 'copper', 'bluestem', 'straw', 'shoots', 'tuft', 'drytuft', 'twigs'): top = round(top + 0.24 * (foot - top))
    best = mid = 0; first = None
    for y in range(top, min(h, top + 5)):  # the widest piece in each of the first rows
        runs = np.flatnonzero(np.diff(np.concatenate([[0], on[y].astype(int), [0]]))).reshape(-1, 2)
        runs = [r for r in runs.tolist() if first is None or abs((r[0] + r[1]) / 2 - first) < w * 0.14]  # and the same piece all the way
        if runs: a, b = max(runs, key=lambda r: r[1] - r[0]); first = (a + b) / 2 if first is None else first; best += b - a; mid += (b - a) * (a + b) / 2
    if name in SEATS:  # the top of that flower
        c = round(SEATS[name] * w); near = on[:, max(0, c - 6):c + 7].sum(1); top = next(y for y in range(h) if near[y] >= 2); best = 1; mid = c
    if name[:-1] == 'cherry': top += 3  # on the leaf, not over it
    # on a trunk its name stands over the broken top; bare ground is sat in the middle of
    if name[:-1] in TRUNKS: top = round(top + 0.18 * h)
    if name[:-1] == 'log': top += 3
    if name[:-1] == 'earth': top = round((top + foot) / 2) - 1
    x = mid / best if best else w / 2; x = w / 2 if name[:-1] in (*TRUNKS, 'log', 'earth') else x; side = on[top + (foot - top) // 5: top + (foot - top) * 3 // 5]  # and how far it spreads under that, to one side
    out[name] = [round(x / w, 3), round((top + 2) / h, 3), round(foot / h, 3), round(max(abs(np.nonzero(side)[1] - x)) / w, 2)]
print(json.dumps(out, separators=(',', ':')))
