import h3
import pandas as pd

from pipeline.journal.refresh import came_true, score
from pipeline.pages.config import RES

HERE, THERE = h3.latlng_to_cell(43.0, -89.4, RES), h3.latlng_to_cell(41.9, -87.6, RES)
PAGES = {"through": "2026-11-27", "species": [[10, "a", None, 9], [20, "b", None, 9], [30, "c", None, 9]],
         "pages": [{"h": HERE, "inked": 5, "likely": [[0, 0.9], [1, 0.5]], "rare": [[2, 0.1]]},
                   {"h": THERE, "inked": 5, "likely": [[0, 0.8]], "rare": []}]}


def photos(*rows):
    return pd.DataFrame(rows, columns=["day", "lat", "lng", "species"])


def test_a_photo_turns_a_prediction_into_a_find_on_its_own_page_only():
    out = came_true(PAGES, photos(("2027-05-09", 43.0, -89.4, 10), ("2027-05-02", 43.0, -89.4, 10), ("2027-06-01", 43.0, -89.4, 99)))
    assert out["pages"][0] == {"h": HERE, "inked": 5, "likely": [[1, 0.5]], "rare": [[2, 0.1]], "found": [[0, "2027-05-02", PAGES["pages"][0]["likely"][0][1]]]}
    assert out["pages"][1] == {**PAGES["pages"][1], "found": []}
    assert score(out) == (1, 4)


def test_photos_from_before_the_prediction_do_not_count():
    assert score(came_true(PAGES, photos(("2026-11-27", 43.0, -89.4, 10))))[0] == 0
    assert score(came_true(PAGES, photos()))[0] == 0


def test_a_find_is_never_forgotten():
    once = came_true(PAGES, photos(("2027-05-02", 43.0, -89.4, 10)))
    again = came_true(once, photos(("2028-06-01", 43.0, -89.4, 30)))
    assert [f[0] for f in again["pages"][0]["found"]] == [0, 2] and score(again) == (2, 4)
