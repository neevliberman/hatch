"""Loaded by every Python process of a dress rehearsal (dress.py puts this folder on PYTHONPATH): the clock says
HATCH_NOW, and the internet is last season dressed up as this one.

- Weather (RCC-ACIS): the real season's PRISM with its year changed, cut off two days before "today", as ACIS posts it.
- 7-day forecast (Open-Meteo): what really happened on those days. This checks the plumbing, not the skill.
- iNaturalist: the real season's records, only those uploaded by "today".
- HATCH_DOWN=acis,meteo,inat makes a service answer 503; `stall` freezes the observed weather 7 days back.
Anything else goes to the real internet (Daymet) or fails.
"""
import os

if os.environ.get("HATCH_NOW"):
    import datetime as real
    import hashlib
    import io
    import json
    import math
    import threading
    import time
    import urllib.error
    import urllib.parse
    import urllib.request
    from pathlib import Path

    NOW = real.datetime.fromisoformat(os.environ["HATCH_NOW"])
    TODAY = NOW.date()
    PLAY, REAL = str(TODAY.year), os.environ["HATCH_REAL_YEAR"]
    DOWN = os.environ.get("HATCH_DOWN", "").split(",")
    CACHE = Path(os.environ["HATCH_CACHE"])
    CACHE.mkdir(parents=True, exist_ok=True)
    open_real, sleep, lock = urllib.request.urlopen, time.sleep, threading.Lock()

    def day(s):
        return real.date(*map(int, s[:10].split("-")))

    def cached(name, fetch):
        path = CACHE / f"{name}.json"
        if not path.exists():
            data = fetch()
            part = path.with_suffix(f".{threading.get_ident()}")
            part.write_text(json.dumps(data))
            part.replace(path)
        return json.loads(path.read_text())

    def ask(url, body=None, tries=6):
        head = {"User-Agent": "hatch-live-rehearsal", "Content-Type": "application/json"}
        for k in range(tries):
            try:
                with open_real(urllib.request.Request(url, data=body, headers=head), timeout=120) as r:
                    return json.load(r)
            except (OSError, ValueError):
                if k == tries - 1:
                    raise
                sleep(2 ** k)

    def prism(loc):
        """The real season at one point: {"MM-DD": [high, low]}, as ACIS files it."""
        body = {"loc": loc, "sdate": f"{REAL}-01-01", "edate": f"{REAL}-10-20", "grid": "21",
                "elems": [{"name": n, "units": "degreeC", "prec": 2} for n in ("maxt", "mint")]}
        rows = cached("acis_" + loc, lambda: ask("https://data.rcc-acis.org/GridData", json.dumps(body).encode())["data"])
        return {r[0][5:]: r[1:] for r in rows}

    def acis(body):
        got, a, b = prism(body["loc"]), day(body["sdate"]), day(body["edate"])
        names = [("maxt", "mint").index(e["name"]) for e in body["elems"]]
        out = []
        for i in range((b - a).days + 1):
            d = a + real.timedelta(i)
            v = got.get(d.isoformat()[5:]) if d.year == TODAY.year and d <= TODAY - real.timedelta(7 if "stall" in DOWN else 2) else None
            out.append([d.isoformat(), *((v or [-999, -999])[n] for n in names)])
        return {"data": out}

    def meteo(q):
        lats, lngs = q["latitude"].split(","), q["longitude"].split(",")
        a = day(q["start_date"]) if "start_date" in q else TODAY
        b = day(q["end_date"]) if "end_date" in q else a + real.timedelta(int(q["forecast_days"]) - 1)
        out = []
        for lat, lng in zip(lats, lngs):
            got, rows = prism(f"{float(lng):.4f},{float(lat):.4f}"), []
            for i in range((b - a).days + 1):
                d = a + real.timedelta(i)
                low = got.get(d.isoformat()[5:], [0, 0])[1]
                rows.append((d.isoformat(), got.get((d + real.timedelta(1)).isoformat()[5:], [low + 10])[0], low))
            loc = {"latitude": float(lat), "longitude": float(lng)}
            if "daily" in q:
                loc["daily"] = {"time": [r[0] for r in rows], "temperature_2m_max": [r[1] for r in rows],
                                "temperature_2m_min": [r[2] for r in rows]}
            if "hourly" in q:       # a smooth day between the low and the high; everything else mild and dry
                fill = {"relative_humidity_2m": 75, "wind_speed_10m": 2, "wind_gusts_10m": 4, "cloud_cover": 40,
                        "precipitation": 0, "shortwave_radiation": 0}
                hours = [(r, h) for r in rows for h in range(24)]
                loc["hourly"] = {"time": [f"{r[0]}T{h:02d}:00" for r, h in hours]}
                for v in q["hourly"].split(","):
                    warm = [(r[1] + r[2]) / 2 + (r[1] - r[2]) / 2 * math.cos((h - 15) / 12 * math.pi) for r, h in hours]
                    loc["hourly"][v] = warm if v == "temperature_2m" else (
                        [r[2] for r, _ in hours] if v == "dew_point_2m" else [fill[v]] * len(hours))
            out.append(loc)
        return out if len(out) > 1 else out[0]

    def inat(path, q):
        """One page of the real season's records. The whole season is fetched once per question."""
        ends, page = q.pop("d2", f"{PLAY}-12-31"), int(q.pop("page", 1))
        after, size = int(q.pop("id_above", 0)), int(q.get("per_page", 30))
        base = {k: v.replace(PLAY, REAL) for k, v in q.items()} | {"d2": f"{REAL}-10-31", "per_page": "200",
                                                                 "order_by": "id", "order": "asc"}
        if "fields" in base or path != "/v1/observations":
            raise urllib.error.URLError(f"dress rehearsal: no stand-in for iNaturalist {path} {q}")

        def everything():
            out, last = [], 0
            while True:
                got = ask("https://api.inaturalist.org/v1/observations?" + urllib.parse.urlencode(base | {"id_above": last}))
                if not got["results"]:
                    return out
                keep = ("id", "observed_on", "created_at", "geojson", "positional_accuracy", "obscured", "geoprivacy",
                        "quality_grade", "captive", "user", "annotations", "community_taxon_id", "taxon", "license_code",
                        "time_observed_at", "place_ids")
                out += [{k: o.get(k) for k in keep} | {"user": {"id": (o.get("user") or {}).get("id")},
                                                       "taxon": {"id": (o.get("taxon") or {}).get("id")}} for o in got["results"]]
                last = got["results"][-1]["id"]
                sleep(1)
        with lock:
            rows = cached("inat_" + hashlib.sha1(json.dumps(base, sort_keys=True).encode()).hexdigest()[:12], everything)
        rows = json.loads(json.dumps(rows).replace(f'"{REAL}-', f'"{PLAY}-'))
        rows = [o for o in rows if (o["observed_on"] or "9") <= ends and o["created_at"][:10] <= TODAY.isoformat()]
        total, rows = len(rows), [o for o in rows if o["id"] > after]
        return {"total_results": total, "page": page, "per_page": size, "results": rows[(page - 1) * size:page * size]}

    class Answer(io.BytesIO):
        status, headers = 200, {}

    def urlopen(req, *args, **kw):
        url = req if isinstance(req, str) else req.full_url
        u = urllib.parse.urlsplit(url)
        q = dict(urllib.parse.parse_qsl(u.query))
        for name, host in (("acis", "rcc-acis"), ("meteo", "open-meteo"), ("inat", "inaturalist")):
            if name in DOWN and host in u.netloc:
                raise urllib.error.HTTPError(url, 503, "down for the rehearsal", {}, None)
        if "rcc-acis" in u.netloc:
            got = acis(json.loads(req.data))
        elif "open-meteo" in u.netloc:
            got = meteo(q)
        elif "inaturalist" in u.netloc:
            got = inat(u.path, q)
        elif "daymet" in u.netloc or "ornl" in u.netloc:
            return open_real(req, *args, **kw)
        else:
            raise urllib.error.URLError(f"dress rehearsal: no stand-in for {u.netloc}")
        return Answer(json.dumps(got).encode())

    urllib.request.urlopen = urlopen
    time.sleep = lambda s: sleep(min(s, 0.01))

    import pandas  # noqa: F401 -- its compiled parts must meet the real datetime first

    # The clock. Ordinary dates come back, so nothing downstream can tell; only "now" and "today" are moved.
    SHIFT = NOW.replace(tzinfo=real.timezone.utc) - real.datetime.now(real.timezone.utc)

    class Same(type):
        def __instancecheck__(cls, x):
            return isinstance(x, cls.__mro__[1])

        def __subclasscheck__(cls, x):
            return issubclass(x, cls.__mro__[1])

    real_datetime, real_date = real.datetime, real.date

    class datetime(real_datetime, metaclass=Same):
        @classmethod
        def now(cls, tz=None):
            t = real_datetime.now(real.timezone.utc) + SHIFT
            return t.astimezone(tz) if tz else t.replace(tzinfo=None)

    class date(real_date, metaclass=Same):
        @classmethod
        def today(cls):
            return (real_datetime.now(real.timezone.utc) + SHIFT).date()

    real.datetime, real.date = datetime, date
