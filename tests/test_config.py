"""config.py yapısal değişmezleri + paylaşılan yardımcılar (haversine, assign_regime).

Bu testler config'in "tek doğruluk kaynağı" sözleşmesini korur: alarm seviyeleri 0-100'ü
boşluksuz/örtüşmesiz kaplamalı, oy ağırlıkları ~1.0 toplamalı, lab_bonus tier'ları monoton
artmalı. Sabit bir değer yanlışlıkla bozulursa test kırmızıya döner.
"""
import math

import numpy as np
import pytest


# ---------------------------------------------------------------- haversine_km
def test_haversine_zero_distance(config):
    assert config.haversine_km(40.0, -105.0, 40.0, -105.0) == pytest.approx(0.0, abs=1e-9)


def test_haversine_known_distance(config):
    # 1° enlem ≈ 111 km (büyük-çember).
    d = config.haversine_km(40.0, -105.0, 41.0, -105.0)
    assert d == pytest.approx(111.19, abs=1.0)


def test_haversine_symmetric(config):
    a = config.haversine_km(37.0, -107.8, 36.7, -108.2)
    b = config.haversine_km(36.7, -108.2, 37.0, -107.8)
    assert a == pytest.approx(b)


def test_haversine_vectorized(config):
    lats = np.array([40.0, 41.0])
    out = config.haversine_km(40.0, -105.0, lats, -105.0)
    assert out[0] == pytest.approx(0.0, abs=1e-9)
    assert out[1] == pytest.approx(111.19, abs=1.0)


# ---------------------------------------------------------------- assign_regime
@pytest.mark.parametrize("month,expected", [
    (3, 'Kar erimesi'), (6, 'Kar erimesi'),
    (7, 'Muson'), (9, 'Muson'),
    (10, 'Taban akışı'), (1, 'Taban akışı'), (2, 'Taban akışı'),
])
def test_assign_regime(config, month, expected):
    assert config.assign_regime(month) == expected


def test_assign_regime_covers_all_months(config):
    # 12 ayın tamamı bir rejime atanmalı (boşluk yok).
    labels = {config.assign_regime(m) for m in range(1, 13)}
    assert labels == set(config.SEASONAL_REGIMES.keys())


def test_seasonal_regimes_partition(config):
    # Rejimler ayları tam bölmeli: örtüşme yok + 1-12 tam kaplama.
    all_months = []
    for months in config.SEASONAL_REGIMES.values():
        all_months.extend(months)
    assert sorted(all_months) == list(range(1, 13))
    assert len(all_months) == 12   # örtüşme yok


# ---------------------------------------------------------------- EARLY_WARNING invariants
def test_alarm_levels_cover_0_100_contiguous(ew):
    # Seviye aralıkları boşluksuz ve örtüşmesiz: her bandın hi'si bir sonrakinin lo'su.
    levels = ew['alarm_levels']
    assert levels[0][1] == 0           # ilk lo = 0
    assert levels[-1][2] >= 100        # son hi ≥ 100
    for (_, _, hi_prev), (_, lo_next, _) in zip(levels, levels[1:]):
        assert hi_prev == lo_next


def test_vote_weights_sum_to_one(ew):
    assert sum(ew['anomaly_vote_weights'].values()) == pytest.approx(1.0)
    assert sum(ew['anomaly_vote_weights_storm'].values()) == pytest.approx(1.0)


def test_vote_weights_same_keys(ew):
    # Default ve storm ağırlık sözlükleri aynı 5 yöntemi içermeli.
    assert set(ew['anomaly_vote_weights']) == set(ew['anomaly_vote_weights_storm'])


def test_storm_mode_rz_dominant(ew):
    # Storm modunda robust_z ağırlığı default'tan yüksek (driver-aware tasarım).
    assert (ew['anomaly_vote_weights_storm']['robust_z']
            > ew['anomaly_vote_weights']['robust_z'])


def test_lab_bonus_tiers_monotonic(ew):
    # Oran arttıkça puan artmalı (katastrofik > severe > high > moderate).
    ratios = [ew['lab_bonus_moderate_ratio'], ew['lab_bonus_high_ratio'],
              ew['lab_bonus_severe_ratio'], ew['lab_bonus_catastrophic_ratio']]
    scores = [ew['lab_bonus_moderate_score'], ew['lab_bonus_high_score'],
              ew['lab_bonus_severe_score'], ew['lab_bonus_catastrophic_score']]
    assert ratios == sorted(ratios)
    assert scores == sorted(scores)
