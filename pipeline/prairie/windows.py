"""When each life stage is seen near Chicago: python3 pipeline/prairie/windows.py <folder>
The folder holds one json a species, a list of [stage, date, ...] from dated iNaturalist photos. Prints, for each stage, how many
photos there are and the days by which 2, 5, 25, 50, 75, 95 and 98 of 100 were taken; src/prairie/cast.ts holds what was read off."""
import datetime as D
import glob
import json
import os
import sys

for path in sorted(glob.glob(os.path.join(sys.argv[1], '*.json'))):
    with open(path) as f:
        rows = json.load(f)
    out = []
    for stage in ('egg', 'larva', 'pupa', 'nymph', 'adult'):
        days = sorted(D.date.fromisoformat(r[1]).timetuple().tm_yday for r in rows if r[0] == stage and r[1])
        if days:
            at = [days[min(len(days) - 1, int(p * len(days)))] for p in (0.02, 0.05, 0.25, 0.5, 0.75, 0.95, 0.98)]
            out.append(f'{stage} n={len(days)} ' + ' '.join((D.date(2025, 1, 1) + D.timedelta(d - 1)).strftime('%d%b') for d in at))
    print(os.path.basename(path)[:-5], '|', ' | '.join(out))
