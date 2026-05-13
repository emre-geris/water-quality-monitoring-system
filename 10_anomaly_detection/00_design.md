# Faz 10 — Anomali Tespiti: Tasarım Taslağı

## 1. Hedef

Animas Nehri zincirinde **gerçek zamanlı anomali tespiti** için aday yöntemleri geliştirmek ve
ground-truth olaylarla doğrulamak. Çıktı: zincir genelinde her gün için bir **anomali skoru**
ve bir **anomali bayrağı** (binary).

## 2. Veri Girdileri

`09_eda/01_unified_daily.ipynb` çıktısı (`unified_daily.parquet`, 37.230 satır × 73 kolon):

- IV günlük agregatlar (Flow, Cond, Turb, pH, Temp, Gage + p95, std)
- WQI günlük ort./max/n_valid
- Hava (NASA POWER): precip, temp, snow, 7d/30d rolling
- Debi türetilmiş özellikler (flow_ratio, z-score, high/low flag)
- Hava kalitesi (havza ort.): PM2.5/10, O3, NO2, SO2 + event flags
- Kirlilik statik (NPDES/Superfund uzaklıkları, TRI yıllık)

## 3. Yöntem Aday Listesi

### 3a. Rejim-Aware İstatistiksel Tabaka (baseline)

Rejim (Kar erimesi / Muson / Taban akışı — `config.assign_regime`) bazlı:

- Her rejim × parametre için 10-yıl medyan + MAD (median absolute deviation)
- `robust_z = (x − rejim_median) / (1.4826 × rejim_MAD)`
- Eşik: `|robust_z| > 3.5` → anomali bayrağı

**Neden rejim-aware?** Bahar kar erimesinde 5000 cfs flow "normal", muson taban akışında "aşırı".
Tek bir 10-yıl baseline kullanmak yarısı yıl boyunca yanlış-pozitif/negatif üretir.

### 3b. Çok-Değişkenli — Isolation Forest

Joint feature space üzerinde:

```
features = [Flow_zscore, Cond_zscore, Turb_zscore, pH_dev,
            WQI, precip_7d_sum, snow_melt]
model = IsolationForest(contamination=0.01, n_estimators=200)
```

`contamination=0.01` → günlerin %1'i anomali kabul edilir (gözlenen olay yoğunluğuna yakın).

### 3c. Sıralı (Sequence) — Univariate LSTM Reconstruction (opsiyonel, 13_forecasting ile ortak)

Eğer kaynak/zaman yeterse:
- Her parametre için 30-gün pencere reconstruction LSTM
- Reconstruction error > threshold → anomali

Risk: az veri (~4500 gün/istasyon), tek-istasyon LSTM eğitim için sınırda.

## 4. Ground-Truth Doğrulama

### Bilinen Olaylar

| Olay | Tarih | Tip | Beklenen sinyal |
|------|-------|-----|------------------|
| Gold King Mine spill | 2015-08-05 | Maden suyu deşarjı | Cond ↑, pH ↓, lab metaller ↑ |
| 2015 Muson olayları | 2015 Tem–Eyl | Storm | Turb ↑, Flow ↑, precip ↑ |
| 2017 Bahar zirvesi | 2017-05–06 | Kar erimesi | Flow ↑, Cond ↓ |
| 2019 Storm | 2019-09 | Yağışlı muson | Turb ↑, Flow ↑ |

### Metrikler

- **Precision** (anomali bayraklarının doğruluğu — yanlış-pozitif kontrolü)
- **Recall** (gerçek olayların yakalanma oranı — özellikle Gold King)
- **F1**
- **Time-to-detect** (olay başlangıcından bayrağa kaç saat?)

### Sınırlar (önceden kabul)

- **2015 olayları için IV verisi seyrek** → recall düşük olabilir (`03_water_quality` özet kabul edilmiş)
- **OpenAQ 2019–2021 boşluk** → hava kalitesi feature'ı bu dönemde yok
- **WQP lab gözlemleri yıllık ~20/istasyon** → ayrı bir lab anomali katmanı küçük örnekli

## 5. Notebook Yapısı (önerilen)

| Notebook | Amaç | Görseller |
|----------|------|-----------|
| `01_baseline_robust_z.ipynb` | Rejim-aware robust-Z; bayrak üretimi | Histogram, time-series with flags, precision-recall |
| `02_isolation_forest.ipynb` | Çok-değişkenli IF; SHAP feature importance | Feature contribution bar, score timeline, decision boundary projection |
| `03_validation_known_events.ipynb` | Ground-truth metrikleri (Gold King + storm) | Confusion matrix, ROC, event zoom-in |
| `04_compare_methods.ipynb` | Robust-Z vs IF karşılaştırma + final tercihler | Side-by-side comparison, P-R curves, runtime |

## 6. Çıktılar

- `data/processed/10_anomaly_detection/anomaly_scores.parquet` (date × site × method × score)
- `data/processed/10_anomaly_detection/anomaly_flags.parquet` (date × site × flag)
- `outputs/10_anomaly_detection/viz_*.png` (her notebook ≥3 görsel)
- `outputs/10_anomaly_detection/method_comparison_report.txt`

## 7. Sonraki Bağlantı

- `11_cause_analysis/` → anomali bayraklarının kaynak atribüsyonu (hava? debi? kirletici?)
- `13_forecasting/` → LSTM reconstruction katmanı paylaşılabilir
- `14_early_warning/` → bayrakları kompozit alarm dizinine çevir

---

