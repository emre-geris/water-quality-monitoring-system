"""wq — USGS Su Kalitesi Erken Uyarı sisteminin çekirdek mantığı.

Bu paket, Faz 10 (anomali), Faz 11 (sebep) ve Faz 14 (alarm composite) notebook'larındaki
skorlama mantığını **tek, test edilebilir ve import-edilebilir** saf fonksiyonlar hâlinde
toplar. Amaç: Faz 15 dashboard backend'inin (FastAPI) AYNI mantığı çağırması — notebook
hücrelerindeki formülleri yeniden implemente etmek zorunda kalmaması.

Tasarım ilkesi (config.py = tek doğruluk kaynağı):
    Bu modüllerdeki fonksiyonlar yalnızca ALGORİTMAYI içerir; eşik/ağırlık gibi SABİTLERİ
    parametre olarak alır. Çağıran taraf (notebook / dashboard) `config.EARLY_WARNING`
    sözlüğünü geçirir. Böylece sabitlerin tek kopyası config.py'de kalır.

Örnek:
    >>> import config
    >>> from wq import composite_score, assign_alarm_level
    >>> ew = config.EARLY_WARNING
    >>> s = composite_score(anomaly_base=42.0, sensor_health_weight=1.0,
    ...                      cause_boost=15, wqi_boost=10)
    >>> assign_alarm_level(s, ew['alarm_levels'])
    'Uyarı'
"""
from .anomaly import robust_z, mahalanobis_d2, anomaly_vote
from .cause import cause_boost
from .alarm import (lab_bonus_score, lab_tier_metric, consensus_boost,
                    composite_score, assign_alarm_level)

__version__ = "0.1.0"
__all__ = [
    "robust_z",
    "mahalanobis_d2",
    "anomaly_vote",
    "cause_boost",
    "lab_bonus_score",
    "lab_tier_metric",
    "consensus_boost",
    "composite_score",
    "assign_alarm_level",
]
