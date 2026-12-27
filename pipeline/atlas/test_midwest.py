"""No-network checks for the Midwest butterfly trends (midwest_published.py)."""
import json

from pipeline.atlas import midwest_published as M

SPECIES = json.loads(M.ATLAS.read_text())
STUDY = M.read()


def test_the_table_is_read_as_the_paper_counts_it():
    assert len(STUDY) == 136 and sum(t[3] for t in STUDY.values()) == 59  # "Fifty-nine out of 136 species (43%) declined"
    assert not any(t[1] > 0 for t in STUDY.values())  # "no species increased"
    assert STUDY["Danaus plexippus"] == [-1.4, -2.3, -0.3, 1] and STUDY["Papilio glaucus"] == [-0.6, -1.8, 0.4, 0]


def test_every_name_leads_to_its_own_butterfly():
    atlas = {s["name"] for s in SPECIES}
    assert set(M.SYNONYMS.values()) <= atlas and not set(M.SYNONYMS) & atlas
    assert set(M.SYNONYMS) | set(M.TOGETHER) | set(M.EXCLUDE) <= set(STUDY)
    t = M.match(STUDY, atlas)
    assert t["Argynnis cybele"] == ["mw", *STUDY["Speyeria cybele"]]
    assert t["Colias philodice"] == ["mw", -1.6, -3.8, -0.4, 1, "Orange Sulphur"]
    assert not {"Celastrina ladon", "Celastrina neglecta", "Limenitis arthemis astyanax", "Lethe eurydice / appalachia"} & set(t)


def test_what_ships_is_the_table():
    t = M.match(STUDY, {s["name"] for s in SPECIES})
    assert {s["name"]: s["trend"] for s in SPECIES if "trend" in s} == t and len(t) == 111
    assert all(s["order"] == "Lepidoptera" for s in SPECIES if "trend" in s)
    counts = json.loads(M.JOURNAL.read_text())
    assert counts and all(SPECIES[int(i)]["trend"][1:] == c for i, c in counts.items())
