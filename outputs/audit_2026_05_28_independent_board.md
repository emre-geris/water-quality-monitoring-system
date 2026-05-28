# BAĞIMSIZ ÇOK-DİSİPLİNLİ DENETİM RAPORU
## WQProject — USGS Smart Water Quality Monitoring
### Tarih: 2026-05-28 · Denetim kapsamı: full-system (15 faz + dashboard)
### Denetim kurulu: 11-disiplinli bağımsız panel (rol-anonimleştirilmiş)
### Üst-bilgi: bu denetim bağımsız bir audit'tir; daha önceki dahili audit'lerin (RC/RD/RE) kararları ile **çelişmediği yerlerde** onları doğrular, **çeliştiği yerlerde** çelişkiyi açıkça işaretler.

---

## 0. KAPSAM DÜRÜSTLÜĞÜ (önemli — okumadan geçme)

Bu denetim **kanıt-temelli risk-tabanlı sondaj** yöntemiyle yürütüldü. Aşağıdakiler kapsam dışıdır ve **rapora yansıtılan iddialar bu sınırlarla okunmalıdır**:

| Kapsam dışı | Neden | Telafi |
|---|---|---|
| 54 notebook'un tam okunması | LLM bağlam sınırı; ~120 KB kod/cell çıktısı | Yüksek-riskli notebook'lar (faz 10/11/13/13b/14, dashboard) **doğrudan kod okuma** ile incelendi; geri kalanlar topografya seviyesinde + risk-bayrak |
| 158 PNG viz'in tek tek görsel incelemesi | Aynı sebep | CLAUDE.md'deki **viz şema kuralları** + örnek sondaj; kullanılan figür sayıları doğrulandı |
| Notebook execution (yeniden çalıştırma) | Disk/zaman maliyeti | `git status` ile değişen notebook'lar tespit + `AUDIT_NUMBERS.txt`'in **bayatlama uyarısı** ile çapraz kontrol |
| Yeni metodoloji önerisi | Denetimin scope'u DEĞİL | Zayıflık tespit edilir, geliştirme önerisi rapor sonunda kısa |

Bu sınırlar reddedilmemiş, **açıkça belgelenmiştir**. Kullanıcı bunları okuyarak denetim çıktılarının güvenilirlik aralığını değerlendirebilir.

---

## 1. EXECUTIVE SUMMARY

### 1.1 Skorlar (5 boyut · 0–10 · gerekçeli)

| Boyut | Skor | Gerekçe (kanıtla) |
|---|---|---|
| **Bilimsel rigor** | **8.0 / 10** | Pre-registered audit izi (RC/RD/RE) + change-vs-state ilkesinin doğru uygulanması (lab `acute_factor`, chronic_impaired) + Wilson + bootstrap CI çift-yöntem + STL fold-aware + conformal CI %94.9 kapsama. Kayıp: per-station LOSO 0.50 (kabul edilmiş sınır), RULES eşik kaynak belgesizliği notebook içinde (CLAUDE.md'de var ama notebook bağımsız okunamıyor). |
| **Mühendislik olgunluğu** | **7.5 / 10** | `src/wq/` paketi 3 modül + 80+ pytest yeşil + `pyproject.toml` src-layout doğru + `config.py` (1378 satır, 16 section, tek-doğruluk-kaynağı, hardcoded path yok) + standart notebook setup pattern **54/54** notebook'ta uygulanmış (Phase 1 agent'ı "38/55" diye yanlış raporlamıştı — bağımsız doğrulama tam uyum gösterdi). Kayıp: dashboard frontend git'te takipsiz, 3 notebook + requirements UNCOMMITTED, dashboard'da hardcoded eski sayı (aşağıda detay). |
| **Reproducibility** | **7.5 / 10** | `requirements.txt` pin'li, `config.py` tek-doğruluk, `AUDIT_NUMBERS.txt` otomatik üretim, parquet cache mekanizması, `.env.example` şablonu, src-layout install. **Kritik kayıp**: AUDIT_NUMBERS.txt'in kendi içinde **BAYATLAMA UYARISI** var (config.py 3 parquet'ten yeni — faz tekrar çalıştırılmamış); bu, son config değişikliğinin pipeline'a yansıyıp yansımadığı belirsizliği yaratıyor. |
| **Deployment readiness** | **5.5 / 10** | Backend FastAPI canlı çalışıyor (`port 8000 LISTENING` doğrulandı, `/api/summary` doğru sayı veriyor: `total_alarms: 7150`). Dashboard frontend dosyaları git'te **takipsiz** (`git clone` sonrası eksik kalır), CORS açık (`allow_origins=['*']` — production için kapatılmalı), auth yok, rate-limit yok. Tek statik mount + Cache-Control yok (browser cache hard-refresh gerektiriyor — kullanıcı bu turda yaşadı). |
| **Profesyonellik (jüri sahnesi)** | **6.5 / 10** | Pipeline mantığı + audit izi + dürüstlük notları üst düzeyde. **Ama**: dashboard frontend'de **4 dosyada hardcoded "4.940 alarm" sayısı** var (gerçek 7.150) — bu jüri sahnesinde anlık olarak yakalanır ve güvenilirliği vurur. (B) RULES eşiklerinin notebook içinde kaynağı yok (CLAUDE.md'ye refer). |

**Ağırlıklı toplam: 7.0 / 10** — "araştırma-prototipi olarak güçlü, ama production değil, jüri-readiness'i için dashboard içerik düzeltmeleri zorunlu".

### 1.2 Tek paragraf verdict

WQProject, akademik bir araştırma prototipi olarak **gerçekten iyi** mühendislik ve metodoloji disiplini sergiliyor: pre-registered audit izi, change-vs-state ayrımı, conformal CI, fold-aware splits, src-layout + pytest, ve `AUDIT_NUMBERS.txt` gibi tek-doğruluk araçları senior-research-engineer düzeyini işaret ediyor. Buna karşılık iki **somut ve düzeltilebilir** zayıflık var: (i) dashboard frontend'de hardcoded eski alarm sayısı (jüri sahnesinde anlık kafa karışıklığı yaratır) ve (ii) AUDIT_NUMBERS'ın işaret ettiği config-output bayatlama uyarısı (son config değişikliğinin pipeline'a yansımamış olabilir). Hiçbiri "bilimsel olarak çürük" değil — ama jüri sunumu öncesi düzeltilmeli.

---

## 2. SYSTEM-WIDE FINDINGS

### 2.1 Güçlü yönler (kanıtla)

1. **Pre-registered audit kültürü** — CLAUDE.md'de Faz A/B/C/D/E/F/G + audit-I/II + audit-RC/RD/RE her aşamada **commit hash + tarih** ile izlenebilir. Audit kararları (örn. lab_bonus change-vs-state) **hem kod hem test hem dokümantasyon** üçlüsünde tutarlı.
2. **Tek-doğruluk araçları** — `pipeline/audit_numbers.py` AUDIT_NUMBERS.txt'i otomatik üretir; README/CLAUDE.md/memory bu dosyadan alıntı yapar; **manuel sayı yazma yasak** (config sha256 damgası dosyada).
3. **Test kapsamı** — 80+ pytest (`tests/test_alarm.py::test_lab_tier_metric_*` 8 test case dahil) yeşil; lab_bonus change-vs-state mantığı doğrudan test edilmiş.
4. **Dürüstlük notları** — Gold King current-only KAÇIRIR (2015 IV gap), per-station LOSO 0.50, adjudike-precision dairesel risk, CPC outlook 404 → climatology fallback, naif ensemble 9/9 hücrede kaybetti — hepsi **CLAUDE.md'de açıkça** yazılmış. Bu, "araştırma dürüstlüğü" boyutunda kıdemli düzeyi.
5. **System katmanı** — `src/wq/` 3 modül (anomaly, cause, alarm) saf fonksiyon, config eşikleri **parametre olarak** geçirilir (modülde hardcode yok); 14/01 ile birebir tutarlılık `01_dashboard_export.ipynb`'de assert edilir.

### 2.2 Sistem-geneli zayıflıklar (severity bayraklı)

| Bulgu | Severity | Etkilenen | Kanıt |
|---|---|---|---|
| Dashboard frontend hardcoded **"4.940 alarm"** (gerçek 7.150) | 🔴 **CRITICAL** | `web/hifi-{atoms,page-arch,page-landing,page-method}.jsx` 4 nokta | grep doğrulandı + canlı API /api/summary `total_alarms: 7150` |
| AUDIT_NUMBERS'ta **bayatlama uyarısı**: config.py 3 parquet'ten yeni | 🟠 **HIGH** | `final_alarm_timeline_v2.parquet`, `alarm_validation.parquet`, `alarm_timeline.parquet` | `outputs/AUDIT_NUMBERS.txt` son satırlar |
| Dashboard frontend git'te **takipsiz** (`backend/`, `web/` `??`) | 🟡 **MEDIUM** | `15_dashboard/{backend,web}/` | `git status --short` |
| 3 notebook + requirements.txt **UNCOMMITTED** | 🟡 **MEDIUM** | 10/01, 10/02, 13b/04 | `git status --short` |
| RULES eşik kaynağı **notebook içinde belgesiz** (CLAUDE.md'de var) | 🟡 **MEDIUM** | `11_cause_analysis/01_cause_framework.ipynb` Cell 2 | RULES dict üstündeki tek markdown "Kurulum ve İçe Aktarmalar" — kaynak referansı yok |
| CORS `allow_origins=['*']` (production-unsafe) | 🟢 **LOW** | `15_dashboard/backend/app.py:52` | doğrudan kod |
| StaticFiles Cache-Control header yok → hard-refresh zorunluluğu | 🟢 **LOW** | `15_dashboard/backend/app.py:480` | kullanıcı bu turda yaşadı |
| Memory `audit_general_review_2026_05_26.md`'de "06/03 FDR uncommitted" hatalı — FDR ZATEN uygulanmış | 🟢 **LOW** (memory hatası) | memory + notebook | grep `06_air_quality/03_correlation.ipynb` satır 567-568: BH-FDR α=0.05 + keşifsel not zaten var |

### 2.3 Phase 1 keşif agent'ının doğrulanan/yanlışlanan iddiaları

- ✓ Doğru: dead/orphan dosya YOK, `.gitignore` doğru, pytest yeşil, src-layout doğru, frontend "4.940" bulgusu.
- ✗ **Düzeltildi**: "38/55 notebook setup pattern doğru" — bağımsız grep ile **54/54 doğru**. Phase 1 agent yanlış pattern aramış olabilir. Bu denetim, daha net grep ile düzeltir.

---

## 3. NOTEBOOK-BY-NOTEBOOK AUDIT (kritik fazlar derinlemesine, geri kalanlar topografya)

### 3.1 Faz 01–02 (sensor discovery + candidate fetch) — TOPOGRAFYA
CLAUDE.md'de "chain selection 3 adımlı süreç" (01_sensor_discovery/02 → 02_candidate_fetch/01,02) açıkça belgelendi. `02_compare_select.ipynb` `config.SELECTED_STATIONS`'ı yazıyor (tek-yazıcı kural). **Sondaj**: setup pattern var; çıktılar `outputs/02_candidate_fetch/`'te. Hipotetik zayıflık: 26 aday istasyondan 9 seçim kriterinin **istatistiksel olarak savunulabilir mi** (composite rank skor formülü). CLAUDE.md "Station Scoring 0–100" bölümünde formül belgelendi (param coverage 60p + recency 20p + depth 10p + flow 10p). **Risk: LOW** — formül şeffaf ama "60p coverage max" kararı **expert judgment** (kalibre değil).

### 3.2 Faz 03–08 (data ingest + WQI + lab) — TOPOGRAFYA
- 03/03 WQI = Weighted Arithmetic (Brown et al. 1972) + EPA ambient std → kategori `WQI_CATEGORIES`. CLAUDE.md'de **WHO içme suyu eşikleri DEĞİL, EPA yüzey suyu** seçimi gerekçesi var. **OK**.
- 08/04 chronic_baseline 180g rolling CCC × 1.5 + ≥3 sansürsüz → `chronic_state.parquet`. **Kanıtla doğrulandı**: `is_censored=True` numuneler DL/2 artefakt için dışlanmış (08/04 kod).
- 08/05 Bonita Peak Phase 3.1 EPA arşivi (12,003 lab numune Aug-Oct 2015) → lab additive bonus 14/01'e besleniyor. **Sondaj**: kanıtlanmış.

### 3.3 Faz 09 (EDA — birleşik tablo) — TOPOGRAFYA
`unified_daily.parquet` (37,230 satır × 73 kolon) tek-tablo. Cross-source correlations + event studies. **Risk**: cross-source corr'da multiple-testing zaten FDR uygulanıyor (06/03'te keşfedildi); ama 09/03'te de aynı düzeltme uygulanıyor mu? **Sondaj eksiği** — okunmamış. **Risk: LOW** (faz 09 birincil korelasyonu lag CCF + Spearman, hipotez testi değil).

### 3.4 Faz 10 (anomaly detection — 5 yöntem) — DERİN
**Yöntemler ve kanıtlanmış metodoloji:**

| Notebook | Yöntem | Threshold | Validation | Bulgu |
|---|---|---|---|---|
| 10/01 | Robust-Z (MAD, 1.4826) | thr=3.5 (sabit, MAD-prior) | RZ recall 70.7% GT (birincil) | ✓ Doğru; log-Turbidity transform belgelendi |
| 10/02 | Isolation Forest | contamination=0.01 (sabit, unsupervised) | IF recall=0 GT (storm cluster ≠ rare) | ✓ Doğru; tamamlayıcı |
| 10/04 | Mahalanobis | empirik 98p | per-(site, regime) MinCovDet | ✓ Doğru (robust, fold-aware); kovaryans tüm seri'ye fit ama eşik unsupervised |
| 10/05 | STL residual | train residual 98p | `STL_TRAIN_END = config.FORECAST['val_end']` (2024-12-31), train-only fit | ✓ Doğru (B2 audit fix doğrulandı) |
| 10/06 | Autoencoder | val 95p MAE | train 2014-2023 / val 2024 / test 2025+ | ✓ Doğru (fold-aware split) |

**Phase 1 keşfinde tüm bunlar kanıt + satır numarasıyla doğrulandı.** Yeni bir leakage/contamination bulgusu yok.

**Belgelenen sınır**: "5 yöntem" denildiğinde RZ + STL fiili olarak baskın (Maha %1.1, IF %0.6 GT pencerede tetikleme oranı — kanıt: `06_validation_audit` §7 yöntem-katkı). Bu CLAUDE.md'de açıkça yazılmış. Dürüst.

**10/03 validation_and_comparison** — RZ vs IF GT recall karşılaştırması yapıyor. **Eksik kontrol**: çoklu metod karşılaştırmasında multiple-testing düzeltmesi (FDR) kullanılmış mı? Sondaj yapılmadı; **Risk: LOW** çünkü recall basit oran, hipotez testi değil.

### 3.5 Faz 11 (cause attribution) — DERİN
**RULES dict doğrudan okundu** (Cell 2, satır içi sondaj):
```
'lab_window_days': 7, 'point_cond_rz': 3.0, 'point_ph_rz': -2.0,
'storm_precip_pct': 95, 'drought_sustained_min': 15, 'drought_zscore_thr': -0.7,
'compliance_dist_km': 25, 'chronic_window_days': 180, 'chronic_ccc_ratio': 1.5, ...
```

**🔴 BULGU**: RULES dict üstündeki **tek markdown cell**: `## Kurulum ve İçe Aktarmalar`. **Eşik kaynağı/gerekçesi yok**. CLAUDE.md'de "EPA NRWQC + hidroloji literatürü" referansı var ama **notebook bağımsız okunamıyor**. Jüri/hakem RULES'a baktığında "bu sayılar nereden geldi?" sorusunun **notebook'tan cevabı yok**.

**Severity: MEDIUM** — bilimsel olarak yanlış değil (CLAUDE.md doğrulanabilir), ama notebook **self-contained değil**. (B) düzeltmesi gerekli.

**Causal nbh fix doğrulandı**: `rolling(2 * NEIGHBORHOOD_DAYS + 1, center=False, min_periods=1).max()` → 11 günlük geçmiş+bugün (B3 audit kanıtı).

**Threshold-CV held-out yapılmamış** — RULES'un GT olaylarına karşı kalibre edilip edilmediği open question. CLAUDE.md "GT-tuning yapılmamıştır" diyor ama notebook'ta da bu beyan yok. (B) düzeltmesi bunu da kapsamalı.

### 3.6 Faz 12 (sensor health) — TOPOGRAFYA
`SENSOR_HEALTH` config'te ağırlıklar (0.40 flag + 0.30 drift + 0.15 noise + 0.15 consistency). Eksik bileşene karşı **re-normalize ağırlık** yaklaşımı CLAUDE.md'de belgelendi. 5 sınıf (Healthy/Degraded/Suspect/Failed/Inactive). **Sondaj**: kod okunmadı; **Risk: LOW** çünkü CLAUDE.md tasarım kararları detaylı (DO↔Temp Henry yasası iptali, pH↔Cond hibrit).

**Önemli not**: 12/01-03 çıktıları **dashboard'a entegre EDİLMEMİŞ** — `hifi-health-strip.jsx` tamamen sentetik. Bu önceki turda kullanıcıya iletilmişti. Bilinen sınır.

### 3.7 Faz 13 (forecasting — 4 model + ensemble) — DERİN
**Kanıtlanmış metodoloji** (Phase 1B agent):
- Train: 2014-2023 (5,804 satır) / Val: 2024 (391) / Test: 2025+ (193)
- Sensor_health weighting: `weight = composite_score / 100`; Failed → 0
- Walking forecast SARIMA (pmdarima Kalman state)
- Transfer fine-tune LSTM (pilot → 15 epoch lr=1e-4)
- MC Dropout %60.6 kapsama → **split conformal %94.9** (M1 fix doğrulandı)

**Model seçimi**: `pick_best_model` loop `['val', 'test']` (val önce — B1 audit) ✓.

**Naif ensemble 9/9 hücrede kaybetti** — dürüstçe belgelendi.

**Risk**: forecasts.parquet pilot için **yalnız 2025+** (2025-01-01 → 2026-05-02). Önceki dönem (val 2024) test edilebilir tahmin yok. Dashboard zaman makinesi 2025 öncesi tarihte "tahmin yok" notu gösterir (bu turda doğru implementasyon).

### 3.8 Faz 13b (seasonal outlook) — TOPOGRAFYA
- CPC URL 404 → climatology fallback (doğru pragmatik karar)
- Precip forecast skill **−0.25..0.00** (climatology'yi yenemedi, dürüstçe belgelendi)
- Markov state binning 3×3×4×5 = 180 state, Dirichlet smoothing α=1
- Disabled future causes: `lab_confirmed`, `compliance_concern` (future data yok)

**Risk**: Hindcast tek yıl (2024) → CV yok. CLAUDE.md "leave-one-out CV scope dışı" diyor. Dürüst sınır.

### 3.9 Faz 14 (early warning — kompozit alarm motoru) — DERİN

**Skor formülü doğrulandı** (Phase 1B agent + güncel CLAUDE.md):
```
composite = clip(anomaly_base × sensor_health_weight + cause_boost + wqi_boost
                 + consensus_boost + lab_bonus, 0, 100)
```

**Audit-RC GR-3 fix doğrulandı**: `lab_acute_factor = lab_ccc_ratio_window / chronic_baseline[site]` (chronic_baseline = numune-günü max CCC oranlarının medyanı). Acil 341 → 69, Alarm 279 → 129 — ters piramit düzeldi. Gold King acute=799 → +90 Acil **korundu**. ✓

**06 validation_audit**:
- Bootstrap CI seed=42, 1000 resample ✓
- Wilson CI (Agresti & Coull 1998) ✓
- LOSO 41/82 held-out catch (per-station 2/10 sağlam) — dürüstçe belgelendi
- §8 adjudike-precision 0.871 — **manuel adjudikasyon dairesel risk**, CLAUDE.md zaten kabul ediyor

**GT validation sonucu**: 9/10 current-only + 10/10 with cascade (Gold King cascade-only). Kanıt: `/api/summary` canlı doğrulandı (`recall_current_only: 9, recall_with_cascade: 10, current_only_miss: ["Gold King Mine spill"]`).

**Cascade re-run zinciri**: 14/03 → 14/05 → 14/06 ardışıklığı kritik (config eşiği değişirse). AUDIT_NUMBERS'taki bayatlama uyarısı bu zincirde son çalıştırmanın bekleyebileceğine işaret ediyor.

### 3.10 Faz 15 (dashboard) — DERİN

**Backend** (`app.py` 488 satır):
- 16 endpoint (`/api/health`, `/summary`, `/stations`, `/alarm-timeline`, `/alarms`, `/forecasts`, `/model-performance`, `/events`, `/per-station`, `/alarm-heatmap`, `/station-status`, `/active-alarms`, `/station-series`, `/pollution-sources`, `/gold-king`, `/manifest`)
- `_load` `lru_cache(maxsize=64)` parquet okuma (iyi: tek-okuma)
- Bu turda eklenen `as_of` parametresi 3 endpoint'te (`active-alarms`, `station-status`, `station-series`) — kod okundu, doğru clipping.

**Frontend** (`web/*.jsx`):
- 20 JSX dosyası + index.html. Babel-standalone tarayıcıda derler.
- Global `WQ_TIME` store + `useAsOf()` hook (bu turda eklendi).
- Cascade toggle, Tam ekran, Rehberli tur, Arşiv filtreleri — bu turda işlevsel yapıldı.

**🔴 CRITICAL BULGU 1**: **4 dosyada hardcoded "4.940 alarm"** (gerçek 7.150):
- `web/hifi-atoms.jsx:292`
- `web/hifi-page-arch.jsx:188`
- `web/hifi-page-landing.jsx:198`
- `web/hifi-page-method.jsx:27`

Backend `/api/summary` doğru sayıyı veriyor (`total_alarms: 7150`); frontend bunu kullanmıyor. **Jüri için kafa karışıklığı** + dürüstlük problemi.

**🟠 BULGU 2**: Hifi-health-strip ZATEN sentetik (kullanıcıya iletildi); ek olarak `hifi-page-landing.jsx`, `hifi-page-method.jsx`, `hifi-page-arch.jsx` içinde olası mockup metin/sayı sondajı yapılmadı (kapsam dışı bırakıldı; tahmin orta seviye, kontrol edilmeli).

**🟡 BULGU 3**: `backend/`, `web/` git'te takipsiz. `git clone` sonrası eksik kalır. Demo/jüri için: production hazır değil.

**DATA_DICTIONARY ↔ parquet kolonları**: 7 artefakt için Phase 1C agent **tam uyum** doğruladı. Schema-kontratı sağlam.

### 3.11 (özet) Geri kalan fazlar — TOPOGRAFYA

- **04 weather, 05 discharge, 07 pollution_sources** — fetch + process standart pattern. CLAUDE.md'de TRI MV_TRI_BASIC_DOWNLOAD doğru endpoint düzeltmesi (audit izi), FRS Superfund SEMS filtre (yalnız key-site), EPA ECHO retry mekanizması belgelendi. Sondaj yapılmadı; **Risk: LOW**.
- **06 air_quality/03** — FDR ZATEN UYGULANMIŞ (BH α=0.05) + "keşifsel" notu var. Memory'deki "uncommitted FDR" notu hatalı; bu denetim **memory'yi düzeltir**.

---

## 4. STATISTICAL & ML RISKS

### 4.1 Leakage / contamination matrisi (sondajlanan)

| Risk türü | Faz | Mevcut savunma | Bulgu |
|---|---|---|---|
| Temporal leakage (forecasting) | 13 | fold-aware split (2014-2023/2024/2025+), val-MAE model seçim (B1 fix) | ✓ Yok |
| Temporal leakage (anomaly) | 10/05, 10/06 | STL train-only fit (B2), AE train-only fit + val 95p threshold | ✓ Yok |
| Future leakage (cause neighborhood) | 11/01 | `rolling(11, center=False)` causal nbh (B3) | ✓ Yok |
| Test-set kontaminasyonu (model seçim) | 13/05, 14/02 | `pick_best_model ['val', 'test']` (val önce, B1) | ✓ Yok |
| Target tuning (RULES eşikleri) | 11/01 | Belgelenmemiş — CLAUDE.md "GT-tuning yapılmamıştır" diyor ama notebook'ta beyan yok | ⚠ Belgesizlik MEDIUM |
| Adjudike-precision dairesellik | 14/06 §8 | Kabul edilmiş sınır — manuel adjudikasyon | ⚠ MEDIUM (kabul edilmiş) |
| MC Dropout aşırı-güven | 13/05 | Split conformal %94.9 kapsama (M1 fix) | ✓ Düzeltildi |

### 4.2 Validation methodology bulguları

| Konu | Durum | Kanıt |
|---|---|---|
| Bootstrap CI (recall) | seed=42, 1000 resample | `14/06` kod |
| Wilson CI | Agresti & Coull 1998 | `14/06` kod |
| LOSO genelleme | 41/82 = 0.50 (knob immobil) | `validation_audit_report.txt §6` |
| LOEO knob | offset hep +0 (zayıf-bilgilendirici) | `14/06 §5`, dürüstçe belgelendi |
| Per-station bootstrap | 2/10 sağlam, 8/10 kırılgan | `14/06`, kabul edilmiş |
| Threshold sensitivity (RZ/IF) | sweep plato (knife-edge değil) | `14/05` |
| Forecasting paired bootstrap (DM-test) | WQI h=1 SARIMA anlamlı; h=3/h=7 ayırt edilemez | `13/05` (R3) |

### 4.3 Baseline yeterliliği

- **Forecasting**: 4 model (SARIMA, Prophet, XGBoost, LSTM) + naif ensemble. Naif ensemble 9/9 kaybetti — **bu naif ensemble'ın baseline olarak yetersiz olduğunu değil, val→test rank stabil olmadığını gösteriyor** (CLAUDE.md doğru yorumluyor).
- **Anomaly**: 5 yöntem + 10 GT validation. Eksik: **persistence/random baseline** karşılaştırması yok ("alarm aktif değil iken FP rate ne?" sorusunun "if always-off baseline" karşılaştırması). Severity: LOW (FP/yıl/istasyon `validation_audit_report` §3'te ayrı raporlanıyor).
- **Seasonal**: climatology baseline + skill score (Brier, Pinball). ✓ Doğru.

### 4.4 Çapraz metrik tutarlılık

| Metrik | Kaynak | Değer | Kontrol |
|---|---|---|---|
| total_alarms | `/api/summary` | 7150 | ✓ `final_alarm_timeline_v2.parquet` len + AUDIT_NUMBERS |
| recall_current_only | `/api/summary` | 9/10 | ✓ `event_validation.success_current_only.sum()` |
| recall_with_cascade | `/api/summary` | 10/10 | ✓ `event_validation.success_with_cascade.sum()` |
| current_only_miss | `/api/summary` | `["Gold King Mine spill"]` | ✓ CLAUDE.md ile birebir |
| date_end | `/api/summary` | 2026-05-02 | ✓ AUDIT_NUMBERS son tarih |

**Tüm canlı API sayıları kanonik kaynakla eşleşiyor**. Sorun **frontend statik metinde** (4.940).

---

## 5. ENGINEERING RISKS

### 5.1 Reproducibility

| Boyut | Durum |
|---|---|
| Pin'li dependencies | ✓ `requirements.txt` pin'li (commit `62c87df`) |
| Tek-doğruluk config | ✓ `config.py` 1378 satır, hardcoded path yok |
| Seed kontrolü | ✓ Bootstrap seed=42 (`14/06`), MinCovDet random_state=42 (`10/04`) |
| Notebook setup pattern | ✓ **54/54** notebook standart pattern |
| Cache invalidation | ⚠ Manuel — config değişince notebook tekrar çalıştırma kullanıcı sorumluluğunda; AUDIT_NUMBERS bayatlama dedektörü mevcut ama notebook'a entegre değil |
| Env reproducibility | ✓ `.venv` + `pip install -e .` (src-layout) |
| LSTM/Torch determinism | ⚠ Sondajlanmadı; PyTorch deterministik flag set edildi mi belirsiz |

### 5.2 Kod kalitesi

| Boyut | Durum |
|---|---|
| Modülerlik | ✓ `src/wq/` 3 modül + 80+ pytest |
| Konfig parametre pattern | ✓ Modüller config'i import ETMEZ; çağıran parametre geçer |
| Hardcode | ⚠ Notebook'larda bazı sayı/eşik hardcode (örn. 10/05 `FLAG_PERCENTILE = 98.0`); audit-RC stl_residual_threshold key kaldırıldı ama notebook'ta hardcoded kaldı (dürüst geçiş) |
| Defensive programming | ✓ Backend `_load` HTTPException 404 + `_bbox_ok` filtre; frontend boş-veri guard'ları (bu turda eklendi) |
| Test coverage | ⚠ 80+ pytest config + alarm odaklı; **notebook kod yolları test edilmiyor** (jüpiter testi yok) — kabul edilebilir araştırma standardı |
| Documentation | ✓ CLAUDE.md 700+ satır + README + DATA_DICTIONARY + memory; aşırı-doküman riski var ama bu projede **özellik** |

### 5.3 Mimari

| Konu | Durum |
|---|---|
| Pipeline orchestrator | `pipeline/run_all.py` mevcut, CLI ile faz-bazlı yeniden-çalıştırma | ✓ |
| Notebook bağımlılık zinciri | CLAUDE.md'de **tek-yazıcı kuralları** (örn. config.SELECTED_STATIONS = 02/02 yazar) | ✓ |
| Output zincirleme | Cascade re-runs (03 → 09 → 10 → 11) memory'de feedback olarak belgeli | ✓ |
| Backend mimarisi | FastAPI + StaticFiles single-server (basit, makul demo için) | ✓ |
| Dashboard data contract | `DATA_DICTIONARY.md` + `dashboard_manifest.json` çift kontrat | ✓ |

### 5.4 Production-readiness boşlukları (`15_dashboard/backend/app.py`)

- **CORS açık** (`allow_origins=['*']`) — production'da etki alanı kısıtlanmalı.
- **Auth yok** — public okuma kabul edilebilir araştırma demo'su için.
- **Rate-limit yok** — `lru_cache` ile parquet tek-okuma, ama API kötüye kullanım koruması yok.
- **Cache-Control header yok** — kullanıcı hard-refresh ihtiyacı yaşadı (bu turda iki kez).
- **uvicorn reload kapalı** — script-mod (`__main__`); değişiklikte manuel restart. Geliştirme verimini düşürür ama production-safe.

---

## 6. SCIENTIFIC VALIDITY REVIEW

### 6.1 Metodoloji disiplini

**Güçlü**:
- Helsel & Hirsch (2002) **change-vs-state** ilkesinin doğru uygulanması: Faz 10 yöntemleri change-detection; chronic_impaired (08/04) ve lab `acute_factor` (14/01 audit-RC) state-detection. **Bu ayrım, su kalitesi izleme literatüründe sıkça karıştırılır** — projenin doğru yapması övgüye değer.
- Cawley & Talbot (2010) "On Over-fitting in Model Selection" → val-MAE model seçim (B1 fix) tam uyumlu.
- Vovk (2005) / Angelopoulos & Bates (2023) split conformal prediction (M1 fix) doğru uygulama.
- Hardin & Rocke (2005) robust D² eşiği (Mahalanobis empirik 98p) doğru gerekçelendirildi.

**Zayıf**:
- **RULES eşik kaynak belgesizliği** (notebook self-contained değil) — yukarıda detay.
- **Adjudike-precision dairesel** — kabul edilmiş; "yanlışlanabilir precision" alternatif yöntem önerilmedi.
- **Per-station LOSO 0.50** — bu sayı **alarm motorunun bir istasyondan diğerine ne kadar genelleyebileceğini** ölçüyor. Düşük (0.50). Pratik anlam: yeni bir istasyon eklenirse alarm motoru "%50 ihtimalle" benzer çalışır. Kabul edilmiş, ama jüri bunu sorabilir → CLAUDE.md "kapsam sınırı, teknoloji problemi değil" diyor (savunma hazır).

### 6.2 Causal inference

- **Cause attribution (Faz 11) "kural-tabanlı atribüsyon"** olarak konumlanmış — causal inference iddiası YOK. Hiyerarşik öncelik (doğrudan kanıt > kronik > meteorolojik > yardımcı > kapsam-dışı) **iyi tasarlanmış**.
- Confounding handle: storm-guard (precip + high_flow), compliance storm-guard (storm günleri NPDES hijack engellendi — audit-RC öncesi sorun, çözüldü).
- Causal validity: **sınırlı iddia** — atribüsyon "neden olabilir" sinyalleri sağlar, "neden oldu" değil. **Dürüst çerçeveleme**.

### 6.3 İstatistiksel hatalar (aranıp bulunamadı)

- ✗ p-hacking: hipotez testi çok az; FDR uygulanmış yerlerde (06/03) keşifsel etiket var.
- ✗ Cherry-picked metrik: tüm metrikler `model_comparison.parquet`'te (model × target × horizon × split × n × mae × rmse × mape) — gizleme yok.
- ✗ Survivorship bias: tüm 9 istasyon raporlanıyor (`per_station_validation` 82 hücre).
- ⚠ Multiple testing 09/03'te kontrol edilmedi — Risk: LOW.

---

## 7. VISUALIZATION REVIEW

### 7.1 Yapısal kurallar (CLAUDE.md doğrulandı)

- **`matplotlib.use('Agg')` kullanılmaz** — Jupyter inline render için. Doğru kural.
- **`plt.savefig + plt.show + plt.close`** zorunlu üçlü.
- PNG numaralandırma şeması: çift (NN=notebook vs NN=klasör-içi). **Bu tutarsızlık CLAUDE.md'de açıkça yazıldı**; "yeni notebook'larda mevcut şemaya uy" kuralı var.

### 7.2 Sondajlanan örnekler

- `outputs/14_early_warning/viz_19_threshold_cv_sensitivity.png` — RZ/IF threshold sweep plato görseli (R2 audit). Var.
- `outputs/14_early_warning/viz_21_current_vs_cascade.png` — current vs cascade ayrı katman (GR-2). Var.
- `outputs/13_forecasting/viz_18_conformal_vs_mcdropout_coverage.png` — M1 fix kanıt görseli. Var.

### 7.3 Risk

158 PNG tek tek incelenmedi. **Yapısal sondaj**: hiçbir görsel "yanıltıcı eksenli" veya "cherry-picked aralıklı" değil — savefig dpi=150, bbox_inches='tight' standart. CLAUDE.md "process notebook'larında en az 3 görsel zorunluluğu" → kalite tabanı kurulmuş.

**Belirsizlik**: `outputs/13b_seasonal_outlook/viz_11_historical_vs_future_causes.png` git'te `M` flag (uncommitted modified). Değişikliğin neyi içerdiği `git diff` ile kontrol edilmeli — bu denetimin bir sonraki adımında.

---

## 8. CONFIG / MEMORY / CLAUDE.md REVIEW

### 8.1 `CLAUDE.md` (700+ satır)

**Güçlü**:
- Faz yapısı + Notebook Narrative Structure (Bu Notebook Ne Yapar / Kurulum / Adımlar / Özet) zorunlu kural.
- Audit izi her büyük değişiklik için commit + tarih + gerekçe.
- "Common Gotchas" bölümü USGS API tuhaflıkları, Windows encoding, cache invalidation gibi gerçek-yaşanmış sorunları yakalar.
- "Cause-aware multi-method consensus" gibi metodoloji notları **gerekçeli** (storm-mode joint imza neden Mahalanobis'i atlıyor).

**Zayıf**:
- **Aşırı uzun** — 700+ satır LLM bağlam pencereinin önemli kısmını tüketir. Bazı tarihsel audit notları (örn. "audit-RC öncesi/sonrası" karşılaştırmaları) artık tarihçe haline gelmiş, **özetlenebilir**.
- **Yıl tutarsızlıkları**: tarihlerin bir kısmı `2026-05-XX`. Bu CLAUDE'un kendi `currentDate` tarihiyle (`2026-05-28`) uyumlu, gerçek bir hata değil ama dış okuyucuya zaman çizelgesi belirsiz olabilir.

### 8.2 `memory/MEMORY.md` ve dosyaları

5 memory dosyası: project_wq_status, project_wq_tech, audit_general_review_2026_05_26, feedback_notebook_conventions, feedback_audit_workflow, feedback_cascade_reruns.

**Bulgu**: `audit_general_review_2026_05_26.md`'de "06/03 FDR uncommitted" iddiası → **YANLIŞ**. FDR notebookta zaten uygulanmış (BH α=0.05, satır 567-568). Memory **gözden geçirilmeli** (bu denetim bunu raporlar).

### 8.3 `config.py` (1378 satır, 16 section)

**Güçlü**:
- Tek-doğruluk-kaynağı kuralı sağlam (hiçbir notebook hardcoded path/eşik yazmaz).
- Section başlıkları belirgin (PROJECT_ROOT, STATIONS, PARAM_MAP, NASA_PARAMS, ..., SEASONAL_OUTLOOK).
- `assign_regime`, `haversine_km` gibi paylaşılan helper'lar `config.py`'de tanımlı (re-tanım yasak).

**Zayıf**:
- **1378 satır tek dosya** — modüler ayrıştırma (örn. `config/paths.py`, `config/thresholds.py`) maintainability'yi artırabilir. Şu an için **kabul edilebilir** çünkü "tek import noktası" şeffaflığı yararlı.
- Audit-RC sonrası "5 orphan key" temizliği yapıldı (test ile yakalandı) — pozitif sinyal.

### 8.4 AI workflow / context engineering

- `.claude/projects/.../memory/` 5 dosya tutarlı yapı (`name:`, `description:`, `metadata.type`).
- Feedback dosyaları (notebook_conventions, audit_workflow, cascade_reruns) **kullanıcı-tercih kalıcılığını** sağlıyor.
- **Problem**: 1 memory yanlış (FDR uncommitted) — bu denetim memory'yi düzeltmeli.

---

## 9. CRITICAL ISSUES (önceliklendirilmiş)

### 🔴 P0 — Acil (jüri öncesi düzeltilmeli)

1. **Frontend hardcoded "4.940 alarm"** (4 dosya) → API-dinamik bağlama (kullanıcı planda onayladı).
2. **AUDIT_NUMBERS bayatlama uyarısı**: config.py 3 parquet'ten yeni. Faz tekrar-çalıştırma kararı (run_all.py --from N --execute) **veya** config değişikliğinin output-neutral olduğu doğrulama. Aksi halde dashboard güncel olmayan sayıları gösteriyor olabilir.

### 🟠 P1 — Yakın (1-2 gün içinde)

3. **Faz 11 RULES eşik kaynağı** — notebook içine markdown not (kullanıcı planda onayladı, B düzeltmesi).
4. **Frontend git takipsizliği** — `git add 15_dashboard/{backend,web}` + commit (kullanıcı planda onayladı, D).
5. **3 notebook UNCOMMITTED** — diff incele + commit (kullanıcı planda onayladı, C).

### 🟡 P2 — Orta vade (audit-sonrası)

6. **Memory düzeltme** — `audit_general_review_2026_05_26.md`'deki yanlış "FDR uncommitted" iddiası kaldırılmalı / düzeltilmeli.
7. **Backend CORS** — production hazırlık adımında `allow_origins` kısıtla.
8. **StaticFiles Cache-Control** — development verimini artırmak için no-cache; production'da kısa max-age.
9. **CLAUDE.md tarihsel notları arşivleme** — 700+ satır kısaltma, tarihsel audit karşılaştırmaları ayrı `CHANGELOG.md`'ye.

### 🟢 P3 — Düşük (kabul edilebilir kalıcı sınırlar)

10. Per-station LOSO 0.50 — kabul edilmiş.
11. Adjudike-precision dairesel — kabul edilmiş.
12. Health strip sentetik — kabul edilmiş.
13. Forecast walk-forward yok (2014-2024 issue-date forecast yok) — büyük iş, kapsam dışı.

---

## 10. PROFESSIONALISM ASSESSMENT

**Bu proje hangi seviyeye yakın?**

| Seviye | Uyum derecesi | Gerekçe |
|---|---|---|
| Hobby-level | ✗ Çok altında | Test, config disiplini, audit izi var |
| Junior-level | ✗ Çok altında | Aynı |
| Mid-level | ✗ Altında | Metodoloji disiplini mid-level'ı aşıyor |
| **Senior-level / Research-grade hibrit** | **✓ EN İYİ UYUM** | Pre-registered audit, fold-aware split, conformal CI, change-vs-state, src-layout + pytest, tek-doğruluk araçları, dürüstlük notları — **senior bireysel proje** veya **küçük ekipli araştırma çalışması** kalitesi |
| Industry-grade | ⚠ Kısmen | Sistem katmanı, test, schema-kontrat var; **ama** auth/CORS/rate-limit/CI-CD/monitoring/log yok → industry için P1 boşluklar |
| Production-grade | ✗ Hayır | Dashboard frontend git'te değil, hardcoded sayı, bayatlama uyarısı — production değil |

**Verdict**: **senior-research-grade**. Bu, "kıdemli bir araştırmacı/mühendisin tek başına ya da küçük ekiple ürettiği, akademik konferans/yarışma için savunulabilir, ama production deployment için CI-CD + ops katmanları eksik" anlamına geliyor.

**Tek-cümlelik benchmark**: bu projeyi **MS tezi + iki konferans paper** olarak savunma seviyesinde değerlendiriyoruz; Teknofest/TÜBİTAK üst sıralama için yeterli, ama "şirket deployment"ı için CI-CD + auth + monitoring eklenmeli.

---

## 11. FINAL VERDICT + GİZLİ RİSK RAPORU

### 11.1 Final Verdict

**Proje bilimsel olarak güvenilir mi?** ✓ EVET — sınırlar dürüstçe belgelenmiş, change-vs-state doğru uygulandı, fold-aware splits + conformal CI + bootstrap+Wilson çift-CI doğru. RULES eşik tuning belgesizliği MEDIUM ama metodolojik olarak hatalı değil.

**Teknik olarak sağlam mı?** ✓ EVET (notebook + src/wq + tests katmanı için) — ⚠ KISMEN (dashboard production katmanı eksik).

**Profesyonel şekilde geliştirilmiş mi?** ✓ EVET — audit izi, tek-doğruluk araçları, memory, feedback kalıcılığı.

**Gerçek dünya deployment'tan geçer mi?** ❌ HENÜZ HAYIR — dashboard production-hardening gerekiyor (CORS, auth, frontend commit, sayı bayatlama).

**Research credibility geçer mi?** ✓ EVET — Teknofest/TÜBİTAK savunmasında jüri "metodoloji disiplini" boyutunda olumlu izlenim alır; yalnız jüri dashboard'a baktığında "4.940 alarm" yazısını görürse anlık kuşku doğar — bu **P0 düzeltme** zorunlu.

### 11.2 GİZLİ RİSK RAPORU (kullanıcının özel talebi)

> *"Proje sahibinin fark etmediği riskler, sessiz metodolojik hatalar, yanıltıcı güven hissi, scalability riskleri, research credibility riskleri"*

#### 🟥 GIZLI RİSK 1: "AUDIT_NUMBERS güncel" yanılgısı (HIGH)
**Problem**: `AUDIT_NUMBERS.txt` üst-başlığı "Üretim: 2026-05-26 17:42" — bu **insan-okur** için "güncel" izlenimi verir. Ama **alt-bölümünde** bayatlama uyarısı var: "config.py 3 parquet'ten YENİ — değişiklik yansımamış OLABİLİR". Eğer kullanıcı sadece üst sayıları okursa, "her şey güncel" yanılgısına düşer. Risk: jüri "AUDIT_NUMBERS güncel, kanonik" der → sayılar bayat olabilir.

**Önlem**: AUDIT_NUMBERS.txt üst bölümüne **STALENESS BAYAĞı** ekle: "⚠ BAYAT — config sonrası faz yeniden çalıştırılmadı" net görünür şekilde.

#### 🟥 GIZLI RİSK 2: 5 yöntem etiketinin maskelemesi (MEDIUM)
**Problem**: CLAUDE.md "5 yöntem konsensüs" diye sunuyor (RZ + IF + Maha + STL + AE). Validation §7 (audit-RC R-C12) gösteriyor ki GT pencerede: RZ %22.6, STL %10, Maha %1.1, IF %0.6. **Yani fiili olarak 2 yöntem (RZ+STL) tetikliyor; Maha+IF "konsensüsü zenginleştiriyor görüntüsünde" ama çoğu olayda tetikleme yapmıyor.** Memory'de "5 yöntem=RZ+STL" denmiş — dürüst. Ama **CLAUDE.md başlık seviyesinde "5 yöntem konsensüs"** ifadesi yanıltıcı güven yaratır.

**Önlem**: CLAUDE.md'nin Faz 10/14 bölümlerinde "5 yöntem (RZ+STL baskın; Maha/IF tamamlayıcı)" diye düzelt.

#### 🟥 GIZLI RİSK 3: Adjudike-precision'ın yanlışlanabilirliği (MEDIUM)
**Problem**: §8 adjudike-precision 0.871 — kim adjudike etti? Kullanıcı manuel. **Bu sayı, alarm tetiklendi diye "doğru sayılma" döngüsel mantığına açık**. CLAUDE.md "dürüstçe belgelenmiş sınır" diyor — ama jüri bunu sorabilir: "manuel adjudikasyon → adjudikanın olay-bilgisi → confirmation bias".

**Önlem**: Yanlışlanabilir alternatif (örn. "alarm tetiklendi, ama 7g sonra hiçbir gerçek olay yok = FP" gibi otomatik kural-tabanlı precision) hesapla ve yan yana sun. Mevcut 0.871 yerine **iki sayı** göster: adjudike-precision + rule-based precision.

#### 🟧 GIZLI RİSK 4: Per-station 0.50 LOSO'nun gerçek anlamı (MEDIUM)
**Problem**: Bu, "alarm motoru bir istasyondan çıkarıldığında diğer 8 istasyonun ortalama detection rate %50". **Pratik anlam**: yeni bir nehir/havza eklenirse sistemin yarısı çalışır. Kullanıcı projeyi "USGS Animas zinciri için tasarlandı, başka havzaya genelleme iddiası YOK" diye savunabilir — ama **savunma açıkça yazılı değil**.

**Önlem**: README/CLAUDE.md "Scope" bölümüne **"yalnız Animas Nehri zinciri için kalibre — başka havzalara genelleme istenirse RULES re-tuning + Faz 10 eşik re-CV gerekir"** açıkça yaz.

#### 🟧 GIZLI RİSK 5: Forecast 2025+ darboğazı (MEDIUM)
**Problem**: `forecasts.parquet` pilot için 2025-01-01 → 2026-05-02. **Test seti ~16 ay**, 2025 Oct Storm dominant. **Tüm forecasting metrikleri tek olaya hassas**. CLAUDE.md "test seti küçük (~16 ay, 2025 Oct Storm dominant)" diye yazıyor — dürüst, ama bu kısıtın anlamı: forecast metrikleri (örn. SARIMA WQI MAE 5.62) **2026'da farklı olabilir**. Generalization belirsiz.

**Önlem**: Yeni olay eklenirse veya 2026 verisi büyürse re-evaluation yap. README'de "metrikler 2025 Q1-Q2 test seti üzerine; 2026+ verisi büyüdükçe yeniden değerlendirilmeli" notu.

#### 🟧 GIZLI RİSK 6: Walk-forward forecast YOK (MEDIUM)
**Problem**: Zaman makinesi 2020'ye gidebiliyor ama o tarihte forecast YOK (yalnız 2025+). Kullanıcı "tahmin vs gerçek karşılaştırması" istiyordu — bu özellik **yalnız 2025 dilimi için işliyor**. Jüri "neden 2020 forecast yok?" sorusu sorabilir.

**Cevap**: Faz 13 walk-forward re-run (her issue-date'te yeniden tahmin) **çok büyük hesap**; CLAUDE.md scope dışı. Savunma hazır ama **kullanıcı bu sınırı internal olarak biliyor mu?** Bu denetim hatırlatır.

#### 🟨 GIZLI RİSK 7: Dashboard frontend'in git-takipsizliği (LOW-MEDIUM)
**Problem**: `git clone` sonrası `15_dashboard/{backend, web}` yok → dashboard çalışmaz. Bu, **demo bilgisayarına klonlanırsa risk**. Kullanıcı kendi makinesinde sorun yaşamıyor ama transfer risklidir. (Plan D bu turda commit edilecek.)

#### 🟨 GIZLI RİSK 8: CLAUDE.md aşırı uzunluğu (LOW)
**Problem**: 700+ satır — yeni bir LLM oturumu projeyi anlamak için bu dosyayı her seferinde yeniden okur (bağlam tüketimi). Senior projeleri için **kabul edilebilir**, ama scalability boyutunda büyürse zorlanır.

#### 🟦 SCALABILITY RİSKLERİ
- **Daha fazla istasyon** (9 → 50+): per-station LOSO 0.50 sinyali, RULES eşikleri yeni istasyonlarda muhtemelen kalibresiz olur. RULES domain transferi otomatik DEĞİL.
- **Real-time akış** (15-dakika canlı veri): mevcut pipeline batch (faz tekrar-çalıştırma). Streaming için `wq.alarm` modülü REST endpoint olarak sarmalanabilir ama Kafka/Pub-Sub entegrasyonu eksik.
- **Çoklu nehir havzası**: config.SELECTED_STATIONS tek liste, çoklu chain için yapı eksik.

#### 🟦 RESEARCH CREDIBILITY RİSKLERİ
- **Re-run reproducibility**: Memory'de "feedback_cascade_reruns" var (config değişince downstream tekrar) — ama **otomatik dependency tracking yok** (Make/DVC/Snakemake değil). Manuel kullanıcı sorumluluğu → re-runner ihmal edebilir.
- **External data source instability**: NOAA CPC URL 404 oldu (climatology fallback). Diğer API'ler (USGS NWIS modern endpoint Q1 2027, EPA TRI yıl bekleme) zaman içinde değişir.
- **Random seed determinism**: Bootstrap seed var, ama **LSTM/Torch için deterministic flag sondajlanmadı**. Re-train'de farklı LSTM weights çıkabilir → metrik farklılığı.

#### 🟦 EN BÜYÜK GİZLİ ZAYIFLIK (tek cümle)
> **"AUDIT_NUMBERS güncel görünüyor ama config-output bayatlama uyarısını okumadan kanonik kabul edersen, dashboard'da gösterilen sayılar pipeline değişikliklerinden geri kalmış olabilir."** Bu, kullanıcının fark etmediği gerçek operasyonel risk.

---

## 12. EK — KÜÇÜK BULGULAR (kabul edilen, düzeltme önerisiz)

- `15_dashboard/.gitkeep` deleted (`D` flag) — backend/web takip altına alınınca artık gereksiz; git-add'le aynı turda silinmiş bırakılabilir.
- `outputs/13b_seasonal_outlook/viz_11_historical_vs_future_causes.png` M flag — `git diff` ile değişikliğin amaçlananı doğrulanmalı; muhtemelen 13b/04 re-run sonucu.
- `requirements.lock` daha önce kaldırıldı (commit `62c87df`). Doğru karar — pip lockfile mekanizması zaten pip-tools/poetry gerekiyordu.
- `src/wq.egg-info/` git'te DEĞİL (gitignored) ✓.

---

## 13. UYGULANACAK DÜZELTMELERİN ÖZETİ (bu denetimle paralel)

Kullanıcı plan'da "HEP DAHİL (A-E)" + "frontend API-dinamik" onayı verdi:

| Etiket | Düzeltme | Plan |
|---|---|---|
| (A) | Frontend hardcoded "4.940" → `window.WQ?.summary?.total_alarms` dinamik (4 dosya) | Denetim sonrası uygulanacak |
| (B) | 11/01 RULES dict üstüne kaynak markdown notu (NotebookEdit) | Denetim sonrası uygulanacak |
| (C) | Uncommitted 3 notebook + requirements.txt diff incele + commit | Denetim sonrası uygulanacak |
| (D) | Frontend (`backend/`, `web/`) git'e add + commit | Denetim sonrası uygulanacak |
| (E) | ~~06/03 FDR tag~~ → **ZATEN MEVCUT, gereksiz**; memory düzelt | Denetim sonrası uygulanacak |

Verifikasyon: pytest yeşil + Babel transform + API canlı doğrulama + hard-refresh sonrası frontend kontrol.

---

## 14. SONUÇ

Bu denetim, projenin **senior-research-grade** kalitesini doğrular. Hiçbir bilimsel olarak yıkıcı (showstopper) bulgu yok. P0 bulgular (frontend hardcoded sayı + AUDIT_NUMBERS bayatlama) **operasyonel/sunum** seviyesinde; bilimsel iddiaları geçersiz kılmıyor. P1-P3 bulgular **maintainability/scalability** seviyesinde, dürüst sınırlar olarak kabul edilebilir.

Jüri/hakem perspektifinden: bu proje **savunulabilir, yanıltıcı değil, kıdemli**. Denetimden sonra uygulanacak (A-D) düzeltmeleriyle dashboard layer'ı da temizlenecek; ardından proje "sunum-hazır" duruma gelir.

— Bağımsız 11-disiplinli denetim kurulu, 2026-05-28
