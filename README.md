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
│  final_alarm_timeline_v2.parquet  (9.023 alarm, 7/10 GT olay, CI [4,10])  │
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

09_eda/                 01_unified_daily  · 02_univariate
                        03_cross_source  · 04_event_studies

10_anomaly_detection/   01_baseline_robust_z     · 02_isolation_forest
                        03_validation_comparison · 04_mahalanobis_multivariate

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
| Toplam final alarm (v2) | **9.023** (current 2.730 + cascade 5.614 + preemptive 331 + seasonal 348) |
| 10 GT olay recall (Robust-Z) | **%70.7** |
| Alarm motoru başarısı | **7/10** olay beklenen seviyede tetiklendi (95% CI: [4, 10]/10, bootstrap) |
| Precision (Uyarı+, alt sınır) | **0.434** — yılda 5.97 false alarm/istasyon |
| Precision (Alarm+, alt sınır) | **0.381** — yılda 0.60 false alarm/istasyon |
| Failed sensör | 5/39 (tümü pH — biofouling) |
| WQI t+1 en iyi MAE | **5.62** (SARIMA, Durango) |
| Naif ensemble sonucu | 9/9 hücrede tek model performansının altında |

### Tahminleme — Test MAE (en iyi modeller)

| Hedef | h=1 | h=3 | h=7 |
|-------|-----|-----|-----|
| `WQI_mean` | **SARIMA 5.62** | LSTM 10.38 | LSTM 12.04 |
| `Cond_uScm_mean` | XGBoost 13.20 | XGBoost 31.31 | LSTM 46.77 |
| `Flow_cfs_mean` | **SARIMA 45.14** | SARIMA 105.82 | SARIMA 156.47 |

### 10 Ground-Truth Olay Validasyonu

2026-05-19 audit'inde cause-aware multi-method consensus + 7g rolling max ile **5/10 → 7/10** iyileştirme:

| Olay | Beklenen | Gerçekleşen | Max Score | İstasyon Yakaladı |
|------|----------|-------------|-----------|-------------------|
| 2014 Sonbahar Storm | Uyarı | **Uyarı** | 61.7 | 8/8 ✓ sağlam |
| 2015 Muson | Uyarı | Gözlem | 41.9 | 0/8 ✗ kırılgan |
| 2015 Gold King | Acil Durum | Tetiklenmedi | 0 | 0/8 ✗ 2015 IV sensor gap |
| 2016 Snowmelt | Gözlem | **Uyarı** ⬆ | 76.8 | 8/8 ✓ sağlam |
| 2017 Snowmelt | Gözlem | **Uyarı** ⬆ | 75.0 | 5/8 ✓ |
| 2018 Drought | Uyarı | **Alarm** ⬆ | 82.0 | 2/8 ⚠ tek istasyon dominant |
| 2019 Snowmelt | Gözlem | **Alarm** ⬆ | 81.7 | 8/8 ✓ sağlam |
| 2019 Storm | Uyarı | **Uyarı** | 51.7 | 1/8 ⚠ kırılgan |
| 2022 Monsoon | Uyarı | **Alarm** ⬆ | 78.5 | 5/9 ✓ |
| 2025 Oct Storm | Alarm | Uyarı | 67.1 | 1/9 ⚠ pipeline underclock |

⬆ = beklenen seviyeyi aştı (success). Per-station detay: `outputs/14_early_warning/validation_audit_report.txt`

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

---

## Validation Robustness ve Şeffaflık

Bu proje **araştırma prototipi** olarak konumlandırılmıştır. Validation set küçüktür (10 olay, 2 baskın istasyon) — yarışma jürisinin sorabileceği epistemik sorulara peşinen yanıt veren 3 ek analiz:

### Bootstrap CI on GT Score

10 olay üzerinde 1000-resample bootstrap (seed=42):

| Metrik | Değer |
|--------|-------|
| Point estimate | **7/10** |
| 95% CI | **[4, 10]/10** |
| Bootstrap mean ± SD | 7.02 ± 1.46 |
| Modal değer | 7/10 (26.5%) |

**Yorum:** "7/10" bir nokta tahmini; küçük örnekte ±2 doğal varyans. CI geniş, ancak dağılımın modal değeri 7 — sistemin tipik performansı yedi olayı yakalamaktır. Daha dar CI için multi-watershed validation gerekli.

### Per-Station Coverage

10 olay × 9 istasyon = 82 hücre (boş pencere atıldı). Bazı olaylar SAĞLAM (birden çok istasyonda doğrulandı), bazıları KIRILGAN (tek istasyon yakaladı):

| Sağlamlık | Olaylar |
|-----------|---------|
| ✓✓ ÇOK SAĞLAM (≥5/8 istasyon) | 2014 Storm (8/8), 2016 Snowmelt (8/8), 2019 Snowmelt (8/8), 2017 Snowmelt (5/8), 2022 Monsoon (5/9) |
| ⚠ KIRILGAN (1-2 istasyon) | 2018 Drought (2/8), 2019 Storm (1/8), 2025 Oct Storm (1/9) |
| ✗ NO_SIGNAL | 2015 Muson (0/8), Gold King 2015 (0/8 — IV gap) |

**Detay:** [`outputs/14_early_warning/per_station_validation.parquet`](outputs/14_early_warning/) + `validation_audit_report.txt` Bölüm 2.

### False Positive Rate / Precision

11 yıllık, 9 istasyon × 37,230 (site, day) hücre. "Pozitif tahmin" = alarm_level ≥ eşik. GT içi/dışı ayrımı:

| Eşik | Toplam pozitif | TP (GT içi) | FP (GT dışı) | Precision (alt sınır) | FP/yıl/istasyon |
|------|---------------|-------------|--------------|----------------------|-----------------|
| Uyarı+ | 1,233 | 535 | 698 | **0.434** | 5.97 |
| Alarm+ | 113 | 43 | 70 | **0.381** | 0.60 |
| Acil Durum | 3 | 0 | 3 | 0.000* | 0.03 |

\* Acil Durum eşiği henüz GT olayda görülmedi (Gold King 2015 IV gap). 3 gün ile istatistiksel anlamlılık yok.

**Yorum:** Precision değerleri **alt sınır** — gerçek dünyada 10 GT olay listesi eksiktir; pencere dışındaki bazı "false alarm" günleri belgelenmemiş ek anomalileri yakalıyor olabilir. Operatör perspektifinden: yılda istasyon başına 6 Uyarı veya 0.6 Alarm — kabul edilebilir maliyet.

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
| Validation küçük ölçek | 10 GT olay; bootstrap 95% CI: [4, 10]/10. Multi-watershed validation gerekli daha dar CI için |
| Per-station kapsama heterojen | 2014/2016/2019 Snowmelt 8/8 sağlam; 2019 Storm + 2025 Oct Storm + 2015 Muson tek istasyon dominant (kırılgan) |
| Held-out test yok | 2025 verisi train kapsamı dışında ama açıkça etiketli held-out değil; threshold'lar 2014-2024'ten kalibre edildiği için örtük held-out |
| Test seti küçük (~16 ay) | 2025 Oct Storm dominant; metrikler bu olaya hassas |
| MC Dropout kapsama %70–85 | Hedef %95'in altında — temperature scaling kalibrasyonu gerekli |
| 2025 Oct Storm underclock | Tüm pipeline boyunca bu olay düşük tetiklenmiş (Faz 13 + Faz 14 + 14/04 hepsinde) |
| `Cond_uScm` yüksek NaN (%69+) | Forecasting değeri sınırlı; lab kalibrasyonu eksik. Ana operasyonel hedef WQI + Flow |
| Cascade sabit travel time | Faz 5 rolling 90g ortalama; gerçekte debiye göre değişir |
| WQP lab seyrekliği | Aylık ~1-2 örnek; gerçek zamanlı doğrulama mümkün değil |
| Audit fix'lerin bir kısmı GT görüldükten sonra | "Audit Fix Şeffaflık Tablosu" bölümünde tam liste; cause-aware consensus parametreleri ablation ile overfit'e karşı savunulmuş |

---

## Gelecek Çalışma

- **Faz 15 — Dashboard:** FastAPI backend + React (TypeScript) + Tailwind + Leaflet harita; real-time fetch entegrasyonu opsiyonel
- **Backend operasyonel katman:** Incremental USGS IV fetch + APScheduler + SQLite + webhook notification (şu an batch parquet pipeline; live operasyon için Faz 2)
- **Multi-watershed validation:** Animas dışında ≥2 ek havzada (örn. Mississippi tributary, Pacific Northwest) GT olay seti → bootstrap CI daralması
- **Stacked ensemble meta-learner:** Naif weighted ensemble'ın açığını kapatmak için meta-features (rejim, lag) ile stacked regression
- **MC Dropout temperature scaling:** Belirsizlik kapsamasını %95 hedefine yaklaştırmak için Platt/temperature scaling kalibrasyonu
- **Adaptif travel time:** Kaskad alarm motorundaki sabit lag → debiye bağlı dinamik lookup tablosu
- **2025 Oct Storm underclock fix:** Pipeline-wide tahmin + alarm motoru bu olayda 13 puan eksik — stacked ensemble + per-station alarm fusion adaylar
- **WQP lab penceresi 7g → 30g:** Gold King 2015 IV gap'i için lab tabanlı recovery yolu (yapısal sınır azaltma denemesi)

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
