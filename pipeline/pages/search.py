"""Where to search for a scarce insect: areas of ~45 km (H3 resolution 4) ranked for one species at a time.

The pages rank species for a place; this ranks places for a species, and coarsely, because it is meant for insects whose
exact whereabouts Hatch never gives away. Nothing here goes finer than an area.
Rules and test: PREREG_SEARCH.md.
"""
import h3
import numpy as np
import pandas as pd

from pipeline.pages import model as M
from pipeline.pages.clues import positions
from pipeline.pages.config import TEST, folder

CUT = 2026
AREA_RES = 4
BLUR_M = 30_000         # iNaturalist blurs an at-risk insect's spot to ~28 km: close enough for an area
SURVEY_BLUR_M = 10_000
TOP = 10                # areas worth showing for one insect
INAT_GBIF = "50c9509d-22c7-4a22-a47d-8c48425ef4a7"


def area_of(lat, lng):
    return np.array([h3.str_to_int(h3.latlng_to_cell(a, b, AREA_RES)) for a, b in zip(lat, lng)], np.int64)


class Areas:
    """The areas holding at least one well-visited page as of `cut`, and which page belongs to which."""

    def __init__(self, cut):
        self.dir = folder(cut)
        page = np.load(self.dir / "page.npy")
        parent = [h3.str_to_int(h3.cell_to_parent(h3.int_to_str(int(p)), AREA_RES)) for p in page]
        self.ids, self.of = np.unique(np.array(parent, np.int64), return_inverse=True)
        self.species = np.load(self.dir / "species.npy")
        self.effort = np.load(self.dir / "effort.npy")              # log(1 + records ever, lately, species) per page
        self.ll = np.array([h3.cell_to_latlng(h3.int_to_str(int(a))) for a in self.ids])

    def __len__(self):
        return len(self.ids)

    def matrix(self, records, species):
        """[areas, species] True where a record (species, lat, lng) falls."""
        out = np.zeros((len(self), len(species)), bool)
        a, s = area_of(records.lat, records.lng), np.searchsorted(species, records.species)
        at = np.minimum(np.searchsorted(self.ids, a), len(self) - 1)
        ok = self.ids[at] == a
        out[at[ok], s[ok]] = True
        return out

    def any(self, chance):
        """[areas, species] chance that at least one page of the area gets it."""
        out = np.zeros((len(self), chance.shape[1]), np.float64)
        np.add.at(out, self.of, np.log1p(-np.clip(chance, 0, 0.999)))
        return -np.expm1(out).astype(np.float32)

    def visits(self):
        """[areas] log(1 + records in the last two years)."""
        return np.log1p(np.bincount(self.of, np.expm1(self.effort[:, 1])))


def inside(table, blur):
    """Records placed well enough to name an area. An unknown accuracy counts as good, as it does on the pages."""
    return table[~(table.blur.fillna(0) > blur)]


def top_hits(score, known, hit, k=TOP):
    """[species] of the k best areas where it isn't known, the share where it turned up."""
    s = np.where(known, -np.inf, score)
    top = np.argpartition(-s, k, 0)[:k]
    return np.take_along_axis(hit & ~known, top, 0).mean(0)


def chances(areas, species):
    """[pages, species] round 2's model, trained on what turned up in 2025-26, on every record so far; kept on disk."""
    path = areas.dir / "chance.npy"
    if not path.exists():
        np.save(path, M.predict(M.fit(M.Pages(TEST[0])), M.Pages(CUT)))
    return np.load(path, mmap_mode="r")[:, np.searchsorted(areas.species, species)]


def likely(areas, chance):
    """[areas, species] the score: the chance that at least one page of the area gets the species."""
    return areas.any(chance)


def neighbours(areas, records, species, lists, km=60):
    """[areas, species] log share of the lists nearby that hold the species: the rival. `records` as in matrix();
    `lists`: {area id: species recorded there}, for every area in the country."""
    ids = np.union1d(lists.index.to_numpy(), area_of(records.lat, records.lng))
    size = lists.reindex(ids).fillna(1).to_numpy()
    has = np.zeros((len(ids), len(species)), np.float32)
    has[np.searchsorted(ids, area_of(records.lat, records.lng)), np.searchsorted(species, records.species)] = 1
    d = np.sqrt(((positions(areas.ids)[:, None] - positions(ids)[None]) ** 2).sum(2))
    w = np.where(d < 1, 0, np.exp(-0.5 * (d / km) ** 2))
    return np.log((w @ has + has.sum(0) / size.sum()) / (w @ size + 1)[:, None])
