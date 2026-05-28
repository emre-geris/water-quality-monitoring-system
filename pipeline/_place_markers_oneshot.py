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
TARGETS = [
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
