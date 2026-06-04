# -*- coding: utf-8 -*-
"""WQ-Animas Dashboard API — FastAPI backend (Faz 15).

Pipeline'ın ürettiği gerçek artefaktları (data/processed/15_dashboard/*.parquet +
07 kirlilik kaynakları + 08 Bonita Peak lab) okuyup dashboard frontend'ine JSON servis eder.
Hiçbir sahte/filler veri YOK — tüm sayılar parquet'lerden canlı okunur.

Çalıştır:
    .venv/Scripts/python -m uvicorn 15_dashboard.backend.app:app --reload --port 8000
veya:
    .venv/Scripts/python 15_dashboard/backend/app.py

Frontend: http://localhost:8000/  (web/ statik olarak mount edilir)
API kökü: http://localhost:8000/api/...
"""
from __future__ import annotations

import json
import sys
from functools import lru_cache
from pathlib import Path

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

# Proje kökünü config.py'ye göre sabitle (notebook setup pattern'inin script karşılığı)
ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))
import config  # noqa: E402

DASH = config.PROCESSED_DASHBOARD_DIR              # data/processed/15_dashboard
POLL = config.PROCESSED_POLLUTION_DIR              # data/processed/07_pollution_sources
SAMP = config.PROCESSED_WATER_SAMPLES_DIR          # data/processed/08_water_samples
EDA = config.PROCESSED_EDA_DIR                     # data/processed/09_eda (ham günlük param serisi)
WEB = Path(__file__).resolve().parent.parent / "web"

# İstasyon detay grafiklerinin okuduğu ham günlük parametre kolonları (unified_daily)
SERIES_PARAMS = [
    "Temp_C_mean", "pH_mean", "Cond_uScm_mean", "Turbidity_FNU_mean",
    "Flow_cfs_mean", "Gage_ft_mean", "WQI_mean",
]
# Weather strip için günlük hava kolonları (unified_daily)
SERIES_WEATHER = ["precip_mm", "temp_7d_anomaly", "snow_melt"]
# Alarm seviyesi → sayısal rank (sıralama + eşik karşılaştırması)
LEVEL_RANK = {"Yok": 0, "Gözlem": 1, "Uyarı": 2, "Alarm": 3, "Acil Durum": 4}

app = FastAPI(title="WQ-Animas Dashboard API", version="0.1.0")
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
)

# 15_dashboard artefakt seti (DATA_DICTIONARY.md ile birebir)
ARTIFACTS = {
    "stations", "alarm_timeline_daily", "alarms_unified", "forecasts",
    "model_performance", "event_validation", "per_station_validation",
}


@lru_cache(maxsize=64)
def _load(name: str) -> pd.DataFrame:
    """Parquet'i bir kez oku, cache'le (process ömrü boyunca)."""
    fp = DASH / f"{name}.parquet"
    if not fp.exists():
        raise HTTPException(404, f"Artefakt yok: {name}.parquet — önce 15_dashboard/01_dashboard_export.ipynb çalıştır")
    return pd.read_parquet(fp)


def _records(df: pd.DataFrame):
    """DataFrame → JSON-güvenli kayıt listesi (NaN→null, datetime→ISO)."""
    return json.loads(df.to_json(orient="records", date_format="iso", force_ascii=False))


# ─────────────────────────────────────────────────────────────────────────────
# Sağlık + manifest
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/api/health")
def health():
    present = {a: (DASH / f"{a}.parquet").exists() for a in sorted(ARTIFACTS)}
    return {"status": "ok" if all(present.values()) else "degraded", "artifacts": present}


@app.get("/api/manifest")
def manifest():
    fp = DASH / "dashboard_manifest.json"
    if not fp.exists():
        raise HTTPException(404, "dashboard_manifest.json yok")
    return JSONResponse(json.loads(fp.read_text(encoding="utf-8")))


# ─────────────────────────────────────────────────────────────────────────────
# Tek doğruluk kaynağı — outputs/audit_numbers.json pass-through (pipeline/metrics_registry.py üretir)
# ─────────────────────────────────────────────────────────────────────────────
AUDIT_JSON = ROOT / "outputs" / "audit_numbers.json"


def _load_audit_numbers() -> dict:
    if not AUDIT_JSON.exists():
        raise HTTPException(
            404,
            f"{AUDIT_JSON.name} yok — önce çalıştır: "
            ".venv/Scripts/python pipeline/metrics_registry.py",
        )
    return json.loads(AUDIT_JSON.read_text(encoding="utf-8"))


@app.get("/api/metrics")
def metrics():
    """outputs/audit_numbers.json — tek doğruluk kaynağı (anomaly, cause, forecast, sensor, structural)."""
    return JSONResponse(_load_audit_numbers())


@app.get("/api/cause-summary")
def cause_summary():
    """Faz 11 birincil sebep dağılımı — alarm günleri + Uyarı+ günleri."""
    d = _load_audit_numbers().get("cause_distribution", {})
    if not d:
        raise HTTPException(404, "cause_distribution yok — alarm_timeline.parquet üretilmemiş olabilir")
    items_all = sorted(
        ({"cause": k, "count": v} for k, v in d.get("all_alarm_days", {}).items()),
        key=lambda r: -r["count"],
    )
    items_uy = sorted(
        ({"cause": k, "count": v} for k, v in d.get("uyari_plus", {}).items()),
        key=lambda r: -r["count"],
    )
    return {
        "all_alarm_days": items_all,
        "uyari_plus": items_uy,
        "total_alarm_days": d.get("total_alarm_days"),
        "total_uyari_plus": d.get("total_uyari_plus"),
    }


@app.get("/api/validation-summary")
def validation_summary():
    """Anomali yöntemi recall (method_comparison) + precision/FP-rate (validation_audit_report)."""
    data = _load_audit_numbers()
    am = data.get("anomaly_methods", {}).get("per_method", {})
    pfp = data.get("precision_fp", {}).get("per_tier", {})
    methods = [
        {"method": name, **m}
        for name, m in sorted(am.items(), key=lambda kv: -kv[1].get("recall_pct", 0))
    ]
    tiers = [
        {"tier": tier, **t}
        for tier, t in pfp.items()
    ]
    return {
        "anomaly_methods": methods,
        "precision_fp": tiers,
        "n_events": data.get("anomaly_methods", {}).get("n_events"),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Özet (manşet sayılar — parquet'lerden canlı hesaplanır, hardcode YOK)
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/api/summary")
def summary():
    au = _load("alarms_unified")
    at = _load("alarm_timeline_daily")
    ev = _load("event_validation")
    st = _load("stations")

    by_type = au["alarm_type"].value_counts().to_dict()
    levels = at["alarm_level"].value_counts().to_dict()
    order = ["Yok", "Gözlem", "Uyarı", "Alarm", "Acil Durum"]
    level_counts = {k: int(levels.get(k, 0)) for k in order}
    uyari_plus = sum(level_counts[k] for k in ["Uyarı", "Alarm", "Acil Durum"])
    alarm_plus = sum(level_counts[k] for k in ["Alarm", "Acil Durum"])

    dates = pd.to_datetime(at["date"])
    return {
        "total_alarms": int(len(au)),
        "alarms_by_type": {k: int(v) for k, v in by_type.items()},
        "level_counts": level_counts,
        "uyari_plus": int(uyari_plus),
        "alarm_plus": int(alarm_plus),
        "recall_current_only": int(ev["success_current_only"].sum()),
        "recall_with_cascade": int(ev["success_with_cascade"].sum()),
        "n_events": int(len(ev)),
        "n_stations": int(len(st)),
        "n_wq_sensors": int((st["role"] == "wq_sensor").sum()),
        "date_start": str(dates.min().date()),
        "date_end": str(dates.max().date()),
        "current_only_miss": ev.loc[~ev["success_current_only"].astype(bool), "event"].tolist(),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Ham artefaktlar (opsiyonel filtrelerle)
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/api/stations")
def stations():
    return _records(_load("stations").sort_values("chain_order"))


@app.get("/api/alarm-timeline")
def alarm_timeline(
    site_no: str | None = Query(None),
    start: str | None = Query(None),
    end: str | None = Query(None),
):
    df = _load("alarm_timeline_daily")
    if site_no:
        df = df[df["site_no"] == site_no]
    d = pd.to_datetime(df["date"])
    if start:
        df = df[d >= pd.Timestamp(start)]
    if end:
        df = df[pd.to_datetime(df["date"]) <= pd.Timestamp(end)]
    return _records(df)


@app.get("/api/alarms")
def alarms(
    alarm_type: str | None = Query(None),
    site_no: str | None = Query(None),
    level: str | None = Query(None),
):
    df = _load("alarms_unified")
    if alarm_type:
        df = df[df["alarm_type"] == alarm_type]
    if site_no:
        df = df[df["site_no"] == site_no]
    if level:
        df = df[df["level"] == level]
    return _records(df)


@app.get("/api/forecasts")
def forecasts(
    site_no: str | None = Query(None),
    target: str | None = Query(None),
    horizon: int | None = Query(None),
):
    df = _load("forecasts")
    if site_no:
        df = df[df["site_no"] == site_no]
    if target:
        df = df[df["target"] == target]
    if horizon:
        df = df[df["horizon"] == horizon]
    return _records(df)


@app.get("/api/model-performance")
def model_performance():
    return _records(_load("model_performance"))


@app.get("/api/events")
def events():
    return _records(_load("event_validation").sort_values("event_start"))


@app.get("/api/per-station")
def per_station():
    return _records(_load("per_station_validation"))


@app.get("/api/alarm-heatmap")
def alarm_heatmap():
    """İstasyon × (yıl-ay) en yüksek alarm seviyesi — Arşiv ısı haritası (GERÇEK).
    alarm_timeline_daily'den her (site, YYYY-MM) için max rank → seviye etiketi."""
    at = _load("alarm_timeline_daily")[["site_no", "date", "alarm_level"]].copy()
    at["date"] = pd.to_datetime(at["date"])
    at["ym"] = at["date"].dt.strftime("%Y-%m")
    at["_rank"] = at["alarm_level"].map(lambda l: LEVEL_RANK.get(l, 0))
    g = at.groupby(["site_no", "ym"])["_rank"].max().reset_index()
    inv = {v: k for k, v in LEVEL_RANK.items()}
    out = {}
    for _, r in g.iterrows():
        out.setdefault(r["site_no"], {})[r["ym"]] = inv.get(int(r["_rank"]), "Yok")
    years = sorted({ym[:4] for s in out.values() for ym in s})
    return {"by_site": out, "year_start": int(years[0]), "year_end": int(years[-1])}


@app.get("/api/station-status")
def station_status(as_of: str | None = Query(None)):
    """Her istasyon için güncel durum: son 90g en yüksek alarm seviyesi + son WQI/skor/sebep.
    Frontend STATIONS global'i (harita + sağlık heatmap + istasyon kartları) bunu kullanır.
    as_of verilirse o gün 'bugün' kabul edilir (zaman makinesi) — veri o güne kadar kırpılır."""
    at = _load("alarm_timeline_daily").copy()
    at["date"] = pd.to_datetime(at["date"])
    if as_of:
        at = at[at["date"] <= pd.Timestamp(as_of)]
        if not len(at):
            return {}
    cutoff = at["date"].max() - pd.Timedelta(days=90)
    rank = {"Yok": 0, "Gözlem": 1, "Uyarı": 2, "Alarm": 3, "Acil Durum": 4}
    out = {}
    for site, g in at.groupby("site_no"):
        g = g.sort_values("date").copy()
        # Son BİLİNEN gerçek değer (latest gün NaN olabilir → ffill; flow-only WQI hep NaN kalır)
        g["WQI_mean"] = g["WQI_mean"].ffill()
        g["composite_score"] = g["composite_score"].ffill()
        latest = g.iloc[-1]
        rec = g[g["date"] >= cutoff]
        worst = "Yok"
        if len(rec):
            worst = max(rec["alarm_level"].dropna(), key=lambda l: rank.get(l, 0), default="Yok")
        wqi = latest.get("WQI_mean")
        sc = latest.get("composite_score")
        pc = latest.get("primary_cause")
        out[site] = {
            "latest_date": str(latest["date"].date()),
            "worst_level_90d": worst,
            "latest_wqi": (None if pd.isna(wqi) else round(float(wqi), 1)),
            "latest_score": (round(float(sc), 1) if pd.notna(sc) else 0.0),
            "primary_cause": (str(pc) if pd.notna(pc) else None),
        }
    return out


@app.get("/api/active-alarms")
def active_alarms(as_of: str | None = Query(None)):
    """Son veri günündeki istasyon-bazlı alarm durumu (alarm panelinin GERÇEK girdisi).
    Bu pipeline canlı akış değil; 'şu an' = arşivin son günü. Her istasyon için o günkü
    seviye/skor/sebep/WQI + son 21 gün kompozit trend (sparkline) + son 7 gün aktif-istasyon
    histogramı döner. Frontend Gözlem+ olanları kart olarak gösterir.
    as_of verilirse o gün 'bugün' kabul edilir (zaman makinesi) — veri o güne kadar kırpılır."""
    at = _load("alarm_timeline_daily").copy()
    at["date"] = pd.to_datetime(at["date"])
    if as_of:
        at = at[at["date"] <= pd.Timestamp(as_of)]
        if not len(at):
            return {"last_date": str(pd.Timestamp(as_of).date()), "stations": [], "n_active": 0,
                    "level_hist_7d": [0] * 7, "recent": [], "recent_window_days": 365, "as_of": as_of}
    last = at["date"].max()
    items = []
    for site, g in at.groupby("site_no"):
        g = g.sort_values("date")
        cur = g[g["date"] == last]
        if not len(cur):
            continue
        r = cur.iloc[0]
        trend = (g[g["date"] > last - pd.Timedelta(days=21)]["composite_score"]
                 .round(1).where(lambda s: s.notna(), None).tolist())
        lvl = str(r["alarm_level"]) if pd.notna(r["alarm_level"]) else "Yok"
        items.append({
            "site_no": site,
            "date": str(last.date()),
            "level": lvl,
            "score": round(float(r["composite_score"]), 1) if pd.notna(r["composite_score"]) else 0.0,
            "cause": str(r["primary_cause"]) if pd.notna(r["primary_cause"]) else None,
            "wqi": round(float(r["WQI_mean"]), 1) if pd.notna(r["WQI_mean"]) else None,
            "wqi_category": str(r["WQI_category"]) if pd.notna(r["WQI_category"]) else None,
            "trend": trend,
        })
    # Önce seviye (rank) sonra skor — en kritik üstte
    items.sort(key=lambda x: (LEVEL_RANK.get(x["level"], 0), x["score"]), reverse=True)
    # Son 7 gün: her gün kaç istasyon Gözlem+ (mini histogram)
    last7_days = [last - pd.Timedelta(days=i) for i in range(6, -1, -1)]
    at["_rank"] = at["alarm_level"].map(lambda l: LEVEL_RANK.get(l, 0))
    per_day = at[at["_rank"] >= 1].groupby("date").size()
    hist7 = [int(per_day.get(d, 0)) for d in last7_days]

    # SON ALARM EPİZOTLARI — arşiv canlı akış değil; son tarih sakinse panel boş kalmasın diye
    # son 365 günün Gözlem+ günlerini (site × sebep) epizoda indirger, zirve günü/skoru gösterir.
    recent = []
    win = at[(at["_rank"] >= 1) & (at["date"] > last - pd.Timedelta(days=365))].copy()
    if len(win):
        for (site, cause), grp in win.groupby([win["site_no"], win["primary_cause"].fillna("—")]):
            peak = grp.loc[grp["composite_score"].idxmax()]
            full = at[at["site_no"] == site].sort_values("date")
            trend = (full[(full["date"] > peak["date"] - pd.Timedelta(days=21)) &
                          (full["date"] <= peak["date"])]["composite_score"]
                     .round(1).where(lambda s: s.notna(), None).tolist())
            recent.append({
                "site_no": site,
                "date": str(peak["date"].date()),
                "level": str(peak["alarm_level"]),
                "score": round(float(peak["composite_score"]), 1),
                "cause": (None if cause == "—" else cause),
                "wqi": (round(float(peak["WQI_mean"]), 1) if pd.notna(peak["WQI_mean"]) else None),
                "n_days": int(len(grp)),
                "trend": trend,
            })
        recent.sort(key=lambda x: (LEVEL_RANK.get(x["level"], 0), x["date"]), reverse=True)
        recent = recent[:10]
    return {
        "last_date": str(last.date()),
        "stations": items,
        "n_active": sum(1 for it in items if LEVEL_RANK.get(it["level"], 0) >= 1),
        "level_hist_7d": hist7,
        "recent": recent,
        "recent_window_days": 365,
        "as_of": as_of,
    }


@app.get("/api/station-series")
def station_series(
    site_no: str = Query(...),
    days: int | None = Query(None, description="Son N gün (boş=tüm geçmiş)"),
    as_of: str | None = Query(None, description="Bu günü 'bugün' kabul et — seri o güne kadar kırpılır"),
):
    """Bir istasyonun GERÇEK günlük parametre serisi (istasyon detay grafikleri + extras).
    unified_daily'den Temp/pH/Cond/Turb/Flow/Gage/WQI günlük ortalamaları + alarm_timeline'dan
    composite_score/alarm_level. NaN'lar null döner (flow-only istasyonlarda WQ paramları null)."""
    ud_fp = EDA / "unified_daily.parquet"
    if not ud_fp.exists():
        raise HTTPException(404, "unified_daily.parquet yok — önce 09_eda/01_unified_daily.ipynb çalıştır")
    ud = pd.read_parquet(ud_fp)
    ud = ud[ud["site_no"] == site_no].copy()
    if not len(ud):
        raise HTTPException(404, f"İstasyon yok: {site_no}")
    ud["date"] = pd.to_datetime(ud["date"])
    ud = ud.sort_values("date")
    if as_of:  # zaman makinesi: seriyi as_of gününe kadar kırp (days penceresi buradan geri sayar)
        ud = ud[ud["date"] <= pd.Timestamp(as_of)]
        if not len(ud):
            raise HTTPException(404, f"{site_no}: {as_of} tarihine kadar veri yok")

    # Kompozit skor + alarm seviyesini timeline'dan birleştir
    at = _load("alarm_timeline_daily")[["site_no", "date", "composite_score", "alarm_level", "primary_cause"]].copy()
    at = at[at["site_no"] == site_no]
    at["date"] = pd.to_datetime(at["date"])
    ud = ud.merge(at[["date", "composite_score", "alarm_level", "primary_cause"]], on="date", how="left")

    if days:
        ud = ud[ud["date"] > ud["date"].max() - pd.Timedelta(days=int(days))]

    cols = ["date"] + [c for c in SERIES_PARAMS + SERIES_WEATHER if c in ud.columns] + \
           ["composite_score", "alarm_level", "primary_cause"]
    out = ud[cols]
    return {
        "site_no": site_no,
        "params": [c for c in SERIES_PARAMS if c in ud.columns],
        "weather": [c for c in SERIES_WEATHER if c in ud.columns],
        "date_start": str(ud["date"].min().date()),
        "date_end": str(ud["date"].max().date()),
        "series": _records(out),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Kirlilik kaynakları (Faz 07 — harita overlay; gerçek NPDES/Superfund/TRI)
# ─────────────────────────────────────────────────────────────────────────────
def _bbox_ok(lat, lon) -> bool:
    b = config.ANIMAS_BBOX
    return b["lat_min"] <= lat <= b["lat_max"] and b["lon_min"] <= lon <= b["lon_max"]


@app.get("/api/pollution-sources")
def pollution_sources():
    """Gerçek NPDES + Superfund + TRI tesisleri (NaN-güvenli, bbox-filtreli)."""
    out = []

    # NPDES izinli tesisler
    fp = POLL / "npdes_facilities.parquet"
    if fp.exists():
        df = pd.read_parquet(fp)
        for _, r in df.iterrows():
            lat, lon = r.get("lat"), r.get("lon")
            if pd.isna(lat) or pd.isna(lon) or not _bbox_ok(float(lat), float(lon)):
                continue
            out.append({"type": "npdes", "name": str(r.get("name", "")),
                        "lat": float(lat), "lon": float(lon),
                        "permit": str(r.get("permit_id", "")),
                        "facility_type": str(r.get("facility_type", ""))})

    # Superfund / SEMS sahaları (Bonita Peak = Gold King dahil)
    # FRS SEMS bbox'ta binlerce kayıt döner → harita karmaşası; yalnız key-site VEYA
    # nehre ≤ POLLUTION_BUFFER_KM yakın sahaları göster (operasyonel ilgi alanı).
    fp = POLL / "superfund_sites.parquet"
    if fp.exists():
        df = pd.read_parquet(fp)
        buf = config.POLLUTION_BUFFER_KM
        for _, r in df.iterrows():
            lat, lon = r.get("lat"), r.get("lon")
            if pd.isna(lat) or pd.isna(lon) or not _bbox_ok(float(lat), float(lon)):
                continue
            is_key = bool(r.get("is_key_site", False))
            dist = r.get("dist_km")
            # FRS SEMS bbox'ta 1700+ çoğu arşiv/alakasız saha döner → yalnız küratörlü
            # key-site'lar (Gold King, Bonita Peak, Sunnyside vb.) haritada gösterilir.
            if not is_key:
                continue
            out.append({"type": "superfund", "name": str(r.get("name", "")),
                        "lat": float(lat), "lon": float(lon), "key_site": is_key,
                        "dist_km": (round(float(dist), 1) if pd.notna(dist) else None),
                        "label": (str(r["key_site_label"]) if pd.notna(r.get("key_site_label")) else None)})

    # TRI yıllık salımlar — tesis bazında özetle (en güncel yıl, toplam su salımı)
    fp = POLL / "tri_releases.parquet"
    if fp.exists():
        df = pd.read_parquet(fp).dropna(subset=["lat", "lon"])
        df = df[df.apply(lambda r: _bbox_ok(float(r["lat"]), float(r["lon"])), axis=1)]
        if len(df):
            g = (df.groupby(["facility_name", "lat", "lon"])
                   .agg(chemicals=("chemical", lambda s: sorted(set(s))[:6]),
                        water_lb=("water_release_lb", "sum"),
                        last_year=("year", "max"))
                   .reset_index())
            for _, r in g.iterrows():
                out.append({"type": "tri", "name": str(r["facility_name"]),
                            "lat": float(r["lat"]), "lon": float(r["lon"]),
                            "chemicals": list(r["chemicals"]),
                            "water_lb": float(r["water_lb"]) if pd.notna(r["water_lb"]) else 0.0,
                            "last_year": int(r["last_year"]) if pd.notna(r["last_year"]) else None})
    return out


# ─────────────────────────────────────────────────────────────────────────────
# Gold King 2015 vaka — GERÇEK veriden (event_validation + Bonita Peak lab)
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/api/gold-king")
def gold_king():
    ev = _load("event_validation")
    gk = ev[ev["event"].str.contains("Gold", case=False)]
    gk_row = _records(gk)[0] if len(gk) else {}

    # Gerçek lab metalleri — Bonita Peak arşivi, olay penceresi (2015-08 .. 2015-10), sansürsüz
    lab = []
    bp_fp = SAMP / "bonita_peak_clean.parquet"
    if bp_fp.exists():
        bp = pd.read_parquet(bp_fp)
        bp["date"] = pd.to_datetime(bp["date"])
        win = bp[(bp["date"] >= "2015-08-01") & (bp["date"] <= "2015-10-31") & (~bp["is_censored"])]
        crit = config.EPA_AQUATIC_LIFE_CRITERIA
        for metal, c in crit.items():
            sub = win[win["characteristic"].str.contains(metal, case=False, na=False)]
            # ug/L'ye normalize (mg/L geldiyse ×1000)
            vals = []
            for _, r in sub.iterrows():
                v = float(r["value"])
                if str(r["unit"]).lower() in ("mg/l", "mg/l as n"):
                    v *= 1000.0
                vals.append(v)
            if not vals:
                continue
            peak = max(vals)
            ccc = c["CCC"]
            lab.append({
                "metal": metal, "observed_ugl": round(peak, 2), "ccc_ugl": ccc,
                "factor": round(peak / ccc, 1), "n_samples": len(vals),
            })
        lab.sort(key=lambda x: x["factor"], reverse=True)

    return {
        "event": gk_row,
        "lab_metals": lab,
        "date": "2015-08-05",
        "source": "Gold King Mine adit, Cement Creek (Silverton, CO)",
        "release_volume": "~3 milyon galon (~11,000 m³) asit maden drenajı",
        "note": (
            "Sistem current-only KAÇIRIR (2015 IV sensör boşluğu); cascade + olay-zamanı "
            "Bonita Peak lab additive bonus ile Acil Durum (retrospektif, gerçek-zamanlı değil)."
        ),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Sensör sağlığı (Faz 12) — sensor_health_score.parquet (GERÇEK, sentetik YOK)
# ─────────────────────────────────────────────────────────────────────────────
def _num(x, d=1):
    return None if pd.isna(x) else round(float(x), d)


@app.get("/api/sensor-health")
def sensor_health(site_no: str | None = Query(None)):
    """Faz 12 kompozit sensör sağlığı. by_param: (site × parametre) en güncel ay skoru +
    4 bileşen + sınıf + bakım önerisi; station_month: son 12 ay (site × ay) en düşük kompozit
    (en kötü sensör) ısı haritası; class_counts: sınıf dağılımı; maintenance: Healthy olmayanlar."""
    fp = config.PROCESSED_SENSOR_HEALTH_DIR / "sensor_health_score.parquet"
    if not fp.exists():
        raise HTTPException(404, "sensor_health_score.parquet yok — önce 12_sensor_health çalıştır")
    df = pd.read_parquet(fp)
    # Snapshot = ömür-boyu (lifetime) satırı; yoksa en güncel ay (39 sensör sınıflandırması).
    life = df[df["period"] == "lifetime"]
    if len(life):
        snap = life.groupby(["site_no", "parameter"], as_index=False).tail(1)
    else:
        snap = df.sort_values("period").groupby(["site_no", "parameter"], as_index=False).tail(1)
    cols = ["site_no", "parameter", "period", "composite_score", "health_class",
            "flag_score", "drift_score", "noise_score", "consistency_score", "recommendation"]
    bp = snap[cols]
    bp_site = bp[bp["site_no"] == site_no] if site_no else bp

    # Aylık ısı haritası — yalnız YYYY-MM dönemleri (lifetime hariç), son 12 ay.
    mdf = df[df["period"].astype(str).str.match(r"^\d{4}-\d{2}$")]
    periods = sorted(mdf["period"].dropna().unique())
    last12 = periods[-12:]
    hm = mdf[mdf["period"].isin(last12)]
    grp = hm.groupby(["site_no", "period"])["composite_score"].min().reset_index()
    station_month: dict = {}
    for _, r in grp.iterrows():
        station_month.setdefault(r["site_no"], {})[r["period"]] = _num(r["composite_score"])

    maint = snap[snap["health_class"] != "Healthy"].sort_values("composite_score")
    maintenance = [{
        "site_no": r["site_no"], "parameter": r["parameter"], "health_class": r["health_class"],
        "composite_score": _num(r["composite_score"]),
        "recommendation": (str(r["recommendation"]) if pd.notna(r["recommendation"]) else None),
    } for _, r in maint.head(12).iterrows()]

    return {
        "by_param": _records(bp_site),
        "class_counts": {str(k): int(v) for k, v in snap["health_class"].value_counts().items()},
        "n_sensors": int(len(snap)),
        "months": list(last12),
        "station_month": station_month,
        "maintenance": maintenance,
        "weights": {"flag": 0.40, "drift": 0.30, "noise": 0.15, "consistency": 0.15},
    }


# ─────────────────────────────────────────────────────────────────────────────
# XGBoost özellik önemi (Faz 13) — xgboost_feature_importance.parquet (gain)
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/api/feature-importance")
def feature_importance(
    target: str | None = Query(None),
    horizon: int | None = Query(None),
    top: int = Query(10),
):
    """XGBoost gain-tabanlı özellik önemi (target × horizon). NOT: signed SHAP değil, gain."""
    fp = config.PROCESSED_FORECASTING_DIR / "xgboost_feature_importance.parquet"
    if not fp.exists():
        raise HTTPException(404, "xgboost_feature_importance.parquet yok — önce 13_forecasting/03 çalıştır")
    df = pd.read_parquet(fp)
    if target:
        df = df[df["target"] == target]
    if horizon:
        df = df[df["horizon"] == horizon]
    df = df.sort_values("importance_gain", ascending=False).head(int(top))
    return _records(df)


# ─────────────────────────────────────────────────────────────────────────────
# WQP lab numuneleri (Faz 08) — {site}_wqp_clean.parquet + EPA CCC eşiği (GERÇEK)
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/api/lab-samples")
def lab_samples(site_no: str = Query(...), limit: int = Query(12)):
    """Bir istasyonun son WQP lab numuneleri; metaller için EPA CCC (µg/L) aşım oranı + durum."""
    fp = config.PROCESSED_WATER_SAMPLES_DIR / f"{site_no}_wqp_clean.parquet"
    if not fp.exists():
        return {"site_no": site_no, "samples": [], "n_exceed": 0, "n_watch": 0, "n_total": 0}
    df = pd.read_parquet(fp)
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values("date", ascending=False)
    crit = config.EPA_AQUATIC_LIFE_CRITERIA
    out, n_exceed, n_watch = [], 0, 0
    for _, r in df.head(int(limit)).iterrows():
        char, unit = str(r["characteristic"]), str(r["unit"])
        val = (float(r["value"]) if pd.notna(r["value"]) else None)
        metal = next((k for k in crit if k.lower() in char.lower()), None)
        ccc = ratio = None
        status = "OK"
        if metal and val is not None:
            ccc = crit[metal]["CCC"]
            v_ugl = val * 1000.0 if unit.lower() in ("mg/l", "mg/l as n") else val
            ratio = (v_ugl / ccc) if ccc else None
            if ratio is not None and not bool(r.get("is_censored", False)):
                if ratio >= 1.0:
                    status = "exceedance"; n_exceed += 1
                elif ratio >= 0.5:
                    status = "watch"; n_watch += 1
        out.append({
            "date": str(r["date"].date()), "characteristic": char, "value": val, "unit": unit,
            "ccc_ugl": ccc, "ratio": (round(ratio, 3) if ratio is not None else None),
            "is_censored": (bool(r["is_censored"]) if pd.notna(r["is_censored"]) else False),
            "status": status,
        })
    return {"site_no": site_no, "samples": out, "n_exceed": n_exceed, "n_watch": n_watch, "n_total": len(out)}


# ─────────────────────────────────────────────────────────────────────────────
# Statik frontend (web/) — API'den SONRA mount edilir ki /api/* gölgelenmesin
# ─────────────────────────────────────────────────────────────────────────────
if WEB.exists():
    app.mount("/", StaticFiles(directory=str(WEB), html=True), name="web")


if __name__ == "__main__":
    import uvicorn
    # NOT: paket adı rakamla başladığı için import-string ('15_dashboard...') geçersiz;
    # app objesini doğrudan veriyoruz (reload kapalı — geliştirmede dosyayı yeniden çalıştır).
    uvicorn.run(app, host="127.0.0.1", port=8000, reload=False)
