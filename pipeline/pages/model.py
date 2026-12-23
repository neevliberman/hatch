"""The blank-pages model: a blend of the advisers picks SHORTLIST species per page, boosted trees re-order them, and a
logistic model gives every other species its (small) chance. Trained on one window, used unchanged on the next.
Round 2 gives the trees clues.py's extra columns; Pages(cut, clues=False) is round 1's model."""
import lightgbm as lgb
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler

from pipeline.pages.config import FEATURES, SHORTLIST, folder

BLEND = {"envnet": 0.6, "envocc": 0.6, "mapnet": 0.4, "occ30": 0.5, "occ120": 0.5}
RATE = 0.006  # share of the other species sampled per page for the logistic model
ROUNDS, CLUE_ROUNDS = 200, 500  # trees without and with the extra clues
TREES = dict(objective="binary", learning_rate=0.05, num_leaves=31, min_child_samples=500, feature_fraction=0.5,
             bagging_fraction=0.7, bagging_freq=1, num_threads=4, verbose=-1, seed=0)


class Pages:
    """One cut-off's features, read page by page."""

    def __init__(self, cut, clues=True):
        self.cut, self.dir = cut, folder(cut)
        self.features = {f: np.load(self.dir / f"{f}.npy", mmap_mode="r") for f in FEATURES}
        self.known, self.hit = (np.load(self.dir / f"{k}.npy", mmap_mode="r") for k in ("known", "hit"))
        self.effort, self.facts = (np.load(self.dir / f"{k}.npy") for k in ("effort", "facts"))
        self.shape = self.known.shape
        self.clues = self.build_clues() if clues else None

    def load(self, name):
        return np.load(self.dir / f"{name}.npy")

    def shortlist(self):
        """[pages, SHORTLIST] species, in page()'s order."""
        return np.stack([self.page(i, lambda r: r < SHORTLIST)[0] for i in range(self.shape[0])])

    def build_clues(self):
        """[pages, SHORTLIST, clues], cached; delete the file if clues.py or the blend changes."""
        path = self.dir / "clues.npy"
        if not path.exists():
            from pipeline.pages.clues import build
            np.save(path, build(self.load("page"), self.load("species")[self.shortlist()], self.cut))
        return np.load(path, mmap_mode="r")

    def inner(self, i, trees, top):
        """What the trees see of page i's shortlist."""
        return trees[top] if self.clues is None else np.c_[trees[top], self.clues[i]]

    def page(self, i, pick=None):
        """(species, rank in the blend, tree features, logistic features) for page i's unrecorded species;
        pick(rank) -> mask narrows them."""
        f = {k: np.asarray(v[i], np.float32) for k, v in self.features.items()}
        blend = sum(w * f[k] for k, w in BLEND.items())
        order = np.argsort(np.where(self.known[i], np.inf, -blend), kind="stable")
        rank = np.empty(len(order), np.int64)
        rank[order] = np.arange(len(order))
        keep = ~self.known[i] if pick is None else ~self.known[i] & pick(rank)
        s = np.where(keep)[0]
        score, effort = blend[s], self.effort[i]
        # The trees see each adviser relative to the blend, and the blend relative to the page's tenth-best species,
        # so they learn how to order one page instead of telling busy pages from quiet ones.
        relative = [f[k][s] if k == "near" else f[k][s] - score / sum(BLEND.values()) for k in FEATURES]
        trees = [score, score - blend[order[9]], np.log1p(rank[s]), *relative, f["envnet"][s] + effort[0],
                 f["occ30"][s] + effort[0], *np.tile(effort, (len(s), 1)).T, *self.facts[s].T]
        smooth = [score, f["near"][s], f["mapnet"][s], f["envnet"][s], f["envocc"][s], f["occ120"][s], f["occ30"][s],
                  np.full(len(s), effort[0])]
        return s, rank[s], np.stack(trees, 1).astype(np.float32), np.stack(smooth, 1).astype(np.float32)


def fit(data, pages=None):
    rng = np.random.default_rng(0)
    inner, outer = [], []
    for i in range(data.shape[0]) if pages is None else pages:
        hit = np.asarray(data.hit[i])
        s, rank, trees, smooth = data.page(i, lambda r: (r < SHORTLIST) | hit | (rng.random(len(r)) < RATE))
        top = rank < SHORTLIST
        inner.append((data.inner(i, trees, top), hit[s][top]))
        outer.append((smooth, hit[s], np.where(top | hit[s], 1, 1 / RATE)))  # sampled misses stand in for the rest
    x, y = map(np.concatenate, zip(*inner))
    booster = lgb.train(TREES, lgb.Dataset(x, y), ROUNDS if data.clues is None else CLUE_ROUNDS)
    x, y, w = map(np.concatenate, zip(*outer))
    scale = StandardScaler().fit(x)
    logistic = LogisticRegression(max_iter=300).fit(scale.transform(x), y, sample_weight=w)
    return booster, scale, logistic


def predict(model, data, pages=None):
    """[pages, species] chance that each unrecorded species is recorded in the window; 0 where already recorded."""
    booster, scale, logistic = model
    pages = np.arange(data.shape[0]) if pages is None else pages
    out = np.zeros((len(pages), data.shape[1]), np.float32)
    for k, i in enumerate(pages):
        s, rank, trees, smooth = data.page(i)
        out[k, s] = logistic.predict_proba(scale.transform(smooth))[:, 1]
        top = rank < SHORTLIST
        out[k, s[top]] = booster.predict(data.inner(i, trees, top))
    return out
