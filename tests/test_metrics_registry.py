# -*- coding: utf-8 -*-
"""Şema testleri — outputs/audit_numbers.json'un yapısı bozulmamış mı.

Bu testler render_docs.py / dashboard / PDF jenaratörlerinin güvendiği
JSON şemasını koruyucu kalkan rolü oynar. Bir kategori adı değişirse veya
beklenen alan kaybolursa testler kırılır → tüm tüketicileri güncellemeden
commit'lenmez (pre-commit hook ile zorlanır).
"""
from __future__ import annotations

import json
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
JSON_PATH = ROOT / "outputs" / "audit_numbers.json"


@pytest.fixture(scope="module")
def reg() -> dict:
    if not JSON_PATH.exists():
        pytest.skip(
            f"{JSON_PATH} yok — önce .venv/Scripts/python pipeline/metrics_registry.py"
        )
    return json.loads(JSON_PATH.read_text(encoding="utf-8"))


def test_top_level_categories(reg: dict):
    expected = {
        "meta", "structural", "early_warning", "anomaly_methods",
        "cause_distribution", "forecasting", "sensor_health",
        "chronic_baseline", "precision_fp",
    }
    missing = expected - set(reg.keys())
    assert not missing, f"eksik kategoriler: {missing}"


def test_meta_fields(reg: dict):
    m = reg["meta"]
    for k in ["generated_at", "generator", "config_sha256_12", "staleness_warning", "staleness_ok"]:
        assert k in m, f"meta.{k} eksik"
    assert m["generator"].endswith("metrics_registry.py")
    assert len(m["config_sha256_12"]) == 12 or m["config_sha256_12"] == "?"


def test_early_warning_schema(reg: dict):
    ew = reg["early_warning"]
    assert "gt_validation" in ew
    gt = ew["gt_validation"]
    for k in ["n_events", "current_only", "with_cascade", "current_only_text", "with_cascade_text"]:
        assert k in gt, f"gt_validation.{k} eksik"
    assert gt["current_only_text"] == f"{gt['current_only']}/{gt['n_events']}"
    assert gt["with_cascade_text"] == f"{gt['with_cascade']}/{gt['n_events']}"

    ac = ew["alarm_counts"]
    for k in ["total_v2", "current", "cascade", "preemptive", "seasonal_preemptive"]:
        assert k in ac
    assert ac["total_v2"] == ac["current"] + ac["cascade"] + ac["preemptive"] + ac["seasonal_preemptive"], \
        "total_v2 alt türlerin toplamına eşit olmalı"


def test_level_distribution_consistency(reg: dict):
    ld = reg["early_warning"]["level_distribution"]
    levels = ld["levels"]
    assert sum(levels.values()) == ld["n_rows"], "level sayıları n_rows'a eşit olmalı"
    assert ld["uyari_plus"] == levels["Uyarı"] + levels["Alarm"] + levels["Acil Durum"]
    assert ld["alarm_plus"] == levels["Alarm"] + levels["Acil Durum"]


def test_structural_minimums(reg: dict):
    st = reg["structural"]
    assert st["n_stations_selected"] >= 1
    assert st["n_notebooks"] >= 30
    assert st["n_viz_png"] >= 50
    assert st["n_anomaly_methods"] == 5
    assert st["n_forecast_models"] == 4


def test_anomaly_methods_present(reg: dict):
    am = reg["anomaly_methods"]
    if not am:
        pytest.skip("method_comparison.parquet yok")
    assert "per_method" in am
    for name, m in am["per_method"].items():
        assert "recall_text" in m and "recall_pct" in m
        assert 0 <= m["recall_pct"] <= 100


def test_cause_distribution_present(reg: dict):
    cd = reg["cause_distribution"]
    if not cd:
        pytest.skip("alarm_timeline.parquet yok")
    assert "uyari_plus" in cd and isinstance(cd["uyari_plus"], dict)
    assert sum(cd["uyari_plus"].values()) == cd["total_uyari_plus"]


def test_precision_fp_tiers(reg: dict):
    pfp = reg["precision_fp"]
    if not pfp.get("per_tier"):
        pytest.skip("validation_audit_report.txt yok / parse edilemedi")
    for tier in ["Uyarı", "Alarm", "Acil Durum"]:
        t = pfp["per_tier"].get(tier)
        if t:
            assert 0.0 <= t["precision"] <= 1.0
            assert t["fp_per_station_year"] >= 0.0


def test_forecasting_best_per_horizon(reg: dict):
    fc = reg["forecasting"]
    if not fc:
        pytest.skip("model_comparison.parquet yok")
    assert "best_per_horizon" in fc
    for key, best in fc["best_per_horizon"].items():
        assert "model" in best and "val_mae" in best
        assert best["val_mae"] >= 0
