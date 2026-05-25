"""wq.cause davranış-kilidi testleri — primary_cause → boost eşlemesi (14/01)."""
import pytest

from wq.cause import cause_boost


def test_cause_boost_known_categories(ew):
    bm = ew['cause_boost']
    assert cause_boost('lab_confirmed', bm) == float(bm['lab_confirmed'])
    assert cause_boost('storm', bm) == float(bm['storm'])
    assert cause_boost('chronic_impaired', bm) == float(bm['chronic_impaired'])


def test_cause_boost_sensor_drift_penalty(ew):
    # sensor_drift negatif boost (-10) — sensör sorunu, gerçek olay değil.
    assert cause_boost('sensor_drift', ew['cause_boost']) == -10.0


def test_cause_boost_unknown_zero(ew):
    assert cause_boost('unknown', ew['cause_boost']) == 0.0


def test_cause_boost_unmapped_label_zero(ew):
    # Sözlükte olmayan etiket → 0 (notebook .map().fillna(0)).
    assert cause_boost('nonexistent_cause', ew['cause_boost']) == 0.0


def test_cause_boost_none_zero(ew):
    # primary_cause NaN/None → 0.
    assert cause_boost(None, ew['cause_boost']) == 0.0
