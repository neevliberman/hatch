"""The shared scoreboard for improving the model: does an extra clue re-order the practice pages better?

Everyone starts from round 1's shortlist and trees, 250 species per page as of 2022, graded on 2023-24. A clue is a function
    build(page, species, cut) -> float32 [pages, 250] or [pages, 250, k]
where `page` [pages] holds H3 ids, `species` [pages, 250] iNaturalist taxon ids, and only records through the end of
`cut` may be used. Trees are fitted on four fifths of the map and graded on the last fifth, five times over, with and
without the clue.
  python3 pipeline/pages/bench.py pipeline.pages.clues:build [more ...]    # a few minutes, 1 thread
Practice only: this never reads 2025-26 or another region.
"""
import importlib
import json
import sys
import time
from pathlib import Path

import h3
import lightgbm as lgb
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.pages import model as M  # noqa: E402
from pipeline.pages.config import SHORTLIST, folder  # noqa: E402

FOLDS = 5


def shortlist(cut):
    """The page ids, species ids, tree features and outcomes of every page's shortlist, cached."""
    path = folder(cut) / "shortlist.npz"
    if not path.exists():
        data = M.Pages(cut, clues=False)
        rows = [data.page(i, lambda r: r < SHORTLIST) for i in range(data.shape[0])]
        s = np.stack([r[0] for r in rows])
        np.savez(path, page=data.load("page"), species=data.load("species")[s], x=np.stack([r[2] for r in rows]),
                 hit=np.stack([np.asarray(data.hit[i])[s[i]] for i in range(len(s))]))
    return np.load(path)


def folds(page):
    """Whole ~300 km blocks go to one fold, so a page is never graded by trees that saw its neighbours."""
    block = np.unique([h3.cell_to_parent(h3.int_to_str(int(p)), 2) for p in page], return_inverse=True)[1]
    return np.random.default_rng(0).permutation(block.max() + 1)[block] % FOLDS, block


def hits(x, y, fold, seed, threads=1):
    """[pages] share of each page's 10 best-ranked species that were recorded, graded out of fold."""
    out = np.empty(len(y))
    for f in range(FOLDS):
        learn = fold != f
        booster = lgb.train(M.TREES | {"seed": seed, "num_threads": threads},
                            lgb.Dataset(x[learn].reshape(-1, x.shape[2]), y[learn].ravel()), 120)
        p = booster.predict(x[~learn].reshape(-1, x.shape[2]), num_threads=threads).reshape(-1, y.shape[1])
        out[~learn] = np.take_along_axis(y[~learn], np.argsort(-p, 1)[:, :10], 1).mean(1)
    return out


def main(clues, cut=2022, seeds=(0,)):
    t = time.time()
    d = shortlist(cut)
    x, y = d["x"], d["hit"]
    fold, block = folds(d["page"])
    extra = []
    for name in clues:
        module, fn = name.split(":")
        e = np.asarray(getattr(importlib.import_module(module), fn)(d["page"], d["species"], cut), np.float32)
        extra.append(e if e.ndim == 3 else e[..., None])
        assert extra[-1].shape[:2] == y.shape, f"{name}: wrong shape {e.shape}"
        print(f"{name} built, {time.time() - t:.0f} s", flush=True)
    cache = folder(cut) / f"bench_base_{'_'.join(map(str, seeds))}.npy"  # the same for every clue; delete if x changes
    if not cache.exists():
        np.save(cache, np.mean([hits(x, y, fold, s) for s in seeds], 0))
    base = np.load(cache)
    out = {"base": base.mean()}
    if extra:
        new = np.mean([hits(np.concatenate([x, *extra], 2), y, fold, s) for s in seeds], 0)
        pages, gain = np.bincount(block), np.bincount(block, new - base)
        rng = np.random.default_rng(0)
        draw = [rng.integers(0, len(pages), len(pages)) for _ in range(2000)]
        lo, hi = np.percentile([gain[i].sum() / pages[i].sum() for i in draw], [2.5, 97.5])
        out |= {"with": new.mean(), "gain": new.mean() - base.mean(), "gain_low": lo, "gain_high": hi}
    print(json.dumps({k: round(float(v), 4) for k, v in out.items()}), f"{time.time() - t:.0f} s")


if __name__ == "__main__":
    main(sys.argv[1:])
