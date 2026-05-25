"""wq.anomaly davranış-kilidi testleri — robust_z, mahalanobis_d2, anomaly_vote.

Notebook 10/01 (MAD robust-Z), 10/04 (Mahalanobis D²) ve 14/01 (driver-aware oy)
formüllerinin regresyona karşı korunması.
"""
import numpy as np
import pytest

from wq.anomaly import robust_z, mahalanobis_d2, anomaly_vote, MAD_TO_STD


# ---------------------------------------------------------------- robust_z
def test_robust_z_basic():
    # (10 - 4) / (1.4826 * 2) = 6 / 2.9652 ≈ 2.0235
    assert robust_z(10.0, 4.0, 2.0) == pytest.approx(6.0 / (MAD_TO_STD * 2.0))


def test_robust_z_zero_at_median():
    assert robust_z(4.0, 4.0, 2.0) == pytest.approx(0.0)


def test_robust_z_flatline_returns_nan():
    # MAD=0 (sabit seri) → sıfıra bölme koruması → NaN (10/01 md.where(md>0)).
    assert np.isnan(robust_z(5.0, 3.0, 0.0))


def test_robust_z_negative_mad_returns_nan():
    assert np.isnan(robust_z(5.0, 3.0, -1.0))


def test_robust_z_vectorized():
    vals = np.array([4.0, 10.0, -2.0])
    out = robust_z(vals, 4.0, 2.0)
    assert out[0] == pytest.approx(0.0)
    assert out[1] == pytest.approx(6.0 / (MAD_TO_STD * 2.0))
    assert out[2] == pytest.approx(-6.0 / (MAD_TO_STD * 2.0))


# ---------------------------------------------------------------- mahalanobis_d2
def test_mahalanobis_identity_cov_equals_squared_euclidean():
    # Σ⁻¹ = I → D² = ||x-μ||² = 3² + 4² = 25.
    x, mu = np.array([3.0, 4.0]), np.array([0.0, 0.0])
    assert mahalanobis_d2(x, mu, np.eye(2)) == pytest.approx(25.0)


def test_mahalanobis_zero_at_mean():
    x = np.array([1.5, 2.5, 3.5])
    assert mahalanobis_d2(x, x, np.eye(3)) == pytest.approx(0.0)


def test_mahalanobis_correlated_cov():
    # Korelasyonlu kovaryans: D² = diffᵀ Σ⁻¹ diff hesabı.
    cov = np.array([[2.0, 0.5], [0.5, 1.0]])
    cov_inv = np.linalg.inv(cov)
    x, mu = np.array([2.0, 1.0]), np.array([0.0, 0.0])
    expected = float(np.array([2.0, 1.0]) @ cov_inv @ np.array([2.0, 1.0]))
    assert mahalanobis_d2(x, mu, cov_inv) == pytest.approx(expected)


# ---------------------------------------------------------------- anomaly_vote
def test_anomaly_vote_default_weights(ew):
    # Sadece RZ flag, default mod → robust_z ağırlığı (0.35).
    v = anomaly_vote({'robust_z': 1}, storm_mode=0,
                     weights=ew['anomaly_vote_weights'],
                     weights_storm=ew['anomaly_vote_weights_storm'])
    assert v == pytest.approx(ew['anomaly_vote_weights']['robust_z'])


def test_anomaly_vote_storm_mode_rz_dominant(ew):
    # Storm modunda RZ ağırlığı yükselir (0.55 > 0.35) — driver-aware switching.
    v_default = anomaly_vote({'robust_z': 1}, storm_mode=0,
                             weights=ew['anomaly_vote_weights'],
                             weights_storm=ew['anomaly_vote_weights_storm'])
    v_storm = anomaly_vote({'robust_z': 1}, storm_mode=1,
                           weights=ew['anomaly_vote_weights'],
                           weights_storm=ew['anomaly_vote_weights_storm'])
    assert v_storm > v_default
    assert v_storm == pytest.approx(ew['anomaly_vote_weights_storm']['robust_z'])


def test_anomaly_vote_all_methods_sums_to_one(ew):
    # 5 yöntem de flag → ağırlıkların toplamı (≈1.0).
    flags = {m: 1 for m in ('robust_z', 'mahalanobis', 'isolation_forest',
                            'stl_residual', 'autoencoder')}
    v = anomaly_vote(flags, storm_mode=0,
                     weights=ew['anomaly_vote_weights'],
                     weights_storm=ew['anomaly_vote_weights_storm'])
    assert v == pytest.approx(sum(ew['anomaly_vote_weights'].values()))


def test_anomaly_vote_missing_method_treated_zero(ew):
    # Eksik yöntem anahtarı 0 kabul edilir (yöntem o gün veri bulamadı).
    v = anomaly_vote({}, storm_mode=0,
                     weights=ew['anomaly_vote_weights'],
                     weights_storm=ew['anomaly_vote_weights_storm'])
    assert v == 0.0
