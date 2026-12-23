"""Round 2's extra clues for the trees: what a page's own list says beyond what its neighbours have.

Each clue scores the 250 shortlisted species of every page, from records through the cut-off only.
- taste:    what sets this page apart from its neighbours, and which species usually go with that;
- omens:    which differences came before a species' arrival, two years ago, and where they stand now;
- arrivals: how readily the species has been turning up on new pages, here and nearby;
- moving:   whether it is being recorded more around here than before, and coming closer;
- land:     neighbours count for more when their land looks like this page's, and what land the species leans to.
What was tried and left out is in RESULT_ROUND2.md.
  clues.build(page, species, cut) -> float32 [pages, 250, 25]
"""
import duckdb
import h3
import numpy as np
from scipy import linalg, sparse
from scipy.spatial import cKDTree
from sklearn.utils.extmath import randomized_svd

from pipeline.pages import land as LAND
from pipeline.pages.config import DATA

EARTH_KM = 6371
CHUNK = 1500           # pages held as a dense matrix at a time
AROUND_KM = 60         # how far "the pages around" reach
RIDGE = 10_000         # how firmly omens are held to nothing
OMEN_PAGES = 40        # pages a species or plant genus needs before it can be an omen


def positions(cells):
    """[n, 3] km: H3 cells' centres in space, so straight distances are fair."""
    la, lo = np.radians([h3.cell_to_latlng(c if isinstance(c, str) else h3.int_to_str(int(c))) for c in cells]).T
    return EARTH_KM * np.c_[np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)]


def pick(m, col):
    """[pages, 250] out of a [pages, species] matrix."""
    return np.take_along_axis(m, col, 1)


def total(m):
    return np.asarray(m.sum(1)).ravel()


class World:
    """Every page, insect and plant genus with records by the end of `cut`, and the shortlist to score."""

    def __init__(self, page, species, cut):
        self.cut, self.asked = cut, page.astype(np.int64)
        self.con = duckdb.connect()
        self.con.execute("SET memory_limit='4GB'")
        t, g = self.lists(cut)
        self.pages = np.unique(np.r_[t.page, g.page, self.asked])
        self.ids, self.genera = np.unique(t.species), np.unique(g.genus)
        self.insects, self.plants = self.table(t.page, t.species, self.ids), self.table(g.page, g.genus, self.genera)
        self.xyz = positions(self.pages)
        self.rows = np.searchsorted(self.pages, self.asked)       # the asked-for pages
        self.wanted = np.unique(species)                          # every species on some shortlist
        self.targets = np.searchsorted(self.ids, self.wanted)
        self.col = np.searchsorted(self.wanted, species)

    def lists(self, year):
        """Confirmed insects and plant genera by page, through `year`."""
        return (self.con.execute(f"""SELECT DISTINCT page::BIGINT AS page, species FROM '{DATA}/insects.parquet'
                    WHERE confirmed AND species IS NOT NULL AND year(day) <= {year}""").df(),
                self.con.execute(f"""SELECT DISTINCT page::BIGINT AS page, genus FROM '{DATA}/plants.parquet'
                    WHERE year <= {year}""").df())

    def table(self, page, thing, things):
        return sparse.csr_matrix((np.ones(len(page), np.float32),
                                  (np.searchsorted(self.pages, page), np.searchsorted(things, thing))),
                                 (len(self.pages), len(things)))

    def weights(self, km, rows=None):
        """[rows, pages]: Gaussian weight of every other page."""
        tree = cKDTree(self.xyz)
        at = tree if rows is None else cKDTree(self.xyz[rows])
        w = at.sparse_distance_matrix(tree, 3 * km, output_type="coo_matrix").tocsr()
        w.data = np.where(w.data < 1, 0, np.exp(-0.5 * (w.data / km) ** 2)).astype(np.float32)  # never itself
        return w


def leftover(m, w, rows):
    """Recorded or not on `rows`, minus the chance expected from the pages around and the length of this page's list."""
    size = total(m)
    national = np.asarray(m.sum(0)).ravel() / m.sum()
    near = w[rows]
    share = ((near @ m).toarray() + 20 * national) / (near @ size + 20)[:, None]
    e = -np.expm1(-size[rows, None] * share).astype(np.float32)
    return m[rows].toarray() - e, e


def expected_new(before, e, count, rows):
    """[rows, species]: chance of each species being among the `count` new ones a page gained, from what its neighbours
    had at the time (`e`, leftover's); 0 for those it already had. Also the mask of those it hadn't."""
    open_ = 1 - before[rows].toarray()
    share = -np.log1p(-np.minimum(e, 0.9999)) / np.maximum(total(before)[rows], 1)[:, None] * open_
    return -np.expm1(-count[rows, None] * share / share.sum(1, keepdims=True)), open_


def omens(world):
    """A ridge regression over every page: which leftovers two years before the cut-off went with which new species in
    the two years since. The same links are then read off the page as it stands at the cut-off."""
    w = world.weights(AROUND_KM)
    t, g = world.lists(world.cut - 2)
    insects0, plants0 = world.table(t.page, t.species, world.ids), world.table(g.page, g.genus, world.genera)
    ins, pla = (np.where(np.asarray(m.sum(0)).ravel() >= OMEN_PAGES)[0] for m in (insects0, plants0))
    fresh = world.insects - insects0
    count = total(fresh)

    def design(insects, plants, r):
        q, e = leftover(insects, w, r)
        return np.c_[q[:, ins], leftover(plants, w, r)[0][:, pla]], e

    learn = np.where((count >= 10) & (total(insects0) >= 5))[0]
    k = len(ins) + len(pla)
    gram, rhs = np.zeros((k, k), np.float32, order="F"), np.zeros((k, len(world.targets)), np.float32)
    for r in np.array_split(learn, len(learn) // CHUNK + 1):
        x, e = design(insects0, plants0, r)
        due, open_ = expected_new(insects0, e, count, r)
        gram += x.T @ x
        rhs += x.T @ ((fresh[r].toarray() - due) * open_)[:, world.targets]
    gram[np.diag_indices(k)] += RIDGE
    link = linalg.cho_solve(linalg.cho_factor(gram, lower=True, overwrite_a=True, check_finite=False), rhs,
                            check_finite=False)
    out = [pick(design(world.insects, world.plants, world.rows[a:a + CHUNK])[0] @ link, world.col[a:a + CHUNK])
           for a in range(0, len(world.rows), CHUNK)]
    return np.concatenate(out)[..., None]


def arrivals(world, windows=(2, 1), kms=(100, 300)):
    """Over the last 2 years and the last 1: pages that gained the species, against how many should have, given their
    neighbours at the time and how many new species they gained in all. Asked of the whole region (rounded: it is one
    number per species) and of the area within ~100 and ~300 km."""
    w = world.weights(AROUND_KM)
    # Totals per ~100 km block first, so that wide areas stay cheap
    blocks, block = np.unique([h3.cell_to_parent(h3.int_to_str(int(p)), 3) for p in world.pages], return_inverse=True)
    d2 = ((world.xyz[world.rows][:, None] - positions([str(b) for b in blocks])[None]) ** 2).sum(2)
    out = []
    for years in windows:
        t, _ = world.lists(world.cut - years)
        before = world.table(t.page, t.species, world.ids)
        fresh = world.insects - before
        count = total(fresh)
        learn = np.where((count >= 3) & (total(before) >= 5))[0]
        got, due = (np.zeros((len(blocks), len(world.wanted)), np.float32) for _ in range(2))
        for r in np.array_split(learn, len(learn) // CHUNK + 1):
            to = sparse.csr_matrix((np.ones(len(r), np.float32), (block[r], np.arange(len(r)))), (len(blocks), len(r)))
            got += to @ fresh[r].toarray()[:, world.targets]
            due += to @ expected_new(before, leftover(before, w, r)[1], count, r)[0][:, world.targets]
        overall = (got.sum(0) + 3) / (due.sum(0) + 3)
        out.append(np.round(np.log2(overall) * 4)[world.col] / 4)
        for reach in kms:
            k = np.exp(-0.5 * d2 / reach ** 2).astype(np.float32)
            out.append(np.log2(pick((k @ got + 3 * overall) / (k @ due + 3), world.col)))
    return np.stack(out, 2)


def moving(world, kms=(30, 100)):
    """The neighbours' vote in the last two years against the years before, each as a share of what was recorded then
    (so growing effort cancels out), the newest year alone, sightings still marked "needs ID", and how much closer the
    nearest record has come."""
    t = world.con.execute(f"""SELECT page::BIGINT AS page, species, max(year(day)) FILTER (confirmed) AS last,
            min(year(day)) FILTER (confirmed) AS first, bool_or(NOT confirmed) AS unsure
        FROM '{DATA}/insects.parquet' WHERE species IS NOT NULL AND year(day) <= {world.cut} GROUP BY 1, 2""").df()
    t = t[t.species.isin(world.wanted) & t.page.isin(world.pages)]
    cut = world.cut
    parts = {"new": t["last"] > cut - 2, "old": t["first"] <= cut - 2, "newest": t["last"] == cut,
             "gained": t["first"] > cut - 2, "unsure": t.unsure}
    m = {}
    for k, v in parts.items():
        v = v.fillna(False).astype(bool)
        m[k] = world.table(t.page[v], t.species[v], world.wanted)
    out = []
    for km in kms:
        w = world.weights(km, world.rows)
        vote = {}
        for k, a in m.items():
            national = np.asarray(a.sum(0)).ravel() / a.sum()
            vote[k] = np.log(pick(((w @ a).toarray() + 10 * national) / (w @ total(a) + 10)[:, None], world.col) + 1e-7)
        out += [vote["new"] - vote["old"], vote["newest"] - vote["new"], vote["gained"] - vote["old"],
                vote["unsure"] - vote["old"]]
    near = {}
    for k in ("new", "old", "gained"):
        a, d = m[k].tocsc(), np.full((len(world.rows), len(world.wanted)), 3000, np.float32)
        for s in range(len(world.wanted)):
            at = a.indices[a.indptr[s]:a.indptr[s + 1]]
            if len(at):
                d[:, s] = cKDTree(world.xyz[at]).query(world.xyz[world.rows])[0]
        near[k] = np.log1p(pick(d, world.col))
    return np.stack(out + [near["new"] - near["old"], near["new"], near["gained"]], 2).astype(np.float32)


def taste(page, species, cut, recent=2):
    """Lists are squeezed to a few hundred "tastes" (matrix factorisation); the page's, less its neighbours' average, is
    read back per species. Three kinds of list: all the page ever got, what it got lately, and the life lists of the
    people active here lately. Unlike the other clues this one also counts records still marked "needs ID"."""
    con = duckdb.connect()
    con.execute("SET memory_limit='4GB'")
    t = con.execute(f"""SELECT page, species, observer, year(day) > {cut - recent} AS lately, count(DISTINCT day)::FLOAT AS n
        FROM '{DATA}/insects.parquet' WHERE species IS NOT NULL AND year(day) <= {cut} GROUP BY ALL""").fetchnumpy()
    pages, p = np.unique(t["page"], return_inverse=True)
    ids, s = np.unique(t["species"], return_inverse=True)
    who, o = np.unique(t["observer"], return_inverse=True)
    n, lately = np.asarray(t["n"], np.float32), np.asarray(t["lately"], bool)

    def matrix(row, col, shape, keep=slice(None)):
        return sparse.csr_matrix((n[keep], (row[keep], col[keep])), shape, dtype=np.float32)

    def ones(m):
        return (m > 0).astype(np.float32)
    at = np.minimum(np.searchsorted(pages, page), len(pages) - 1)
    there, sp = pages[at] == page, np.searchsorted(ids, species)
    xyz = positions(page)
    near = cKDTree(xyz).sparse_distance_matrix(cKDTree(positions(pages)), 3.5 * 30, output_type="coo_matrix").tocsr()
    near.data = np.exp(-0.5 * (near.data / 30) ** 2).astype(np.float32)
    near.data[near.indices == np.repeat(at, np.diff(near.indptr))] = 0
    active = matrix(p, o, (len(pages), len(who)), lately)
    active.data = np.sqrt(active.data)                              # one prolific person isn't the whole crowd
    ever, now = (ones(matrix(p, s, (len(pages), len(ids)), k)) for k in (slice(None), lately))
    out = []
    for m, crowd, k in ((ever, None, 200), (now, None, 200), (ones(matrix(o, s, (len(who), len(ids)))), active, 64)):
        scale = np.sqrt(np.asarray(m.sum(0)).ravel() + 20).astype(np.float32)
        x = m @ sparse.diags(1 / scale)
        size = np.sqrt(total(x.multiply(x)))
        x = sparse.diags((1 / (size + np.median(size[size > 0]))).astype(np.float32)) @ x      # short lists count less
        v = randomized_svd(x[np.diff(m.indptr) >= 5], k, random_state=0)[2].astype(np.float32)
        u = np.asarray(x @ v.T, np.float32)

        def mean(w):
            return np.asarray(w @ u) / (np.asarray(w.sum(1)) + 1e-3)
        here, around = (u[at], mean(near)) if crowd is None else (mean(crowd[at]), mean(near @ crowd))
        apart = here * there[:, None] - around
        out.append(np.stack([(v.T[sp[i]] @ apart[i]) * scale[sp[i]] for i in range(len(apart))]))
    return np.stack(out, 2)


def build(page, species, cut):
    world = World(page, species, cut)
    out = [taste(page, species, cut), moving(world), arrivals(world), omens(world), LAND.clue(page, species, cut)]
    out = np.concatenate(out, 2).astype(np.float32)
    assert np.isfinite(out).all()
    return out
