# Dashboard Veri Sözlüğü (DATA_DICTIONARY)

> Otomatik üretildi: `15_dashboard/01_dashboard_export.ipynb` · 2026-05-26T12:53:44 · wq v0.1.0
> Aşağıdaki şemalar `01_dashboard_export.ipynb` ile, manşet sayılar `pipeline/render_docs.py --write` ile günceldir.

## Otomatik Manşet (audit_numbers.json — bayatlamaz)

> Bu blok `pipeline/render_docs.py --write` ile `outputs/audit_numbers.json`'dan üretilir. Aşağıdaki tablolarda "Satır sayısı: N" görseli ile **bu blok birincil referans**. `01_dashboard_export.ipynb` re-run edilirse marker silinebilir; o zaman tekrar `render_docs --write` çağrılır (pre-commit hook bunu zorlar).

<!-- AUTO:audit-numbers:start -->
<!-- veri tazeliği: 2026-05-26 · config sha256[:12]=694f26383d1c · üretici: pipeline/metrics_registry.py -->
- **Veri tazeliği:** 2026-05-26 (kaynak parquet mtime max)
- **Toplam alarm (final v2):** 7150
- **GT validation:** 9/10 current-only · 10/10 with-cascade
- **Alarm türleri:** current 2866 · cascade 3929 · preemptive 7 · seasonal 348
- **Cascade/current oranı:** 1.37x
- **Tarih aralığı:** 2014-05-28 → 2026-05-02
<!-- AUTO:audit-numbers:end -->

<!-- AUTO:level-distribution:start -->
| Seviye | Sayı |
|--------|-----:|
| Yok | 34364 |
| Gözlem | 1856 |
| Uyarı | 812 |
| Alarm | 129 |
| Acil Durum | 69 |
| **Uyarı+** | **1010** |
| **Alarm+** | **198** |
| Toplam satır | 37230 |
<!-- AUTO:level-distribution:end -->

<!-- AUTO:gt-validation:start -->
| Metrik | Değer |
|--------|-------|
| Olay sayısı | 10 |
| current-only başarı | **9/10** |
| with-cascade başarı | **10/10** |
| current-only kaçıran | Gold King Mine spill |
<!-- AUTO:gt-validation:end -->

---

Bu dosya **pipeline ↔ dashboard veri sözleşmesidir**. Dashboard backend (FastAPI) `data/processed/15_dashboard/` altındaki artefaktları buradaki şemaya göre okur. Şema değişirse bu notebook yeniden çalıştırılır; dosya elle düzenlenmez.

**Ortak konvansiyonlar:** `site_no` string (8 hane, zero-pad); tüm tarih kolonları ISO-8601 / pandas `datetime64`; skorlar `0-100`; alarm seviyeleri `Yok < Gözlem < Uyarı < Alarm < Acil Durum`.

Tüm tarih kolonları pandas datetime64; site_no string (zero-padded 8 hane). Recall = üst-sınır/doygunluk metriği; birincil operasyonel metrik flag_density + FP/yıl (bkz. validation_audit_report.txt).

---

## `stations.parquet`

Seçili 9 USGS istasyonu — koordinat + zincir sırası + sensör rolü (harita katmanı)

- **Üreten:** `01_sensor_discovery/01_station_discovery.ipynb`
- **Satır sayısı:** 9

| Kolon | Tip | Birim | Açıklama |
|-------|-----|-------|----------|
| `site_no` | str | — | USGS istasyon kodu (8 hane) |
| `name` | str | — | İstasyon adı (USGS resmi) |
| `lat` | float64 | derece | Ondalık enlem (WGS84) |
| `lon` | float64 | derece | Ondalık boylam (WGS84) |
| `huc8` | str | — | HUC-8 havza kodu |
| `drain_area_sqmi` | float64 | mil² | Drenaj alanı |
| `altitude_ft` | float64 | ft | İstasyon yüksekliği |
| `chain_order` | int64 | — | Yukarı→aşağı akış zincir sırası (0=en yukarı) |
| `role` | str | — | wq_sensor (≥1 WQ parametresi) | flow_only (yalnız debi/seviye) |

## `alarm_timeline_daily.parquet`

İstasyon × gün kompozit alarm skoru + 6 bileşen + birincil sebep + WQI (zaman serisi paneli)

- **Üreten:** `14_early_warning/01_alarm_composite.ipynb`
- **Satır sayısı:** 37,230

| Kolon | Tip | Birim | Açıklama |
|-------|-----|-------|----------|
| `site_no` | str | — | USGS istasyon kodu |
| `date` | datetime64[us] | tarih | Gözlem günü |
| `composite_score` | float64 | 0-100 | Kompozit alarm skoru |
| `alarm_level` | str | — | Yok/Gözlem/Uyarı/Alarm/Acil Durum |
| `anomaly_base_score` | float64 | 0-60 | 5-yöntem ağırlıklı anomali oyu × 60 |
| `sensor_health_weight` | float64 | 0-1 | Aylık sensör sağlığı çarpanı (gating) |
| `cause_boost_score` | float64 | puan | Faz 11 birincil sebep boost |
| `wqi_boost_score` | float64 | puan | WQI kategori boost |
| `consensus_boost_score` | float64 | puan | Çoklu-sensör konsensüs boost |
| `lab_bonus_score` | float64 | puan | Lab CCC-aşım additive bonus |
| `storm_mode` | int64 | 0/1 | Driver-aware storm modu aktif mi |
| `primary_cause` | str | — | Faz 11 atanan birincil sebep |
| `WQI_mean` | float64 | 0-200 | Günlük ortalama Su Kalitesi İndeksi |
| `WQI_category` | str | — | WQI kategori etiketi |

## `alarms_unified.parquet`

4 alarm türü birleşik akışı: current (anlık) + cascade (kaskad) + preemptive (7g) + seasonal (30-90g)

- **Üreten:** `14_early_warning/03_validation_and_export.ipynb + 04_seasonal_preemptive.ipynb`
- **Satır sayısı:** 7,150

| Kolon | Tip | Birim | Açıklama |
|-------|-----|-------|----------|
| `alarm_id` | int64 | — | Benzersiz alarm kimliği |
| `alarm_type` | str | — | current | cascade | preemptive | seasonal |
| `site_no` | str | — | Alarmın ait olduğu istasyon |
| `date` | datetime64[ns] | tarih | Alarm tarihi (preemptive/seasonal için tahmin hedef tarihi) |
| `level` | str | — | Alarm seviyesi etiketi |
| `score` | float64 | 0-100 | Alarm kompozit skoru |
| `lead_time` | float64 | gün/saat | Olay öncesi uyarı süresi (tür bağlamına göre) |
| `model_used` | str | — | preemptive için kaynak forecast modeli (varsa) |
| `related_site` | str | — | cascade için yukarı-akış kaynak istasyonu (varsa) |
| `source_info` | str | — | Türe özgü ek bağlam (serbest metin) |

## `forecasts.parquet`

Per-horizon val-MAE en iyi TEK model test tahmini (ENSEMBLE DEĞİL — 14/02 alarm motoruyla tutarlı) + split conformal %95 belirsizlik aralığı (LSTM-pilot satırlarda)

- **Üreten:** `13_forecasting/05_model_comparison_ensemble.ipynb`
- **Satır sayısı:** 9,423

| Kolon | Tip | Birim | Açıklama |
|-------|-----|-------|----------|
| `model_used` | str | — | Seçilen model (sarima/prophet/xgboost/lstm) — val-MAE en iyi, test-mevcut |
| `selected_by` | str | — | Model seçim kriteri (val_mae hold-out) |
| `site_no` | str | — | İstasyon |
| `target` | str | — | WQI_mean | Cond_uScm_mean | Flow_cfs_mean |
| `horizon` | int64 | gün | Tahmin ufku (1/3/7) |
| `date` | datetime64[us] | tarih | Tahmin hedef günü |
| `split` | str | — | Veri bölümü (test) |
| `prediction` | float64 | hedef birimi | Model nokta tahmini |
| `actual` | float64 | hedef birimi | Gerçekleşen değer (varsa) |
| `yhat_lower_conformal` | float64 | hedef birimi | Split conformal %95 alt sınır (yalnız LSTM-pilot; aksi NaN) |
| `yhat_upper_conformal` | float64 | hedef birimi | Split conformal %95 üst sınır (yalnız LSTM-pilot; aksi NaN) |

## `model_performance.parquet`

Model × hedef × horizon × split başına tahmin hata metrikleri (ensemble dahil — referans/negatif sonuç)

- **Üreten:** `13_forecasting/05_model_comparison_ensemble.ipynb`
- **Satır sayısı:** 90

| Kolon | Tip | Birim | Açıklama |
|-------|-----|-------|----------|
| `model` | str | — | SARIMA | Prophet | XGBoost | LSTM | ensemble |
| `target` | str | — | Tahmin hedefi |
| `horizon` | int64 | gün | Tahmin ufku |
| `split` | str | — | val | test |
| `n` | float64 | adet | Değerlendirilen örnek sayısı |
| `mae` | float64 | hedef birimi | Ortalama mutlak hata |
| `rmse` | float64 | hedef birimi | Kök ortalama kare hata |
| `mape` | float64 | % | Ortalama mutlak yüzde hata |

## `event_validation.parquet`

10 GT olay recall — current/cascade/strict ayrıştırılmış (R1 objektif rubrik, B4 disagg)

- **Üreten:** `14_early_warning/03_validation_and_export.ipynb`
- **Satır sayısı:** 10

| Kolon | Tip | Birim | Açıklama |
|-------|-----|-------|----------|
| `event` | str | — | GT olay adı |
| `event_start` | datetime64[us] | tarih | Operasyonel pencere başlangıcı |
| `event_end` | datetime64[us] | tarih | Operasyonel pencere bitişi |
| `strict_start` | datetime64[us] | tarih | Sıkı pencere başlangıcı (C1) |
| `strict_end` | datetime64[us] | tarih | Sıkı pencere bitişi (C1) |
| `stations` | str | — | Olayın değerlendirildiği istasyon(lar), virgülle |
| `expected_min_level` | str | — | Objektif şiddet rubriğinden beklenen min seviye (R1) |
| `triggered` | bool | 0/1 | Herhangi bir alarm tetiklendi mi |
| `triggered_by` | str | — | Tetikleyen alarm türü |
| `max_level` | str | — | Ulaşılan en yüksek seviye (current∪cascade) |
| `max_score` | float64 | 0-100 | Ulaşılan en yüksek skor |
| `max_level_current` | str | — | Anlık alarmla ulaşılan en yüksek seviye |
| `max_level_cascade` | str | — | Kaskad dahil en yüksek seviye |
| `max_level_strict` | str | — | Sıkı pencerede en yüksek seviye |
| `first_alarm_date` | datetime64[ns] | tarih | İlk alarm günü |
| `lead_time_days` | int64 | gün | Olay başlangıcına göre uyarı önceliği (+ erken) |
| `expected_rank` | int64 | — | Beklenen seviye rank |
| `achieved_rank` | int64 | — | Ulaşılan rank |
| `achieved_rank_current` | int64 | — | Anlık ulaşılan rank |
| `achieved_rank_cascade` | int64 | — | Kaskad dahil rank |
| `success_current_only` | bool | bool | Yalnız anlık alarmla beklenti karşılandı mı |
| `success_with_cascade` | bool | bool | Kaskad dahil karşılandı mı |
| `success_strict_current` | bool | bool | Sıkı pencere + anlık |
| `success_strict_cascade` | bool | bool | Sıkı pencere + kaskad |
| `success` | bool | bool | Birincil başarı bayrağı (current∪cascade) |

## `per_station_validation.parquet`

82 hücre istasyon × olay yakalama matrisi (per-station recall ayrıştırması)

- **Üreten:** `14_early_warning/06_validation_audit.ipynb`
- **Satır sayısı:** 82

| Kolon | Tip | Birim | Açıklama |
|-------|-----|-------|----------|
| `event` | str | — | GT olay adı |
| `event_start` | datetime64[us] | tarih | Olay başlangıcı |
| `site_no` | str | — | İstasyon |
| `expected_min_level` | str | — | Beklenen min seviye |
| `max_level` | str | — | İstasyonun ulaştığı en yüksek seviye |
| `max_score` | float64 | 0-100 | İstasyonun en yüksek skoru |
| `n_days_obs` | int64 | gün | Olay penceresinde gözlenen gün sayısı |
| `n_days_alarm` | int64 | gün | Alarm tetiklenen gün sayısı |
| `expected_rank` | int64 | — | Beklenen rank |
| `achieved_rank` | int64 | — | Ulaşılan rank |
| `station_caught` | bool | bool | İstasyon olayı yakaladı mı |
