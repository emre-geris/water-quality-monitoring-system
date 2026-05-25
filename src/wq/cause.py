"""wq.cause — Faz 11 sebep atribüsyonu → alarm boost eşlemesi.

Hiyerarşik kural-tabanlı atribüsyonun TAM motoru notebook 11/01'de kalır
(çok sayıda hidrolojik/meteorolojik girdi + neighborhood lookback gerektirir).
Burada alarm/dashboard yolunun ihtiyaç duyduğu saf parça: primary_cause etiketinin
14/01'deki `cause_boost` puanına çevrilmesi.
"""


def cause_boost(primary_cause, boost_map):
    """primary_cause etiketini boost puanına çevir. 14/01 `cause_boost_score` ile birebir.

    primary_cause: Faz 11 atanan etiket (örn. 'storm', 'lab_confirmed', 'unknown').
    boost_map: config.EARLY_WARNING['cause_boost'] sözlüğü.
    Bilinmeyen / None sebep → 0.0 (notebook `.map(...).fillna(0)` davranışı).
    sensor_drift gibi negatif boost'lar (-10) korunur.
    """
    if primary_cause is None:
        return 0.0
    return float(boost_map.get(primary_cause, 0.0))
