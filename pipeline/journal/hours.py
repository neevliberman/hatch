"""When in the day each drawn insect is photographed -> src/journal/art/hours.json.

    python pipeline/journal/hours.py ask  photos.json     # iNaturalist, up to 400 dated research-grade photos a species, about 40 minutes
    python pipeline/journal/hours.py pack photos.json

People are out at noon more than at dawn, so a species' share of photos in each hour is divided by that of all insects together. Hours are "even"
ones: the sun rises at 6 and sets at 18 whatever the date. Each species ends as 24 digits, 0 to 9 of its own best hour.

What it cannot tell: whether the insect flew or sat. Moths found asleep on a wall by day are held back until dusk in meadow/scene.ts.
"""
import datetime
import json
import math
import os
import re
import sys
import time
import urllib.parse
import urllib.request

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
OUT = os.path.join(ROOT, "src", "journal", "art", "hours.json")
STATES = "35,32,38,29,20,24,31,28"
INSECTS = 47158


def cast() -> dict[int, int]:
    """Atlas row -> iNaturalist number, for every drawn species."""
    source = open(os.path.join(ROOT, "src", "journal", "art", "species.ts"), encoding="utf-8").read()
    rows = {int(i) for i in re.findall(r"\bi: (\d+)", source)}
    return {s["i"]: s["taxon"] for s in json.load(open(os.path.join(ROOT, "public", "atlas", "species.json"))) if s["i"] in rows}


def photos(taxon: int, pages: int) -> list:
    out = []
    for page in range(1, pages + 1):
        q = urllib.parse.urlencode(dict(
            taxon_id=taxon, place_id=STATES, quality_grade="research", per_page=200, page=page,
            order_by="random" if taxon == INSECTS else "created_at", fields="(time_observed_at:!t,location:!t)"))
        ask = urllib.request.Request(f"https://api.inaturalist.org/v2/observations?{q}", headers={"User-Agent": "sketch/1.0"})
        got = json.loads(urllib.request.urlopen(ask, timeout=60).read())["results"]
        out += [[o["time_observed_at"], o["location"]] for o in got if o.get("time_observed_at") and o.get("location")]
        time.sleep(1.1)
        if len(got) < 200:
            break
    return out


def even_hour(at: str, location: str) -> float | None:
    """The hour of a photo on a day whose sun rises at 6 and sets at 18; none for one stamped midnight, which means "no time given"."""
    when = datetime.datetime.fromisoformat(at.replace("Z", "+00:00"))
    if (when.hour, when.minute, when.second) == (0, 0, 0):
        return None
    lat, lng = map(float, location.split(","))
    utc = when.astimezone(datetime.timezone.utc)
    n = utc.timetuple().tm_yday
    b = 2 * math.pi * (n - 81) / 364
    sundial = utc.hour + utc.minute / 60 + lng / 15 + (9.87 * math.sin(2 * b) - 7.53 * math.cos(b) - 1.5 * math.sin(b)) / 60
    tilt = math.radians(-23.44) * math.cos(2 * math.pi * (n + 10) / 365)
    half = math.degrees(math.acos(max(-1, min(1, -math.tan(math.radians(lat)) * math.tan(tilt))))) / 15
    off = (sundial - 12 + 12) % 24 - 12
    even = off / half * 6 if abs(off) <= half else math.copysign(6 + (abs(off) - half) / (12 - half) * 6, off)
    return (12 + even) % 24


def shares(rows: list) -> tuple[np.ndarray, float]:
    hours = [h for h in (even_hour(r[0], r[1]) for r in rows) if h is not None]
    count = np.histogram(hours, 24, (0, 24))[0].astype(float)
    bell = np.exp(-0.5 * (np.minimum(np.arange(24), 24 - np.arange(24)) / 0.6) ** 2)
    smooth = np.real(np.fft.ifft(np.fft.fft(count) * np.fft.fft(bell / bell.sum())))
    return smooth / max(1, len(hours)), len(hours)


def main() -> None:
    what, path = sys.argv[1:3]
    have = json.load(open(path)) if os.path.exists(path) else {}
    if what == "ask":
        for key, taxon in {"all": INSECTS, **cast()}.items():
            if str(key) not in have:
                have[str(key)] = photos(taxon, 10 if key == "all" else 2)
                json.dump(have, open(path, "w"))
        return
    everyone, _ = shares(have.pop("all"))
    out = {}
    for key, rows in have.items():
        share, n = shares(rows)
        if n < 60:
            continue  # too few to say: simply day, or night
        lift = share / (everyone + 0.004)
        out[key] = "".join(str(round(9 * min(1.0, x))) for x in lift / lift[share > 0.03].max())
    json.dump(out, open(OUT, "w"), separators=(",", ":"))
    print(len(out), "species")


if __name__ == "__main__":
    main()
