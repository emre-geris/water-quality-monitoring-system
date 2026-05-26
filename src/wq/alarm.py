"""wq.alarm — Faz 14 kompozit alarm motoru saf fonksiyonları.

6-bileşen composite skor + alarm seviye eşlemesi. Notebook 14/01'in `composite`
hücresi + lab_bonus hücresi + `assign_level` mantığının birebir, test-edilebilir kopyası.
Faz 15 dashboard backend'i "canlı alarm" için bu fonksiyonları çağırır — formülü
yeniden implemente etmek zorunda kalmaz.

Formül (14/01, 2026-05-22 audit Faz A4 additive lab_bonus sonrası):
    anom_eff  = 0 (health_gated)  ya da  anomaly_base × sensor_health_weight
    composite = clip(anom_eff + cause_boost + wqi_boost + consensus_boost + lab_bonus, 0, 100)
"""
import numpy as np


def lab_bonus_score(metric, ew):
    """Lab tier metriğini additive bonus puanına çevir (14/01 lab_bonus tier mapper).

    metric: tier eşiklerine karşılaştırılan değer. audit-RC (2026-05-26) sonrası bu MUTLAK
        CCC oranı DEĞİL, `lab_acute_factor` = window_ratio / chronic_baseline[site]'tir
        (change vs state — bkz. `lab_tier_metric`). Mutlak toksisite tabanı + acute hesabı
        çağıran tarafta (14/01 / `lab_tier_metric`) yapılır; bu fonksiyon saf eşik eşlemesidir.
    ew: config.EARLY_WARNING — tier eşik (`lab_bonus_*_ratio`) ve puanları (`lab_bonus_*_score`).
    Tier (yüksekten düşüğe): ≥100× → +90, ≥10× → +60, ≥5× → +40, ≥2× → +20, aksi → 0.
    """
    if metric is None or not np.isfinite(metric) or metric <= 0:
        return 0.0
    if metric >= ew['lab_bonus_catastrophic_ratio']:
        return float(ew['lab_bonus_catastrophic_score'])
    if metric >= ew['lab_bonus_severe_ratio']:
        return float(ew['lab_bonus_severe_score'])
    if metric >= ew['lab_bonus_high_ratio']:
        return float(ew['lab_bonus_high_score'])
    if metric >= ew['lab_bonus_moderate_ratio']:
        return float(ew['lab_bonus_moderate_score'])
    return 0.0


def lab_tier_metric(ratio_window, chronic_baseline, ew):
    """Lab tier metriğini hesapla (14/01 audit-RC change-vs-state mantığı).

    Animas KRONİK yüksek-metal baseline'ı mutlak CCC oranını sürekli ≥100× yapar → eski
    mutlak-oran lab_bonus her rutin numunede +90 tetikliyordu (severity inversion, GR-3).
    audit-RC çözümü: tier metriği istasyonun kronik baseline'ı üzerindeki AKUT aşım.

    ratio_window: ±window pencerede max(metal/CCC), sansürsüz. chronic_baseline: o istasyonun
        numune-günü max CCC oranlarının medyanı. ew: config.EARLY_WARNING.
    Döner: `lab_bonus_score`'a verilecek metrik —
        • `lab_bonus_use_acute_factor` False → mutlak ratio_window (legacy).
        • True → acute_factor = ratio_window / chronic_baseline; ANCAK ratio_window mutlak
          `lab_bonus_min_absolute_ccc_ratio` tabanının altındaysa (zaten zararsız) → 0.
        Geçersiz/eksik girdi → 0 (güvenli; bonus yok).
    """
    if ratio_window is None or not np.isfinite(ratio_window) or ratio_window <= 0:
        return 0.0
    if not ew.get('lab_bonus_use_acute_factor', False):
        return float(ratio_window)
    if ratio_window < ew.get('lab_bonus_min_absolute_ccc_ratio', 2.0):
        return 0.0
    if chronic_baseline is None or not np.isfinite(chronic_baseline) or chronic_baseline <= 0:
        return 0.0
    return float(ratio_window) / float(chronic_baseline)


def consensus_boost(n_methods, thresholds):
    """Çoklu-sensör konsensüs boost'u (14/01 `_consensus_boost`).

    n_methods: aynı gün RZ flag atan farklı parametre sayısı (7g pencere max).
    thresholds: config.EARLY_WARNING['consensus_boost_thresholds'] (örn. {2:8, 3:15, 4:20}).
    Hiyerarşik: geçerli en yüksek eşiğe göre puan; en düşük eşiğin altı → 0.
    """
    n = int(n_methods)
    for k in sorted(thresholds, reverse=True):
        if n >= k:
            return float(thresholds[k])
    return 0.0


def composite_score(anomaly_base, sensor_health_weight, cause_boost=0.0,
                    wqi_boost=0.0, consensus_boost=0.0, lab_bonus=0.0,
                    health_gated=False):
    """6-bileşen kompozit alarm skoru (14/01 `composite` + lab_bonus hücreleri).

    anomaly_base: anomaly_vote_7d_max × 60 (0..60).
    sensor_health_weight: aylık sensor_health composite_score / 100 (0..1, çarpan).
    health_gated: True ise (Failed sensör, composite < 40) anomali katkısı 0'a düşer —
        cause/wqi/consensus/lab boost'ları bağımsız kanıt olarak korunur.
    Döner: clip(anom_eff + boost'lar, 0, 100) float.
    """
    anom_eff = 0.0 if health_gated else float(anomaly_base) * float(sensor_health_weight)
    total = (anom_eff
             + float(cause_boost)
             + float(wqi_boost)
             + float(consensus_boost)
             + float(lab_bonus))
    return float(np.clip(total, 0, 100))


def assign_alarm_level(score, alarm_levels):
    """Kompozit skoru alarm seviye etiketine çevir (14/01 `assign_level`).

    alarm_levels: config.EARLY_WARNING['alarm_levels'] — [(name, lo, hi), ...].
    lo <= score < hi eşleşmesi döner; hiçbiri uymazsa 'Yok' (güvenli varsayılan).
    """
    for name, lo, hi in alarm_levels:
        if lo <= score < hi:
            return name
    return 'Yok'
