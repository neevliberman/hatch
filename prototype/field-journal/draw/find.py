"""Find photo pairs (back and belly of one pinned specimen) for a species: python3 bake/find.py out.json "Latin name" ...
Asks GBIF for preserved specimens with openly licensed photos, sorts each record's photos into views by their names or titles, and keeps the pairs, best source first.
Needs the internet; one request at a time."""
import sys, json, re, time, urllib.request, urllib.parse
G = 'https://api.gbif.org/v1/'
def get(u):
    for n in range(4):
        try: time.sleep(.25); return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'specimen-image-search/1.0'}), timeout=60))
        except Exception as e: err = e; time.sleep(2 ** n)
    raise err
D, V, L, F = [re.compile(p, re.I) for p in (r'dorsal|(?<![a-z])(d|dors|dor|top|up|upper)(?![a-z])', r'ventral|(?<![a-z])(v|vent|ven|bottom|under|lower)(?![a-z])', r'lateral|(?<![a-z])(l|lat|side)(?![a-z])', r'frontal|face|(?<![a-z])(head|hef|front)(?![a-z])')]
OPEN = lambda s: bool(s) and ('publicdomain' in s or 'licenses/by' in s or re.search(r'\bCC[ -]?(0|BY)', s, re.I)) and '-nd' not in s.lower()
def view(m):
    t = ' '.join(str(m.get(k, '')) for k in ('title', 'description')) ; u = re.split(r'[/?]', m.get('identifier', ''))[-1]
    for s in (t, re.sub(r'\.\w+$', '', u).replace('_', ' ')):
        hit = [n for n, r in zip('vdlf', (V, D, L, F)) if r.search(s)]
        if len(hit) == 1: return hit[0]
        if 'v' in hit and 'ventral' in s.lower(): return 'v'
        if 'd' in hit and 'dorsal' in s.lower(): return 'd'
    return '?'
def find(latin):
    t = get(G + 'species/match?class=Insecta&name=' + urllib.parse.quote(latin)); key = t.get('acceptedUsageKey') or t.get('usageKey'); out = []
    if not key: return []
    for off in range(0, 1500, 300):
        r = get(G + f'occurrence/search?taxonKey={key}&basisOfRecord=PRESERVED_SPECIMEN&mediaType=StillImage&limit=300&offset={off}')
        for o in r['results']:
            ms = [m for m in o.get('media', []) if m.get('identifier') and OPEN(m.get('license') or o.get('license'))]; vs = {}
            for m in ms: vs.setdefault(view(m), m)
            who = f"{o.get('institutionCode', '')} {o.get('collectionCode', '')} {o.get('catalogNumber', '')}".strip()
            pair = [vs.get('d'), vs.get('v')]; sure = all(pair)
            if not sure and 2 <= len(ms) <= 3 and '?' in vs: pair = [ms[-2], ms[-1]]      # unnamed photos: the last two are usually the insect, after its labels; auto.py checks which is which
            if all(pair): out.append(dict(gbif=o['key'], dataset=o['datasetKey'], specimen=who, sex=o.get('sex'), life=o.get('lifeStage'), place=o.get('stateProvince'), country=o.get('countryCode'), date=o.get('eventDate'), sure=sure, licence=pair[0].get('license') or o.get('license'), holder=pair[0].get('rightsHolder') or o.get('rightsHolder') or o.get('institutionCode'), title=o.get('datasetName') or o.get('publishingOrgKey'), d=pair[0]['identifier'], v=pair[1]['identifier'], l=(vs.get('l') or {}).get('identifier')))
        if r['endOfRecords']: break
    return out
if __name__ == '__main__':
    res = {}
    for n in sys.argv[2:]:
        res[n] = find(n); c = {}
        for r in res[n]: c[r['specimen'].split()[0] if r['specimen'] else '?'] = c.get(r['specimen'].split()[0] if r['specimen'] else '?', 0) + 1
        print(n, len(res[n]), c, flush=True); json.dump(res, open(sys.argv[1], 'w'), indent=0)
