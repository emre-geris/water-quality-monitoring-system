<div align="center">

# USGS Akıllı Su Kalitesi İzleme Sistemi

### *Animas Nehri havzasında çok aşamalı, çok kaynaklı, sensör-sağlığı kapılı bir su kalitesi anomali tespiti ve erken uyarı pipeline'ı*

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white)
![Jupyter](https://img.shields.io/badge/Jupyter-Notebook-F37626?style=flat-square&logo=jupyter&logoColor=white)
![Pandas](https://img.shields.io/badge/Pandas-2.x-150458?style=flat-square&logo=pandas&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.3+-F7931E?style=flat-square&logo=scikit-learn&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-2.15-FF6F00?style=flat-square&logo=tensorflow&logoColor=white)
![XGBoost](https://img.shields.io/badge/XGBoost-2.x-00599C?style=flat-square)
![Status](https://img.shields.io/badge/Faz_01--14_+_13b-Tamamland%C4%B1-success?style=flat-square)
![Yarışma](https://img.shields.io/badge/Teknofest%2FT%C3%9CB%C4%B0TAK-2026-blue?style=flat-square)

*9 USGS istasyonu · 10 yıllık veri · 6 veri kaynağı · 14 faz + 13b mevsimsel modül · 4 farklı tahminleme modeli*

</div>

---

## Özet

Bu proje, ABD Jeolojik Araştırma Servisi (USGS) Animas Nehri ölçüm zinciri üzerinde **uçtan uca bir su kalitesi izleme ve erken uyarı çözümü** sunar. Tüm ABD'deki ~17.000 sürekli izleme istasyonundan başlayarak 9 istasyonlu kaskad bir zincir seçilir; 10 yıllık 15 dakikalık çözünürlüklü ham veri 6 kaynaktan (USGS NWIS, NASA POWER, EPA ECHO/TRI/Superfund, USGS WQP, OpenAQ) zenginleştirilir; çok katmanlı anomali tespiti, kural-tabanlı sebep atribüsyonu, kompozit sensör sağlığı skoru, 7-günlük tahminleme ve kompozit erken uyarı motoru üretilir.

> **Doğal laboratuvar:** 5 Ağustos 2015 **Gold King Mine** olayı (~13 milyon litre asit maden drenajı, Silverton CO) ve 2025 Ekim Storm pipeline'ın ana ground-truth referans noktalarıdır.

---

## İçindekiler

- [Öne Çıkan Özellikler](#öne-çıkan-özellikler)
- [Pipeline Mimarisi](#pipeline-mimarisi)
- [Veri Kaynakları](#veri-kaynakları)
- [Tech Stack](#tech-stack)
- [Kurulum](#kurulum)
- [Kullanım — Notebook Sırası](#kullanım--notebook-sırası)
- [Klasör Yapısı](#klasör-yapısı)
- [Anahtar Bulgular](#anahtar-bulgular)
- [Özgün Metodolojik Katkılar](#özgün-metodolojik-katkılar)
- [Kilit Görseller](#kilit-görseller)
- [Sınırlar](#sınırlar)
- [Gelecek Çalışma](#gelecek-çalışma)
- [Belgeler](#belgeler)
- [Lisans ve Teşekkür](#lisans-ve-teşekkür)

---

## Öne Çıkan Özellikler

| Özellik | Açıklama |
|---------|----------|
| **Tek doğruluk kaynağı** | `config.py` — tüm yollar, eşikler, API URL'leri, parametre kodları tek dosyada |
| **Klasör tamamlanma prensibi** | Bir faz tamamlanmadan bir sonrakine geçilmez; çıktı bütünlüğü garantilenir |
| **3-katmanlı fetch taksonomisi** | `[ÖNBELLEK]` / `[RETRY]` / `[GERÇEK HATA]` — jüri her çıktıyı tek bakışta yorumlayabilir |
| **503-bisection** | USGS bozuk tarih dilimleri otomatik izole edilir, veri kurtarılır |
| **Rejim-duyarlı eşikler** | Kar erimesi / Muson / Taban akışı rejimleri için ayrı baseline'lar |
| **Çift paydalı bayrak metriği** | MISSING-ağırlıklı istasyonlarda gerçek sensör problemleri gizlenmez |
| **Çarpımsal sensör sağlığı kapısı** | Failed sensörlerden yanlış alarm üretimi yapısal olarak imkânsız |
| **Per-horizon best model** | Naif ensemble 9/9 hücrede kaybeder — projenin metodolojik bulgusu |
| **12 kategorili sebep atribüsyonu** | Doğrudan kanıt → kronik durum → meteoroloji → yardımcı → kapsam-dışı hiyerarşisi |
| **Change + State detection ayrımı** | Akut anomali (change) + kronik baseline (state, Helsel & Hirsch 2002) iki ayrı katman |

---

## Pipeline Mimarisi

```
┌───────────────────────────────────────────────────────────────────────────┐
│                        VERİ KAYNAKLARI (6 adet)                            │
│  USGS NWIS    NASA POWER    EPA ECHO/TRI/Superfund   USGS WQP   OpenAQ    │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                       FAZ 01 — İSTASYON KEŞFİ                              │
│   ~17.000 ABD istasyonu  →  0-100 skor  →  top-10 zincir adayı            │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                  FAZ 02 — ZİNCİR ADAY ÇEKİMİ + SEÇİM                       │
│   26 istasyon × 10 yıl IV  →  Animas zinciri (9 istasyon) seçildi         │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 ▼
┌───────────────────────────────────────────────────────────────────────────┐
│              FAZ 03 — SU KALİTESİ (QC + Gap-fill + WQI)                    │
│   _iv_clean.parquet  +  _iv_wqi.parquet  (Weighted Arithmetic WQI)        │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 ▼
┌───────────────────────────────────────────────────────────────────────────┐
│         FAZ 04–08 — ZENGİNLEŞTİRME (paralel veri kaynakları)               │
│   Hava (NASA)  ·  Debi (USGS DV)  ·  Hava kalitesi  ·  EPA  ·  Lab        │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                    FAZ 09 — BİRLEŞİK EDA                                   │
│   unified_daily (37.230 satır × 73 kolon)  ·  Olay çalışmaları            │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 ▼
┌─────────────────────────┐    ┌─────────────────────────┐
│  FAZ 10 — ANOMALİ       │    │  FAZ 11 — SEBEP         │
│  Robust-Z + IF +        │───▶│  ATRİBÜSYONU            │
│  Mahalanobis            │    │  (12 kategori +         │
│                         │    │   chronic_impaired)     │
└──────────┬──────────────┘    └──────────┬──────────────┘
           │                              │
           ▼                              ▼
┌─────────────────────────┐    ┌─────────────────────────┐
│  FAZ 12 — SENSÖR        │    │  FAZ 13 — TAHMİNLEME    │
│  SAĞLIĞI                │    │  SARIMA · Prophet ·     │
│  (kompozit 0-100 skor)  │    │  XGBoost · LSTM         │
└──────────┬──────────────┘    └──────────┬──────────────┘
           │                              │
           └──────────┬───────────────────┘
                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│        FAZ 13b — MEVSİMSEL GÖRÜNÜM (30/60/90g climate-conditioned)         │
│  SNOTEL + ENSO + GBR quantile → Faz 14'e seasonal_preemptive girdisi      │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 ▼
┌───────────────────────────────────────────────────────────────────────────┐
│      FAZ 14 — ERKEN UYARI MOTORU (Current + Cascade + Preemptive + Seasonal)│
│  final_alarm_timeline_v2.parquet  (12,059 alarm, 10/10 current+cascade,   │
│                                    9/10 current-only — B4 disaggregated)  │
│  + 05_ablation_study (overfit defense) + 06_validation_audit (bootstrap)  │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 ▼
                          FAZ 15 — DASHBOARD
                       (FastAPI + React, planlı)
```

---

## Veri Kaynakları

| Kaynak | Endpoint | İçerik | Kapsam |
|--------|----------|--------|--------|
| **USGS NWIS IV** | `waterservices.usgs.gov/nwis/iv/` | 15-dk sürekli sensör (12 param) | 2014-bugün |
| **USGS NWIS Site** | `waterservices.usgs.gov/nwis/site/` | İstasyon metadata + series catalog | Tam ABD |
| **USGS NWIS DV** | `waterservices.usgs.gov/nwis/dv/` | Günlük debi değerleri | 2014-bugün |
| **NASA POWER** | `power.larc.nasa.gov` | Hava: precip, T, RH, wind, shortwave | Günlük |
| **EPA ECHO NPDES** | `echo.epa.gov/.../efservice` | Atık su izinleri, ihlaller, denetimler | Quarterly |
| **EPA TRI** | `data.epa.gov/.../MV_TRI_BASIC_DOWNLOAD` | Yıllık tesis bazlı toksik salım | 1987-2024 |
| **EPA Superfund** | FRS REST · `program_acronym=SEMS` | CERCLA/NPL sahaları | Statik |
| **USGS WQP** | `waterqualitydata.us/data/` | Kesikli lab numuneleri (metaller, besin, lab pH) | 2014-bugün |
| **OpenAQ v3** | `api.openaq.org/v3/` | PM2.5, NO₂, O₃ | Düşük ağırlıkla |

### USGS Parametreleri (12 adet)

| Kod | İsim | Birim | Kategori |
|-----|------|-------|----------|
| 00010 | `Temp_C` | °C | Fiziksel |
| 00300 | `DO_mgl` | mg/L | Çözünmüş oksijen |
| 00301 | `DO_pct` | % | DO doygunluk |
| 00400 | `pH` | — | Asitlik |
| 00095 | `Cond_uScm` | µS/cm | İletkenlik |
| 63680 | `Turbidity_FNU` | FNU | Bulanıklık |
| 00060 | `Flow_cfs` | cfs | Debi |
| 00065 | `Gage_ft` | ft | Su yüksekliği |
| 99133 | `NO3NO2_mgl` | mg N/L | Nitrat+nitrit |
| 32316 | `fDOM_QSU` | QSU | Floresan organik madde |
| 32318 | `Chla_ugl` | µg/L | Klorofil-a |
| 00480 | `Salinity_ppt` | ppt | Tuzluluk |

---

## Tech Stack

| Katman | Teknoloji |
|--------|-----------|
| **Veri çekme** | `requests` · `urllib3` |
| **Veri saklama** | `pandas` 2.x · `pyarrow` parquet |
| **Bilimsel hesap** | `numpy` · `scipy` · `statsmodels` |
| **ML — klasik** | `scikit-learn` (IsolationForest, PCA, StandardScaler) |
| **ML — boosting** | `xgboost` 2.x + `shap` (açıklanabilirlik) |
| **ML — zaman serisi** | `pmdarima` · `prophet` · `tensorflow-cpu` 2.15 (LSTM) |
| **Görselleştirme** | `matplotlib` · `folium` (Leaflet.js) |
| **Notebook'lar** | Jupyter + `tqdm` |
| **Rapor üretimi** | `reportlab` (PDF) |
| **Planlı dashboard** | FastAPI + React + TypeScript + Tailwind |

---

## Kurulum

> Proje, yerel `.venv` sanal ortamını ve özel bir Jupyter kernel'ini kullanır. Tüm yollar `config.py` üzerinden gelir; Jupyter'ı herhangi bir klasörden başlatabilirsiniz.

```bash
# 1) Sanal ortam (yoksa)
py -m venv .venv

# 2) Bağımlılıklar
.venv/Scripts/pip install -r requirements.txt

# 3) Jupyter kernel'i kaydet
.venv/Scripts/python -m ipykernel install --user --name wqproject --display-name "WQ Kernel"

# 4) Jupyter'ı başlat
.venv/Scripts/jupyter notebook
```

> **Notebook açarken:** kernel olarak **WQ Kernel**'i seçin (Python 3'ü değil) — bu tüm import'ların pinli paketler üzerinden çözülmesini garanti eder.

### Gerekli ortam değişkenleri (`.env`)

```ini
# OpenAQ API anahtarı (Faz 06 için zorunlu)
OPENAQ_API_KEY=your_key_here
```

---

## Kullanım — Notebook Sırası

Klasörler sıralı çalıştırılmalıdır (klasör tamamlanma prensibi). Her notebook girdisini önceki klasörün çıktısından alır.

```text
01_sensor_discovery/    01_station_discovery.ipynb     → top-10 zincir adayı
                        02_chain_candidate_review.ipynb → akış yönü doğrulaması

02_candidate_fetch/     01_fetch_candidates.ipynb       → 26 ist × 10-yr IV
                        02_compare_select.ipynb         → final 9 istasyon → config.SELECTED_STATIONS

03_water_quality/       01_validate.ipynb               → QC bayrakları (5 flag)
                        02_process.ipynb                → gap-fill + maskeleme
                        03_wqi.ipynb                    → Weighted Arithmetic WQI

04_weather/             01_fetch.ipynb · 02_process.ipynb
05_discharge/           01_fetch · 02_process · 03_flow_analysis
06_air_quality/         OpenAQ fetch + process
07_pollution_sources/   EPA ECHO + TRI + Superfund + 03_compliance_history
08_water_samples/       01_fetch · 02_process · 03_metal_analysis · 04_chronic_baseline
                        05_bonita_peak_integration  (EPA arşiv lab override)

09_eda/                 01_unified_daily  · 02_univariate
                        03_cross_source  · 04_event_studies

10_anomaly_detection/   01_baseline_robust_z     · 02_isolation_forest
                        03_validation_comparison · 04_mahalanobis_multivariate
                        05_stl_residual          · 06_autoencoder

11_cause_analysis/      01_cause_framework · 02_event_case_studies
                        03_unknown_anomaly_categories

12_sensor_health/       01_flag_aggregation · 02_drift_and_noise · 03_composite_score

13_forecasting/         01_data_preparation       · 02_sarima_prophet_baseline
                        03_xgboost_multifeature   · 04_lstm_sequence
                        05_model_comparison_ensemble

13b_seasonal_outlook/   01_climate_data_fetch     · 02_driver_forecast
                        03_seasonal_outlook       · 04_future_cause_attribution

14_early_warning/       01_alarm_composite        · 02_cascade_and_forecast
                        03_validation_and_export  · 04_seasonal_preemptive
                        05_ablation_study         · 06_validation_audit
```

### Akademik rapor üretimi

```bash
.venv/Scripts/python scripts/generate_report.py
# → outputs/akademik_rapor.pdf (54 sayfa, 9.08 MB, 26+ figür gömülü)
```

---

## Klasör Yapısı

```text
WQProject/
├── config.py                    # SINGLE SOURCE OF TRUTH (tüm yollar/eşikler/URL'ler)
├── requirements.txt
├── CLAUDE.md                    # Geliştirici kılavuzu (Türkçe + İngilizce teknik terim)
├── README.md                    # bu dosya
│
├── data/                        # gitignored, ~240 MB
│   ├── raw/                     # API cache (parquet)
│   ├── processed/               # temizlenmiş veriler
│   ├── external/                # hava/lab dış kaynaklar
│   └── sensor_health/
│
├── outputs/                     # versiyonlanır — jüri için görseller
│   ├── 01_sensor_discovery/     # harita HTML, rapor TXT
│   ├── 02_candidate_fetch/      # zincir karşılaştırma
│   ├── 03_water_quality/        # 8 görsel (OOR heatmap, WQI dağılımı, Gold King dalga)
│   ├── 04_weather/              # 5 görsel
│   ├── 05_discharge/            # 7 görsel (travel time haritası dahil)
│   ├── 06_air_quality/          # 7 görsel
│   ├── 07_pollution_sources/    # 7 görsel + harita
│   ├── 08_water_samples/        # 9 görsel
│   ├── 09_eda/                  # 16 görsel
│   ├── 10_anomaly_detection/    # 13 görsel + rapor
│   ├── 11_cause_analysis/       # 16 görsel
│   ├── 12_sensor_health/        # 9 görsel + bakım önerileri TXT
│   ├── 13_forecasting/          # 16 görsel + comparison_report.txt
│   ├── 13b_seasonal_outlook/    # 11 görsel + seasonal_outlook_report.txt
│   ├── 14_early_warning/        # 16 görsel + 3 rapor (early_warning, ablation_study, validation_audit)
│   └── akademik_rapor.pdf       # 54 sayfa derli toplu rapor
│
├── scripts/                     # yardımcı CLI scriptleri
│   └── generate_report.py       # PDF üretici (reportlab)
│
├── 01_sensor_discovery/ ... 14_early_warning/   # 14 faz + 13b mevsimsel notebook'ları
└── 15_dashboard/                # FastAPI + React (planlı)
```

---

## Anahtar Bulgular

### Sayısal Özet

| Metrik | Değer |
|--------|-------|
| Final istasyon sayısı | **9** (5 tam WQ + 4 flow-only) |
| Veri aralığı | 2014-01-01 — 2026-05-15 |
| `unified_daily` boyutu | 37.230 satır × 73 kolon |
| Tespit edilen anomali (Robust-Z) | ~5.300 |
| Sebep atribüsyon kayıtları | 4.029 |
| **Kronik EPA CCC aşımı (lab)** | **Cadmium %78 · Lead %60 · Copper %47 · Zinc %41** (sansürsüz numuneler, 2014-2024) |
| `chronic_impaired` primary cause günler | **370** (Cement Creek 09359020 baskın; unknown 1489 → 1119 düştü) |
| Toplam final alarm (v2, audit-B HEAD) | **12,059** (current 3,609 + cascade 8,095 + preemptive 7 + seasonal 348) — progression: pre-audit 5,281 → cause-aware consensus 8,488 → chronic_impaired 9,023 → Faz A (cascade union + lab additive) 12,344 → Faz B (causal nbh −46 cascade, val_mae −324 preemptive) 12,059 HEAD |
| 10 GT olay recall (Robust-Z) | **%70.7** |
| Alarm motoru başarısı (current+cascade) | **10/10** olay beklenen seviyede tetiklendi |
| Alarm motoru başarısı (current-only) | **9/10** — cascade lift +1 olay (Gold King) (B4 disaggregated, 2026-05-22 audit) |
| Precision (Uyarı+, alt sınır) | **0.348** — yılda 10.11 false alarm/istasyon |
| Precision (Alarm+, alt sınır) | **0.306** — yılda 3.80 false alarm/istasyon |
| Failed sensör | 5/39 (tümü pH — biofouling) |
| WQI t+1 en iyi val MAE | **5.73** (SARIMA, audit-B val_mae seçimi) |
| Naif ensemble sonucu | 9/9 hücrede tek model performansının altında |

### Tahminleme — Val MAE Model Seçimi (audit-B B1)

Test seti hold-out kalmalı (Cawley & Talbot 2010). 2026-05-22 audit'inden önce `test_mae` üzerinden model seçimi yapılıyordu — test-set kontaminasyonu. Yeni: `val_mae` ile model seç, `test_mae`'yi yansız genelleme tahmini olarak sadece raporla.

| Hedef | h=1 | h=3 | h=7 |
|-------|-----|-----|-----|
| `WQI_mean` | **SARIMA 5.73** | SARIMA 11.28 | SARIMA 7.87 |
| `Cond_uScm_mean` | SARIMA 12.85 | XGBoost 24.68 | LSTM 37.98 |
| `Flow_cfs_mean` | **SARIMA 47.76** | XGBoost 119.49 | XGBoost 168.45 |

> Tüm değerler val_mae. Faz B audit öncesi LSTM h=3/h=7 (test-aggressive) seçiliydi; val'da SARIMA daha düşük. Preemptive alarm 331 → 7 düştü; ancak cascade ve seasonal'in recall katkısı korundu (10/10 GT).

### 10 Ground-Truth Olay Validasyonu (B4 disaggregated)

2026-05-19 cause-aware consensus 5/10 → 7/10; **2026-05-22 audit Phase 3 + Faz A (additive lab bonus + cascade union) 10/10**; Faz B (val_mae + STL fold-aware + causal nbh) **10/10 korundu** + current-only ayrı raporlandı:

| Olay | Beklenen | Cur Level | Cas Level | Max | Cur-Only ✓ | With-Cas ✓ |
|------|----------|-----------|-----------|-----|------------|------------|
| 2014 Sonbahar Storm | Uyarı | Uyarı | Uyarı | **Uyarı** | ✓ | ✓ |
| 2015 Muson | Uyarı | Acil Durum | Acil Durum | **Acil Durum** | ✓ | ✓ |
| 2015 Gold King | Acil Durum | **Yok** | Acil Durum | **Acil Durum** | ✗ | ✓ (cascade-only) |
| 2016 Snowmelt | Gözlem | Uyarı | Acil Durum | **Acil Durum** | ✓ | ✓ |
| 2017 Snowmelt | Gözlem | Uyarı | Acil Durum | **Acil Durum** | ✓ | ✓ |
| 2018 Drought | Uyarı | Alarm | Alarm | **Alarm** | ✓ | ✓ |
| 2019 Snowmelt | Gözlem | Uyarı | Acil Durum | **Acil Durum** | ✓ | ✓ |
| 2019 Storm | Uyarı | Uyarı | Alarm | **Alarm** | ✓ | ✓ |
| 2022 Monsoon | Uyarı | Acil Durum | Uyarı | **Acil Durum** | ✓ | ✓ |
| 2025 Ekim Storm | Alarm | Alarm | Acil Durum | **Acil Durum** | ✓ | ✓ |

**Toplam: 10/10 (current+cascade), 9/10 (current-only).** Gold King validation NM-only (orijinal `['09363500','09364010']` istasyon listesi), cascade union ile 09358000'in lab additive bonus'u downstream'e yayıldı. Per-station detay: `outputs/14_early_warning/validation_audit_report.txt`

---

## Özgün Metodolojik Katkılar

| Kod | Katkı | Açıklama |
|-----|-------|----------|
| **K1** | Çift paydalı bayrak oranı | MISSING-ağırlıklı istasyonlarda OOR/FLATLINE/SPIKE oranları **gözlenen okumalar** paydası ile hesaplanır; total payda sadece kapsama göstergelerinde kullanılır |
| **K2** | Rejim-duyarlı Robust-Z | Per-rejim (3 mevsim) median + MAD baseline; mevsimsel kaymadan kaynaklanan sahte anomaliler ortadan kalkar |
| **K3** | Per-rejim Mahalanobis | Joint imzalar (Cond↑+pH↓ — AMD) için per-rejim kovaryans matrisi; tek değişkenli yöntemlerin kaçırdığı multivariate olayları yakalar |
| **K4-a** | Storm-guard'lı compliance | NPDES SNC 90g penceresi storm günlerini hijack etmesin diye `precip_7d_nbh_max<20mm ∧ high_flow_nbh≠1` koşulu zorunlu |
| **K4-b** | Drought sustained-state | 30g pencerede ≥15g `low_flow` flag VEYA rolling `flow_z<-0.7` — Robust-Z'nin kaçırdığı kuraklığı yakalar |
| **K4-c** | "No Violation" regex fix | `Noncompliance|Violation` regex'i "No Violation Identified"'i de eşliyordu; `~contains('No Violation')` ile düzeltildi (96 sahte SNC quarter elendi) |
| **K5** | Çarpımsal sensör sağlığı kapısı | `anomaly_base × sensor_health_weight` — Failed sensör (composite<40) → weight=0 → yanlış alarm yapısal olarak imkânsız |
| **K6** | Per-horizon best model | Naif val-MAE ters ağırlık ensemble 9/9 hücrede kaybetti; her (target × horizon) için tek en iyi model lookup tablosu kullanılmalı |
| **K7** | Cause-aware multi-method consensus | Storm-mode (`precip_7d>50mm ∨ high_flow_nbh==1`) tetiklendiğinde RZ-dominant ağırlık (0.8/0.1/0.1); aksi default (0.5/0.3/0.2). 7g rolling max storm cluster'ları sürdürür. **5/10 → 7/10 GT validation** |
| **K8** | Change + state detection ayrımı | Helsel & Hirsch (2002) çerçevesi: Faz 10 yöntemleri (RZ/Maha/IF) change-detection — Animas Cd %78 CCC aşımı "anomali" sayılmaz (sürekli yüksek). Faz 08/04 `04_chronic_baseline.ipynb` 180g rolling CCC × 1.5 ile **chronic_impaired** kategorisi üretir → Faz 11 hiyerarşisinde lab_confirmed sonrası, 370 anomali günü "unknown" yerine kronik baseline olarak işaretlendi |
| **K9** | EPA Bonita Peak arşiv lab override | Faz 08/05 — Gold King Mine spill (2015-08-05) sırasında alınmış 12,003 EPA Bonita Peak lab numunesi (10/16 lokasyon ≤5km USGS istasyonlara eşleşti). Sansürsüz metal değerleri Faz 14/01'e **lab additive bonus** ile entegre: `composite += clip(lab_bonus, 0, 100)`. Tier: ≥100× CCC → +90, ≥10× → +60, ≥5× → +40, ≥2× → +20. Trump card (max) yerine additive — sensor health gating korunur |
| **K10** | STL fold-aware fit | Faz 10/05 — `STL_TRAIN_END = 2024-12-31` (Faz 13 split ile hizalı). Seasonal pattern train'de day-of-year medyan; test gününde doy lookup. Trend lineer extrapolation (son 365g eğim). Threshold (98p) sadece train residual'lerinden. **Test seti hold-out** — Cawley & Talbot 2010 model seçimi uyarısı uyumlu |
| **K11** | Causal neighborhood + val-MAE model seçimi | Faz 11/01 nbh rolling pencere `center=False` (geçmiş 10g + bugün) — alarm motoru future leakage'siz; Faz 14/02 `pick_best_model` loop `['val', 'test']` — test seti gerçek hold-out, model seçimi val_mae üzerinden. 2026-05-22 audit Faz B düzeltmesi |
| **K12** | Disaggregated recall raporu | Faz 14/03 + 14/06 — `alarm_validation.parquet` 19 kolon: `success_current_only`, `success_with_cascade`, `max_level_current`, `max_level_cascade`. Cascade'in net recall katkısı (+1 olay, Gold King) transparan; jüri "kompozit yapı nereden geliyor?" sorusuna doğrudan yanıt görür |

---

## Validation Robustness ve Şeffaflık

Bu proje **araştırma prototipi** olarak konumlandırılmıştır. Validation set küçüktür (10 olay, 2 baskın istasyon) — yarışma jürisinin sorabileceği epistemik sorulara peşinen yanıt veren 3 ek analiz:

### Bootstrap CI on GT Score

10 olay üzerinde 1000-resample bootstrap (seed=42):

| Metrik | Değer |
|--------|-------|
| Point estimate (current+cascade) | **10/10** |
| 95% CI (current+cascade) | **[10, 10]/10** (artifact — point modal'da) |
| Point estimate (current-only) | **9/10** |
| Cascade lift | **+1 olay** (Gold King) |
| Bootstrap mean ± SD (with cascade) | 10.00 ± 0.00 |

**Yorum:** Point modal'da (10/10) iken bootstrap CI yapay olarak `[10,10]` çıkar — gerçek belirsizlik aralığı **B4 disaggregated** current-only 9/10 olarak görünür. Cascade mekanizması Gold King 2015 IV sensör boşluğunu fiziksel hidrolojik gecikme penceresinden lab additive bonus üzerinden kurtarıyor. Multi-watershed validation hâlâ daha sağlam CI için gerekli.

### Per-Station Coverage

10 olay × 9 istasyon = 82 hücre (boş pencere atıldı). Bazı olaylar SAĞLAM (birden çok istasyonda doğrulandı), bazıları KIRILGAN (tek istasyon yakaladı):

| Sağlamlık | Olaylar |
|-----------|---------|
| ✓✓ ÇOK SAĞLAM (≥5/8 istasyon) | 2016 Snowmelt (8/8), 2019 Snowmelt (8/8), 2017 Snowmelt (5/8), 2015 Muson (5/8), 2022 Monsoon (5/9) |
| ⚠ KIRILGAN (1-4 istasyon) | Gold King 2015 (4/8 — cascade ile), 2018 Drought (3/8), 2014 Storm (2/8), 2019 Storm (2/8), 2025 Oct Storm (2/9) |

**Detay:** [`outputs/14_early_warning/per_station_validation.parquet`](outputs/14_early_warning/) + `validation_audit_report.txt` Bölüm 2.

### False Positive Rate / Precision

11 yıllık, 9 istasyon × 37,230 (site, day) hücre. "Pozitif tahmin" = alarm_level ≥ eşik. GT içi/dışı ayrımı:

| Eşik | Toplam pozitif | TP (GT içi) | FP (GT dışı) | Precision (alt sınır) | FP/yıl/istasyon |
|------|---------------|-------------|--------------|----------------------|-----------------|
| Uyarı+ | 1,815 | 632 | 1,183 | **0.348** | 10.11 |
| Alarm+ | 641 | 196 | 445 | **0.306** | 3.80 |
| Acil Durum | 343 | 134 | 209 | **0.391** | 1.79 |

**Yorum:** Precision değerleri **alt sınır** — gerçek dünyada 10 GT olay listesi eksiktir; pencere dışındaki bazı "false alarm" günleri belgelenmemiş ek anomalileri yakalıyor olabilir. FP rate artışı (v1.0-demo 5.97 → HEAD 10.11) iki bağımsız katkıdan gelir: **Faz A** cascade union + lab additive bonus recall'ı 7/10 → 10/10 (current+cascade) yükseltirken doğal olarak cascade fan-out FP'leri artırdı; **Faz B** aynı recall'ı bağımsız metodoloji düzeltmeleriyle (val_mae model seçimi, STL fold-aware, causal nbh, B4 disagg) korudu — Faz B recall'a katkı yapmadı, **şeffaflık** ve **overfit yok** kanıtı sağladı. Operatör Alarm+ eşiğine geçerse FP 10.11 → 3.80 düşer.

---

## Audit Fix Şeffaflık Tablosu

Tüm metodoloji düzeltmeleri açıkça belgelenmiştir. Post-hoc audit fix'lerinin "GT'den önce mi sonra mı planlandı" şeffaflığı:

| Fix | Tarih | Tür | GT'den önce/sonra planlandı? |
|-----|-------|-----|------------------------------|
| WQI calibration (Cond=700 µS/cm) | 2026-05-04 | methodology | **Önce** — mining-watershed literatür kalibrasyonu |
| log-Turbidity Robust-Z transform | 2026-05-10 | methodology | **Önce** — log-normal dağılım theoretical priors |
| Compliance storm-guard (07/03) | 2026-05-15 | bug fix | **Sonra** (audit) — quarterly NPDES 90g penceresi storm günleri ezdiği gözlemlendi |
| Drought sustained-state (11/01) | 2026-05-15 | methodology | **Sonra** (audit) — 2018 drought RZ ile kaçırılıyor |
| Censoring DL/2 filter | 2026-05-15 | bug fix | **Sonra** (audit) — Cd lab_confirmed sansür artefaktları |
| "No Violation" regex fix | 2026-05-15 | bug fix | **Sonra** (audit) — 96 sahte SNC quarter elendi |
| WQI yön düzeltmesi (14/02) | 2026-05-19 | bug fix | **Sonra** — `prediction<40` ters yönlüydü, doğrusu `>75` (high WQI = bad) |
| Cause-aware multi-method consensus (14/01) | 2026-05-19 | methodology | **Önce + Sonra** — README "Gelecek Çalışma" maddesi 05-15'te yazılı (0.7 RZ + 0.2 Maha + 0.1 IF); operasyonel uygulama 05-19'da |
| Cause boost storm/drought/snowmelt 10→15 | 2026-05-19 | calibration | **Sonra** — ablation GT'ye etki yapmıyor (her ikisi 7/10), methodolojik kalibrasyon |
| Pb birim assert + mg/L→ug/L normalization (08/05) | 2026-05-22 | defensive | **Sonra** (audit Faz A1) — Pb 179,000 ug/L gerçek (Gold King literatür), defansif assert ileri xlsx revizyonları için |
| Buchman 2008 → EPA NRWQC CMC/CCC atıf (config.py) | 2026-05-22 | atıf | **Sonra** (audit Faz A2) — SQuiRTs aslında TEC/PEC kullanır, doğru atıf NRWQC |
| Gold King validation NM-only restored + cascade union (14/03) | 2026-05-22 | methodology | **Sonra** (audit Faz A3) — Phase 3.1 station listesi genişletmesi circular reasoning'di; cascade mekanizması daha temiz |
| Lab override max → additive bonus (config.py + 14/01) | 2026-05-22 | methodology | **Sonra** (audit Faz A4) — `max()` sensor health gating bypass'lıyordu; additive ile sebep + sensör entegre |
| FP trade-off raporu (validation_audit_report) | 2026-05-22 | transparency | **Sonra** (audit Faz A5) — Phase 2 vs Phase 3 karşılaştırma şeffaf |
| test_mae → val_mae model seçimi (14/02) | 2026-05-22 | methodology | **Sonra** (audit Faz B1) — Cawley & Talbot 2010; test seti hold-out olmalı, val ile model seç |
| STL fold-aware fit (10/05) | 2026-05-22 | methodology | **Sonra** (audit Faz B2) — full-series STL test seti'ne bakıyordu; train (≤2024-12-31) fit + extrapolation + train threshold |
| Causal neighborhood features (11/01, center=False) | 2026-05-22 | methodology | **Sonra** (audit Faz B3) — `±5g center=True` future leakage; `center=False` lookback 10g + bugün |
| Disaggregated recall raporu (14/03 + 14/06) | 2026-05-22 | transparency | **Sonra** (audit Faz B4) — current-only 9/10 vs current+cascade 10/10; cascade lift transparan |

### Overfitting Defense

Cause-aware consensus parametrelerinin overfit olup olmadığı **ablation çalışması** ile test edildi (2026-05-19/20, [`14_early_warning/05_ablation_study.ipynb`](14_early_warning/05_ablation_study.ipynb) + [`outputs/14_early_warning/ablation_study_report.txt`](outputs/14_early_warning/ablation_study_report.txt) + `viz_12/13_*.png`):

| Parametre | Plato aralığı | Plato uzunluğu | Verdict |
|-----------|---------------|----------------|---------|
| `storm_precip_thr` | 50-999 mm | 10 nokta | Plato — keyfi değil |
| `window_days` | 3-14 gün | 5 nokta | Plato — 7g ortada |
| `w_storm_rz` | 0.60-0.85 | 5 nokta | Plato — 0.70/0.80 identical |
| `cause_boost_storm` | 5-15 | 5 nokta | Plato — 10→15 GT'ye etki yok |

**Cliff yok.** Hiçbir parametrede tek noktada zıplama gözlenmedi. Bileşen ablation: ALL OFF (5/10) → +rolling (6) → +driver (6) → driver+rolling (7) → +cause_boost+15 (7). Mekanizmalar sinerjik, tek parametre tuning değil.

---

## Kilit Görseller

### Anomali tespiti — yöntem karşılaştırması
![Method comparison](outputs/10_anomaly_detection/viz_04_method_comparison_3way.png)

### Gold King 2015 — kaskad olay yayılımı (Faz 09)
![Gold King 2015](outputs/09_eda/viz_12_gold_king_event_2015.png)

### Sensör sağlığı scorecard heatmap (Faz 12)
![Sensor health](outputs/12_sensor_health/viz_07_scorecard_heatmap.png)

### Tahminleme — model × hedef × ufuk grid'i (Faz 13)
![Forecasting grid](outputs/13_forecasting/viz_13_model_metrics_grid.png)

### Erken uyarı — istasyon başına alarm timeline'ı (Faz 14)
![Alarm timeline](outputs/14_early_warning/viz_01_alarm_timeline_per_station.png)

---

## Sınırlar

| Sınır | Açıklama |
|-------|----------|
| Validation küçük ölçek | 10 GT olay; with-cascade 10/10 — current-only 9/10 (Gold King cascade-only). Bootstrap CI artifact ([10,10]); B4 disaggregated daha bilgilendirici. Multi-watershed validation hâlâ gerekli |
| Per-station kapsama heterojen | 2016/2019 Snowmelt 8/8 sağlam; 2014 Storm + 2019 Storm + 2025 Oct Storm + 2018 Drought tek-az istasyon dominant (kırılgan) |
| Held-out test yok | 2025 verisi train kapsamı dışında ama açıkça etiketli held-out değil; threshold'lar 2014-2024'ten kalibre edildiği için örtük held-out (Faz B2/B3 sonrası STL ve nbh artık fold-aware) |
| Test seti küçük (~16 ay) | 2025 Oct Storm dominant; metrikler bu olaya hassas |
| MC Dropout kapsama %70–85 | Hedef %95'in altında — temperature scaling kalibrasyonu gerekli |
| 2025 Oct Storm artık tetiklenmiş | Phase 3.1 lab additive + cascade union sonrası **Acil Durum** seviyesinde yakalandı (Faz A audit sonrası). Önceki underclock kapatıldı |
| `Cond_uScm` yüksek NaN (%69+) | Forecasting değeri sınırlı; lab kalibrasyonu eksik. Ana operasyonel hedef WQI + Flow |
| Cascade sabit travel time | Faz 5 rolling 90g ortalama; gerçekte debiye göre değişir (Phase 2.3 flow-dep cascade lag kısmen telafi) |
| WQP lab seyrekliği | Aylık ~1-2 örnek; gerçek zamanlı doğrulama mümkün değil (Phase 3.1 EPA Bonita Peak arşivi 2015 olay penceresini doldurdu) |
| Preemptive alarm sayısı düştü (331 → 7) | Faz B1 val_mae model seçimi sonrası test-aggressive modeller artık seçilmiyor; cascade + seasonal recall'ı koruyor (10/10 GT) |
| Audit fix'lerin bir kısmı GT görüldükten sonra | "Audit Fix Şeffaflık Tablosu" bölümünde tam liste (12 satır); cause-aware consensus parametreleri ablation ile overfit'e karşı savunulmuş; Faz A+B audit fix'ler test-set bağımsız metodoloji düzeltmesi |

---

## Gelecek Çalışma

- **Faz 15 — Dashboard:** FastAPI backend + React (TypeScript) + Tailwind + Leaflet harita; real-time fetch entegrasyonu opsiyonel
- **Backend operasyonel katman:** Incremental USGS IV fetch + APScheduler + SQLite + webhook notification (şu an batch parquet pipeline; live operasyon için Faz 2)
- **Multi-watershed validation:** Animas dışında ≥2 ek havzada (örn. Mississippi tributary, Pacific Northwest) GT olay seti → bootstrap CI daralması
- **Stacked ensemble meta-learner:** Naif weighted ensemble'ın açığını kapatmak için meta-features (rejim, lag) ile stacked regression
- **MC Dropout temperature scaling:** Belirsizlik kapsamasını %95 hedefine yaklaştırmak için Platt/temperature scaling kalibrasyonu
- **Adaptif travel time:** Kaskad alarm motorundaki sabit lag → debiye bağlı dinamik lookup tablosu
- **WQP lab penceresi 7g → 30g:** Cascade union ile Gold King 2015 kurtarıldı; daha geniş pencere ile diğer historical olaylar için lab recovery yolları
- **STL fold-aware test-doğrulaması:** Faz B2 train-only fit + extrapolation şu an seasonal'ı doy medyan ile uzatıyor; statsmodels STLForecast wrapper ile daha sofistike trend modelleme denenebilir

---

## Belgeler

| Belge | Açıklama |
|-------|----------|
| [`CLAUDE.md`](CLAUDE.md) | Geliştirici kılavuzu — tasarım ilkeleri, common gotchas, fetch standartları, eşik tabloları |
| [`outputs/akademik_rapor.pdf`](outputs/akademik_rapor.pdf) | 54 sayfalık akademik rapor (tez tarzı) — jüri sunumu için |
| `outputs/<faz>/`*_report.txt | Faz başına insan okunabilir sentez raporları (10, 12, 13, 14) |
| `outputs/<faz>/viz_*.png` | Faz başına analitik görseller |

### Akademik Kaynaklar

Brown, R. M. ve ark. (1972). *A water quality index — Do we dare?* · Gal, Y. & Ghahramani, Z. (2016). *Dropout as a Bayesian approximation* · Liu, F. T. ve ark. (2008). *Isolation forest* · Mahalanobis, P. C. (1936). *On the generalized distance in statistics* · Mann, H. B. (1945). *Nonparametric tests against trend* · Hochreiter, S. & Schmidhuber, J. (1997). *Long short-term memory* · Taylor, S. J. & Letham, B. (2018). *Forecasting at scale (Prophet)* · Chen, T. & Guestrin, C. (2016). *XGBoost: A scalable tree boosting system*.

---

## Lisans ve Teşekkür

Bu proje **Teknofest / TÜBİTAK 2026** yarışması kapsamında akademik amaçlarla geliştirilmiştir. Tüm veri kaynakları (USGS, NASA POWER, EPA, OpenAQ) kamuya açıktır; herhangi bir ücretli abonelik gerektirmez.

> **Veri kullanım bildirimi:** USGS, NASA POWER ve EPA verileri kamu malıdır; OpenAQ verileri CC BY 4.0 lisansı altındadır. Bu projedeki tüm bulgular bu kaynaklara dayanır ve ilgili kurumlara atıfla kullanılır.

---

<div align="center">

*Animas Nehri · Colorado-New Mexico · 2014-2026*

</div>
