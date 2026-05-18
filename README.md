<div align="center">

# USGS Akıllı Su Kalitesi İzleme Sistemi

### *Animas Nehri havzasında çok aşamalı, çok kaynaklı, sensör-sağlığı kapılı bir su kalitesi anomali tespiti ve erken uyarı pipeline'ı*

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white)
![Jupyter](https://img.shields.io/badge/Jupyter-Notebook-F37626?style=flat-square&logo=jupyter&logoColor=white)
![Pandas](https://img.shields.io/badge/Pandas-2.x-150458?style=flat-square&logo=pandas&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.3+-F7931E?style=flat-square&logo=scikit-learn&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-2.15-FF6F00?style=flat-square&logo=tensorflow&logoColor=white)
![XGBoost](https://img.shields.io/badge/XGBoost-2.x-00599C?style=flat-square)
![Status](https://img.shields.io/badge/Faz_01--14-Tamamland%C4%B1-success?style=flat-square)
![Yarışma](https://img.shields.io/badge/Teknofest%2FT%C3%9CB%C4%B0TAK-2026-blue?style=flat-square)

*9 USGS istasyonu · 10 yıllık veri · 6 veri kaynağı · 14 fazlı modüler boru hattı · 4 farklı tahminleme modeli*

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
| **11 kategorili sebep atribüsyonu** | Doğrudan kanıt → meteoroloji → yardımcı → kapsam-dışı hiyerarşisi |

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
│  Mahalanobis            │    │  (11 kategori)          │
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
│             FAZ 14 — ERKEN UYARI MOTORU (Kompozit + Kaskad + Preemptive)   │
│   final_alarm_timeline.parquet  (~4.940 alarm, 5/10 GT olay başarılı)     │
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
08_water_samples/       WQP fetch + process + metal analysis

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

14_early_warning/       01_alarm_composite · 02_cascade_and_forecast
                        03_validation_and_export
```

### Akademik rapor üretimi

```bash
.venv/Scripts/python scripts/generate_report.py
# → outputs/akademik_rapor.pdf (52 sayfa, ~9 MB, 26 figür gömülü)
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
│   ├── 14_early_warning/        # 9 görsel + early_warning_report.txt
│   └── akademik_rapor.pdf       # 52 sayfa derli toplu rapor
│
├── scripts/                     # yardımcı CLI scriptleri
│   └── generate_report.py       # PDF üretici (reportlab)
│
├── 01_sensor_discovery/ ... 14_early_warning/   # 14 faz notebook'ları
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
| Toplam final alarm | ~4.940 (composite + cascade + preemptive) |
| 10 GT olay recall (Robust-Z) | **%70.7** |
| Alarm motoru başarısı | **5/10** olay beklenen seviyede tetiklendi |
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

| Olay | Beklenen | Gerçekleşen |
|------|----------|-------------|
| 2014 Sonbahar | Uyarı | Gözlem |
| 2015 Muson | Uyarı | Gözlem |
| 2015 Gold King | Acil Durum | Tetiklenmedi |
| 2016 Snowmelt | Uyarı | **Uyarı** |
| 2017 Snowmelt | Uyarı | **Uyarı** |
| 2018 Drought | Uyarı | **Uyarı** |
| 2019 Snowmelt | Uyarı | **Uyarı** |
| 2019 Storm | Uyarı | Gözlem |
| 2022 Monsoon | Uyarı | **Uyarı** |
| 2025 Oct Storm | Alarm | Gözlem |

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
| Validasyon küçük ölçek | 10 GT olay, 2 istasyon dominant — diğer 7 istasyonun anomalileri precision/recall'a girmiyor |
| Test seti küçük (~16 ay) | 2025 Oct Storm dominant; metrikler bu olaya hassas |
| MC Dropout kapsama %70–85 | Hedef %95'in altında — temperature scaling kalibrasyonu gerekli |
| Tek-method anomali zayıflığı | Mahalanobis ve IF storm'larda 0 oy → max base puan 30 → Uyarı eşiği zor aşılır |
| 2025 Oct Storm underclock | Tüm pipeline boyunca bu olay düşük tetiklenmiş |
| `Cond_uScm` yüksek NaN (%69+) | Forecasting değeri sınırlı; lab kalibrasyonu eksik |
| Cascade sabit travel time | Faz 5 rolling 90g ortalama; gerçekte debiye göre değişir |
| WQP lab seyrekliği | Aylık ~1-2 örnek; gerçek zamanlı doğrulama mümkün değil |

---

## Gelecek Çalışma

- **Faz 15 — Dashboard:** FastAPI backend + React (TypeScript) + Tailwind + Leaflet harita; real-time fetch entegrasyonu opsiyonel
- **Stacked ensemble meta-learner:** Naif weighted ensemble'ın açığını kapatmak için meta-features (rejim, lag) ile stacked regression
- **MC Dropout temperature scaling:** Belirsizlik kapsamasını %95 hedefine yaklaştırmak için Platt/temperature scaling kalibrasyonu
- **Adaptif travel time:** Kaskad alarm motorundaki sabit lag → debiye bağlı dinamik lookup tablosu
- **Multi-method konsensüs eşik ayarı:** Storm tipi olaylar için method ağırlıklarını Robust-Z lehine kaydırma (örn. 0.7 RZ + 0.2 Maha + 0.1 IF); precision/recall trade-off testi gerekir

---

## Belgeler

| Belge | Açıklama |
|-------|----------|
| [`CLAUDE.md`](CLAUDE.md) | Geliştirici kılavuzu — tasarım ilkeleri, common gotchas, fetch standartları, eşik tabloları |
| [`outputs/akademik_rapor.pdf`](outputs/akademik_rapor.pdf) | 52 sayfalık akademik rapor (tez tarzı) — jüri sunumu için |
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
