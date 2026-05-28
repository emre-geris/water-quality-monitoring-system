---
title: "USGS Akıllı Su Kalitesi İzleme — Akademik Rapor"
subtitle: "Animas Nehri Çoklu-Faz Anomali Tespiti, Sebep Atribüsyonu ve Alarm Sistemi"
author: "Emre Geriş"
date: "2026-05-28"
lang: tr-TR
documentclass: article
geometry: margin=2.2cm
fontsize: 11pt
mainfont: "Calibri"
monofont: "Consolas"
toc: true
toc-depth: 2
numbersections: true
---

# Özet

Bu çalışma, ABD Jeolojik Araştırma Servisi (USGS) Animas Nehri ölçüm zinciri üzerinde
**uçtan uca su kalitesi izleme + anomali tespiti + (sınırlı) erken uyarı** sistemi sunar.
Tüm sayılar `outputs/audit_numbers.json` dosyasından (`pipeline/metrics_registry.py`)
çekilir — bu rapor elle düzenlenmez, **tek doğruluk kaynağından üretilir**.

**Kapsam özeti (otomatik):** 2014-05-28 → 2026-05-02 tarihleri arasında **9 USGS istasyonu** üzerinde **120 işlenmiş parquet** + **158 görsel** üretildi.

**Erken uyarı motoru manşet:**

- Toplam alarm: **7150** (current 2866 · cascade 3929 · preemptive 7 · seasonal 348)
- Ground-truth (10 olay) recall: **9/10 current-only**, **10/10 with-cascade**
- Birincil eksiklik: current-only **Gold King Mine spill** (2015 IV sensör boşluğu)
- Cascade / current oranı: **1.37×**

---

# 1. Giriş

USGS Animas Nehri (Colorado → New Mexico), 19. yy'dan beri maden faaliyetlerinden
etkilenmiş bir havza. **5 Ağustos 2015 Gold King Mine** olayı (~13 milyon litre asit
maden drenajı) bu havzanın **gerçek-dünya ground-truth referansıdır**. Bu çalışma:

1. 9 istasyonlu zincirde 11 yıllık 15-dakikalık ham veriyi 6 dış kaynakla zenginleştirir.
2. 5 farklı anomali tespit yöntemini paralel çalıştırır.
3. Hiyerarşik kural tabanlı sebep atribüsyonu yapar (12 kategori).
4. Sensör sağlığı kompozit skoru üretir.
5. 4 farklı forecasting modelini karşılaştırır.
6. Tüm bunları **kompozit alarm motoru**nda birleştirir.

**Tek-havza prototipi:** Tüm eşikler Animas havzasına kalibre edilmiştir; multi-havza
genellemesi gerekiyorsa ayrı bir validation gerekir.

---

# 2. Yöntem

## 2.1 Veri Toplama (Faz 01–08)

6 kaynak: USGS NWIS, NASA POWER, EPA ECHO, EPA TRI, EPA Superfund, USGS Water Quality
Portal (WQP), OpenAQ. Veri pipeline'ı `pipeline/run_all.py` ile tek komutta yeniden
üretilir.

## 2.2 Anomali Tespiti (Faz 10) — 5 Yöntem

5 farklı yöntemin 10 GT olayında recall karşılaştırması (method_comparison.parquet):

| Yöntem | Recall (10 GT) | % |
|--------|----------------|---:|
| Isolation Forest | 3/10 | 30.0% |
| Robust-Z | 9/10 | 90.0% |

**Birincil yöntem Robust-Z** — log-normal Turbidity dönüşümü, Median Absolute
Deviation (MAD) tabanlı z-skoru, eşik 3.5. Mahalanobis multivariate (`MinCovDet`
robust kovaryans, per-rejim), STL train-only fit (audit B2), Autoencoder
(PyTorch 14→16→8→16→14, audit Phase 3.2), IsolationForest (contamination=0.01).

## 2.3 Sebep Atribüsyonu (Faz 11)

12 kategori — hiyerarşik (doğrudan kanıt > kronik durum > meteorolojik > yardımcı):

**Uyarı+ günlerinin sebep dağılımı:**

| Birincil sebep | Sayı |
|----------------|-----:|
| snowmelt | 294 |
| storm | 203 |
| (none) | 192 |
| chronic_impaired | 163 |
| lab_confirmed | 65 |
| unknown | 32 |
| compliance_concern | 30 |
| point_source | 13 |
| sensor_drift | 12 |
| drought | 5 |
| industrial_release | 1 |
| **Toplam** | **1010** |

`chronic_impaired` (audit 2026-05-20) — Helsel & Hirsch (2002) change-vs-state
ayrımı; 180g rolling pencere için EPA CCC × 1.5 aşan medyan değer veya ≥%50 numune.

## 2.4 Sensör Sağlığı (Faz 12)

4 bileşen × ağırlık: `0.40 × flag_score + 0.30 × drift_score + 0.15 × noise_score + 0.15 × consistency_score`.

**39 sensör lifetime sağlık sınıfı dağılımı:**

| Sınıf | Sensör |
|-------|-------:|
| Healthy | 26 |
| Degraded | 6 |
| Failed | 5 |
| Suspect | 2 |

## 2.5 Tahminleme (Faz 13)

4 model: SARIMA, Prophet, XGBoost, LSTM. 3 hedef × 3 horizon (t+1, t+3, t+7).

**Per-(hedef × horizon) val-MAE en iyi model (audit B1 — test-set kontaminasyonu yok):**

| Hedef · Horizon | Val-best model | val MAE | test-best | test MAE |
|-----------------|----------------|--------:|-----------|---------:|
| Cond_uScm_mean|h=1 | sarima | 12.85 | xgboost | 13.20 |
| Cond_uScm_mean|h=3 | xgboost | 24.68 | xgboost | 31.31 |
| Cond_uScm_mean|h=7 | lstm | 37.98 | lstm | 46.77 |
| Flow_cfs_mean|h=1 | sarima | 47.76 | sarima | 45.14 |
| Flow_cfs_mean|h=3 | xgboost | 119.49 | sarima | 105.82 |
| Flow_cfs_mean|h=7 | xgboost | 168.45 | sarima | 156.47 |
| WQI_mean|h=1 | sarima | 5.73 | sarima | 5.62 |
| WQI_mean|h=3 | sarima | 11.28 | lstm | 10.38 |
| WQI_mean|h=7 | sarima | 7.87 | lstm | 12.04 |

## 2.6 Alarm Motoru (Faz 14)

6-bileşen kompozit skor: `(anomaly_base × sensor_health_weight) + cause_boost + wqi_boost + consensus_boost + lab_bonus`. 4 seviye + kaskad + preemptive + seasonal birleşik.

---

# 3. Sonuçlar

## 3.1 Erken Uyarı Motoru Manşet

- **Toplam alarm:** 7150
- **Alarm türleri:** current 2866 · cascade 3929 · preemptive 7 · seasonal 348
- **Cascade / current oranı:** 1.37×
- **Pencere:** 2014-05-28 → 2026-05-02

## 3.2 Ground-Truth Validation (10 Olay)

| Metrik | Değer |
|--------|-------|
| Olay sayısı | 10 |
| current-only başarı | **9/10** |
| with-cascade başarı | **10/10** |
| current-only kaçıran | Gold King Mine spill |
**Birincil dürüst metrik current-only 9/10**, Wilson CI [0.60, 0.98]. with-cascade 10/10 ama Gold King yalnızca retrospektif lab (Bonita Peak arşivi) + cascade union ile yakalanır — gerçek-zamanlı değildir.

## 3.3 Alarm Seviye Dağılımı (İstasyon × Gün)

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

audit-RC GR-3 severity-inversion fix sonrası **Acil (69) < Alarm (129) < Uyarı (812)** — beklenen pyramid düzeldi.

## 3.4 Precision / FP-Rate

| Tier | total | GT içi | GT dışı | Precision | FP/yıl/istasyon |
|------|-----:|-------:|--------:|----------:|----------------:|
| Uyarı | 1010 | 439 | 571 | 0.435 | 4.88 |
| Alarm | 198 | 91 | 107 | 0.460 | 0.91 |
| Acil Durum | 69 | 43 | 26 | 0.623 | 0.22 |

Precision ALT-SINIR olarak rapor edilir; GT olay listesi eksik olduğu için bazı "FP"
günleri belgelenmemiş gerçek anomaliler olabilir.

---

# 4. Sınırlar

1. **Validation 10 GT olay** — küçük örneklem. Bootstrap CI dejenere (10/10 → [10,10]); Wilson CI birincil belirsizlik metriği.
2. **Per-station fragility** — 10 olay × 8 istasyon bootstrap'inde yalnız 2/10 sağlam.
3. **Gold King gerçek-zamanlı tetiklenemez** — current-only 9/10'in tek kaçırması; cascade + retrospektif lab gerekli.
4. **Multi-havza validasyonu yok** — tek havza prototipi.
5. **MC Dropout CI kapsama < %95** — split conformal CI ile düzeltildi (LSTM-pilot, %94.9 kapsama).

---

# 5. Sonuç

Bu çalışma 9 istasyonlu Animas zincirinde **uçtan uca su kalitesi anomali tespit + sebep + alarm sistemi** sunar. Birincil dürüst metrik **current-only 9/10** (Wilson CI [0.60, 0.98]). Sistem bir **araştırma prototipidir**, üretim deployment'ı için multi-havza validation gerekir.

---

## Üretim Bilgisi

- **Rapor üretildi:** 2026-05-28 21:20:35
- **Üretici:** `pipeline/render_pdf.py` ← Jinja2 template ← `outputs/audit_numbers.json` ← `pipeline/metrics_registry.py`
- **Config damgası (sha256[:12]):** `694f26383d1c`
- **⚠ Staleness uyarısı:** config.py şu parquet'lerden yeni — sayılar bayatlamış olabilir: final_alarm_timeline_v2.parquet, alarm_validation.parquet, alarm_timeline.parquet, method_comparison.parquet, model_comparison.parquet, sensor_health_score.parquet, chronic_state.parquet

**Tüm sayılar `outputs/audit_numbers.json`'dan çekilir; elle düzenleme yapılmaz.**