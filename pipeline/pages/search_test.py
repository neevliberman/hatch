"""The test in PREREG_SEARCH.md.
  python3 pipeline/pages/search_test.py practice      # species that aren't at risk
  python3 pipeline/pages/search_test.py at_risk       # once
"""
import json
import sys
from pathlib import Path

import duckdb
import h3
import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.pages import search as S  # noqa: E402
from pipeline.pages.config import DATA, SHARED  # noqa: E402

CUT, TOP, VISITS = 2026, 25, 0.5
HERE = SHARED / "search"


def lists():
    """{area: insect species recorded there}, by confirmed iNaturalist records."""
    p = duckdb.sql(f"""SELECT DISTINCT page::BIGINT AS page, species FROM '{DATA}/insects.parquet'
                       WHERE confirmed AND species IS NOT NULL""").df()
    up = {q: h3.str_to_int(h3.cell_to_parent(h3.int_to_str(int(q)), S.AREA_RES)) for q in p.page.unique()}
    return p.assign(area=p.page.map(up).astype("int64")).drop_duplicates(["area", "species"]).groupby("area").size()


def surveyed_auc(score, known, hit):
    """[species] among areas where another source has recorded any of these insects: how often one with the species
    outranks one without."""
    out, there = np.full(score.shape[1], np.nan), hit.any(1)
    for j in range(len(out)):
        m = there & ~known[:, j]
        y = hit[m, j]
        if y.any() and not y.all():
            r = pd.Series(score[m, j]).rank().to_numpy()
            out[j] = (r[y].sum() - y.sum() * (y.sum() + 1) / 2) / (y.sum() * (~y).sum())
    return out


def main(which):
    areas = S.Areas(CUT)
    listed = pd.read_csv(HERE / f"{which}.csv").set_index("id").sort_index()
    species = listed.index.to_numpy()
    inat = S.inside(pd.read_parquet(HERE / "inat.parquet"), S.BLUR_M)
    inat = inat[inat.species.isin(species) & inat.quality_grade.isin(["research", "needs_id"])]
    known = areas.matrix(inat, species)
    other = pd.read_parquet(HERE / f"surveys_{which}.parquet").rename(columns={"unc": "blur"})
    hit = areas.matrix(S.inside(other[other.dataset != S.INAT_GBIF], S.SURVEY_BLUR_M), species) & ~known

    chance = np.load(areas.dir / "chance.npy", mmap_mode="r")[:, np.searchsorted(areas.species, species)]
    near = S.neighbours(areas, inat[inat.quality_grade == "research"], species, lists())
    visits = np.repeat(areas.visits()[:, None], len(species), 1)
    scores = {"hatch": S.likely(areas, chance), "neighbours": near, "neighbours_and_visits": near + VISITS * visits,
              "visits": visits}
    use = hit.any(0)
    out = {"areas": len(areas), "species": int(use.sum()), "new_areas": int(hit.sum())}
    rng = np.random.default_rng(0)
    draw = rng.integers(0, use.sum(), (4000, use.sum()))
    groups = {"all": np.ones(use.sum(), bool)}
    if which == "at_risk":
        groups["G1-G2"] = listed.g[use].isin(["G1", "G2", "GH"]).to_numpy()
    measures = {f"top{k}": (lambda s, k=k: S.top_hits(s, known, hit, k)) for k in (TOP, 10)} | {
        "surveyed_auc": lambda s: surveyed_auc(s, known, hit)}
    for name, f in measures.items():
        got = {k: f(s)[use] for k, s in scores.items()}
        out[name] = {g: {k: round(float(np.nanmean(v[m])), 4) for k, v in got.items()} for g, m in groups.items()}
        for rival in ("neighbours", "neighbours_and_visits", "visits"):
            gain = got["hatch"] - got[rival]
            out[name][f"gain_over_{rival}_95"] = np.nanpercentile(np.nanmean(gain[draw], 1), [2.5, 97.5]).round(4).tolist()
        if name != "surveyed_auc":
            out[name]["by_luck"] = round(float((hit.sum(0) / (~known).sum(0))[use].mean()), 4)
    top = out[f"top{TOP}"]
    out["pass"] = {
        "ratio": top["all"]["hatch"] >= 1.10 * top["all"]["neighbours_and_visits"],
        "beats_neighbours": top["gain_over_neighbours_95"][0] > 0,
        "beats_neighbours_and_visits": top["gain_over_neighbours_and_visits_95"][0] > 0,
        "beats_visits": top["gain_over_visits_95"][0] > 0,
        "surveyed_only": out["surveyed_auc"]["gain_over_neighbours_and_visits_95"][0] > 0}
    (HERE / f"result_{which}.json").write_text(json.dumps(out, indent=1))
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main(sys.argv[1])
