"""What each page looked like at the end of a year, and what was found on it later -> DATA/asofYEAR/*.npy.

Everything here except `hit` and `effort_later` uses records up to the cut-off only. Three advisers, in plain words:
- neighbours (rec*, occ*, near): what the pages nearby have, weighted by distance;
- the land (envnet, envocc; mapnet knows only lat/lng): neural nets from a place to each species' share;
- company (cf): places that share these insects usually have that one too, as in film recommendations.
  python3 pipeline/pages/features.py 2022 2024      # cut-off, last year of the window it is graded on
  python3 pipeline/pages/features.py 2026 2026      # everything so far, nothing to grade yet: today's pages
"""
import math
import sys
import warnings
import zipfile
from pathlib import Path
from urllib.request import urlretrieve

import duckdb
import h3
import numpy as np
import rasterio
import torch
from scipy import sparse
from scipy.spatial import cKDTree
from sklearn.utils.extmath import randomized_svd

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.pages.config import BANDWIDTHS_KM, BOX, DATA, MIN_PAGES, MIN_TEST_RECORDS, SHARED, folder  # noqa: E402

WORLDCLIM = "https://geodata.ucdavis.edu/climate/worldclim/2_1/base/wc2.1_2.5m_{}.zip"
ORDERS = (47157, 47208, 47201, 47822, 47792, 47744, 47651)  # Lepidoptera, Coleoptera, Hymenoptera, Diptera, ...
EARTH_KM = 6371


def climate(ll):
    """[pages, 22] standardised: 19 climate averages, elevation, its roughness, and the share of the area at sea,
    each over the 5 x 5 WorldClim pixels (~20 km) around the page's centre."""
    wc = SHARED / "worldclim"
    if not wc.exists():
        for kind in ("bio", "elev"):
            z, _ = urlretrieve(WORLDCLIM.format(kind))
            zipfile.ZipFile(z).extractall(wc)
    cols = []
    for name in [f"bio_{i}" for i in range(1, 20)] + ["elev"]:
        with rasterio.open(wc / f"wc2.1_2.5m_{name}.tif") as src:
            win = rasterio.windows.from_bounds(BOX["w"] - 2, BOX["s"] - 2, BOX["e"] + 2, BOX["n"] + 2, src.transform)
            grid = src.read(1, window=win).astype(float)
            r, c = (np.array(v).astype(int) for v in rasterio.transform.rowcol(src.window_transform(win), ll[:, 1], ll[:, 0]))
        grid[grid < -1e4] = np.nan
        near = np.stack([grid[np.clip(r + i, 0, grid.shape[0] - 1), np.clip(c + j, 0, grid.shape[1] - 1)]
                         for i in range(-2, 3) for j in range(-2, 3)])
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")  # a page wholly at sea has no land pixels; filled below
            cols.append(np.nanmean(near, 0))
            if name == "elev":
                cols += [np.nanstd(near, 0), np.isnan(near).mean(0)]
    x = np.stack(cols, 1)
    x = np.where(np.isnan(x), np.nanmedian(x, 0), x)
    x[:, 11:19] = np.log1p(np.clip(x[:, 11:19], 0, None))  # rainfall
    return (x - x.mean(0)) / x.std(0)


def plants(con, pages, cut):
    """[pages, 33]: the plant genera people have photographed on each page, squeezed to 32 numbers, plus how many."""
    t = con.execute(f"SELECT page, genus, sum(n) AS n FROM '{DATA}/plants.parquet' WHERE year <= {cut} GROUP BY 1, 2").df()
    t = t[t.page.isin(pages)]
    genera, col = np.unique(t.genus, return_inverse=True)
    m = sparse.csr_matrix((np.log1p(t.n.astype(float)), (np.searchsorted(pages, t.page), col)), (len(pages), len(genera)))
    found = np.asarray((m > 0).sum(0)).ravel()
    m = m[:, found >= 30] @ sparse.diags(np.log(len(pages) / found[found >= 30]))
    size = np.sqrt(np.asarray(m.multiply(m).sum(1)).ravel())
    u, s, _ = randomized_svd(sparse.diags(1 / np.where(size > 0, size, 1)) @ m, 32, random_state=0)
    return np.c_[u * s / (u * s).std(0), np.log1p(size) / 3]


def network(x, target, prior, out_rows, seed, epochs=25, hidden=384, drop=0.2, batch=256):
    """Place -> every species' share, trained on every page with records; returns the shares on `out_rows`."""
    torch.manual_seed(seed)
    nn = torch.nn
    x = torch.tensor(x, dtype=torch.float32)

    def block():
        return [nn.Dropout(drop), nn.Linear(hidden, hidden), nn.LayerNorm(hidden), nn.SiLU()]
    net = nn.Sequential(nn.Linear(x.shape[1], hidden), nn.SiLU(), *block(), *block(), nn.Linear(hidden, len(prior)))
    net[-1].bias.data = torch.log(torch.tensor(prior, dtype=torch.float32) + 1e-7)
    rows = np.where(np.asarray(target.sum(1)).ravel() > 0)[0]
    steps = math.ceil(len(rows) / batch)
    opt = torch.optim.AdamW(net.parameters(), lr=1e-3, weight_decay=1e-3)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, 2e-3, total_steps=epochs * steps)
    for epoch in range(epochs):
        for b in np.array_split(np.random.default_rng(epoch).permutation(rows), steps):
            y = torch.tensor(target[b].toarray())
            loss = -(y * torch.log_softmax(net(x[b]), -1)).sum() / y.sum()
            opt.zero_grad()
            loss.backward()
            opt.step()
            sched.step()
    net.eval()
    with torch.no_grad():
        return torch.softmax(net(x[out_rows]), -1).numpy()


def main(cut, end):
    out = folder(cut)

    def save(name, a):
        np.save(out / f"{name}.npy", a)

    def save_log(name, a):
        save(name, np.log(np.clip(a, 1e-9, None)).astype(np.float16))

    con = duckdb.connect()
    con.execute(f"CREATE TABLE rec AS SELECT *, year(day) AS year FROM '{DATA}/insects.parquet'")
    pages = np.sort(con.execute("SELECT DISTINCT page FROM rec").df().page.to_numpy())
    ll = np.array([h3.cell_to_latlng(h3.int_to_str(int(p))) for p in pages])
    species = con.execute(f"""SELECT species, count(*)::FLOAT AS n, avg(confirmed::INT) AS confirmed,
            count(DISTINCT page) FILTER (confirmed) AS found,
            count(DISTINCT page) FILTER (confirmed AND year <= {cut - 2}) AS found_before
        FROM rec WHERE species IS NOT NULL AND year <= {cut} GROUP BY 1
        HAVING count(DISTINCT page) FILTER (confirmed) >= {MIN_PAGES} ORDER BY 1""").df()
    ids = species.species.to_numpy()

    def matrix(where):
        """[pages, species]: records, one per observer, species, page and day."""
        t = con.execute(f"""SELECT page, species, count(DISTINCT (observer, day))::FLOAT AS n FROM rec
                            WHERE {where} AND species IS NOT NULL GROUP BY 1, 2""").df()
        t = t[t.species.isin(ids)]
        return sparse.csr_matrix((t.n, (np.searchsorted(pages, t.page), np.searchsorted(ids, t.species))),
                                 (len(pages), len(ids)), dtype=np.float32)

    records = matrix(f"confirmed AND year <= {cut}")
    present = (records > 0).astype(np.float32)
    found = species.found.to_numpy()
    effort = con.execute(f"""SELECT page, count(*) FILTER (year <= {cut}) AS n0,
            count(*) FILTER (year > {cut - 2} AND year <= {cut}) AS n1,
            count(*) FILTER (year > {cut} AND year <= {end}) AS later
        FROM rec WHERE confirmed GROUP BY 1""").df().set_index("page").reindex(pages).fillna(0)
    # With no window to grade, take the pages with as many records in the last two years instead.
    graded = np.where((effort.later if end > cut else effort.n1) >= MIN_TEST_RECORDS)[0]
    print(f"as of {cut}: {len(ids):,} species, {len(graded):,} pages", flush=True)

    # Neighbours
    la, lo = np.radians(ll).T
    xyz = EARTH_KM * np.c_[np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)]
    tree, from_graded = cKDTree(xyz), cKDTree(xyz[graded])
    for km in BANDWIDTHS_KM:
        w = from_graded.sparse_distance_matrix(tree, 3.5 * km, output_type="coo_matrix").tocsr()
        w.data = np.exp(-0.5 * (w.data / km) ** 2).astype(np.float32)
        for form, m in (("rec", records), ("occ", present)):
            national = np.asarray(m.sum(0)).ravel() / m.sum()
            total = np.asarray(w @ np.asarray(m.sum(1))).ravel()
            save_log(f"{form}{km}", ((w @ m).toarray() + national) / (total + 1)[:, None])
    by_species = present.tocsc()
    near = np.empty((len(graded), len(ids)), np.float32)
    for s in range(len(ids)):
        at = by_species.indices[by_species.indptr[s]:by_species.indptr[s + 1]]
        near[:, s] = cKDTree(xyz[at]).query(xyz[graded])[0]
    save("near", np.log1p(near).astype(np.float16))
    del near

    # Company
    m = present @ sparse.diags(1 / np.sqrt(found + 5))
    size = np.sqrt(np.asarray(m.multiply(m).sum(1)).ravel())
    u, s, v = randomized_svd(sparse.diags(1 / np.where(size > 0, size, 1)) @ m, 96, random_state=0)
    save_log("cf", (u[graded] * s) @ v * np.sqrt(found + 5))

    # The land
    y = (2 * ll[:, 0] - BOX["n"] - BOX["s"]) / (BOX["n"] - BOX["s"])  # -1 to 1 across the region
    x = (2 * ll[:, 1] - BOX["e"] - BOX["w"]) / (BOX["e"] - BOX["w"])
    waves = [f(np.pi * k * z) for k in (0.5, 1, 2, 4, 8) for z in (y, x) for f in (np.sin, np.cos)]
    land = np.c_[climate(ll), plants(con, pages, cut), y, x]
    prior = found / found.sum()
    save_log("mapnet", network(np.stack([y, x] + waves, 1), records.sqrt(), prior, graded, seed=0))
    save_log("envnet", network(land, records.sqrt(), prior, graded, seed=1))
    save_log("envocc", network(land, present, prior, graded, seed=2))

    # Each species' and page's own facts
    order = con.execute(f"""WITH a AS (SELECT id, unnest(string_split(ancestry, '/')) AS anc FROM '{SHARED}/taxa.parquet'
                                       WHERE rank = 'species')
        SELECT id, max(try_cast(anc AS INT)) AS o FROM a WHERE anc IN {tuple(map(str, ORDERS))} GROUP BY 1
        """).df().set_index("id").o.reindex(ids).fillna(0).to_numpy()
    facts = np.c_[np.round(np.log2(found)),                                                  # how widespread
                  np.round(np.log2(species.found / (species.found_before + 1)) * 2) / 2,     # how fast it is spreading
                  np.round(species.confirmed, 1),                                            # how nameable from a photo
                  np.round(np.log(species.n * species.confirmed / species.found)),           # how often seen per page
                  [ORDERS.index(o) + 1 if o else 0 for o in order]]
    save("facts", facts.astype(np.float32))  # rounded, so trees can't use them as a species' name tag
    save("effort", np.log1p(np.c_[effort.n0, effort.n1, np.asarray(present.sum(1)).ravel()][graded]).astype(np.float32))

    # Outcomes
    known = (matrix(f"year <= {cut}")[graded] > 0).toarray()  # "needs ID" counts as known: someone already suspects it
    later = (matrix(f"confirmed AND year > {cut} AND year <= {end}")[graded] > 0).toarray()
    save("known", known)
    save("hit", later & ~known)
    save("effort_later", effort.later.to_numpy()[graded])
    save("found", found)
    save("species", ids)
    save("page", pages[graded])


if __name__ == "__main__":
    main(*map(int, sys.argv[1:3]))
