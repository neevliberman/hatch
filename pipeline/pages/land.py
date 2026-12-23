"""Does the land itself suit the species? A clue for clues.py.

Land cover (ESA WorldCover 2021, 10 m satellite map read at ~300 m) and topsoil (SoilGrids, 1 km), both global.
Downloads are cached under SHARED/land, the finished table once per region.
"""
import sys
import urllib.error
import urllib.request
import warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import h3
import numpy as np
import rasterio
from rasterio.warp import transform
from scipy import sparse
from scipy.spatial import cKDTree

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.pages.config import BOX, DATA, SHARED, folder  # noqa: E402

LAND = SHARED / "land"
COVER = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{}_Map.tif"
SOIL = "https://files.isric.org/soilgrids/latest/data_aggregated/1000m/{0}/{0}_0-5cm_mean_1000.tif"
CLASSES = {"tree": 10, "shrub": 20, "grass": 30, "crop": 40, "built": 50, "bare": 60, "snow": 70, "water": 80,
           "wetland": 90, "mangrove": 95, "moss": 100}
SOILS = ("phh2o", "clay", "sand", "soc")
TILE = 1125             # pixels across a 3-degree tile after 32-fold thinning (~300 m)
BLOCK = 5               # pixels averaged into one coarse cell (~1.5 km)
RADII_KM = (9, 25)      # a disc the size of the page, and its surroundings
SEA = 80
KM_PER_DEG = 111.2
EARTH_KM = 6371


def tile(corner):
    """One thinned WorldCover tile, cached. A tile the archive doesn't hold is open sea."""
    lat, lng = corner
    name = f"{'N' if lat >= 0 else 'S'}{abs(lat):02d}{'E' if lng >= 0 else 'W'}{abs(lng):03d}"
    path = LAND / "worldcover" / f"{name}.npy"
    if not path.exists():
        try:
            urllib.request.urlopen(urllib.request.Request(COVER.format(name), method="HEAD"), timeout=60)
        except urllib.error.HTTPError as e:
            if e.code not in (403, 404):
                raise
            a = np.full((TILE, TILE), SEA, np.uint8)
        else:
            with rasterio.open("/vsicurl/" + COVER.format(name)) as src:
                a = src.read(1, out_shape=(TILE, TILE))
        np.save(path, a)
    a = np.load(path)
    return np.where(a == 0, SEA, a).astype(np.uint8)


def cover():
    """(coarse [layers, rows, cols], top latitude, left longitude, cells per degree): share of each class, then how
    often neighbouring pixels differ, a measure of how patchy the land is."""
    south, west = (int(np.floor((BOX[k] - 1) / 3) * 3) for k in ("s", "w"))
    lats, lngs = np.arange(south, BOX["n"] + 1, 3).astype(int)[::-1], np.arange(west, BOX["e"] + 1, 3).astype(int)
    (LAND / "worldcover").mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(6) as pool:  # waiting on the network, not computing
        list(pool.map(lambda c: tile(c).shape, [(int(a), int(b)) for a in lats for b in lngs]))
    n = TILE // BLOCK
    out = np.empty((len(CLASSES) + 1, len(lats) * n, len(lngs) * n), np.float32)
    for i, a in enumerate(lats):
        for j, b in enumerate(lngs):
            t = tile((int(a), int(b)))
            edge = (t != np.roll(t, 1, 0)) | (t != np.roll(t, 1, 1))
            for k, m in enumerate([*(t == c for c in CLASSES.values()), edge]):
                out[k, i * n:(i + 1) * n, j * n:(j + 1) * n] = m.reshape(n, BLOCK, n, BLOCK).mean((1, 3))
    return out, int(lats[0]) + 3, int(lngs[0]), n / 3


def discs(grid, top, left, per_deg, ll, km):
    """[pages, layers]: each layer's mean over the disc of `km` around each page's centre."""
    out = np.empty((len(ll), len(grid)), np.float32)
    dy = int(km / KM_PER_DEG * per_deg) + 1
    for p, (lat, lng) in enumerate(ll):
        squeeze = np.cos(np.radians(lat))
        dx = int(km / KM_PER_DEG / squeeze * per_deg) + 1
        r, c = int((top - lat) * per_deg), int((lng - left) * per_deg)
        r0, c0 = max(r - dy, 0), max(c - dx, 0)
        window = grid[:, r0:r + dy + 1, c0:c + dx + 1]
        y = top - (np.arange(r0, r0 + window.shape[1]) + 0.5) / per_deg - lat
        x = (left + (np.arange(c0, c0 + window.shape[2]) + 0.5) / per_deg - lng) * squeeze
        out[p] = window[:, np.hypot(y[:, None], x) * KM_PER_DEG <= km].mean(1)
    return out


def soil(ll):
    """[pages, 4]: acidity, clay, sand and organic carbon of the topsoil, the median of 25 points over the page."""
    step = np.array([(i, j) for i in range(-2, 3) for j in range(-2, 3)]) * 3.5 / KM_PER_DEG
    y = ll[:, :1] + step[:, 0]
    x = ll[:, 1:] + step[:, 1] / np.cos(np.radians(ll[:, :1]))
    cols = []
    for name in SOILS:
        with rasterio.open("/vsicurl/" + SOIL.format(name)) as src:
            u, v = map(np.array, transform("EPSG:4326", src.crs, x.ravel(), y.ravel()))
            r, c = (np.array(k).astype(int) for k in rasterio.transform.rowcol(src.transform, u, v))
            r0, c0 = r.min(), c.min()
            a = src.read(1, window=((r0, r.max() + 1), (c0, c.max() + 1))).astype(np.float32)
            v = a[r - r0, c - c0]
            v[v == src.nodata] = np.nan
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")  # a page wholly at sea has no soil; `described` fills it in
            cols.append(np.nanmedian(v.reshape(x.shape), 1))
    return np.stack(cols, 1)


def table():
    """(page ids, [pages, 28] land table) for every page of the region with an insect record."""
    path = LAND / f"{DATA.name}.npz"
    if not path.exists():
        import duckdb
        con = duckdb.connect()
        con.execute("SET threads=1")
        page = np.sort(con.execute(f"SELECT DISTINCT page FROM '{DATA}/insects.parquet'").df().page.to_numpy())
        ll = np.array([h3.cell_to_latlng(h3.int_to_str(int(p))) for p in page])
        grid = cover()
        np.savez(path, page=page, x=np.concatenate([*(discs(*grid, ll, km) for km in RADII_KM), soil(ll)], 1))
    z = np.load(path)
    return z["page"], z["x"]


def described(x):
    """The table as standardised numbers: square roots of shares, logs of carbon, gaps filled with the median."""
    x = x.copy()
    shares = len(RADII_KM) * (len(CLASSES) + 1)
    x[:, :shares] = np.sqrt(x[:, :shares])
    x[:, -1] = np.log1p(x[:, -1])
    x = np.where(np.isnan(x), np.nanmedian(x, 0), x)
    keep = x.std(0) > 1e-3  # a class the region doesn't have
    return (x[:, keep] - x[:, keep].mean(0)) / x[:, keep].std(0)


def sightings(cut, page):
    """(species ids, [pages, species] records through `cut`), counted as in features.py."""
    import duckdb
    ids = np.load(folder(cut) / "species.npy")
    con = duckdb.connect()
    con.execute("SET threads=1; SET memory_limit='2GB'")
    t = con.execute(f"""SELECT page, species, count(DISTINCT (observer, day))::FLOAT AS n FROM '{DATA}/insects.parquet'
                        WHERE confirmed AND species IS NOT NULL AND year(day) <= {int(cut)} GROUP BY 1, 2""").df()
    t = t[t.species.isin(ids)]
    return ids, sparse.csr_matrix((t.n, (np.searchsorted(page, t.page), np.searchsorted(ids, t.species))),
                                  (len(page), len(ids)), dtype=np.float32)


def xyz(page):
    la, lo = np.radians([h3.cell_to_latlng(h3.int_to_str(int(p))) for p in page]).T
    return EARTH_KM * np.c_[np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)]


def vote(present, at, on, land, km, width):
    """Neighbours' share of species-page pairs, as occ60 in features.py, but a neighbour counts for less the less its
    land looks like this page's. Returns the function chunk of pages -> [pages, species] share."""
    national = np.asarray(present.sum(0)).ravel() / present.sum()
    size = np.asarray(present.sum(1)).ravel()
    tree = cKDTree(at)

    def share(rows):
        w = cKDTree(at[on[rows]]).sparse_distance_matrix(tree, 2.5 * km, output_type="coo_matrix")
        weight = np.exp(-0.5 * (w.data / km) ** 2)
        if width:
            weight *= np.exp(-0.5 * ((land[on[rows]][w.row] - land[w.col]) ** 2).mean(1) / width ** 2)
        w = sparse.csr_matrix((weight.astype(np.float32), (w.row, w.col)), w.shape)
        return ((w @ present).toarray() + national) / (w @ size + 1)[:, None]
    return share


def affinity(present, at, z, km=60, shrink=5.0):
    """[species, k]: how much more often a species turns up as each land axis rises, than its neighbours' vote and the
    page's own species count explain. One Newton step from "no preference", shrunk towards it for scarce species."""
    size = np.asarray(present.sum(1)).ravel()
    slope = np.zeros((present.shape[1], z.shape[1]), np.float32)
    weight = np.full_like(slope, shrink)
    share = vote(present, at, np.arange(len(at)), None, km, None)
    for rows in np.array_split(np.arange(len(at)), len(at) // 1000):
        rows = rows[size[rows] > 0]
        expected = np.minimum(share(rows) * size[rows, None], 1).astype(np.float32)
        # Compare each page with the land around it, so the slope can't just retell where the species lives.
        slope += (present[rows].T @ z[rows]) - expected.T @ z[rows]
        weight += expected.T @ z[rows] ** 2
    return slope / weight


def clue(page, species, cut, kms=(60, 120), width=0.5, axes=16):
    """[pages, 250, 4]: at each distance, how much a species gains when neighbours with similar land count for more;
    then its liking for this page's land, by single measure and by the main axes the measures form."""
    pages, x = table()
    land, at, on = described(x), xyz(pages), np.searchsorted(pages, page)
    ids, records = sightings(cut, pages)
    present, sp = (records > 0).astype(np.float32), np.searchsorted(ids, species)

    def read(share):
        return np.concatenate([np.take_along_axis(np.log(share(on_rows)), sp[on_rows], 1)
                               for on_rows in np.array_split(np.arange(len(on)), len(on) // 500 + 1)])
    out = [read(vote(present, at, on, land, km, width)) - read(vote(present, at, on, land, km, None)) for km in kms]
    u = np.linalg.svd(land, full_matrices=False)[0][:, :axes] * np.sqrt(len(land))
    for z in (land, u):
        out.append(np.einsum("pk,psk->ps", z[on], affinity(present, at, z)[sp]))
    return np.stack(out, 2).astype(np.float32)


if __name__ == "__main__":
    page, x = table()
    names = [f"{k}{km}" for km in RADII_KM for k in [*CLASSES, "patchy"]] + list(SOILS)
    for n, v in zip(names, x.T):
        print(f"{n:12s}", *np.round(np.nanpercentile(v, [5, 25, 50, 75, 95]), 3), f"missing {np.isnan(v).mean():.3f}")
