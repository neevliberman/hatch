import h3
import numpy as np
import pandas as pd

from pipeline.journal.photos import drawn_photos
from pipeline.journal.protected import protected
from pipeline.pages.config import RES

MONARCH, EASTERN_COMMA = 48662, 52773


def table():
    rng = np.random.default_rng(1)
    n = 400
    return pd.DataFrame({"label": np.repeat([0, 5], n), "lat": np.tile(rng.uniform(41, 44, n), 2),
                         "lng": np.tile(rng.uniform(-91, -87, n), 2), "doy": np.tile(np.arange(n) % 365 + 1, 2)})


def page(p):
    return [h3.latlng_to_cell(a, b, RES) for a, b in zip(p.lat, p.lng)]


def test_the_monarch_is_protected():
    assert MONARCH in protected() and EASTERN_COMMA not in protected()


def test_nothing_is_lost_and_only_the_protected_move():
    src, out = table(), drawn_photos(table(), {0: MONARCH, 5: EASTERN_COMMA})
    assert len(out) == len(src) and list(out.columns) == ["row", "lat", "lng", "doy"]
    real = set(zip(src.lat, src.lng))
    moved = {t: np.mean([(a, b) not in real for a, b in zip(g.lat, g.lng)]) for t, g in out.groupby("row")}
    assert moved == {0: 1.0, 5: 0.0}


def test_a_moved_photo_stays_in_its_hexagon_and_on_its_day():
    src, out = table(), drawn_photos(table(), {0: MONARCH})
    a = sorted(zip(page(src[src.label == 0]), src.doy[src.label == 0]))
    assert a == sorted(zip(page(out), out.doy))
