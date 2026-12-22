"""Round 2's test, by the rules in PREREG_ROUND2.md.

  PAGES_REGION=europe python3 pipeline/pages/round2.py bar     # choose the neighbours' vote on practice years
  PAGES_REGION=europe python3 pipeline/pages/round2.py open    # the test years; once
Writes DATA/round2_bar.json and DATA/round2.json.
"""
import json
import sys
from itertools import combinations
from multiprocessing import Pool
from pathlib import Path

import h3
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.pages import model as M  # noqa: E402
from pipeline.pages.config import BANDWIDTHS_KM, DATA, TEST, TUNE  # noqa: E402
from pipeline.pages.score import effort_groups, interval, matched_auc, page_hits  # noqa: E402

SCARCE = 50


def votes():
    """Every neighbours' vote that may be the bar, as {feature: weight}."""
    for form in ("occ", "rec"):
        for km in BANDWIDTHS_KM:
            yield {f"{form}{km}": 1.0}
        for a, b in combinations(BANDWIDTHS_KM, 2):
            for w in (0.4, 0.5, 0.6):
                yield {f"{form}{a}": w, f"{form}{b}": round(1 - w, 1)}


def vote(data, mix):
    return sum(w * data.features[k].astype(np.float32) for k, w in mix.items())


def species_auc(data, scores):
    """[species, scores] effort-matched AUC of every species found on 5 or more pages, and which are scarce."""
    global one  # forked workers read the big matrices in place
    hit, known = np.asarray(data.hit), np.asarray(data.known)
    group, species = effort_groups(data.load("effort_later")), np.where(hit.sum(0) >= 5)[0]

    def one(j):
        return [matched_auc(s[:, j], hit[:, j], known[:, j], group) for s in scores]
    with Pool(4) as pool:
        return np.array(pool.map(one, species, chunksize=50)), data.load("found")[species] <= SCARCE


def bar():
    data = M.Pages(TUNE[0], clues=False)
    hit, known, mixes = np.asarray(data.hit), np.asarray(data.known), list(votes())
    pages = [page_hits(vote(data, m), hit, known).mean() for m in mixes]
    # The species test is slow: the singles first, then the mixes of the best one
    singles = [m for m in mixes if len(m) == 1]
    auc = [np.nanmean(species_auc(data, [vote(data, m)])[0]) for m in singles]
    best = next(iter(singles[int(np.argmax(auc))]))
    mixed = [m for m in mixes if len(m) == 2 and best in m]
    auc += [np.nanmean(species_auc(data, [vote(data, m)])[0]) for m in mixed]
    out = {"pages": {"vote": mixes[int(np.argmax(pages))], "practice": round(float(max(pages)), 4)},
           "species": {"vote": (singles + mixed)[int(np.argmax(auc))], "practice": round(float(max(auc)), 4)}}
    (DATA / "round2_bar.json").write_text(json.dumps(out, indent=1))
    print(json.dumps(out, indent=1))


def open_test():
    chosen = json.loads((DATA / "round2_bar.json").read_text())
    ours = {}
    for name, clues in (("round2", True), ("round1", False)):
        ours[name] = M.predict(M.fit(M.Pages(TUNE[0], clues)), M.Pages(TEST[0], clues))
        np.save(DATA / f"asof{TEST[0]}/chance_{name}.npy", ours[name])
    data = M.Pages(TEST[0], clues=False)
    hit, known = np.asarray(data.hit), np.asarray(data.known)
    pages = {k: page_hits(s, hit, known) for k, s in ours.items()}
    pages["neighbours"] = page_hits(vote(data, chosen["pages"]["vote"]), hit, known)
    pages["popular"] = page_hits(np.broadcast_to(data.load("found"), hit.shape), hit, known)
    block = np.unique([h3.cell_to_parent(h3.int_to_str(int(p)), 2) for p in data.load("page")], return_inverse=True)[1]
    n, size = block.max() + 1, np.bincount(block)
    by = {k: np.bincount(block, v) for k, v in pages.items()}

    def ratio(a):
        return {"ratio": round(float(pages[a].mean() / pages["neighbours"].mean()), 4),
                "ratio_95": interval(lambda i: by[a][i].sum() / by["neighbours"][i].sum(), n)}
    gain = interval(lambda i: (by["round2"] - by["round1"])[i].sum() / size[i].sum(), n)
    out = {"n_pages": len(block), "pages": {k: round(float(v.mean()), 4) for k, v in pages.items()},
           "round2": ratio("round2"), "round1": ratio("round1"), "round2_minus_round1_95": gain}

    auc, scarce = species_auc(data, [ours["round2"], ours["round1"], vote(data, chosen["species"]["vote"])])
    for name, keep in (("species", scarce | True), ("scarce_species", scarce)):
        a = auc[keep]
        out[name] = {"n": len(a), **{k: round(float(v), 4) for k, v in zip(("round2", "round1", "neighbours"), np.nanmean(a, 0))},
                     "gain_95": interval(lambda i, g=a[:, 0] - a[:, 2]: np.nanmean(g[i]), len(a), 2000)}
    out["pass"] = {"pages": out["round2"]["ratio"] >= 1.10 and out["round2"]["ratio_95"][0] > 1,
                   "species": out["species"]["gain_95"][0] > 0
                   and out["scarce_species"]["round2"] >= out["scarce_species"]["neighbours"],
                   "better_than_round1": gain[0] > 0}
    (DATA / "round2.json").write_text(json.dumps(out, indent=1))
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    {"bar": bar, "open": open_test}[sys.argv[1]]()
