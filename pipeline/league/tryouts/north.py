#!/usr/bin/env python3
"""Tryout: does a local heat clock beat the local calendar in Wisconsin and Minnesota? Rules: NORTH_PLAN.md.

The clock (clock.py) is a kitchen timer each strip sets for itself: how much warmth had built up, in past years, by the
day an insect showed up there. This year's forecast is the day this year's warmth reaches the same pile. The calendar
is the average of those same past dates. Both learn from the same past seasons of the same strip, so it is a fair fight.

    python3 pipeline/league/tryouts/north.py practice     # the three southern strips
    python3 pipeline/league/tryouts/north.py test         # 43-49 N, once
    python3 pipeline/league/tryouts/north.py luna         # luna in the north, reported only

Needs notebooks/data/daymet (the live job's) and pages/fetch.py's insects.parquet and taxa.parquet.
"""
import json
import sys
from pathlib import Path

import duckdb
import h3
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path[:0] = [str(ROOT / "notebooks"), str(ROOT / "pipeline")]
from hatch_p1.daymet import temperature_cube  # noqa: E402
from hatch_p1.degree_days import double_sine  # noqa: E402
from hatch_p1.prep import BAND_LABELS, BANDS  # noqa: E402

DATA = ROOT / "notebooks" / "data"
YEARS = range(2015, 2026)
FIRST, LAST = 60, 240                 # days of the year: 1 March to 28 August, as every live species
MIN_RECORDS, MIN_YEARS = 20, 4        # records for a season to count; seasons a strip needs
SOUTH, NORTH = ("37-39", "39-41", "41-43"), ("43-45", "45-49")
LEPIDOPTERA, SEEN = 47157, ("Popillia japonica", "Photinus pyralis")   # caterpillars blur the dates; already fitted
WEIGHTS = (0, 0.25, 0.5, 0.75, 1)     # the clock's share in a clock-calendar mix
QS = ("onset", "peak")
MIDDLE = {"37-39": 38, "39-41": 40, "41-43": 42, "43-45": 44, "45-49": 46}
SLIDE = 2                             # days later per degree north, and
LESS = 0.045                          # share less warmth needed per degree north (both from the southern strips)


OTHERS = f"t.name NOT IN {SEEN} AND NOT list_contains(string_split(t.ancestry, '/'), '{LEPIDOPTERA}')"


def records(cells, which=OTHERS):
    """One row per observer, species, cell and day."""
    d = duckdb.sql(f"""
        SELECT DISTINCT i.page::BIGINT AS page, i.species, i.observer, year(i.day) AS year, dayofyear(i.day) AS day
        FROM '{DATA}/pages/us/insects.parquet' i JOIN '{DATA}/pages/taxa.parquet' t ON t.id = i.species
        WHERE i.confirmed AND year(i.day) BETWEEN {YEARS[0]} AND {YEARS[-1]} AND {which}
          AND dayofyear(i.day) BETWEEN {FIRST} AND {LAST}""").df()
    at = {h3.str_to_int(c): k for k, c in enumerate(cells)}
    up = {p: at.get(h3.str_to_int(h3.cell_to_parent(h3.int_to_str(int(p)), 4)), -1) for p in d.page.unique()}
    d["cell"] = d.page.map(up)
    d = d[d.cell >= 0].drop_duplicates(["observer", "species", "cell", "year", "day"])
    lat = np.array([h3.cell_to_latlng(c)[0] for c in cells])
    d["strip"] = np.array(BAND_LABELS)[np.clip(np.digitize(lat, BANDS[1:-1]), 0, len(BAND_LABELS) - 1)][d.cell]
    return d


def luna(cells, replay):
    """Luna's first brood: each strip's own cut-off day, as the live model has them."""
    d = records(cells, "t.name = 'Actias luna'")
    last = {b["label"]: b["cutoff"] or LAST for b in replay["bands"]}
    return d[d.day <= d.strip.map(last)]


def one_season(d):
    """Species with a short season, judged on the southern strips only: half their dates within 40 days, middle date
    between 10 April and 8 August."""
    s = d[d.strip.isin(SOUTH)].groupby(["species", "strip", "year"]).day.agg(
        n="size", q1=lambda x: x.quantile(.25), q2="median", q3=lambda x: x.quantile(.75))
    s = s[s.n >= MIN_RECORDS]
    s = s.assign(width=s.q3 - s.q1).groupby("species").agg(width=("width", "median"), mid=("q2", "median"), seasons=("n", "size"))
    return s.index[(s.width <= 40) & s.mid.between(100, 220) & (s.seasons >= MIN_YEARS)]


def warmth(cells):
    """[cell, year, day from 1 March] degree-days banked so far."""
    _, years, low, high = temperature_cube(cells, YEARS[0], YEARS[-1], DATA / "daymet")
    assert list(years) == list(YEARS)
    return np.cumsum(double_sine(low.astype(float), high.astype(float), 10.0, 30.0)[:, :, FIRST - 1:], axis=2)


def day_at(curve, pile):
    return float(FIRST + np.interp(pile, curve, np.arange(len(curve))))


def pile_at(curve, day):
    return float(np.interp(day - FIRST, np.arange(len(curve)), curve))


def seasons(d):
    s = d.groupby(["species", "strip", "year"]).day.agg(n="size", onset=lambda x: x.quantile(.10), peak="median").reset_index()
    return s[s.n >= MIN_RECORDS]


def forecasts(d, bank, strips):
    """Leave one year out: every season of every species and strip forecast from that strip's other seasons."""
    out = []
    d = d[d.strip.isin(strips)]
    s = seasons(d)
    by = {k: g for k, g in d.groupby(["species", "strip"])}
    for (sp, strip), g in s.groupby(["species", "strip"]):
        if len(g) < MIN_YEARS:
            continue
        r = by[sp, strip]
        for this in g.itertuples():
            past = g[g.year != this.year]
            share = r[r.year != this.year].cell.value_counts(normalize=True)
            curve = np.tensordot(share.to_numpy(), bank[share.index], 1)          # [year, day]
            row = {"species": sp, "strip": strip, "year": this.year, "n": this.n, "past": len(past)}
            for q in QS:
                pile = np.mean([pile_at(curve[p.year - YEARS[0]], getattr(p, q)) for p in past.itertuples()])
                row |= {q: getattr(this, q), f"clock_{q}": day_at(curve[this.year - YEARS[0]], pile), f"cal_{q}": past[q].mean()}
            out.append(row)
    return pd.DataFrame(out)


def unseen(d, bank, strips, source):
    """The same, for strips never learned from: the pile of warmth comes from the `source` strips, and the calendar
    is theirs, each moved north by a fixed amount a degree. Of the place itself, only where its records fall is used."""
    out, s = [], seasons(d)
    by = {k: g for k, g in d.groupby(["species", "strip"])}
    piles = {}
    for (sp, strip), g in s[s.strip.isin(source)].groupby(["species", "strip"]):
        share = by[sp, strip].cell.value_counts(normalize=True)
        curve = np.tensordot(share.to_numpy(), bank[share.index], 1)
        for p in g.itertuples():
            piles.setdefault(sp, []).append({"year": p.year, "lat": MIDDLE[strip]} | {q: getattr(p, q) for q in QS}
                                            | {f"pile_{q}": pile_at(curve[p.year - YEARS[0]], getattr(p, q)) for q in QS})
    for (sp, strip), g in s[s.strip.isin(strips)].groupby(["species", "strip"]):
        known = pd.DataFrame(piles.get(sp, []))
        for this in g.itertuples():
            past = known[known.year != this.year] if len(known) else known
            if len(past) < MIN_YEARS:
                continue
            r = by[sp, strip]
            share = r[r.year != this.year].cell.value_counts(normalize=True)
            if not len(share):
                continue
            curve = np.tensordot(share.to_numpy(), bank[share.index, this.year - YEARS[0]], 1)
            row = {"species": sp, "strip": strip, "year": this.year, "n": this.n, "past": len(past)}
            for q in QS:
                row |= {q: getattr(this, q), f"clock_{q}": day_at(curve, (past[f"pile_{q}"] * np.exp(-LESS * (MIDDLE[strip] - past.lat))).mean()),
                        f"cal_{q}": (past[q] + SLIDE * (MIDDLE[strip] - past.lat)).mean()}
            out.append(row)
    return pd.DataFrame(out)


def miss(f, w):
    """Days off, onset and peak averaged, for a mix with `w` of the clock."""
    return sum((w * f[f"clock_{q}"] + (1 - w) * f[f"cal_{q}"] - f[q]).abs() for q in QS) / 2


def by_species(f, col):
    return f.groupby("species")[col].mean()


def interval(f, a, b, draws=2000, seed=0):
    """95% interval of the mean over species of miss a - miss b, resampling years and species together."""
    rng = np.random.default_rng(seed)
    t = f.assign(d=f[a] - f[b])
    total = t.pivot_table(index="species", columns="year", values="d", aggfunc="sum", fill_value=0).to_numpy()
    count = t.pivot_table(index="species", columns="year", values="d", aggfunc="size", fill_value=0).to_numpy()
    out = []
    for _ in range(draws):
        y, s = rng.integers(0, total.shape[1], total.shape[1]), rng.integers(0, len(total), len(total))
        n = count[s][:, y].sum(1)
        out.append((total[s][:, y].sum(1)[n > 0] / n[n > 0]).mean())
    return np.percentile(out, [2.5, 97.5]).round(2).tolist()


def main(which):
    replay = json.loads((ROOT / "src" / "data" / "luna-replay.json").read_text())
    cells = replay["cells"]
    if which == "luna":
        d = luna(cells, replay)
    else:
        d = records(cells)
        d = d[d.species.isin(one_season(d))]
    strips = SOUTH if which == "practice" else NORTH
    if which == "count":
        s = seasons(d)
        s = s[s.strip.isin(NORTH)].groupby(["species", "strip"]).size()
        print(f"{d.species.nunique()} species pass; north: {(s >= MIN_YEARS).sum()} species-strips, {s[s >= MIN_YEARS].sum()} seasons, "
              f"{s[s >= MIN_YEARS].reset_index().species.nunique()} species")
        return
    bank = warmth(cells)
    print("LEARNED THERE")
    report(forecasts(d, bank, strips), f"north_{which}")
    print("NEVER LEARNED THERE")
    report(unseen(d, bank, *((("41-43",), ("37-39", "39-41")) if which == "practice" else (NORTH, SOUTH))), f"north_{which}_unseen")


def report(f, name):
    for w in WEIGHTS:
        f[f"mix{w}"] = miss(f, w)
    out = {"species": f.species.nunique(), "seasons": len(f)}
    out["days_off"] = {f"clock {w:.0%}": round(by_species(f, f"mix{w}").mean(), 2) for w in WEIGHTS}
    out["gain_95"] = {f"clock {w:.0%}": interval(f, f"mix{w}", "mix0") for w in WEIGHTS[1:]}
    out["by_strip"] = {s: {f"clock {w:.0%}": round(by_species(g, f"mix{w}").mean(), 2) for w in WEIGHTS} for s, g in f.groupby("strip")}
    out["lean"] = {k: round(sum((f[f"{k}_{q}"] - f[q]).mean() for q in QS) / 2, 1) for k in ("clock", "cal")}
    f.to_csv(HERE / "results" / f"{name}.csv", index=False, float_format="%.2f")
    print(json.dumps(out))


if __name__ == "__main__":
    main(sys.argv[1])
