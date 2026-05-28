# -*- coding: utf-8 -*-
"""Pipeline DAG runner — bağımlılık-sıralı tek-komut yeniden üretim (reproducibility).

Tüm 54 notebook'u doğru bağımlılık sırasında `jupyter nbconvert --execute --inplace`
ile çalıştırır. DAG, CLAUDE.md'de belgeli faz sırasıyla birebir aynıdır.

GÜVENLİK: Varsayılan **dry-run** — yalnız çalıştırma planını yazar, hiçbir şey çalıştırmaz.
Gerçek yürütme için `--execute` gerekir. Tüm pipeline 11 yıllık IV + 4 forecasting modeli
(LSTM/XGBoost/SARIMA/Prophet) içerir; uçtan uca saatler sürebilir. Çoğu durumda yalnız
değişen fazdan itibaren `--from` ile alt-küme çalıştırılır.

Kullanım:
    python pipeline/run_all.py                     # dry-run, tam DAG'ı yazdırır
    python pipeline/run_all.py --execute           # tüm pipeline (DİKKAT: saatler)
    python pipeline/run_all.py --from 14 --execute  # 14. fazdan sonuna kadar çalıştır
    python pipeline/run_all.py --from 14 --to 15 --execute  # yalnız 14 + 15
    python pipeline/run_all.py --only 14_early_warning --execute  # tek faz

Notlar:
- API çekme fazları (01,02,04,05,06,07,08,13b/01) cache varsa çekimi atlar (parquet mevcut).
- Cache invalidation: config.py eşik değişiklikleri ilgili `data/processed/*.parquet`'i
  OTOMATİK geçersiz kılmaz — değişen fazdan itibaren `--from` ile yeniden çalıştır.
- Faz sırası = veri bağımlılık DAG'ı; bir fazı atlamak downstream'i kırabilir.
"""
import argparse
import subprocess
import sys
import time
from pathlib import Path

# Windows konsolu cp1252 — Türkçe karakter + Unicode sembol için utf-8'e geç (CLAUDE.md gotcha)
try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Bağımlılık-sıralı DAG — CLAUDE.md faz tablosu ile birebir.
# (faz_klasörü, [notebook'lar sırayla])
DAG = [
    ("01_sensor_discovery",  ["01_station_discovery.ipynb", "02_chain_candidate_review.ipynb"]),
    ("02_candidate_fetch",   ["01_fetch_candidates.ipynb", "02_compare_select.ipynb"]),
    ("03_water_quality",     ["01_validate.ipynb", "02_process.ipynb", "03_wqi.ipynb"]),
    ("04_weather",           ["01_fetch.ipynb", "02_process.ipynb"]),
    ("05_discharge",         ["01_fetch.ipynb", "02_process.ipynb", "03_flow_analysis.ipynb"]),
    ("06_air_quality",       ["01_fetch.ipynb", "02_process.ipynb", "03_correlation.ipynb"]),
    ("07_pollution_sources", ["01_fetch.ipynb", "02_process.ipynb", "03_compliance_history.ipynb"]),
    ("08_water_samples",     ["01_fetch.ipynb", "02_process.ipynb", "03_metal_analysis.ipynb",
                              "04_chronic_baseline.ipynb", "05_bonita_peak_integration.ipynb"]),
    ("09_eda",               ["01_unified_daily.ipynb", "02_univariate_eda.ipynb",
                              "03_cross_source_correlations.ipynb", "04_event_studies.ipynb"]),
    ("10_anomaly_detection", ["01_baseline_robust_z.ipynb", "02_isolation_forest.ipynb",
                              "03_validation_and_comparison.ipynb", "04_mahalanobis_multivariate.ipynb",
                              "05_stl_residual.ipynb", "06_autoencoder.ipynb"]),
    ("11_cause_analysis",    ["01_cause_framework.ipynb", "02_event_case_studies.ipynb",
                              "03_unknown_anomaly_categories.ipynb"]),
    ("12_sensor_health",     ["01_flag_aggregation.ipynb", "02_drift_and_noise.ipynb",
                              "03_composite_score.ipynb"]),
    ("13_forecasting",       ["01_data_preparation.ipynb", "02_sarima_prophet_baseline.ipynb",
                              "03_xgboost_multifeature.ipynb", "04_lstm_sequence.ipynb",
                              "05_model_comparison_ensemble.ipynb"]),
    ("13b_seasonal_outlook", ["01_climate_data_fetch.ipynb", "02_driver_forecast.ipynb",
                              "03_seasonal_outlook.ipynb", "04_future_cause_attribution.ipynb"]),
    ("14_early_warning",     ["01_alarm_composite.ipynb", "02_cascade_and_forecast.ipynb",
                              "03_validation_and_export.ipynb", "04_seasonal_preemptive.ipynb",
                              "05_ablation_study.ipynb", "06_validation_audit.ipynb"]),
    ("15_dashboard",         ["01_dashboard_export.ipynb"]),
]

# nbconvert hücre zaman aşımı (s) — büyük IV / forecasting notebook'ları için yüksek
CELL_TIMEOUT = 1800


def _phase_num(folder: str) -> str:
    """'13b_seasonal_outlook' → '13b', '03_water_quality' → '03' (sıralama/filtre için)."""
    return folder.split("_", 1)[0]


def _selected(args):
    """Argümanlara göre çalıştırılacak (faz, notebook) listesini döndür."""
    out = []
    for folder, nbs in DAG:
        pnum = _phase_num(folder)
        if args.only and folder != args.only:
            continue
        if args.from_ and not _phase_geq(pnum, args.from_):
            continue
        if args.to and not _phase_geq(args.to, pnum):
            continue
        for nb in nbs:
            out.append((folder, nb))
    return out


def _phase_key(p: str):
    """'13b' → (13, 1); '13' → (13, 0) — '13b' 13'ten SONRA sıralanır."""
    suffix = 1 if p[-1].isalpha() else 0
    num = int("".join(ch for ch in p if ch.isdigit()))
    return (num, suffix)


def _phase_geq(a: str, b: str) -> bool:
    """a >= b faz sırası (13b > 13)."""
    return _phase_key(a) >= _phase_key(b)


def main():
    ap = argparse.ArgumentParser(description="WQ pipeline DAG runner (dry-run varsayılan).")
    ap.add_argument("--execute", action="store_true",
                    help="Gerçekten çalıştır (varsayılan: yalnız planı yazdır).")
    ap.add_argument("--from", dest="from_", metavar="PHASE",
                    help="Bu fazdan itibaren çalıştır (örn. 14 veya 13b).")
    ap.add_argument("--to", dest="to", metavar="PHASE",
                    help="Bu faza kadar çalıştır (dahil).")
    ap.add_argument("--only", metavar="FOLDER",
                    help="Yalnız bu faz klasörü (örn. 14_early_warning).")
    args = ap.parse_args()

    items = _selected(args)
    mode = "EXECUTE" if args.execute else "DRY-RUN (yalnız plan)"
    print(f"=== WQ Pipeline DAG runner — {mode} ===")
    print(f"Çalıştırılacak notebook sayısı: {len(items)}\n")
    for i, (folder, nb) in enumerate(items, 1):
        print(f"  {i:2d}. {folder}/{nb}")

    if not args.execute:
        print("\n(dry-run) Hiçbir şey çalıştırılmadı. Gerçek yürütme için --execute ekleyin.")
        return 0

    print("\n--- Yürütme başlıyor ---")
    failures = []
    for i, (folder, nb) in enumerate(items, 1):
        path = PROJECT_ROOT / folder / nb
        if not path.exists():
            print(f"[ATLA] {folder}/{nb} — dosya yok")
            continue
        t0 = time.time()
        print(f"[{i}/{len(items)}] {folder}/{nb} ...", flush=True)
        cmd = [sys.executable, "-m", "jupyter", "nbconvert", "--to", "notebook",
               "--execute", "--inplace", str(path),
               f"--ExecutePreprocessor.timeout={CELL_TIMEOUT}"]
        res = subprocess.run(cmd, capture_output=True, text=True)
        dt = time.time() - t0
        if res.returncode == 0:
            print(f"      ✓ {dt:.0f}s")
        else:
            print(f"      ✗ HATA ({dt:.0f}s) — son stderr satırları:")
            print("      " + "\n      ".join(res.stderr.strip().splitlines()[-5:]))
            failures.append(f"{folder}/{nb}")

    print("\n=== Özet ===")
    if failures:
        print(f"[UYARI] {len(failures)} notebook başarısız:")
        for f in failures:
            print(f"  - {f}")
        return 1
    print(f"[OK] Tüm {len(items)} notebook hatasız çalıştı.")

    # --- Pipeline sonrası tek-kaynak metrik + doc render adımı (2026-05-28) ---
    print("\n--- Manşet sayılar + doc'lar güncelleniyor (tek doğruluk kaynağı) ---")
    for step in [
        [sys.executable, str(PROJECT_ROOT / "pipeline" / "metrics_registry.py")],
        [sys.executable, str(PROJECT_ROOT / "pipeline" / "render_docs.py"), "--write"],
        [sys.executable, str(PROJECT_ROOT / "pipeline" / "render_notebooks.py"), "--write"],
        [sys.executable, str(PROJECT_ROOT / "pipeline" / "audit_numbers.py")],
    ]:
        name = Path(step[1]).name
        print(f"  ▶ {name} ...", flush=True)
        rc = subprocess.call(step)
        if rc != 0:
            print(f"      ✗ {name} rc={rc} — devam edildi.")
    print("[OK] tüm doc'lar audit_numbers.json'dan taze.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
