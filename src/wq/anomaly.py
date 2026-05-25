"""wq.anomaly — Faz 10 anomali skorlama saf fonksiyonları.

Robust-Z (MAD tabanlı), Mahalanobis D² (robust kovaryans) ve 5-yöntem
driver-aware ağırlıklı oy birleştirme. Notebook'lardaki (10/01, 10/04, 14/01)
formüllerin birebir, test-edilebilir kopyası.

Tasarım ilkesi: eşik/ağırlık gibi SABİTLER parametre olarak gelir — kaynak
config.py'dir. Bu modül yalnız algoritmayı içerir, sabit barındırmaz.
"""
import numpy as np

# MAD → std ölçek faktörü (1/0.6745 ≈ 1.4826). Normal dağılımda 1.4826×MAD ≈ σ.
# Notebook 10/01 `denom = 1.4826 * mad` ifadesiyle birebir.
MAD_TO_STD = 1.4826


def robust_z(value, median, mad, scale=MAD_TO_STD):
    """Rejim-aware robust Z-skoru: (value − median) / (scale × MAD).

    MAD ≤ 0 (sabit/flatline seri) → NaN döner (10/01 `md.where(md > 0)` davranışı —
    sıfıra bölmeye karşı koruma). `value`, `median`, `mad` skaler veya np.ndarray olabilir.
    """
    mad = np.asarray(mad, dtype=float)
    denom = scale * np.where(mad > 0, mad, np.nan)
    return (np.asarray(value, dtype=float) - np.asarray(median, dtype=float)) / denom


def mahalanobis_d2(x, mu, cov_inv):
    """Mahalanobis D² = (x−μ)ᵀ Σ⁻¹ (x−μ). 10/04 `diff @ cov_inv @ diff` ile birebir.

    x, mu: shape (k,) — tek gözlem ve rejim-içi robust konum vektörü.
    cov_inv: shape (k, k) — robust precision matrisi (MinCovDet `precision_`).
    """
    diff = np.asarray(x, dtype=float) - np.asarray(mu, dtype=float)
    return float(diff @ np.asarray(cov_inv, dtype=float) @ diff)


# 5 yöntem ağırlık sözlüğü anahtarları (config.EARLY_WARNING['anomaly_vote_weights'] ile birebir)
VOTE_METHODS = ('robust_z', 'mahalanobis', 'isolation_forest', 'stl_residual', 'autoencoder')


def anomaly_vote(flags, storm_mode, weights, weights_storm):
    """5-yöntem driver-aware ağırlıklı oy skoru. 14/01 `anomaly_vote` cell mantığı.

    flags: dict {method_name: 0/1}. Eksik yöntem 0 kabul edilir (yöntem o gün veri bulamadı).
    storm_mode: bool/int — True ise storm ağırlıkları (RZ-dominant), değilse default.
    weights / weights_storm: dict {method_name: weight} (config'ten geçirilir).
    Döner: float oy skoru (ağırlık toplamı 1.0 olduğundan ~[0, 1]).
    """
    w = weights_storm if storm_mode else weights
    total = 0.0
    for m in VOTE_METHODS:
        total += float(w.get(m, 0.0)) * float(flags.get(m, 0) or 0)
    return total
