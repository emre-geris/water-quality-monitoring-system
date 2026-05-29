# -*- coding: utf-8 -*-
"""one-shot — 9 önemli notebook'un sonuna AUTO marker bloğu insert eder.

Bu script TEK SEFER çalıştırılır (notebook'lara marker konumlandırma için).
Sonradan `pipeline/render_notebooks.py --write` blokları doldurur.

Idempotent: marker zaten varsa atlar, mükerrer ekleme yapmaz.

Kullanım:
    .venv/Scripts/python pipeline/_place_markers_oneshot.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import nbformat

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent

# (notebook yolu, blok adları listesi)
# Tur 1 (özel — domain-spesifik bloklar)
TARGETS_T1 = [
    ("14_early_warning/01_alarm_composite.ipynb",            ["audit-numbers", "level-distribution"]),
    ("14_early_warning/03_validation_and_export.ipynb",      ["audit-numbers", "gt-validation", "level-distribution"]),
    ("14_early_warning/05_ablation_study.ipynb",             ["gt-validation"]),
    ("14_early_warning/06_validation_audit.ipynb",           ["audit-numbers", "gt-validation", "precision-fp"]),
    ("13_forecasting/05_model_comparison_ensemble.ipynb",    ["model-mae"]),
    ("11_cause_analysis/01_cause_framework.ipynb",           ["cause-distribution"]),
    ("11_cause_analysis/02_event_case_studies.ipynb",        ["gt-validation"]),
    ("10_anomaly_detection/03_validation_and_comparison.ipynb", ["anomaly-methods", "gt-validation"]),
    ("12_sensor_health/03_composite_score.ipynb",            ["structural"]),
]

# Tur 2 (kalan 46 notebook — standart "audit-numbers + structural" + faz-anlamlı ek)
_STANDARD = ["audit-numbers", "structural"]
TARGETS_T2 = [
    # Faz 01-09: veri toplama + EDA — standart
    ("01_sensor_discovery/01_station_discovery.ipynb",          _STANDARD),
    ("01_sensor_discovery/02_chain_candidate_review.ipynb",     _STANDARD),
    ("02_candidate_fetch/01_fetch_candidates.ipynb",            _STANDARD),
    ("02_candidate_fetch/02_compare_select.ipynb",              _STANDARD),
    ("03_water_quality/01_validate.ipynb",                      _STANDARD),
    ("03_water_quality/02_process.ipynb",                       _STANDARD),
    ("03_water_quality/03_wqi.ipynb",                           _STANDARD),
    ("04_weather/01_fetch.ipynb",                               _STANDARD),
    ("04_weather/02_process.ipynb",                             _STANDARD),
    ("05_discharge/01_fetch.ipynb",                             _STANDARD),
    ("05_discharge/02_process.ipynb",                           _STANDARD),
    ("05_discharge/03_flow_analysis.ipynb",                     _STANDARD),
    ("06_air_quality/01_fetch.ipynb",                           _STANDARD),
    ("06_air_quality/02_process.ipynb",                         _STANDARD),
    ("06_air_quality/03_correlation.ipynb",                     _STANDARD),
    ("07_pollution_sources/01_fetch.ipynb",                     _STANDARD),
    ("07_pollution_sources/02_process.ipynb",                   _STANDARD),
    ("07_pollution_sources/03_compliance_history.ipynb",        _STANDARD),
    ("08_water_samples/01_fetch.ipynb",                         _STANDARD),
    ("08_water_samples/02_process.ipynb",                       _STANDARD),
    ("08_water_samples/03_metal_analysis.ipynb",                _STANDARD),
    ("08_water_samples/04_chronic_baseline.ipynb",              _STANDARD),
    ("08_water_samples/05_bonita_peak_integration.ipynb",       _STANDARD),
    ("09_eda/01_unified_daily.ipynb",                           _STANDARD),
    ("09_eda/02_univariate_eda.ipynb",                          _STANDARD),
    ("09_eda/03_cross_source_correlations.ipynb",               _STANDARD),
    ("09_eda/04_event_studies.ipynb",                           _STANDARD + ["gt-validation"]),

    # Faz 10: anomaly — anomaly-methods bloğu ek (her bir yöntem notebook'u)
    ("10_anomaly_detection/01_baseline_robust_z.ipynb",         _STANDARD + ["anomaly-methods"]),
    ("10_anomaly_detection/02_isolation_forest.ipynb",          _STANDARD + ["anomaly-methods"]),
    ("10_anomaly_detection/04_mahalanobis_multivariate.ipynb",  _STANDARD + ["anomaly-methods"]),
    ("10_anomaly_detection/05_stl_residual.ipynb",              _STANDARD + ["anomaly-methods"]),
    ("10_anomaly_detection/06_autoencoder.ipynb",               _STANDARD + ["anomaly-methods"]),

    # Faz 11: cause — cause-distribution ek
    ("11_cause_analysis/03_unknown_anomaly_categories.ipynb",   _STANDARD + ["cause-distribution"]),

    # Faz 12: sensor health
    ("12_sensor_health/01_flag_aggregation.ipynb",              _STANDARD),
    ("12_sensor_health/02_drift_and_noise.ipynb",               _STANDARD),

    # Faz 13: forecasting — model-mae ek
    ("13_forecasting/01_data_preparation.ipynb",                _STANDARD),
    ("13_forecasting/02_sarima_prophet_baseline.ipynb",         _STANDARD + ["model-mae"]),
    ("13_forecasting/03_xgboost_multifeature.ipynb",            _STANDARD + ["model-mae"]),
    ("13_forecasting/04_lstm_sequence.ipynb",                   _STANDARD + ["model-mae"]),

    # Faz 13b: seasonal — standart
    ("13b_seasonal_outlook/01_climate_data_fetch.ipynb",        _STANDARD),
    ("13b_seasonal_outlook/02_driver_forecast.ipynb",           _STANDARD),
    ("13b_seasonal_outlook/03_seasonal_outlook.ipynb",          _STANDARD),
    ("13b_seasonal_outlook/04_future_cause_attribution.ipynb",  _STANDARD + ["cause-distribution"]),

    # Faz 14 kalan + Faz 15
    ("14_early_warning/02_cascade_and_forecast.ipynb",          _STANDARD + ["model-mae"]),
    ("14_early_warning/04_seasonal_preemptive.ipynb",           _STANDARD),
    ("15_dashboard/01_dashboard_export.ipynb",                  _STANDARD),
]

TARGETS = TARGETS_T1 + TARGETS_T2

SENTINEL = "## Otomatik Manşet (audit_numbers.json)"


def _build_cell_source(blocks: list[str]) -> str:
    lines = [
        "---",
        "",
        SENTINEL,
        "",
        "> Bu bölüm `pipeline/render_notebooks.py --write` ile `outputs/audit_numbers.json`'dan üretilir. **Elle düzenlenmez.** Pipeline re-run sonrası `python pipeline/metrics_registry.py && python pipeline/render_notebooks.py --write` çalıştırılır.",
        "",
    ]
    for b in blocks:
        lines += [
            f"<!-- AUTO:{b}:start -->",
            "(henüz render edilmedi)",
            f"<!-- AUTO:{b}:end -->",
            "",
        ]
    return "\n".join(lines).rstrip() + "\n"


def _process(nb_path: Path, blocks: list[str]) -> str:
    """Notebook'a AUTO marker hücresini ekle (idempotent)."""
    if not nb_path.exists():
        return "atlandı (dosya yok)"
    nb = nbformat.read(str(nb_path), as_version=4)

    # Idempotency: sentinel zaten herhangi bir hücrede varsa atla
    for cell in nb.cells:
        if cell.cell_type == "markdown":
            src = cell.source if isinstance(cell.source, str) else "".join(cell.source)
            if SENTINEL in src:
                return "atlandı (marker zaten var)"

    # Yeni markdown hücre — sona ekle
    new_cell = nbformat.v4.new_markdown_cell(_build_cell_source(blocks))
    nb.cells.append(new_cell)

    nbformat.write(nb, str(nb_path))
    return f"eklendi ({len(blocks)} blok: {', '.join(blocks)})"


def main() -> int:
    print("=== Notebook AUTO marker yerleştirici (idempotent one-shot) ===\n")
    for rel, blocks in TARGETS:
        path = ROOT / rel
        result = _process(path, blocks)
        print(f"  {rel}: {result}")
    print("\nSonraki adım: .venv/Scripts/python pipeline/render_notebooks.py --write")
    return 0


if __name__ == "__main__":
    sys.exit(main())
