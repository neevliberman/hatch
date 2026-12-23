"""python3 -m pytest pipeline/pages"""
import numpy as np

from pipeline.pages.score import effort_groups, matched_auc, page_hits


def test_page_hits_skips_species_already_recorded():
    score = np.array([[9.0, 8, 7, 1]])
    known = np.array([[True, False, False, False]])
    hit = np.array([[False, True, False, True]])
    assert page_hits(score, hit, known, k=2)[0] == 0.5  # picks species 1 (found) and 2 (not), never 0


def test_matched_auc_gives_no_credit_for_guessing_the_busy_pages():
    rng = np.random.default_rng(0)
    effort = np.arange(4000)
    hit = rng.random(4000) < effort / 4000
    known = np.zeros(4000, bool)
    group = effort_groups(effort)
    assert matched_auc(effort.astype(float), hit, known, np.zeros(4000, int)) > 0.8  # unmatched, effort looks clever
    assert matched_auc(effort.astype(float), hit, known, group) < 0.6  # a little is left inside each group
    assert matched_auc(hit.astype(float), hit, known, group) == 1


def test_matched_auc_needs_both_kinds_of_page():
    assert np.isnan(matched_auc(np.ones(4), np.zeros(4, bool), np.zeros(4, bool), np.zeros(4, int)))
