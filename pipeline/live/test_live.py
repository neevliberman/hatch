"""Offline tests for the live pipeline's pure helpers: python3 -m pytest pipeline/live"""
import datetime as dt
import json
import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from live import build_live as L  # noqa: E402

HERE = Path(__file__).resolve().parent


def test_day_index_matches_daymet_convention():
    assert L.day_index(dt.date(2027, 3, 1)) == 59          # model window starts at index 59 (fit.model.D0)
    assert L.day_index(dt.date(2028, 2, 29)) == 59         # leap year: 29 Feb takes index 59, as in Daymet
    assert L.day_index(dt.date(2027, 1, 1)) == 0


def test_first_reach_is_one_based_and_caps():
    cdf = np.linspace(0, 1, 365)
    got = L.first_reach(cdf, [0.5], max_doy=365)
    assert got == [int(np.searchsorted(cdf, 0.5)) + 1]
    assert L.first_reach(np.zeros(365), [0.5]) == [None]
    assert L.first_reach(cdf, [0.99], max_doy=100) == [None]


def test_fill_gaps_interpolates_and_keeps_empty_rows():
    x = np.array([[1, np.nan, 3, np.nan], [np.nan] * 4])
    y = L.fill_gaps(x)
    assert y[0][:3].tolist() == [1, 2, 3] and np.isnan(y[0][3])   # a missing last day is not invented
    assert np.isnan(y[1]).all()


def test_ensemble_summary_median_and_honest_range():
    days = np.array([[[150, 160]], [[152, 162]], [[154, np.inf]]], float)  # 3 members, 1 cell, 2 quantiles
    med, lo, hi = L.ensemble_summary(days, [0.0])
    assert med == [[152, 162]]
    assert lo[0][0] <= 152 <= hi[0][0]
    # a date fixed by real weather (every member agrees) still gets the model's past error as its range
    fixed = np.full((4, 1, 1), 170.0)
    med, lo, hi = L.ensemble_summary(fixed, [-6, -2, 0, 3, 5])
    assert med == [[170]] and lo[0][0] < 170 < hi[0][0]
    # "never" for most members -> null, and no range around it
    never = np.array([[[np.inf]], [[np.inf]], [[200]]], float)
    med, lo, hi = L.ensemble_summary(never, [0.0])
    assert med == [[None]] and lo == [[None]] and hi == [[None]]


def test_ensemble_summary_per_quantile_errors():
    days = np.full((2, 1, 2), 150.0)
    med, lo, hi = L.ensemble_summary(days, [[10, -10], [10, -10]])   # onset-style error late, peak-style early
    assert lo[0] == [160, 140] and hi[0] == [160, 140]


def test_season_window():
    assert not L.in_season(dt.date(2027, 3, 1), 2027)      # nothing observed yet on 1 March
    assert L.in_season(dt.date(2027, 3, 2), 2027)
    assert L.in_season(dt.date(2027, 10, 7), 2027)
    assert not L.in_season(dt.date(2027, 10, 8), 2027)


def test_static_inputs_match_the_replay_cells():
    cells = json.loads(L.REPLAY.read_text())["cells"]
    off = json.loads((HERE / "prism_offsets.json").read_text())
    assert off["cells"] == cells
    a = np.array(off["offsets"])
    assert a.shape == (len(cells), 12, 2) and np.abs(a).max() < 6
    eff = json.loads((HERE / "effort_profile.json").read_text())
    prof = np.array(eff["profile"])
    assert prof.shape == (7, 365) and (prof > 0).all()


def test_prism_high_is_filed_on_the_next_acis_date(monkeypatch):
    """PRISM's day ends at 7 am, so ACIS files the afternoon high of day D under D + 1 (the low under D). prism_point
    must hand back each weather day's own high, so the live job banks an afternoon's warmth on the day it happened."""
    from live import sources
    calls = []

    def acis(lat, lng, s, e):              # stand-in feed: low = 10 + day, high = 20 + day, by ACIS date from 1 May
        calls.append((s, e))
        k = np.arange((s - dt.date(2026, 5, 1)).days, (e - dt.date(2026, 5, 1)).days + 1, dtype=float)
        return 10 + k, 20 + k
    monkeypatch.setattr(sources, "prism_acis", acis)
    tmin, tmax = sources.prism_point(40.0, -88.0, dt.date(2026, 5, 1), dt.date(2026, 5, 3))
    assert calls == [(dt.date(2026, 5, 1), dt.date(2026, 5, 4))]      # one ACIS date past the last weather day
    assert tmin.tolist() == [10, 11, 12]                              # lows as filed
    assert tmax.tolist() == [21, 22, 23]                              # highs from the next ACIS date


def test_newest_weather_day_waits_for_the_next_prism_date(monkeypatch):
    """With ACIS posted through 20 May, 20 May's high is not known yet: the newest full weather day is 19 May."""
    from live import sources
    posted = dt.date(2026, 5, 20)

    def acis(lat, lng, s, e):
        n = (e - s).days + 1
        ok = np.array([s + dt.timedelta(days=i) <= posted for i in range(n)])
        return np.where(ok, 10.0, np.nan), np.where(ok, 20.0, np.nan)
    monkeypatch.setattr(sources, "prism_acis", acis)
    assert L.last_prism_day(dt.date(2026, 5, 22)) == dt.date(2026, 5, 19)
    tmin, tmax = sources.prism_point(40.0, -88.0, dt.date(2026, 5, 18), posted)
    assert not np.isnan(tmin).any() and np.isnan(tmax[-1]) and not np.isnan(tmax[:-1]).any()


def test_backtest_lag_matches_the_live_job(monkeypatch):
    """On a morning when ACIS has PRISM through two days ago (24 Oct 2026, 08:35Z: data through 22 Oct), the newest
    weather day the live job can use is PRISM_LAG_DAYS back; rehearse.py and leadtime.py use the same lag."""
    from live import sources
    today = dt.date(2026, 10, 24)

    def acis(lat, lng, s, e):
        n = (e - s).days + 1
        ok = np.array([s + dt.timedelta(days=i) <= today - dt.timedelta(days=2) for i in range(n)])
        return np.where(ok, 10.0, np.nan), np.where(ok, 20.0, np.nan)
    monkeypatch.setattr(sources, "prism_acis", acis)
    assert L.last_prism_day(today) == today - dt.timedelta(days=L.PRISM_LAG_DAYS)


@pytest.mark.parametrize("trouble", ["down", "short", "nonsense"])
def test_a_night_without_the_7_day_forecast_still_goes_out(monkeypatch, capsys, trouble):
    """Open-Meteo down, too short or absurd: the night runs on observed weather then past years, exactly as if no forecast
    had been asked for, and says so."""
    cells = json.loads((L.HERE / "prism_offsets.json").read_text())["cells"]
    years, n = np.array([2015, 2016]), len(cells)
    base = np.random.default_rng(0).uniform(5, 15, (n, 2, 365))
    monkeypatch.setattr(L, "temperature_cube", lambda *a: (None, years, base, base + 10))
    monkeypatch.setattr(L, "observed", lambda c, start, as_of, off: (np.full((n, (as_of - start).days + 1), 8.0),
                                                                    np.full((n, (as_of - start).days + 1), 20.0), 0))

    def open_meteo(clat, clng, start, end):
        if trouble == "down":
            raise RuntimeError("failed after 5 tries")
        lo = np.full((n, L.FORECAST_DAYS), 9.0 if trouble == "short" else 900.0)
        if trouble == "short":
            lo[3, 1:] = np.nan
        return lo, lo + 10
    monkeypatch.setattr(L.sources, "open_meteo", open_meteo)
    as_of = dt.date(2027, 5, 14)
    got, plain = L.weather(2027, as_of, True, cells), L.weather(2027, as_of, False, cells)
    assert "::warning::no 7-day forecast tonight" in capsys.readouterr().out
    assert got["forecast_days"] == 0 and got["f_end"] == as_of and got["use_forecast"]
    np.testing.assert_array_equal(got["incs"], plain["incs"])


def test_a_stalled_weather_feed_stops_the_nightly_run(monkeypatch, tmp_path):
    """PRISM answering but 5 days behind is an outage: nothing is written, so the alarm opens and the last file stands."""
    monkeypatch.setattr(L, "in_season", lambda *a: True)
    monkeypatch.setattr(L, "last_prism_day", lambda t: t - dt.timedelta(days=5))
    with pytest.raises(SystemExit, match="stopped updating"):
        L.main(["--auto", "--out", str(tmp_path / "latest.json")])
    assert not (tmp_path / "latest.json").exists()
