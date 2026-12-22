"""Round 1: the two tests in PREREG.md: fit on 2023-24, grade on 2025-26. Writes DATA/score.json.
  python3 pipeline/pages/score.py
"""
import json
import sys
from multiprocessing import Pool
from pathlib import Path

import h3
import numpy as np
from scipy.stats import rankdata

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.pages import model as M  # noqa: E402
from pipeline.pages.config import DATA, TEST, TUNE  # noqa: E402

EFFORT_GROUPS = 10


def page_hits(score, hit, known, k=10):
    """Per page, the share of its k highest-scored unrecorded species that were recorded later."""
    top = np.argpartition(np.where(known, np.inf, -score), k, 1)[:, :k]
    return np.take_along_axis(hit, top, 1).mean(1)


def matched_auc(score, hit, known, group):
    """One species: how often a page where it turned up outscores one where it didn't, comparing only pages with
    similar effort in the test window. NaN when no group holds both kinds."""
    wins = pairs = 0.0
    for g in range(group.max() + 1):
        m = (group == g) & ~known
        h = hit[m]
        a, b = h.sum(), (~h).sum()
        if a and b:
            wins += rankdata(score[m])[h].sum() - a * (a + 1) / 2
            pairs += a * b
    return wins / pairs if pairs else np.nan


def effort_groups(effort):
    return np.searchsorted(np.quantile(effort, np.arange(1, EFFORT_GROUPS) / EFFORT_GROUPS), effort)


def interval(stat, n, draws=4000, seed=0):
    """95% bootstrap interval of stat(indices) over n units."""
    rng = np.random.default_rng(seed)
    return np.nanpercentile([stat(rng.integers(0, n, n)) for _ in range(draws)], [2.5, 97.5]).round(4).tolist()


def main():
    chance = M.predict(M.fit(M.Pages(TUNE[0], clues=False)), M.Pages(TEST[0], clues=False))
    data = M.Pages(TEST[0], clues=False)
    np.save(data.dir / "chance.npy", chance)
    hit, known, found = np.asarray(data.hit), np.asarray(data.known), data.load("found")
    occ30, occ120 = (data.features[k].astype(np.float32) for k in ("occ30", "occ120"))

    pages = {name: page_hits(s, hit, known) for name, s in {
        "blank_pages": chance, "neighbours": 0.6 * occ30 + 0.4 * occ120, "neighbours_30km": occ30,
        "mapnet": data.features["mapnet"], "popular": np.broadcast_to(found, hit.shape)}.items()}
    region = np.array([h3.cell_to_parent(h3.int_to_str(int(p)), 2) for p in data.load("page")])
    names, block = np.unique(region, return_inverse=True)
    ours, bar = (np.bincount(block, pages[k]) for k in ("blank_pages", "neighbours"))
    result = {"pages": {k: round(float(v.mean()), 4) for k, v in pages.items()}, "n_pages": len(block),
              "pages_ratio_95": interval(lambda i: ours[i].sum() / bar[i].sum(), len(names))}

    group = effort_groups(data.load("effort_later"))
    species = np.where(hit.sum(0) >= 5)[0]
    global one  # fork workers read the big matrices in place

    def one(j):
        return [matched_auc(s[:, j], hit[:, j], known[:, j], group) for s in (chance, occ120)]
    with Pool(4) as pool:
        auc = np.array(pool.map(one, species, chunksize=50))
    for name, keep in (("species", found[species] > 0), ("scarce_species", found[species] <= 50)):
        a = auc[keep]
        gain = a[:, 0] - a[:, 1]
        result[name] = {"n": len(a), "blank_pages": round(float(np.nanmean(a[:, 0])), 4),
                        "neighbours": round(float(np.nanmean(a[:, 1])), 4),
                        "gain_95": interval(lambda i, g=gain: np.nanmean(g[i]), len(a), 2000)}
    ratio = result["pages"]["blank_pages"] / result["pages"]["neighbours"]
    result["pass"] = {"pages": ratio >= 1.10 and result["pages_ratio_95"][0] > 1,
                      "species": result["species"]["gain_95"][0] > 0,
                      "scarce_species": result["scarce_species"]["blank_pages"] >= result["scarce_species"]["neighbours"]}
    (DATA / "score.json").write_text(json.dumps(result, indent=1))
    print(json.dumps(result, indent=1))


if __name__ == "__main__":
    main()
