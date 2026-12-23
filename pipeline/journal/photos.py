"""Every photo this year of the drawn insects, for the packer: one row per photo, no cap.

Same photos as the live dots (weekly.py): research grade, openly licensed, seven states, one per person, species, map
cell and day. A protected insect's photo is moved to a random spot in its ~17 km hexagon, so counts and washes stay
right and nobody can be led to the insect.
"""
import h3
import numpy as np
import pandas as pd

from pipeline.journal.protected import protected
from pipeline.pages.config import RES


def scatter(lat, lng, seed=0):
    """Each point moved to a random spot in its own hexagon."""
    rng = np.random.default_rng(seed)
    out = np.empty((len(lat), 2))
    for i, cell in enumerate(h3.latlng_to_cell(a, b, RES) for a, b in zip(lat, lng)):
        corners = np.array(h3.cell_to_boundary(cell))
        while True:
            p = rng.uniform(corners.min(0), corners.max(0))
            if h3.latlng_to_cell(*p, RES) == cell:
                out[i] = p
                break
    return out


def drawn_photos(photos, taxa):
    """`photos`: weekly.label_photos' table, already cut to the seven states. `taxa`: {row in species.json: taxon id}
    of the drawn insects. -> DataFrame row, lat, lng, doy, by day."""
    p = photos[photos.label.isin(taxa)]
    p = pd.DataFrame({"row": p.label.astype("int64"), "lat": p.lat, "lng": p.lng, "doy": p.doy.astype("int16")})
    p = p.reset_index(drop=True)
    hide = p.row.map(taxa).isin(protected()).to_numpy()
    if hide.any():
        p.loc[hide, ["lat", "lng"]] = scatter(p.lat[hide], p.lng[hide])
    # Shuffled within a day, so a row's place says nothing about when it was uploaded.
    return p.sample(frac=1, random_state=0).sort_values("doy", kind="stable").reset_index(drop=True)
