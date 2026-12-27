"""When young insects are found, from iNaturalist photos whose life stage is tagged: python3 pipeline/stages/dates.py <folder>
Pulls the tagged records into <folder>/young.jsonl if they are not there (about 8 minutes: iNaturalist allows roughly one question a second),
then prints the 2nd, 50th and 98th of 100 days for each kind and stage. Research grade only; one photo per observer per day."""
import collections
import datetime as D
import json
import os
import sys
import time

import numpy as np
import requests

KINDS = {48662: 'monarch', 58523: 'swallowtail', 58586: 'viceroy', 58606: 'woodnymph', 133631: 'peck', 58555: 'tailedblue', 52925: 'crescent',
         1456562: 'fritillary', 81677: 'tussock', 143043: 'cycnia', 59675: 'isabella', 226922: 'borer', 212582: 'leafhopper', 120215: 'brownbelted',
         118970: 'impatiens', 85362: 'digger', 51954: 'cicadakiller', 84640: 'paperwasp', 63518: 'grasshopper', 129350: 'firefly'}
STAGES = {4: 'pupa', 5: 'young', 6: 'young', 7: 'egg', 8: 'young'}
BOX = dict(swlat=40.3, nelat=43.6, swlng=-97.0, nelng=-80.5)  # Chicago's latitudes, Nebraska to Ohio
CHICAGO = (-91.2, -86.0)  # the prairie tool's own box
FIELDS = '(id:!t,observed_on:!t,location:!t,quality_grade:!t,taxon:(id:!t,ancestor_ids:!t),user:(id:!t),annotations:(controlled_attribute_id:!t,controlled_value_id:!t,vote_score:!t))'


def pull(path):
    above, n = 0, 0
    with open(path + '.part', 'w') as f:
        while True:
            for wait in (0, 10, 20, 40, 80, 160):
                time.sleep(1.15 + wait)
                try:
                    r = requests.get('https://api.inaturalist.org/v2/observations', timeout=60, params=dict(
                        BOX, taxon_id=','.join(map(str, KINDS)), term_id=1, term_value_id='4,5,6,7,8', quality_grade='research,needs_id', photos='true',
                        per_page=200, order_by='id', order='asc', id_above=above, fields=FIELDS))
                except requests.RequestException:
                    continue
                if r.ok:
                    break
            else:
                raise SystemExit('iNaturalist is not answering')
            rows = r.json()['results']
            f.writelines(json.dumps(o) + '\n' for o in rows)
            n += len(rows)
            if len(rows) < 200:
                break
            above = rows[-1]['id']
    os.replace(path + '.part', path)
    print(n, 'records')


def load(path):
    """One row per observer, day, kind and stage: kind, stage, day of the year, observer, near Chicago or not."""
    seen = {}
    with open(path) as f:
        for line in f:
            o = json.loads(line)
            if o['quality_grade'] != 'research' or not o.get('observed_on') or not o.get('location'):
                continue
            kind = next((KINDS[t] for t in [*(o['taxon'].get('ancestor_ids') or []), o['taxon']['id']] if t in KINDS), None)
            stage = next((STAGES[a['controlled_value_id']] for a in o['annotations'] if a['controlled_attribute_id'] == 1
                          and a['controlled_value_id'] in STAGES and (a.get('vote_score') or 0) >= 0), None)
            if not kind or not stage:
                continue
            _, m, d = map(int, o['observed_on'][:10].split('-'))
            day = D.date(2025, m, min(d, 28) if m == 2 else d).timetuple().tm_yday
            east = float(o['location'].split(',')[1])
            seen.setdefault((kind, stage, o['user']['id'], o['observed_on']), (kind, stage, day, o['user']['id'], CHICAGO[0] <= east <= CHICAGO[1]))
    return list(seen.values())


def window(rows, draws=1000):
    """First, middle and last day, and how far each could be out (the larger side of 90 of 100 redraws of the observers)."""
    by = collections.defaultdict(list)
    for r in rows:
        by[r[3]].append(r[2])
    people = [np.array(v) for v in by.values()]
    ends = lambda v: np.quantile(v, [.02, .5, .98], method='lower')
    at, rng = ends(np.concatenate(people)), np.random.default_rng(0)
    again = np.array([ends(np.concatenate([people[i] for i in rng.integers(0, len(people), len(people))])) for _ in range(draws)])
    low, high = np.quantile(again, [.05, .95], axis=0)
    say = [(D.date(2025, 1, 1) + D.timedelta(int(d) - 1)).strftime('%m-%d') for d in at]
    return f"n={len(rows)} observers={len(people)} {' '.join(say)} give or take {np.maximum(at - low, high - at).astype(int).tolist()} days"


if __name__ == '__main__':
    path = os.path.join(sys.argv[1], 'young.jsonl')
    if not os.path.exists(path):
        pull(path)
    ROWS = load(path)
    for near in (True, False):
        print('\nnear Chicago' if near else '\nsame latitudes, Nebraska to Ohio')
        here = [r for r in ROWS if r[4] or not near]
        for kind in KINDS.values():
            for stage in ('egg', 'young', 'pupa'):
                rows = [r for r in here if r[:2] == (kind, stage)]
                if (kind, stage) == ('isabella', 'young'):  # seen nearly all year, so first and last days would only show where the year was cut
                    weeks = collections.Counter((r[2] - 1) // 7 for r in rows)
                    print(kind, stage, 'by week, from', ', '.join(f"{(D.date(2025, 1, 1) + D.timedelta(7 * w)).strftime('%m-%d')} {weeks[w]}" for w in range(52)))
                    print(kind, stage, '26 April to 31 May:', sum(116 <= r[2] <= 151 for r in rows))
                    continue
                if len(rows) >= 30:
                    print(kind, stage, window(rows))
