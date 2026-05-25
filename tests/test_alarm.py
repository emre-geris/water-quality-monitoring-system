"""wq.alarm davranış-kilidi testleri — 14/01 composite + lab_bonus + assign_level.

Notebook formülünün regresyona karşı korunması: composite skor, sensor-health gating,
lab_bonus tier'ları, consensus boost hiyerarşisi ve alarm seviye sınırları.
"""
import numpy as np
import pytest

from wq.alarm import (
    lab_bonus_score,
    consensus_boost,
    composite_score,
    assign_alarm_level,
)


# ---------------------------------------------------------------- composite_score
def test_composite_pure_anomaly_no_boost():
    # anomaly_base=60, sağlık tam → 60; boost yok → composite 60 (Uyarı bandı).
    assert composite_score(60.0, 1.0) == 60.0


def test_composite_health_weight_scales_anomaly():
    # sensor_health_weight=0.5 anomaly katkısını yarıya indirir.
    assert composite_score(60.0, 0.5) == 30.0


def test_composite_health_gated_zeros_anomaly_keeps_boosts():
    # Failed sensör (health_gated) → anomali katkısı 0; cause/wqi boost'ları KORUNUR.
    s = composite_score(60.0, 1.0, cause_boost=15, wqi_boost=10, health_gated=True)
    assert s == 25.0


def test_composite_clips_at_100():
    # Tüm bileşenler birikip 100'ü aşsa bile clip(0,100).
    s = composite_score(60.0, 1.0, cause_boost=20, wqi_boost=15,
                        consensus_boost=20, lab_bonus=90)
    assert s == 100.0


def test_composite_clips_at_zero():
    # Negatif boost (sensor_drift -10) anomali yokken skoru 0 altına itemez.
    s = composite_score(0.0, 1.0, cause_boost=-10)
    assert s == 0.0


def test_composite_six_components_sum(ew):
    # 6-bileşen toplamı: anom_eff(45) + cause(15) + wqi(10) + consensus(8) + lab(20) = 98.
    s = composite_score(45.0, 1.0, cause_boost=15, wqi_boost=10,
                        consensus_boost=8, lab_bonus=20)
    assert s == pytest.approx(98.0)


# ---------------------------------------------------------------- lab_bonus_score
@pytest.mark.parametrize("ratio,expected_key", [
    (150.0, "lab_bonus_catastrophic_score"),   # ≥100×
    (100.0, "lab_bonus_catastrophic_score"),   # tam sınır dahil
    (50.0,  "lab_bonus_severe_score"),         # ≥10×
    (10.0,  "lab_bonus_severe_score"),
    (7.0,   "lab_bonus_high_score"),           # ≥5×
    (5.0,   "lab_bonus_high_score"),
    (3.0,   "lab_bonus_moderate_score"),       # ≥2×
    (2.0,   "lab_bonus_moderate_score"),
])
def test_lab_bonus_tiers(ratio, expected_key, ew):
    assert lab_bonus_score(ratio, ew) == float(ew[expected_key])


@pytest.mark.parametrize("ratio", [1.9, 1.0, 0.5, 0.0])
def test_lab_bonus_below_threshold_zero(ratio, ew):
    assert lab_bonus_score(ratio, ew) == 0.0


@pytest.mark.parametrize("ratio", [np.nan, None, -3.0])
def test_lab_bonus_invalid_zero(ratio, ew):
    # NaN / None / negatif oran → 0 (sansürlü veya geçersiz numune).
    assert lab_bonus_score(ratio, ew) == 0.0


# ---------------------------------------------------------------- consensus_boost
@pytest.mark.parametrize("n,expected", [
    (0, 0.0), (1, 0.0), (2, 8.0), (3, 15.0), (4, 20.0), (5, 20.0),
])
def test_consensus_boost_hierarchy(n, expected, ew):
    # 5 parametre → en yüksek geçerli eşik (4) puanı; eşik altı → 0.
    assert consensus_boost(n, ew['consensus_boost_thresholds']) == expected


# ---------------------------------------------------------------- assign_alarm_level
@pytest.mark.parametrize("score,expected", [
    (0.0,   'Yok'),
    (29.9,  'Yok'),
    (30.0,  'Gözlem'),    # alt sınır dahil
    (49.9,  'Gözlem'),
    (50.0,  'Uyarı'),
    (69.9,  'Uyarı'),
    (70.0,  'Alarm'),
    (84.9,  'Alarm'),
    (85.0,  'Acil Durum'),
    (100.0, 'Acil Durum'),
])
def test_assign_alarm_level_boundaries(score, expected, ew):
    # Yarı-açık aralık [lo, hi) sınırları — kalibrasyon eşikleri config'ten.
    assert assign_alarm_level(score, ew['alarm_levels']) == expected


def test_assign_alarm_level_out_of_range_defaults_yok(ew):
    # Tanımlı aralık dışı (negatif / >100) → güvenli 'Yok'.
    assert assign_alarm_level(-5.0, ew['alarm_levels']) == 'Yok'
    assert assign_alarm_level(200.0, ew['alarm_levels']) == 'Yok'


# ---------------------------------------------------------------- integration
def test_storm_day_reaches_alert(ew):
    # Gerçekçi storm günü: RZ+STL flag, storm-mode, cause=storm, WQI bozulmuş →
    # composite Alarm seviyesine ulaşmalı (14/01 senaryosu).
    from wq.anomaly import anomaly_vote
    from wq.cause import cause_boost as cb
    vote = anomaly_vote({'robust_z': 1, 'stl_residual': 1}, storm_mode=1,
                        weights=ew['anomaly_vote_weights'],
                        weights_storm=ew['anomaly_vote_weights_storm'])
    s = composite_score(vote * 60, 1.0,
                       cause_boost=cb('storm', ew['cause_boost']),
                       wqi_boost=ew['wqi_boost']['Olay/Storm Bandı'])
    assert assign_alarm_level(s, ew['alarm_levels']) in ('Alarm', 'Acil Durum')


def test_gold_king_lab_only_emergency(ew):
    # Gold King senaryosu: IV sensör yok (anomaly_base=0) ama katastrofik lab →
    # lab_bonus tek başına Acil Durum garantilemeli (14/01 audit Faz A4 hedefi).
    lab = lab_bonus_score(500.0, ew)   # >100× CCC
    s = composite_score(0.0, 1.0, lab_bonus=lab)
    assert assign_alarm_level(s, ew['alarm_levels']) == 'Acil Durum'
