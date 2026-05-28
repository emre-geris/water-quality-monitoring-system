# -*- coding: utf-8 -*-
"""metrics_registry.py — Tüm fazların manşet sayılarını tek JSON'da toplar.

Tek doğruluk kaynağı (single source of truth). Tüm metin artefaktları
(CLAUDE.md, README, memory, savunma rehberi, dashboard, akademik rapor)
bu JSON'dan render edilir; elle sayı yazılmaz.

Kullanım:
    .venv/Scripts/python pipeline/metrics_registry.py

Çıktı:
    outputs/audit_numbers.json  — makine-okur
    outputs/AUDIT_NUMBERS.txt   — insan-okur (pipeline/audit_numbers.py üretir)

Kategoriler (bkz. plan dosyası):
    early_warning      — Faz 14 alarm + GT validation + level dağılımı
    anomaly_methods    — Faz 10 5-yöntem recall/match (method_comparison.parquet)
    cause_distribution — Faz 11 primary_cause × alarm level
    forecasting        — Faz 13 model_comparison (per target/horizon)
    sensor_health      — Faz 12 health_class lifetime dağılımı
    chronic_baseline   — Faz 08 chronic_impaired toplam
    precision_fp       — Faz 14/06 validation_audit_report.txt parse
    structural         — config + dosya sistemi sayıları
    meta               — timestamp, config_sha256, staleness uyarısı
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

import pandas as pd

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "processed"
OUTPUTS = ROOT / "outputs"
CONFIG = ROOT / "config.py"
JSON_OUT = OUTPUTS / "audit_numbers.json"

EW = DATA / "14_early_warning"
ANOM = DATA / "10_anomaly_detection"
DASH = DATA / "15_dashboard"
FORE = DATA / "13_forecasting"
SENS = DATA / "12_sensor_health"
WSAM = DATA / "08_water_samples"


# ---------------------------------------------------------------------------
# Genel yardımcılar
# ---------------------------------------------------------------------------

def _config_sha256() -> str:
    """config.py içerik damgası — sayıların üretildiği config'in parmak izi."""
    try:
        return hashlib.sha256(CONFIG.read_bytes()).hexdigest()[:12]
    except OSError:
        return "?"


def _staleness(parquets: list[Path]) -> list[str]:
    """config.py bu parquet'lerden YENİ mi? — bayatlama sezgisel uyarı."""
    if not CONFIG.exists():
        return []
    cfg_m = CONFIG.stat().st_mtime
    return [p.name for p in parquets if p.exists() and cfg_m > p.stat().st_mtime]


def _safe_parquet(p: Path) -> pd.DataFrame | None:
    if not p.exists():
        return None
    try:
        return pd.read_parquet(p)
    except Exception:
        return None


def _int(v: Any) -> int | None:
    try:
        return int(v)
    except (TypeError, ValueError):
        return None


# ---------------------------------------------------------------------------
# Kategori toplama fonksiyonları
# ---------------------------------------------------------------------------

def _early_warning() -> dict:
    """Faz 14 — alarm timeline, GT validation, level dağılımı."""
    ft = _safe_parquet(EW / "final_alarm_timeline_v2.parquet")
    av = _safe_parquet(EW / "alarm_validation.parquet")
    at = _safe_parquet(EW / "alarm_timeline.parquet")

    out: dict = {}

    if ft is not None:
        tc = ft["alarm_type"].value_counts()
        cur = int(tc.get("current", 0))
        cas = int(tc.get("cascade", 0))
        pre = int(tc.get("preemptive", 0))
        sea = int(tc.get("seasonal_preemptive", 0))
        out["alarm_counts"] = {
            "total_v2": int(len(ft)),
            "current": cur,
            "cascade": cas,
            "preemptive": pre,
            "seasonal_preemptive": sea,
            "cascade_ratio": round(cas / cur, 2) if cur else None,
        }
        out["date_range"] = {
            "start": str(ft["date"].min())[:10],
            "end": str(ft["date"].max())[:10],
        }

    if av is not None:
        cur_only = int(av["success_current_only"].sum())
        with_cas = int(av["success_with_cascade"].sum())
        n_gt = int(len(av))
        ev_col = "event" if "event" in av.columns else av.columns[0]
        missed = list(av.loc[~av["success_current_only"].astype(bool), ev_col].astype(str))
        out["gt_validation"] = {
            "n_events": n_gt,
            "current_only": cur_only,
            "with_cascade": with_cas,
            "current_only_text": f"{cur_only}/{n_gt}",
            "with_cascade_text": f"{with_cas}/{n_gt}",
            "current_only_missed": missed,
        }

    if at is not None:
        lvl = at["alarm_level"].value_counts()

        def L(name: str) -> int:
            return int(lvl.get(name, 0))

        levels = {n: L(n) for n in ["Yok", "Gözlem", "Uyarı", "Alarm", "Acil Durum"]}
        out["level_distribution"] = {
            "n_rows": int(len(at)),
            "levels": levels,
            "uyari_plus": levels["Uyarı"] + levels["Alarm"] + levels["Acil Durum"],
            "alarm_plus": levels["Alarm"] + levels["Acil Durum"],
        }

    return out


def _anomaly_methods() -> dict:
    """Faz 10 — method_comparison.parquet per-method recall + match.

    method_comparison şeması: (event, site_no, status, time_to_detect, n_flags_window, method)
    status ∈ {hit, miss, near, ...} — 'hit' veya 'near' = yakalama; recall = hit_events / total_events.
    """
    df = _safe_parquet(ANOM / "method_comparison.parquet")
    if df is None:
        return {}

    methods = sorted(df["method"].dropna().unique().tolist())
    n_events = df["event"].nunique()
    per_method: dict = {}
    for m in methods:
        sub = df[df["method"] == m]
        events_hit = sub[sub["status"].isin(["hit", "near"])]["event"].nunique() if "status" in sub.columns else 0
        per_method[str(m)] = {
            "n_events_total": int(n_events),
            "n_events_hit": int(events_hit),
            "recall_text": f"{events_hit}/{n_events}",
            "recall_pct": round(100 * events_hit / n_events, 1) if n_events else None,
        }

    return {
        "n_events": int(n_events),
        "methods": methods,
        "per_method": per_method,
    }


def _cause_distribution() -> dict:
    """Faz 11 — primary_cause × alarm level dağılımı.

    Kaynak: alarm_timeline.parquet (primary_cause kolonu doğrudan mevcut).
    """
    at = _safe_parquet(EW / "alarm_timeline.parquet")
    if at is None or "primary_cause" not in at.columns:
        return {}

    out: dict = {}

    alarm_days = at[at["alarm_level"] != "Yok"]
    vc_all = alarm_days["primary_cause"].fillna("(none)").value_counts()
    out["all_alarm_days"] = {str(k): int(v) for k, v in vc_all.items()}

    uy_plus = at[at["alarm_level"].isin(["Uyarı", "Alarm", "Acil Durum"])]
    vc_uy = uy_plus["primary_cause"].fillna("(none)").value_counts()
    out["uyari_plus"] = {str(k): int(v) for k, v in vc_uy.items()}

    out["total_alarm_days"] = int(len(alarm_days))
    out["total_uyari_plus"] = int(len(uy_plus))
    return out


def _forecasting() -> dict:
    """Faz 13 — model_comparison.parquet per (target, horizon) best model + MAE matrisi."""
    df = _safe_parquet(FORE / "model_comparison.parquet")
    if df is None:
        return {}

    out: dict = {"matrix": {}, "best_per_horizon": {}}

    for (target, horizon, split), sub in df.groupby(["target", "horizon", "split"]):
        key = f"{target}|h={horizon}|split={split}"
        out["matrix"][key] = {
            str(r["model"]): {
                "mae": round(float(r["mae"]), 2) if pd.notna(r["mae"]) else None,
                "rmse": round(float(r["rmse"]), 2) if pd.notna(r["rmse"]) else None,
                "n": _int(r.get("n")),
            }
            for _, r in sub.iterrows()
        }

    val = df[df["split"] == "val"]
    for (target, horizon), sub in val.groupby(["target", "horizon"]):
        sub_clean = sub.dropna(subset=["mae"])
        if sub_clean.empty:
            continue
        best = sub_clean.loc[sub_clean["mae"].idxmin()]
        key = f"{target}|h={int(horizon)}"
        out["best_per_horizon"][key] = {
            "model": str(best["model"]),
            "val_mae": round(float(best["mae"]), 2),
        }

    test = df[df["split"] == "test"]
    for (target, horizon), sub in test.groupby(["target", "horizon"]):
        sub_clean = sub.dropna(subset=["mae"])
        if sub_clean.empty:
            continue
        best = sub_clean.loc[sub_clean["mae"].idxmin()]
        key = f"{target}|h={int(horizon)}"
        if key in out["best_per_horizon"]:
            out["best_per_horizon"][key]["test_best_model"] = str(best["model"])
            out["best_per_horizon"][key]["test_best_mae"] = round(float(best["mae"]), 2)

    return out


def _sensor_health() -> dict:
    """Faz 12 — sensör sağlık sınıfı lifetime dağılımı (period == 'lifetime')."""
    df = _safe_parquet(SENS / "sensor_health_score.parquet")
    if df is None:
        return {}

    if "period" in df.columns and (df["period"] == "lifetime").any():
        life = df[df["period"] == "lifetime"]
    else:
        life = df.sort_values("period").groupby(["site_no", "parameter"]).tail(1)

    vc = life["health_class"].value_counts()
    return {
        "n_sensors": int(len(life)),
        "classes": {str(k): int(v) for k, v in vc.items()},
    }


def _chronic_baseline() -> dict:
    """Faz 08 — chronic_impaired toplam günler + metal başına dağılım."""
    df = _safe_parquet(WSAM / "chronic_state.parquet")
    if df is None:
        return {}

    total_days = int(df["chronic_impaired"].sum()) if "chronic_impaired" in df.columns else 0

    metal_counts: dict[str, int] = {}
    if "chronic_metals" in df.columns:
        impaired = df[df["chronic_impaired"] == True]
        for cell in impaired["chronic_metals"].dropna():
            if isinstance(cell, str):
                for m in (x.strip() for x in cell.split(",") if x.strip()):
                    metal_counts[m] = metal_counts.get(m, 0) + 1
            else:
                try:
                    for m in cell:
                        if isinstance(m, str):
                            metal_counts[m] = metal_counts.get(m, 0) + 1
                except TypeError:
                    pass

    return {
        "chronic_impaired_days_total": total_days,
        "per_metal_days": metal_counts,
        "n_site_day_rows": int(len(df)),
    }


_PRECISION_LINE = re.compile(
    r"^\s*(Uyarı|Alarm|Acil Durum)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)"
)


def _precision_fp() -> dict:
    """Faz 14/06 — validation_audit_report.txt Bölüm 3 tablosunu parse et."""
    rpt = OUTPUTS / "14_early_warning" / "validation_audit_report.txt"
    if not rpt.exists():
        return {}

    tiers: dict = {}
    for line in rpt.read_text(encoding="utf-8").splitlines():
        m = _PRECISION_LINE.match(line)
        if m:
            tier, total, gt_in, gt_out, prec, fp_yr = m.groups()
            tiers[tier.strip()] = {
                "total": int(total),
                "gt_inside": int(gt_in),
                "gt_outside": int(gt_out),
                "precision": float(prec),
                "fp_per_station_year": float(fp_yr),
            }
    return {"per_tier": tiers}


def _structural() -> dict:
    """config + dosya sistemi sayıları (notebook, viz, parquet adetleri)."""
    out: dict = {}

    try:
        sys.path.insert(0, str(ROOT))
        import config  # type: ignore

        out["n_stations_selected"] = len(getattr(config, "SELECTED_STATIONS", []))
        out["n_wq_sensors"] = len(getattr(config, "WQ_SENSOR_STATIONS", []))
        out["n_flow_only"] = len(getattr(config, "FLOW_ONLY_STATIONS", []))
        out["n_param_codes"] = len(getattr(config, "PARAM_MAP", {}))
    except Exception:
        pass

    out["n_notebooks"] = sum(
        1 for p in ROOT.rglob("*.ipynb")
        if ".ipynb_checkpoints" not in p.parts and ".venv" not in p.parts
    )
    out["n_viz_png"] = sum(
        1 for p in (OUTPUTS).rglob("viz_*.png")
    )
    out["n_processed_parquet"] = sum(
        1 for p in DATA.rglob("*.parquet")
    )

    out["n_anomaly_methods"] = 5
    out["n_forecast_models"] = 4
    out["n_cause_categories"] = 12

    return out


def _meta() -> dict:
    parquets_to_check = [
        EW / "final_alarm_timeline_v2.parquet",
        EW / "alarm_validation.parquet",
        EW / "alarm_timeline.parquet",
        ANOM / "method_comparison.parquet",
        FORE / "model_comparison.parquet",
        SENS / "sensor_health_score.parquet",
        WSAM / "chronic_state.parquet",
    ]
    stale = _staleness(parquets_to_check)

    # data_as_of — kaynak parquet'lerin EN YENİ mtime'ı. Bu değer yalnız VERİ
    # değiştiğinde değişir (pipeline re-run sonrası). generated_at (runtime saati)
    # her çalıştırmada değişir → pre-commit hook'ta sürekli "DEĞİŞTİ" false-positive.
    # data_as_of doc'larda görünür, generated_at yalnız meta'da (operasyonel).
    mtimes = [p.stat().st_mtime for p in parquets_to_check if p.exists()]
    data_as_of = (
        datetime.fromtimestamp(max(mtimes)).strftime("%Y-%m-%d")
        if mtimes else "?"
    )

    return {
        "data_as_of": data_as_of,                                   # veri tazeliği (parquet mtime max)
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),  # runtime saati (sadece referans)
        "generator": "pipeline/metrics_registry.py",
        "config_sha256_12": _config_sha256(),
        "staleness_warning": stale,
        "staleness_ok": len(stale) == 0,
    }


# ---------------------------------------------------------------------------
# Toplama + yazma
# ---------------------------------------------------------------------------

def build() -> dict:
    return {
        "meta": _meta(),
        "structural": _structural(),
        "early_warning": _early_warning(),
        "anomaly_methods": _anomaly_methods(),
        "cause_distribution": _cause_distribution(),
        "forecasting": _forecasting(),
        "sensor_health": _sensor_health(),
        "chronic_baseline": _chronic_baseline(),
        "precision_fp": _precision_fp(),
    }


def main() -> int:
    OUTPUTS.mkdir(parents=True, exist_ok=True)
    data = build()
    JSON_OUT.write_text(
        json.dumps(data, indent=2, ensure_ascii=False, sort_keys=False),
        encoding="utf-8",
    )
    print(f"[OK] yazıldı: {JSON_OUT}")
    print(f"  kategoriler: {', '.join(k for k in data if data[k])}")
    if data["meta"]["staleness_warning"]:
        print(f"  ⚠ staleness: {', '.join(data['meta']['staleness_warning'])}")
    else:
        print("  ✓ staleness: tüm parquet'ler config'ten yeni/eşit")
    return 0


if __name__ == "__main__":
    sys.exit(main())
