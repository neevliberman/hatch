import base64
import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pipeline.journal import pack as P  # noqa: E402
from pipeline.journal.box import pack, unpack  # noqa: E402
from pipeline.journal.inputs import cast_rows, night_lines  # noqa: E402

DATA = ROOT / "public/journal/data"


def test_box_writes_the_bytes_the_page_reads():
    """The same file as in src/journal/data/data.test.ts."""
    b = pack({"a": "é"}, p=("u8", [1, 2, 255]), d=("d8", [5, 2, 3]), e=("d16", [25, 809, 793]), f=("u32", [70000]))
    ts = (ROOT / "src/journal/data/data.test.ts").read_text()
    assert base64.b64encode(b).decode() in ts
    meta, a = unpack(b)
    assert meta == {"a": "é"} and a["d"].tolist() == [5, 2, 3] and a["e"].tolist() == [25, 809, 793]


def test_seen_lately_counts_only_near_and_recent():
    q = np.zeros((20, 2, 1), np.uint8)
    q[:16] = 200  # sixteen species expected, all the same
    args = (q, [100, 130], np.array([43.0]), np.array([-89.0]))
    hit = P.seen_lately(*args, np.array([0, 1, 17]), np.array([43.1, 45.0, 43.0]), np.array([-89.0] * 3), np.array([95, 95, 95]))
    assert hit[:, 0].tolist() == [round(255 / 16), 0]  # one of sixteen near, one too far, one not expected; three weeks on, none


def test_after_dark_only_the_night_insects_count():
    q = np.zeros((6, 2, 1), np.uint8)
    q[:4] = 200
    q[4] = 10  # hardly expected at all
    # photographed: a day insect, two of the three likely night insects, and the unlikely one
    raw = P.after_dark(q, [100, 130], np.array([43.0]), np.array([-89.0]), np.array([0, 1, 3, 4]), np.full(4, 43.1), np.full(4, -89.0), np.full(4, 95), np.array([1, 2, 3, 4]))
    meta, a = unpack(raw)
    assert a["seen"].tolist() == [round(255 * 2 / 3), 0] and sum(meta["weeks"]) == 3
    assert unpack(P.after_dark(q[:, :1], [100], np.array([43.0]), np.array([-89.0]), np.array([1]), np.array([43.1]), np.array([-89.0]), np.array([95]), np.array([1, 2])))[1]["seen"].tolist() == [0]


def test_shipped_files_are_whole():
    meta, a = unpack((DATA / "map.bin").read_bytes())
    S, T, C = len(meta["species"]), len(meta["days"]), len(a["cell_y"])
    assert [s[0] for s in meta["species"]] == cast_rows()
    assert len(a["seen"]) == T * C and len(a["firsts"]) == C
    assert len(unpack((DATA / "night.bin").read_bytes())[1]["seen"]) == T * C
    assert len(list((DATA / "cell").iterdir())) == C and len(list((DATA / "species").iterdir())) == S
    assert sorted(p.stem for p in (DATA / "place").iterdir()) == sorted(meta["squares"])
    assert len(list((DATA / "dots").iterdir())) == len(meta["dots"])
    assert len(unpack((DATA / "species/0.bin").read_bytes())[1]["share"]) == T * C
    assert max(p.stat().st_size for p in (DATA / "place").iterdir()) < 400_000


def test_every_landing_spot_counts_every_photo_near_it():
    rng = np.random.default_rng(0)
    n = 4000
    lat, lng, doy, sp = rng.uniform(42, 44, n), rng.uniform(-90, -88, n), rng.integers(1, 366, n), rng.integers(0, 5, n)
    j, i = 13, 17  # the square from 43.0 N, 89.0 W
    raw = P.place(j, i, 5, np.array([43.2]), np.array([-88.8]), sp, lat, lng, doy, [])
    meta, a = unpack(raw)
    s, nn, w, e = meta["box"]
    y, x = s + (nn - s) * a["y"] / 255, w + (e - w) * a["x"] / 255
    for la, lo in ((43.01, -88.99), (43.49, -88.51), (43.25, -88.7)):
        want = (P.dist2(lat, lng, la, lo) < P.NEAR ** 2).sum()
        assert abs((P.dist2(y, x, la, lo) < P.NEAR ** 2).sum() - want) <= max(2, 0.03 * want)
    assert a["count"].sum() == len(a["day"])


def test_a_protected_species_is_never_predicted():
    import numpy as np
    import pytest

    from pipeline.journal.pack import check

    photos = {"row": np.array([0]), "lat": np.array([43.0]), "lng": np.array([-89.0]), "doy": np.array([190])}
    pages = {"species": [[48662, "Danaus plexippus", "Monarch", 1]], "pages": [{"likely": [], "rare": [[0, 0.5]]}]}
    check(pages, [0], [{}], photos, [])
    with pytest.raises(ValueError, match="protected"):
        check(pages, [0], [{}], photos, [48662])
    with pytest.raises(ValueError, match="no day"):
        check(pages, [0], [{}], {**photos, "doy": np.array([0])}, [])


def test_predictions_that_came_true():
    pages = [{"likely": [[0, 0.5]], "rare": [[1, 0.1]], "found": [[2, "2027-01-03", 0.29], [3, "2026-12-13", 0.4]]}]
    line = {0: 7, 1: -1, 2: 9, 3: -1}.get  # insects 1 and 3 are not drawn
    assert P.came_true(pages, 2026, line, [[43.1, -89.4]]) == ([[43.1, -89.4, 9, 29, 368]], [1, 2])


def test_regional_is_the_mean_share():
    q = np.array([[[255, 0]], [[0, 0]]], np.uint8)  # one species certain in one of two cells, one nowhere
    r = P.regional(q)
    assert abs(10 ** (r[0, 0] / 255 * 5 - 5) - 0.5) < 0.02 and r[1, 0] == 0


def test_needs_counts_each_group_in_its_square():
    from pipeline.journal import needs as N

    group = np.array(["p", "0.0", "0.0", "0.x", "p"])
    lat, lng = np.array([43.0, 43.0, 43.0, 43.0, 60.0]), np.array([-89.0] * 5)  # the last is off the map
    meta, a = unpack(N.build(group, lat, lng, 0))
    assert meta["across"] == N.ACROSS and a["rows"].sum() == 1
    assert a["looked"].tolist() == [3] and a["milkweed"].tolist() == [2] and a["insect"].tolist() == [1] and a["aster"].tolist() == [0]
