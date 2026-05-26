"""
config.py — Central configuration for the USGS Smart Water Quality Monitoring Project.

All notebooks import from this file. No notebook contains hardcoded file paths,
parameter codes, API URLs, or threshold values.

Sections:
  1. Project root & directory paths
  2. Selected station chain (filled by 02_candidate_fetch/02_compare_select.ipynb)
  3. USGS parameter codes
  4. Physical limits (freshwater)
  5. QC thresholds
  6. API URLs
  7. Fetch settings
  8. US state codes (for state-by-state API queries)
  9. Water Quality Index (WQI) — WHO/EPA-based standards, weights, categories
 10. Air Quality — OpenAQ API settings, station coordinates, Gold King event date
 11. Directory creation utility
 12. Shared helpers (geometry, seasonal regimes, fetch_with_retry)
"""

import os
import time
from pathlib import Path

import numpy as np
import requests

# Load .env file if present (before any config values are set)
_env_path = Path(__file__).resolve().parent / ".env"
if _env_path.exists():
    with open(_env_path) as _f:
        for _line in _f:
            _line = _line.strip()
            if _line and not _line.startswith("#") and "=" in _line:
                _k, _v = _line.split("=", 1)
                os.environ.setdefault(_k.strip(), _v.strip())

# ---------------------------------------------------------------------------
# 1. Project root & directory paths
# ---------------------------------------------------------------------------
# Path(__file__).resolve().parent anchors to this file's location regardless
# of which directory Jupyter was launched from. All notebooks use these Path
# objects so they work correctly when run from any subdirectory.

PROJECT_ROOT = Path(__file__).resolve().parent

RAW_DIR           = PROJECT_ROOT / "data" / "raw"
PROCESSED_DIR     = PROJECT_ROOT / "data" / "processed"
OUTPUTS_DIR       = PROJECT_ROOT / "outputs"

# Phase-specific raw data subdirectories
# Rule: created ONLY when a notebook in that phase runs (via ensure_dirs).
RAW_DISCOVERY_DIR     = RAW_DIR / "01_sensor_discovery"
RAW_CANDIDATE_DIR     = RAW_DIR / "02_candidate_fetch"    # 10-yr IV for all 3 candidate chains
RAW_WATER_QUALITY_DIR = RAW_DIR / "03_water_quality"
RAW_WEATHER_DIR       = RAW_DIR / "04_weather"
RAW_DISCHARGE_DIR     = RAW_DIR / "05_discharge"
RAW_AIR_QUALITY_DIR     = RAW_DIR / "06_air_quality"
RAW_POLLUTION_DIR       = RAW_DIR / "07_pollution_sources"
RAW_WATER_SAMPLES_DIR   = RAW_DIR / "08_water_samples"
RAW_ANOMALY_DIR         = RAW_DIR / "10_anomaly_detection"
RAW_CAUSE_DIR           = RAW_DIR / "11_cause_analysis"
RAW_SENSOR_HEALTH_DIR   = RAW_DIR / "12_sensor_health"
RAW_FORECASTING_DIR     = RAW_DIR / "13_forecasting"
RAW_WARNING_DIR         = RAW_DIR / "14_early_warning"
RAW_SEASONAL_DIR        = RAW_DIR / "13b_seasonal_outlook"

# Phase-specific processed data subdirectories
PROCESSED_CANDIDATE_DIR     = PROCESSED_DIR / "02_candidate_fetch"
PROCESSED_WATER_QUALITY_DIR = PROCESSED_DIR / "03_water_quality"
PROCESSED_WEATHER_DIR       = PROCESSED_DIR / "04_weather"
PROCESSED_DISCHARGE_DIR     = PROCESSED_DIR / "05_discharge"
PROCESSED_AIR_QUALITY_DIR     = PROCESSED_DIR / "06_air_quality"
PROCESSED_POLLUTION_DIR       = PROCESSED_DIR / "07_pollution_sources"
PROCESSED_WATER_SAMPLES_DIR   = PROCESSED_DIR / "08_water_samples"
PROCESSED_EDA_DIR             = PROCESSED_DIR / "09_eda"
PROCESSED_ANOMALY_DIR         = PROCESSED_DIR / "10_anomaly_detection"
PROCESSED_CAUSE_DIR           = PROCESSED_DIR / "11_cause_analysis"
PROCESSED_SENSOR_HEALTH_DIR   = PROCESSED_DIR / "12_sensor_health"
PROCESSED_FORECASTING_DIR     = PROCESSED_DIR / "13_forecasting"
PROCESSED_WARNING_DIR         = PROCESSED_DIR / "14_early_warning"
PROCESSED_SEASONAL_DIR        = PROCESSED_DIR / "13b_seasonal_outlook"
# Faz 15 dashboard veri kontratı — tüm faz çıktılarından konsolide, stabil-şemalı export.
# Dashboard backend (FastAPI) bu dizini okur; şema sözleşmesi DATA_DICTIONARY.md + manifest.
PROCESSED_DASHBOARD_DIR       = PROCESSED_DIR / "15_dashboard"

# Phase-specific output subdirectories (mirrors notebook folder numbering)
# Rule: created ONLY when a notebook in that phase runs (via ensure_dirs).
OUT_DISCOVERY_DIR     = OUTPUTS_DIR / "01_sensor_discovery"
OUT_CANDIDATE_DIR     = OUTPUTS_DIR / "02_candidate_fetch"
OUT_WATER_QUALITY_DIR = OUTPUTS_DIR / "03_water_quality"
OUT_WEATHER_DIR       = OUTPUTS_DIR / "04_weather"
OUT_DISCHARGE_DIR     = OUTPUTS_DIR / "05_discharge"
OUT_AIR_QUALITY_DIR     = OUTPUTS_DIR / "06_air_quality"
OUT_POLLUTION_DIR       = OUTPUTS_DIR / "07_pollution_sources"
OUT_WATER_SAMPLES_DIR   = OUTPUTS_DIR / "08_water_samples"
OUT_EDA_DIR             = OUTPUTS_DIR / "09_eda"
OUT_ANOMALY_DIR         = OUTPUTS_DIR / "10_anomaly_detection"
OUT_CAUSE_DIR           = OUTPUTS_DIR / "11_cause_analysis"
OUT_SENSOR_HEALTH_DIR   = OUTPUTS_DIR / "12_sensor_health"
OUT_FORECASTING_DIR     = OUTPUTS_DIR / "13_forecasting"
OUT_WARNING_DIR         = OUTPUTS_DIR / "14_early_warning"
OUT_DASHBOARD_DIR       = OUTPUTS_DIR / "15_dashboard"
OUT_SEASONAL_DIR        = OUTPUTS_DIR / "13b_seasonal_outlook"

# ---------------------------------------------------------------------------
# 2. Selected station chain
# ---------------------------------------------------------------------------
# Intentionally empty at project start.
# Chain selection is a three-step process:
#   01_sensor_discovery/02_chain_candidate_review.ipynb → reviews top-10 candidates, verifies flow direction (does NOT write here)
#   02_candidate_fetch/01_fetch_candidates.ipynb        → fetches 10-yr IV for all 3 candidate chains (26 stations)
#   02_candidate_fetch/02_compare_select.ipynb          → real 10-yr IV comparison → final selection → WRITES this list
# All other notebooks only read it.

# ANIMAS RIVER, HUC8: 14080104
# Seçim tarihi: 2026-05-05
# Seçim gerekçe: 02_candidate_fetch/02_compare_select.ipynb
SELECTED_STATIONS = ['09358000', '09359020', '09359500', '09361500', '09362520', '09363500', '09364010', '09364200', '09364500']

# Stations with multi-parameter IV WQ sensors (Cond, Turbidity, pH measured)
# Source: 03_water_quality/02_process.ipynb Section 7 usability analysis
WQ_SENSOR_STATIONS = ['09358000', '09359020', '09361500', '09363500', '09364010']

# Stations measuring only Flow_cfs / Gage_ft — no WQ sensor parameters
# WQI = NaN for these; excluded from WQ-based cross-source analysis
FLOW_ONLY_STATIONS = ['09359500', '09362520', '09364200', '09364500']

# Yedek zincirler (ihtiyaç halinde 02_chain_selection.ipynb'den tekrar seçilebilir):
#   Colorado River (14010001) — score=432, 7 WQ istasyonu, mean_score=82.9
#   Des Plaines River (07120004) — score=453, 3 WQ istasyonu, mean_score=64.3
#   Cahaba River (03150202) — score=~420, 6 WQ istasyonu

# ---------------------------------------------------------------------------
# 3. USGS parameter codes → human-readable column names
# ---------------------------------------------------------------------------
# Keys are zero-padded strings matching what the NWIS API returns.
# Values are used as DataFrame column names throughout the project.

PARAM_MAP = {
    # ── Core physical/chemical sensors (widespread IV coverage) ──────────
    "00010": "Temp_C",           # Water temperature, °C
    "00300": "DO_mgl",           # Dissolved oxygen, mg/L
    "00301": "DO_pct",           # Dissolved oxygen, % saturation (>100% = algal bloom)
    "00400": "pH",               # pH
    "00095": "Cond_uScm",        # Specific conductance, µS/cm
    "63680": "Turbidity_FNU",    # Turbidity, FNU (near-IR LED, 90° detection)
    # ── Hydrologic ───────────────────────────────────────────────────────
    "00060": "Flow_cfs",         # Streamflow / discharge, ft³/s
    "00065": "Gage_ft",          # Gage height, ft (basis for discharge rating curve)
    # ── Nutrient & organic pollution (modern in-situ sensors) ────────────
    "99133": "NO3NO2_mgl",       # Nitrate + nitrite, mg/L as N (Nitratax/SUNA sensors)
    "32316": "fDOM_QSU",         # Fluorescent dissolved organic matter, QSU (organic/sewage proxy)
    # ── Biological ───────────────────────────────────────────────────────
    "32209": "Chla_ugl",         # Chlorophyll a fluorescence, µg/L (algal biomass / bloom)
    # ── Salinity (coastal / estuarine stations) ──────────────────────────
    "00480": "Salinity_ppt",     # Salinity, ppt
}

# Sık başvurulan kodlar için kısayol — PARAM_MAP üzerinden ters arama yerine
# notebook'lar bu sabiti çağırır (örn. discharge fetch URL'i, scoring formülü).
FLOW_PARAM_CODE = "00060"   # Streamflow / discharge → Flow_cfs

# ---------------------------------------------------------------------------
# 4. Physical limits (freshwater)
# ---------------------------------------------------------------------------
# Keys match PARAM_MAP *values* (column names), not the parameter codes.
# Validation notebooks check: LIMITS[col][0] <= value <= LIMITS[col][1]
# Values outside these ranges are flagged OUT_OF_RANGE.

LIMITS = {
    # Core physical/chemical
    "Temp_C":        (  -2.0,    35.0),   # °C freshwater range
    "DO_mgl":        (   0.0,    20.0),   # mg/L (0 = anoxic, >20 unrealistic)
    "DO_pct":        (   0.0,   200.0),   # % saturation (>100% = supersaturation in algal bloom)
    "pH":            (   3.0,    10.0),   # 3.0 min: acid mine drainage (Animas River)
    "Cond_uScm":     (   0.0,  5000.0),   # µS/cm (raised to 5000 for saline tributaries)
    "Turbidity_FNU": (   0.0,  3000.0),   # FNU (high during storm events)
    # Hydrologic
    "Flow_cfs":      (   0.0, 500000.0),  # ft³/s (large rivers can exceed 100k)
    "Gage_ft":       (   0.0,   200.0),   # ft (extreme floods may exceed 50 ft)
    # Nutrient & organic
    "NO3NO2_mgl":    (   0.0,    50.0),   # mg/L as N (agricultural streams can reach 20+)
    "fDOM_QSU":      (   0.0,  3000.0),   # QSU (peatland rivers can be very high)
    # Biological
    "Chla_ugl":      (   0.0,   300.0),   # µg/L (hypereutrophic blooms ~200+)
    # Salinity
    "Salinity_ppt":  (   0.0,    40.0),   # ppt (seawater ≈ 35)
}

# ---------------------------------------------------------------------------
# 5. QC thresholds
# ---------------------------------------------------------------------------
# Used by 02_validation.ipynb notebooks across all data sources.
# sentinel matches the USGS NWIS missing-value fill (-999999).

QC = {
    "missing_pct_max":     20.0,      # % → station rejected if > this
    "flatline_window":      8,         # consecutive identical readings → flatline
    "flatline_tol":         0.001,     # tolerance for "identical" comparison
    "spike_window":         8,         # rolling window size for Z-score spike detection
    "spike_z":              4.0,       # rolling Z > this → spike flag
    "gap_threshold_min":    60,        # minutes → gaps longer than this are flagged
    "sentinel":            -999999.0,  # USGS fill value; treated as missing
    # Chain selection eşikleri — 03_water_quality/01_validate.ipynb gerçek-veri
    # yoğunluk kontrolünde kullanır; bir istasyonun zincirde kalabilmesi için
    # gereken minimum solid (≥2 yıl ve ≤%20 NaN) parametre sayısı, ve geçerli
    # bir zincir için gereken minimum istasyon sayısı.
    "min_solid_params":     2,
    "min_chain_stations":   3,
}

# ---------------------------------------------------------------------------
# 6. API URLs
# ---------------------------------------------------------------------------
# Both the legacy WaterServices endpoints (active until Q1 2027) and the
# modern OGC API (recommended for post-2026 work) are defined here.
# Discovery notebooks currently use the legacy endpoints for richer metadata.

USGS_SITE_URL = "https://waterservices.usgs.gov/nwis/site/"
USGS_IV_URL   = "https://waterservices.usgs.gov/nwis/iv/"
USGS_DV_URL   = "https://waterservices.usgs.gov/nwis/dv/"

# Modern OGC API — use this for new development after August 2026
USGS_OGC_URL  = "https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations"

NOAA_WEATHER_URL    = "https://api.weather.gov/"
EPA_ECHO_URL        = "https://echodata.epa.gov/echo/"     # NPDES permits — cwa_rest_services (two-step: get_facilities -> get_qid)
EPA_TRI_URL         = "https://data.epa.gov/efservice/"  # TRI: MV_TRI_BASIC_DOWNLOAD view (facility + release data, one call per state/year)
EPA_SUPERFUND_URL   = "https://frs-public.epa.gov/ords/frs_public2/"  # FRS Superfund: frs_rest_services.get_facilities?program_acronym=SEMS
OPENAQ_URL          = "https://api.openaq.org/v3/"
NASA_POWER_URL      = "https://power.larc.nasa.gov/api/temporal/daily/point"  # MERRA-2 reanalysis, free, no key
WQP_URL             = "https://www.waterqualitydata.us/data/"  # USGS/EPA Water Quality Portal — discrete lab samples

# ---------------------------------------------------------------------------
# 7. Fetch settings
# ---------------------------------------------------------------------------

FETCH = {
    # Station discovery: checks whether a station has had data in the last 30 days.
    # Only used by 01_sensor_discovery notebooks to classify stations as "active".
    "period":          "P30D",

    # Historical analysis window for all analysis phases (02_water_quality onward).
    # Fixed start date → cached parquet files stay valid across multiple runs.
    # 10 years captures: full seasonal cycles, multi-year drought/flood cycles,
    # ENSO/PDO climate oscillations, and provides sufficient data for LSTM/XGBoost.
    # USGS NWIS has IV data back to the 1990s for most major gauges.
    "history_start":   "2014-01-01",  # ~10-year window (2014 → present)

    # IV API cannot reliably serve multi-year requests in one call.
    # Notebooks chunk requests into slices of this many days to avoid timeouts.
    "iv_chunk_days":   60,

    "timeout":         90,    # HTTP request timeout per request, seconds
    "batch_size":      50,    # sites per seriesCatalogOutput request
}

# ---------------------------------------------------------------------------
# 8. US state + territory codes
# ---------------------------------------------------------------------------
# Used by station discovery to query the USGS API state-by-state.
# No notebook hardcodes these codes.

US_STATE_CODES = [
    "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
    "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
    "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
    "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
    "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
    "DC", "PR",
]

# ---------------------------------------------------------------------------
# 9. Water Quality Index (WQI)
# ---------------------------------------------------------------------------
# Weighted Arithmetic WQI (WA-WQI) — Brown et al. (1972) formulation, widely
# used in hydro-chemical literature when NSF's full parameter set (DO, BOD,
# fecal coliform, etc.) is unavailable.
#
#   Qi  = 100 * (Vi - Vi_ideal) / (Si - Vi_ideal)   (sub-index per parameter)
#   WQI = sum(Qi * Wi) / sum(Wi)
#
# Wi is derived as 1/Si normalized across available parameters so the weights
# sum to 1 among whichever parameters are present at a given timestamp.
# This handles partially-missing data gracefully.
#
# pH is asymmetric: deviation from 7.0 toward 8.5 (upper) or 6.5 (lower) is
# what matters. WQI code computes |pH - 7.0| against the relevant bound.
#
# Standards are drawn from **ambient surface-water** criteria (not drinking-water):
#   - EPA National Recommended Water Quality Criteria for aquatic life/recreation
#   - Appropriate for natural streams with seasonal turbidity & mineralized baseflow
#
# NOTE: Drinking-water limits (e.g., Turbidity 5 FNU, Cond 1000 µS/cm) make
# natural surface water appear "very bad" during normal storm or snowmelt events.
# Ambient criteria avoid this false-positive bias while still flagging genuine
# pollution events.

WQI_STANDARDS = {
    "pH": {
        "ideal":     7.0,
        "std_upper": 9.0,    # EPA aquatic life upper
        "std_lower": 6.5,    # EPA aquatic life lower
    },
    "Cond_uScm": {
        "ideal": 0.0,
        # Havza-spesifik: 700 µS/cm — Animas River mining-impacted streams referansı.
        # EPA freshwater 1500 µS/cm bu havzada hiç tetiklenmiyor (headwater 282 median,
        # downstream 09364010 max 1310). Animas headwater 09358000 95p = 386 × 1.8 = ~700
        # ve USGS literatür "mining-impacted streams impairment" eşiği 500-1000 µS/cm.
        # 1500 değeri downstream maden drenajını WQI'da yansıtmıyordu (Qi katkısı düşük).
        "std":   700.0,
    },
    "Turbidity_FNU": {
        "ideal": 0.0,
        "std":   50.0,       # EPA surface-water "no substantial visible contrast"
    },
    "DO_mgl": {
        "ideal": 14.6,       # saturation at 0°C, 1 atm (theoretical max)
        "std":   5.0,        # EPA minimum for warm-water aquatic life
    },
}

# Cap on final WQI. Beyond ~200 the water is unquestionably unfit for any use;
# higher values (e.g., storm-event turbidity = 3000 FNU) would produce WQI=40000
# which is meaningless and breaks visualization scales. Cap at 200 is a
# documented practice in applied WQI literature for impacted surface waters.
WQI_MAX = 200.0

# Relative weights (unnormalized, proportional to 1/Si). At runtime the WQI
# function re-normalizes across whichever parameters are present on a row.
WQI_WEIGHTS = {
    "pH":            0.22,
    "Cond_uScm":     0.13,
    "Turbidity_FNU": 0.29,
    "DO_mgl":        0.21,
    # Temp_C is intentionally absent — it is a contextual variable, not a
    # pollution indicator; including it would double-count (Temp modulates DO,
    # which is already in WQI when available).
}

# Classification bands. A row's WQI falls into the first category whose upper
# bound it does not exceed. Lower WQI = cleaner water.
#
# Note on the >100 band ("Olay/Storm Bandı"): in natural surface waters this
# band is dominated by transient storm/snowmelt events (turbidity spikes from
# bedload mobilization) rather than chronic pollution. Calling it "Çok Kötü"
# was misleading — high turbidity during a snowmelt pulse is hydrologically
# expected, not a sensor failure. Genuine pollution is typically inferred
# from co-occurring Cond/pH excursions plus weather context (precip=0).
WQI_CATEGORIES = [
    (25.0,         "Çok İyi",           "#1a9850"),  # dark green
    (50.0,         "İyi",               "#91cf60"),  # light green
    (75.0,         "Orta",              "#fee08b"),  # yellow
    (100.0,        "Kötü",              "#fc8d59"),  # orange
    (float("inf"), "Olay/Storm Bandı",  "#d73027"),  # red — storm/event band, see note above
]

# Minimum number of parameters that must be non-NaN for WQI to be computed.
# Below this the WQI is set to NaN — a 1-parameter WQI is scientifically weak.
WQI_MIN_PARAMS = 2


# ---------------------------------------------------------------------------
# 10. Air Quality (06_air_quality/)
# ---------------------------------------------------------------------------
# OpenAQ v3 API is queried for monitors within AIR_QUALITY_SEARCH_RADIUS_KM
# of each USGS station. Get a free API key at openaq.org and paste below;
# leave as "" to try unauthenticated (rate-limited, may fail for bulk fetch).

OPENAQ_API_KEY = os.environ.get("OPENAQ_API_KEY", "")

AIR_QUALITY_SEARCH_RADIUS_KM = 150   # search radius around chain centroid
AIR_QUALITY_PARAMS = ["pm25", "pm10", "so2", "no2", "o3"]

# Gold King Mine spill: 2015-08-05 (key event for correlation analysis)
GOLD_KING_DATE = "2015-08-05"

# ---------------------------------------------------------------------------
# 10b. Pollution Sources (07_pollution_sources/)
# ---------------------------------------------------------------------------
# EPA ECHO NPDES + EPA TRI + EPA Superfund for the Animas River basin.
# All three APIs are queried by state (CO + NM) then filtered by bounding box.

ANIMAS_STATES = ["CO", "NM"]       # states the Animas River passes through

# County-level scope for TRI + Superfund EPA queries (both APIs need county names).
# Covers full Animas drainage from Silverton headwaters (CO) to Farmington (NM).
ANIMAS_BASIN_COUNTIES = {
    "CO": ["LA PLATA", "SAN JUAN", "ARCHULETA", "MONTEZUMA", "HINSDALE", "DOLORES", "OURAY", "MINERAL"],
    "NM": ["SAN JUAN", "RIO ARRIBA"],
}

# Bounding box enclosing the full Animas chain with ~50 km margin
ANIMAS_BBOX = {
    "lat_min": 36.4,
    "lat_max": 38.2,
    "lon_min": -108.7,
    "lon_max": -107.2,
}

POLLUTION_BUFFER_KM = 50           # max distance from any Animas station for facility inclusion

# TRI metals of interest — mine drainage signature in the San Juan Mountains
TRI_METALS = [
    "ARSENIC", "LEAD", "ZINC", "COPPER", "CADMIUM", "MANGANESE", "IRON",
    "ARSENIC COMPOUNDS", "LEAD COMPOUNDS", "ZINC COMPOUNDS", "COPPER COMPOUNDS",
]

TRI_YEARS = list(range(2014, 2026))  # match the 10-year analysis window

# Approximate USGS station coordinates — Animas River chain (CO/NM)
# Source: USGS NWIS station metadata; used by 06_air_quality + subsequent phases.
STATION_COORDS = {
    "09358000": (37.81110556, -107.65924542),  # Animas R at Silverton CO
    "09359020": (37.788333,   -107.668222),    # Animas R below Silverton CO
    "09359500": (37.597417,   -107.776967),    # Animas R at Tall Timber Resort abv Tacoma CO
    "09361500": (37.279167,   -107.879722),    # Animas R at Durango CO
    "09362520": (37.24926389, -107.87258333),  # Animas R blw Durango Pump Plant nr Durango CO
    "09363500": (37.03656944, -107.8753333),   # Animas R near Cedar Hill NM
    "09364010": (36.81836667, -108.0229944),   # Animas R below Aztec NM
    "09364200": (36.78364167, -108.1024111),   # Animas R at Penny Lane nr Flora Vista NM
    "09364500": (36.7225,     -108.20175),     # Animas R at Farmington NM
}

# ---------------------------------------------------------------------------
# 10c. Water Samples (08_water_samples/)
# ---------------------------------------------------------------------------
# USGS Water Quality Portal (WQP) — discrete lab samples for the 9 Animas chain
# stations. Targets metals (As, Pb, Zn, Cu, Cd, Mn, Fe), nutrients (NO3, NO2,
# PO4), lab pH, and suspended sediment. IV sensors cannot directly measure
# metals — WQP lab data is the causal validation layer for high-WQI events.

# Characteristic names exactly as the WQP CharacteristicName vocabulary uses
# them. The fetch loop sends them via &characteristicName=... (one per query
# avoids URL length issues and lets us page failures independently).
WQP_CHARACTERISTICS = [
    # Metals (mine drainage signature)
    "Arsenic",
    "Lead",
    "Zinc",
    "Copper",
    "Cadmium",
    "Manganese",
    "Iron",
    # Acid mine drainage indicators (Phase 1.1 ekleme — 2026-05-21):
    # Aluminum: acid-mine drainage primer; Animas için legacy mining önemli
    # Selenium: sedimentary pyrite oxidation; mining smelter emisyonu
    "Aluminum",
    "Selenium",
    # Nutrients (agricultural / septic signal)
    "Nitrate",
    "Nitrite",
    "Phosphorus",
    # Lab cross-validation against IV sensors
    "pH",
    # Sediment load (storm / mine spill proxy) — WQP vocabulary requires the
    # "(SSC)" suffix; "Suspended sediment concentration" alone returns HTTP 400.
    # NOTE: USGS NWIS Animas chain stations lack sediment-sampling equipment →
    # this characteristic always returns 0 rows. Kept here to document the
    # attempted fetch and confirm absence (not a fetch error).
    "Suspended sediment concentration (SSC)",
]

# WQP responds in 1–3s for single-station queries but multi-station queries
# (comma-separated `siteid`) reliably time out. Notebooks fetch one
# (site × characteristic) at a time and use this timeout per request.
WQP_TIMEOUT = 90

# EPA freshwater aquatic-life criteria (µg/L) — hardness-normalized at
# 100 mg/L CaCO3. CMC = Criterion Maximum Concentration (acute, 1-hour avg);
# CCC = Criterion Continuous Concentration (chronic, 4-day avg).
# Source: EPA National Recommended Water Quality Criteria (2024 update).
EPA_AQUATIC_LIFE_CRITERIA = {
    "Zinc":     {"CMC": 120.0, "CCC": 120.0},
    "Copper":   {"CMC": 13.0,  "CCC": 9.0},
    "Lead":     {"CMC": 65.0,  "CCC": 2.5},
    "Cadmium":  {"CMC": 2.0,   "CCC": 0.25},
    "Arsenic":  {"CMC": 340.0, "CCC": 150.0},
    # Phase 1.1 ekleme (2026-05-21): EPA NRWQC 2024 — acid mine drainage indicators.
    # Aluminum: EPA 2018 MLR (Multiple Linear Regression) modeli pH/hardness/DOC
    # bağımlı; bu sabit değerler "moderate" akarsu için (pH≈7, hardness≈100, DOC≈1).
    # Site-specific sapma var — bizim koşullarımız (Animas) için makul orta değer.
    "Aluminum": {"CMC": 750.0, "CCC": 87.0},
    # Selenium: 2016 criteria update — water column 4-day chronic = 1.5 µg/L lentic /
    # 3.1 µg/L lotic; CMC tek-değer yok (fish tissue-based). Burada freshwater
    # lotic chronic kullanıldı (Animas akarsu); CMC = 20 µg/L (eski 1995 acute).
    "Selenium": {"CMC": 20.0,  "CCC": 5.0},
}

# ---------------------------------------------------------------------------
# 10d. Processing parameters (03_water_quality/02_process.ipynb)
# ---------------------------------------------------------------------------
# These constants control the gap-fill and spike-replacement steps.
# They are defined here (not hardcoded in the notebook) so that a single
# edit propagates to all re-runs without touching notebook code.

PROCESS = {
    # Short-gap linear interpolation limit.
    # 16 readings × 15 min/reading = 4 hours.
    # Rationale: covers sensor communication dropouts and brief calibration
    # pauses. Longer gaps represent true operational shutdowns (winter ice,
    # sensor removal) and must stay as NaN to preserve honest coverage stats.
    "max_interp_readings": 16,

    # Half-width for rolling-median spike REPLACEMENT in 02_process.ipynb.
    # Window = spike_replace_window × 2 + 1 = 11 readings centered on spike.
    # NOTE: distinct from QC['spike_window'] = 8, which is the full-window
    # size used for Z-score spike DETECTION in 01_validate.ipynb.
    # A narrower replacement window (half-width 5) references only the
    # immediate neighbourhood of the spike, avoiding contamination from
    # distant baseline values.
    "spike_replace_window": 5,
}

# ---------------------------------------------------------------------------
# 10e. Weather (04_weather/)
# ---------------------------------------------------------------------------
# NASA POWER MERRA-2 reanalysis API constants.
# fetch_weather_year() in 01_fetch.ipynb uses NASA_PARAMS, WEATHER_RENAME_MAP,
# and WEATHER_SENTINEL directly; 02_process.ipynb uses WEATHER_PROCESS.

# NASA POWER parameter codes requested in a single API call.
# Matches the columns produced by WEATHER_RENAME_MAP below.
NASA_PARAMS = 'PRECTOTCORR,T2M,T2M_MAX,T2M_MIN,WS10M,SNODP'

# Rename map: NASA POWER code → DataFrame column name.
# Parallel to PARAM_MAP for USGS IV parameters.
WEATHER_RENAME_MAP = {
    'PRECTOTCORR': 'precip_mm',
    'T2M':         'temp_c',
    'T2M_MAX':     'temp_max_c',
    'T2M_MIN':     'temp_min_c',
    'WS10M':       'wind_speed_ms',
    'SNODP':       'snow_depth_cm',
}

# NASA POWER fills missing days with -999; replaced with NaN on load.
# Distinct from QC['sentinel'] = -999999 (USGS IV fill value).
WEATHER_SENTINEL = -999.0

# Processing parameters for 04_weather/02_process.ipynb
WEATHER_PROCESS = {
    # Linear interpolation ceiling for daily gaps.
    # 3-day limit: NASA POWER has a ~6-day publication lag; the tail end
    # of the series is legitimately missing and must not be extrapolated.
    # Any internal gaps longer than 3 days are left as NaN.
    'max_interp_days': 3,

    # Short rolling window (days): precip_7d_sum, temp_7d_anomaly.
    # Captures flash-flood precursors and rapid thermal shifts.
    'rolling_short': 7,

    # Long rolling window (days): precip_30d_sum (antecedent moisture).
    # Dry vs saturated soil baseline; drives surface runoff partitioning.
    'rolling_long': 30,

    # Temperature threshold (°C) for binary snow_melt flag.
    # Condition: prior-day snow_depth_cm > 0 AND today temp_c > this.
    'snow_melt_thresh': 2.0,

    # NASA POWER API request timeout (seconds).
    # Per CLAUDE.md §3b: lightweight CDN GET requests; 20s is sufficient.
    # (USGS IV uses config.FETCH['timeout'] = 90s for large multi-param chunks.)
    'timeout': 20,

    # Minimum non-NaN observations required for rolling aggregations.
    # Short window (7-day): 4 days minimum — allows computation even when
    # the first 3 days of a window are NaN (NASA 6-day tail lag).
    'min_periods_short': 4,

    # Long window (30-day): 15 days minimum — half-window guard; avoids
    # near-zero sums at the start of the series (first ~2 weeks).
    'min_periods_long': 15,
}


# ---------------------------------------------------------------------------
# 10f. Discharge features (05_discharge/02_process.ipynb)
# ---------------------------------------------------------------------------
# Gap-fill limits, flow ratio thresholds, and zscore window for daily DV data.
# All notebooks must read from here; never hardcode in notebook cells.

FLOW_FEATURES = {
    # Gap-fill tiers (daily data):
    #   ≤ short_gap_days  → linear interpolation (sensor dropout / comms failure)
    #   short+1 .. medium → same-month 10-yr median (seasonal norm, no extrapolation)
    #   > medium_gap_days → stays NaN (genuine operational absence)
    'short_gap_days':   7,
    'medium_gap_days':  30,

    # Flow ratio thresholds (flow / flow_30d_mean):
    #   > high_flow_ratio → taşkın / yoğun kar erimesi (high_flow = 1)
    #   < low_flow_ratio  → kuraklık / düşük taban akışı (low_flow = 1)
    'high_flow_ratio':  2.0,
    'low_flow_ratio':   0.3,

    # Z-score rolling window (days) and minimum required periods.
    # 365-day window gives a stable annual baseline for anomaly detection.
    # min_periods=30: allows computation after just 30 days of data — avoids
    # the 1700+ NaN explosion that min_periods=180 caused at record start.
    'zscore_window_days':  365,
    'zscore_min_periods':  30,
}


# ---------------------------------------------------------------------------
# 10g. Air Quality processing & correlation parameters (06_air_quality/)
# ---------------------------------------------------------------------------

# Per-request timeout for OpenAQ v3 API (seconds).
# OpenAQ sensor endpoints can be slow for high-volume sensors.
AIR_QUALITY_TIMEOUT = 45

# Gap-fill and event-flag thresholds for 02_process.ipynb
AIR_QUALITY_PROCESS = {
    # Linear interpolation limit (days) — covers instrument dropouts / API gaps
    'linear_interp_days': 3,
    # Forward-fill limit (days) — covers longer API maintenance windows
    'ffill_days': 7,
    # Z-score threshold for event flag (1 = pollution event candidate)
    'event_z_threshold': 3.0,
    # Rolling window for Z-score baseline (days)
    'event_rolling_window': 30,
}

# Lag-correlation search parameters for 03_correlation.ipynb
AIR_QUALITY_CORRELATION = {
    # Maximum lag (days) to search: aq[t-lag] vs wq[t]
    # 30 days covers atmospheric deposition → soil storage → wash-down pathway
    'max_lag_days': 30,
    # Minimum overlapping observation pairs to compute a valid Pearson r
    'min_pairs': 180,
}

# ---------------------------------------------------------------------------
# 11. Directory creation utilities
# ---------------------------------------------------------------------------
# Two-level approach:
#   ensure_dirs()          → call once per notebook; creates base dirs + the
#                            notebook's own phase output dir (passed as argument)
#   ensure_base_dirs()     → internal helper; creates shared dirs that every
#                            phase needs (data/raw, data/processed, outputs/, …)
#
# Rule: phase-specific output dirs (outputs/01_sensor_discovery/, etc.) are
# created ONLY when a notebook in that phase actually runs — not upfront for
# all 14 phases. This keeps the outputs/ tree clean and purposeful.
#
# Usage in every notebook setup cell:
#   import config
#   config.ensure_dirs(config.OUT_WATER_QUALITY_DIR)

def ensure_base_dirs() -> None:
    """Tüm fazlar tarafından kullanılan paylaşılan temel dizinleri oluşturur."""
    base_dirs = [
        RAW_DIR,
        PROCESSED_DIR,
        OUTPUTS_DIR,
    ]
    for d in base_dirs:
        d.mkdir(parents=True, exist_ok=True)


def ensure_dirs(*phase_dirs) -> None:
    """Temel dizinleri + argüman olarak verilen faz-özel çıktı dizinlerini oluşturur.

    Her notebook kendi faz çıktı dizinini parametre olarak verir; böylece yalnızca
    o anda çalışan notebook için gerekli dizinler diskte oluşturulur.

    Örnek
    -----
    config.ensure_dirs(config.OUT_WATER_QUALITY_DIR)
    """
    ensure_base_dirs()
    for d in phase_dirs:
        d.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------------------
# 12. Shared helpers (geometry, seasonal regimes)
# ---------------------------------------------------------------------------
# Centralized to avoid the same function being redefined in every notebook
# (haversine alone was duplicated in 5 notebooks before consolidation).
# Notebooks should import these as: from config import haversine_km

EARTH_RADIUS_KM = 6371.0  # ortalama Dünya yarıçapı


def haversine_km(lat1, lon1, lat2, lon2):
    """Vektörel büyük-çember mesafesi (km). Girdiler skaler ya da dizi olabilir."""
    lat1, lon1, lat2, lon2 = map(np.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = np.sin(dlat / 2) ** 2 + np.cos(lat1) * np.cos(lat2) * np.sin(dlon / 2) ** 2
    return 2 * EARTH_RADIUS_KM * np.arcsin(np.sqrt(a))


# Animas River hydrological regimes — used by 09_eda/04_event_studies and
# downstream phases (10_anomaly_detection needs regime-aware thresholds).
# Tuple (start_month, end_month); for the wrap-around regime the months are
# stored as a frozenset of valid months for unambiguous lookup.
SEASONAL_REGIMES = {
    'Kar erimesi': frozenset({3, 4, 5, 6}),       # Mart–Haziran
    'Muson':       frozenset({7, 8, 9}),          # Temmuz–Eylül
    'Taban akışı': frozenset({10, 11, 12, 1, 2}), # Ekim–Şubat
}


def assign_regime(month: int) -> str:
    """Bir ay (1..12) için hidrolojik rejim etiketini döndürür."""
    for name, months in SEASONAL_REGIMES.items():
        if month in months:
            return name
    raise ValueError(f"Invalid month: {month}")


# ---------------------------------------------------------------------------
# fetch_with_retry — unified HTTP retry helper for all fetch notebooks
# ---------------------------------------------------------------------------
# Long-running fetches (USGS, NASA POWER, EPA, OpenAQ, WQP) reliably hit
# transient network failures: TCP RST, RemoteDisconnected, read timeouts,
# upstream 502/504 from CDN edges. These are network-layer events — retrying
# the same request after a short delay almost always succeeds. Without retry,
# the outer loop either crashes or silently skips a chunk (we observed
# 60-day chunks vanishing in 02_candidate_fetch, causing 16,000-row gaps
# between re-runs of the same notebook).
#
# Behavior:
#   - Transient errors (ConnectionError, Timeout, ChunkedEncodingError,
#     HTTP 502/504) → retry with exponential backoff
#   - HTTP 503 → RAISE so caller can decide (USGS uses 503 to signal
#     "this date range is corrupted, bisect it"; this is NOT a transient error)
#   - HTTP 429 → respect Retry-After header if present, else exponential
#   - Other HTTP errors (400/401/403/404/...) → RAISE; these are permanent
#     and retrying wastes time
#   - After max_retries exhausted → raise the final exception
#
# Messaging contract:
#   - Successful first-try: silent
#   - Retry needed: prints `[RETRY n/N] ... — beklenen geçici hata, x.xs sonra tekrar`
#   - Recovered: prints `[OK] retry sonrası başarılı` (only if at least one retry happened)
#   - Exhausted: prints `[FAIL] N denemede de başarısız: <reason>` and raises
#
# This means: if you re-run a fetch notebook and see ZERO retry messages,
# the network was clean. If you see [RETRY] messages followed by [OK],
# the data was still fetched correctly — these are EXPECTED transient
# events and the chunk did not lose any data.

# Exception types treated as transient (retry-eligible).
# Defined at module level so callers can extend if needed.
_TRANSIENT_EXCEPTIONS = (
    requests.exceptions.ConnectionError,     # TCP reset, DNS, RemoteDisconnected
    requests.exceptions.Timeout,             # ConnectTimeout + ReadTimeout
    requests.exceptions.ChunkedEncodingError,  # mid-stream connection drop
)

# HTTP status codes we treat as transient (worth retrying).
# 503 is intentionally EXCLUDED — USGS uses 503 to signal corrupted date
# ranges that need bisection, not a generic transient error.
_RETRYABLE_HTTP_STATUS = {500, 502, 504}


def fetch_with_retry(
    session,
    url: str,
    *,
    params: dict | None = None,
    headers: dict | None = None,
    timeout: int = 30,
    max_retries: int = 4,
    base_delay: float = 1.5,
    max_delay: float = 30.0,
    raise_for_status: bool = True,
    label: str = "",
    retry_status: set[int] | None = None,
):
    """Geçici ağ hatalarında üstel-geri-çekilme (exponential backoff) ile HTTP GET.

    Parametreler
    ------------
    session : requests.Session
        Bağlantı havuzu için session. Session yoksa `requests` modülü verilebilir.
    url : str
        GET edilecek tam URL.
    params : dict, opsiyonel
        Sorgu parametreleri.
    headers : dict, opsiyonel
        Ekstra başlıklar.
    timeout : int
        İstek başına timeout (saniye, varsayılan 30).
    max_retries : int
        İlk denemeden sonraki ek deneme sayısı (varsayılan 4 → toplam en fazla 5 deneme).
    base_delay : float
        Başlangıç geri-çekilme süresi (saniye); her retry'da iki katına çıkar.
        Varsayılan 1.5 → 1.5, 3, 6, 12, 24 saniye.
    max_delay : float
        Retry başına maksimum bekleme süresi (varsayılan 30s).
    raise_for_status : bool
        Döndürmeden önce response.raise_for_status() çağrılsın mı (varsayılan True).
    label : str
        Retry/fail mesajlarında basılacak opsiyonel bağlam etiketi (örn. "site=09358000").
    retry_status : set[int], opsiyonel
        Geçici/yeniden denenebilir kabul edilen HTTP durum kodları kümesi (varsayılanı geçer).
        Varsayılan: {500, 502, 504} — 503 dışarıda bırakılır çünkü USGS bisection
        sinyali olarak kullanır. EPA API'leri (ECHO/TRI/FRS) {500, 502, 503, 504}
        vermelidir, çünkü onların 503'ü sunucu yoğunluğu kaynaklıdır.

    Döndürür
    --------
    requests.Response
        Başarılı yanıt objesi (parse etmek hâlâ çağıranın işidir).

    Hata Yükseltir
    --------------
    requests.HTTPError
        503 alındıysa ve 503 `retry_status` içinde değilse (çağıran bisection için
        kullanır), kalıcı HTTP hatalarında (4xx, 429 hariç), veya retry bütçesi
        tüketildikten sonra retry edilebilir statülerde.
    requests.RequestException
        Geçici ağ hatasında retry bütçesi tükendikten sonra.

    Notlar
    ------
    Toplu fetch döngüleri için tasarlandı — `did_retry` sayacı tutar ve yalnızca
    en az bir retry gerekirse kurtarma mesajı basar; temiz çalışmalar sessiz kalır.
    """
    last_exc: Exception | None = None
    delay = base_delay
    did_retry = False
    ctx = f" [{label}]" if label else ""
    retryable = retry_status if retry_status is not None else _RETRYABLE_HTTP_STATUS

    for attempt in range(max_retries + 1):
        try:
            response = session.get(
                url, params=params, headers=headers, timeout=timeout
            )

            # HTTP 503 — only forward immediately if NOT explicitly retryable
            # (USGS uses 503 as a bisection signal; EPA uses it as transient)
            if response.status_code == 503 and 503 not in retryable:
                response.raise_for_status()  # raises, caller catches

            # HTTP 429 — respect Retry-After if provided, else backoff
            if response.status_code == 429:
                retry_after = response.headers.get("Retry-After")
                wait = (
                    float(retry_after)
                    if retry_after and retry_after.isdigit()
                    else min(delay, max_delay)
                )
                if attempt < max_retries:
                    print(
                        f"    [RETRY {attempt + 1}/{max_retries}]{ctx} "
                        f"HTTP 429 rate limit — beklenen, {wait:.1f}s sonra tekrar"
                    )
                    time.sleep(wait)
                    delay *= 2
                    did_retry = True
                    continue
                response.raise_for_status()

            # Retryable 5xx
            if response.status_code in retryable:
                if attempt < max_retries:
                    wait = min(delay, max_delay)
                    print(
                        f"    [RETRY {attempt + 1}/{max_retries}]{ctx} "
                        f"HTTP {response.status_code} — beklenen geçici hata, "
                        f"{wait:.1f}s sonra tekrar"
                    )
                    time.sleep(wait)
                    delay *= 2
                    did_retry = True
                    continue
                response.raise_for_status()

            # Success path — optionally check for non-retryable HTTP errors
            if raise_for_status:
                response.raise_for_status()

            if did_retry:
                print(f"    [OK]{ctx} retry sonrası başarılı")
            return response

        except _TRANSIENT_EXCEPTIONS as exc:
            last_exc = exc
            if attempt < max_retries:
                wait = min(delay, max_delay)
                exc_name = type(exc).__name__
                print(
                    f"    [RETRY {attempt + 1}/{max_retries}]{ctx} "
                    f"{exc_name} — beklenen ağ hatası, {wait:.1f}s sonra tekrar"
                )
                time.sleep(wait)
                delay *= 2
                did_retry = True
                continue
            break  # exhausted

        except requests.HTTPError as exc:
            # Non-retryable HTTP error (4xx except 429, or 503 for caller)
            # Do not retry, surface immediately
            raise

    # Exhausted retries on a transient error
    print(
        f"    [FAIL]{ctx} {max_retries + 1} denemede de başarısız: "
        f"{type(last_exc).__name__}: {last_exc}"
    )
    raise last_exc  # type: ignore[misc]


# ---------------------------------------------------------------------------
# 13. Sensor Health (12_sensor_health/)
# ---------------------------------------------------------------------------
# Konsolide sensör güvenirlik skoru: 03'ün QC bayrak matrisleri + 11'in
# Mann-Kendall drift adayları + rolling MAD gürültü tabanı + cross-sensor
# tutarlılık → istasyon×parametre 0–100 skor + Healthy/Degraded/Suspect/Failed
# sınıfı. Faz 14 (erken uyarı) bu skorları "alarm güvenilirliği ağırlığı"
# olarak okur — drift'li sensörden gelen anomaliler düşük öncelik alır.
#
# Tasarım kararı: 12 yeni anomali ya da drift tespiti yapmaz — 03/11 çıktılarını
# okur ve aggregation+scoring katmanı üretir. Klasör tamamlanma prensibi: bittikten
# sonra geri dönülmez; sonuçlar `data/processed/12_sensor_health/` altında saklanır.
#
# Ağırlık seçimleri (jüri tartışılabilir olsun diye burada):
#   flag_weight_flatline = 0.45  — sensör donmuş, en güçlü arıza sinyali
#   flag_weight_oor      = 0.30  — kalibrasyon kayması
#   flag_weight_spike    = 0.15  — transient elektrik gürültüsü
#   flag_weight_missing  = 0.10  — iletişim/güç boşluğu (en hafif)
#
# Kompozit bileşen ağırlıkları (toplam = 1.0):
#   comp_flag        = 0.40  — operasyonel kalite
#   comp_drift       = 0.30  — uzun-dönem kalibrasyon kayması
#   comp_noise       = 0.15  — kısa-dönem dengesizlik
#   comp_consistency = 0.15  — cross-sensor mantık ihlali

SENSOR_HEALTH = {
    # Bayrak ağırlıkları (kendi içinde toplam = 1.0; flag_score için)
    'flag_weight_flatline':  0.45,
    'flag_weight_oor':       0.30,
    'flag_weight_spike':     0.15,
    'flag_weight_missing':   0.10,

    # Kompozit bileşen ağırlıkları (toplam = 1.0)
    'comp_flag':         0.40,
    'comp_drift':        0.30,
    'comp_noise':        0.15,
    'comp_consistency':  0.15,

    # Pencere parametreleri
    'aggregate_window_days':  90,     # rolling 3-ay
    'noise_baseline_days':    30,     # rolling MAD pencere
    'consistency_min_pairs':  100,    # cross-sensor için min ortak gözlem
    'drift_window_days':      60,     # Mann-Kendall pencere (referans, 11 ile tutarlı)
    'drift_tau_min':          0.5,    # |tau| > 0.5 → drift adayı (11 ile tutarlı)
    'drift_p_max':            0.01,   # p < 0.01 → drift adayı (11 ile tutarlı)

    # Sınıflandırma eşikleri (0–100 ölçek)
    'score_healthy_min':   80,        # >=80 → Healthy
    'score_degraded_min':  60,        # 60–79 → Degraded
    'score_suspect_min':   40,        # 40–59 → Suspect; <40 → Failed

    # Phase 1.3 ekleme (2026-05-21): FLATLINE bayrak hesabından dışlanan parametreler.
    # Flow_cfs ve Gage_ft baz akışta günlerce sabit kalabilir (hidrolojik norm, sensör
    # arızası değil); FLATLINE oranı yüksek görünür ama biofouling/drift göstergesi
    # DEĞİLDİR. CLAUDE.md "Bilinen sınır" → flag_score hesabında bu parametreler için
    # FLATLINE_pct_obs sıfır sayılır, OOR + SPIKE bağımsız değerlendirilir.
    # Kimyasal sensörler (pH/Cond/Turb) için FLATLINE biyofilm/donma indikatörü olarak
    # geçerli — exclude edilmez.
    'flatline_exclude': ['Flow_cfs', 'Gage_ft'],
}

# Cross-sensor consistency için domain-rule sabitleri.
# DO_sat (mg/L) için Benson-Krause (1984) basitleştirilmiş yaklaşım; deniz
# seviyesi yaklaşımı (P = 1 atm). Animas Nehri ortalama yüksekliği ~2000 m;
# bu da DO_sat'ı yaklaşık %22 düşürür (basınç faktörü ≈ 0.78). Notebook 02
# bu faktörü istasyon yüksekliğine göre uygular.
#
# Henry yasası formülü (Benson-Krause 1984, ABD EPA SDWA tablosu):
#   ln(DO_sat) = -139.34411 + 1.575701e5/T - 6.642308e7/T² + 1.243800e10/T³
#                - 8.621949e11/T⁴
#   (T: Kelvin; sonuç mg/L deniz seviyesinde tatlı su)
DO_SAT_BENSON_COEFS = (
    -139.34411,
     1.575701e5,
    -6.642308e7,
     1.243800e10,
    -8.621949e11,
)

# Yükseklik düzeltmesi: P_local / P_sealevel ≈ exp(-h/8430) [h: metre]
# Animas zinciri için tipik değerler (yaklaşık, USGS site metadata'sından):
SENSOR_ELEVATION_M = {
    '09358000': 2841,  # Silverton, CO
    '09359020': 2658,  # Cement Creek confluence
    '09359500': 2353,
    '09361500': 2014,
    '09362520': 1929,
    '09363500': 1862,
    '09364010': 1923,
    '09364200': 1932,
    '09364500': 1675,  # Farmington, NM
}


# ---------------------------------------------------------------------------
# 14. Forecasting (13_forecasting/)
# ---------------------------------------------------------------------------
# 4-model ensemble: SARIMA (pmdarima), Prophet, XGBoost, LSTM (TensorFlow).
# Üç hedef: WQI_mean (5 WQ istasyonu), Cond_uScm_mean (5), Flow_cfs_mean (9).
# 7-gün ileri tahmin; walking forecast (her 7g için yeniden eğit, production-realistic).
# Train/val/test split tarih bazlı: 2014–2022 / 2023–2024 / 2025–2026.
#
# Sample weighting: Faz 12'nin sensor_health_score (aylık) → composite_score < 40 →
# sample_weight = 0 (Failed dönemleri eğitimden çıkarılır). Aksi: weight = score/100.
#
# config.PROCESSED_FORECASTING_DIR ve config.OUT_FORECASTING_DIR zaten Section 1'de tanımlı.

FORECAST = {
    # Pencere ve horizon (gün)
    'lookback_days':       30,           # LSTM ve feature engineering için
    'forecast_horizons':   [1, 3, 7],    # multi-horizon eğitim
    'walking_step_days':   7,             # her N gün için yeniden eğit

    # Train/val/test split (tarih sınırları — inclusive)
    'train_end':   '2022-12-31',
    'val_end':     '2024-12-31',
    # test_start = val_end + 1 gün, test_end = veri sonu

    # Sample weighting (sensor health'ten)
    'min_sensor_health_for_train': 40,    # composite_score < bu eşik → sample_weight = 0

    # NaN gap-fill politikası — feature engineering için
    'max_ffill_days': 3,                  # 3 günden uzun NaN forward-fill edilmez (mask)

    # LSTM mimari (TensorFlow Keras)
    'lstm_units_1':       64,
    'lstm_units_2':       32,
    'lstm_dropout':       0.2,
    'lstm_mc_samples':    50,             # MC Dropout uncertainty için forward pass sayısı
    'lstm_batch_size':    32,
    'lstm_epochs':        50,
    'lstm_early_stop_patience': 8,

    # XGBoost grid (val set ile seçim)
    'xgb_max_depth':            [3, 5, 7],
    'xgb_learning_rate':        [0.05, 0.1],
    'xgb_n_estimators':         500,
    'xgb_early_stopping_rounds': 20,

    # SARIMA seasonal period
    'sarima_seasonal_m': 7,               # haftalık mevsimsellik (günlük veri)

    # Prophet özellikleri
    'prophet_yearly_seasonality':  True,
    'prophet_weekly_seasonality':  True,
    'prophet_changepoint_prior':   0.05,  # val ile ayarlanabilir
}

# Forecasting hedefleri (unified_daily kolonları)
FORECAST_TARGETS = [
    'WQI_mean',          # 5 WQ istasyonu (40-67% non-NaN)
    'Cond_uScm_mean',    # 5 WQ istasyonu (31% non-NaN)
    'Flow_cfs_mean',     # 9 istasyon (99.2% non-NaN — en yoğun veri)
]

# Exogenous (regressor) feature'lar — XGBoost ve LSTM girdileri
FORECAST_EXOG = [
    # Meteorolojik
    'precip_mm', 'precip_7d_sum', 'precip_30d_sum',
    'temp_c', 'temp_max_c', 'temp_min_c', 'temp_7d_anomaly',
    'snow_melt', 'snow_depth_cm', 'wind_speed_ms',
    # Hidrolojik
    'flow_zscore', 'flow_7d_mean', 'flow_30d_mean', 'flow_ratio',
    'high_flow', 'low_flow',
    # Hava kalitesi (proxy: storm + atmosferik depozisyon)
    'air_pm25', 'air_o3',
]

# Tahmin için seçilen istasyon önceliği (LSTM transfer learning pilot için)
# 09361500 (Durango) en yoğun WQI verisi (66.5% non-NaN, 2,982 gün) → primary pilot
FORECAST_PILOT_STATION = '09361500'


# ===================================================================
# Section 15 — Early Warning (14_early_warning/)
# ===================================================================
# Kompozit alarm motoru sabitleri. Tüm eşikler tek yerde, jüri tartışılabilir.
# Faz 13 bulgusu: per-(target, horizon) en iyi tek model lookup kullan
# (naif ensemble test'te 9/9 hücrede kayıp verdi).
#
# config.PROCESSED_WARNING_DIR ve config.OUT_WARNING_DIR zaten Section 1'de tanımlı.

EARLY_WARNING = {
    # Anomali yöntem oylama ağırlıkları — DEFAULT (storm-mode değil günler)
    # Phase 2.2 (2026-05-21): STL residual 4. bileşen olarak eklendi.
    # Robust-Z birincil (10 GT event recall=70.7%); IF düşük (recall=0); Mahalanobis multivariate;
    # STL mevsim-arınmış kalıntı (Cleveland 1990) — kronik/mevsimsel baseline'a karışan olayları yakalar.
    # Phase 3.2 (2026-05-22): Autoencoder 5. bileşen — multivariate non-lineer paternler.
    # Sakurada & Yairi (2014) MLSDA. Reconstruction MAE val 95p threshold; bilinen olayları
    # baseline'a sokup nadir joint sapmaları (4+ feature simultaneous deviation) yakalar.
    'anomaly_vote_weights': {
        'robust_z':         0.35,
        'mahalanobis':      0.20,
        'isolation_forest': 0.10,
        'stl_residual':     0.20,
        'autoencoder':      0.15,
    },

    # Storm-mode ağırlıkları (precip_7d_nbh_max > storm_mode_precip_mm VEYA high_flow_nbh=1)
    # Driver-aware: storm joint imzası uni-dominant (Turbidity rise), Mahalanobis bu sinyale
    # yapısal olarak kör (Cond↑+pH↓ joint signature için kurgulu); IF storm-cluster'a
    # contamination=0.01 ile silent kalıyor. RZ-dominant ağırlık bilinen detector zayıflığını
    # telafi eder. 2026-05-19 audit kararı; STL mevsim-çıkartılmış sinyali güçlendirir.
    # Storm-mode'da autoencoder düşük ağırlık (0.10): storm complete-case satırlar training'de
    # bol, AE storm'u baseline kabul eder, çoğunlukla flag etmez — RZ-dominant kalır.
    'anomaly_vote_weights_storm': {
        'robust_z':         0.55,
        'mahalanobis':      0.10,
        'isolation_forest': 0.05,
        'stl_residual':     0.20,
        'autoencoder':      0.10,
    },

    # STL bayrak eşiği NOT (audit 2026-05-26, GR-D1 reconcile): 10/05 STL bayrağı empirik
    # 98. persentil train-residual eşiği kullanır (FLAG_PERCENTILE=98.0, audit B2 fold-aware),
    # robust-Z DEĞİL. Eski 'stl_residual_threshold': 5.0 (RZ-tarzı) anahtarı hiçbir yerde
    # tüketilmiyordu (stale/orphan — config-vs-notebook uyumsuzluğu) → KALDIRILDI. Gerçek eşik
    # 10_anomaly_detection/05_stl_residual.ipynb içinde belgeli; CLAUDE.md anomali bölümü de
    # zaten "98p train residual" diyor (artık config ile tutarlı).

    # Storm-mode tetikleyicisi: 7g rolling max precip (mm) bu üstüyse storm-mode ağırlıkları
    'storm_mode_precip_mm': 50.0,

    # Anomaly vote rolling window (gün) — günlük voting yerine pencere-max
    # Storm/drought 20-40g sürer; günlük RZ oscillation tek-tek günleri yakalar ama cluster
    # boyunca düşen günler skoru zayıflatır. Pencere-max storm cluster'ı sürdürülebilir
    # signal'e çevirir. 2026-05-19 audit kararı (5/10 GT detection bottleneck'i için).
    'anomaly_vote_window_days': 7,

    # Multi-sensor consensus boost (Phase 1.2 — 2026-05-21):
    # Aynı gün ≥N farklı parametre RZ flag attığında composite skora bonus.
    # 2025 Oct Storm hedefi: max composite 67.1 → Alarm eşiği 70+. Storm gün
    # tipik olarak Turbidity+Flow joint anomali → 2 parametre flag → +8 boost
    # → ~75 (Alarm). pH-only veya Cond-only single-method için boost yok.
    # Akademik temel: multi-sensor agreement Bayesian-style posterior güçlendirir
    # (independent evidence) — sınırı: aynı driver kaynaklı bağımlı flag'ler
    # (storm tüm parametreyi etkiler) tam bağımsızlık varsayımını ihlal eder.
    # Trade-off kabul: false positive 1.2x risk vs recall 1.4x kazanım.
    'consensus_boost_thresholds': {
        2: 8,    # 2 parametre konsensüs → +8 puan
        3: 15,   # 3 parametre → +15
        4: 20,   # 4 parametre → +20 (nadir, çok güçlü kanıt)
    },

    # RZ eşik seçimi (kompozit alarm için)
    # 3.5 = standart, CLAUDE.md Faz 10 metodoloji notu
    'rz_threshold': 3.5,

    # Cause boost — Faz 11 primary_cause kategorisine göre ek puan
    # 2026-05-19 audit: storm/drought/snowmelt 10→15 (Faz 11 validation 65-98% match,
    # SNOTEL/precip-flow bağımsız doğrulama mevcut; point_source seviyesine hizalandı).
    # 2026-05-20 chronic state detection eklemesi: chronic_impaired=18 (lab_confirmed
    # akut olay > kronik baseline > nokta kaynak hiyerarşisi). Helsel & Hirsch (2002)
    # change vs state detection ayrımı — Animas Cd %78 CCC aşımı change-detector
    # paradigmasında "anomali" değildir (sürekli yüksek), ayrı bir kategori gerekir.
    'cause_boost': {
        'lab_confirmed':         20,   # DOĞRUDAN KANIT — akut lab aşımı
        'compliance_concern':    20,   # DOĞRUDAN KANIT (NPDES SNC)
        'chronic_impaired':      18,   # KRONİK DURUM — 180g WQP CCC aşım rolling
        'point_source':          15,
        'industrial_release':    15,
        'storm':                 15,   # 10→15 audit 2026-05-19 (validation 65-98%)
        'drought':               15,   # 10→15 audit 2026-05-19 (sustained-state detector güvenilir)
        'snowmelt':              15,   # 10→15 audit 2026-05-19 (SNOTEL bağımsız doğrulama)
        'algal_bloom':           10,
        'freezing_breakup':      10,
        'sensor_drift':         -10,   # ceza: sensör sorunu, gerçek olay değil
        'unknown':                0,
    },

    # WQI kategori boost
    'wqi_boost': {
        'Olay/Storm Bandı':  15,
        'Kötü':              10,
        'Orta':               5,
        'İyi':                0,
        'Çok İyi':            0,
    },

    # 4 alarm seviyesi eşikleri (composite skor 0-100)
    # (etiket, alt_dahil, üst_hariç)
    # 2026-05-17 kalibrasyonu: ilk çalıştırmada Alarm=1 günü çıktı; storm günleri
    # (RZ+storm+WQI Olay = ~48 puan) Watch seviyesinde kalıyordu. Eşikler 5-10
    # puan aşağı çekildi — gerçek olay günleri Warning/Alert'e çıkıyor.
    'alarm_levels': [
        ('Yok',         0,   30),
        ('Gözlem',     30,   50),    # Watch — hafif sapma
        ('Uyarı',      50,   70),    # Warning — anomali + sebep onaylı
        ('Alarm',      70,   85),    # Alert — WQI bozulmuş + çoklu sinyal
        ('Acil Durum', 85,  101),    # Emergency — lab/compliance veya 3 yöntem konsensüsü
    ],

    # Preemptive alarm (Faz 13 best-model tahmininden)
    'wqi_preemptive_thr':  75,    # WQI > 75 ("Kötü" girişi) tahmin → alarm (yüksek WQI = bozulma)
    'cond_preemptive_thr': 800,   # Cond > 800 µS/cm tahmin → alarm

    # Lab event additive bonus — IV sensör yokken katastrofik lab değerleri için ek kanıt katmanı
    # 2026-05-22 Phase 3.1 eklendi; 2026-05-22 audit sonrası additive formüle çevrildi.
    # Eski tasarım: `composite = max(composite, override_score)` — sensor_health gating'i bypass
    # ediyordu (single-component trump card). Yeni tasarım: bonus diğer bileşenlere EKLENİR ve
    # composite [0,100] clip'lenir; sensor_health gating anomaly_base × sensor_health tarafında
    # çalışmaya devam eder, lab kanıt bağımsız ek kanıt katmanı olarak girer.
    #
    # Akademik temel: EPA NRWQC iki ambient eşik tanımlar — CMC (Criterion Maximum Concentration,
    # 1-saat akut) ve CCC (Criterion Continuous Concentration, 4-gün kronik). Çoğu metal için
    # CMC/CCC oranı ~2-10×; bu yüzden CCC×10 üstü ölçüm pratik olarak akut CMC eşiğinin de
    # üstündedir. CCC×100 üstü ölçümler tek başına olay-tetikleyici (Gold King 09358000
    # 2015-08-05'te Pb 71,600× CCC; literatür uyumlu Cement Creek confluence peak). Sansürsüz
    # (Detected=Y) zorunlu — DL/2 imputed kayıtlar override için kullanılmaz.
    #
    # Tier eşik derivation (GT-tuned değil — NRWQC literatür kalibrasyonu):
    #   ≥2×  CCC → "uyarı yakın"   — kronik eşik aşıldı ama CMC altı; izleme tetikleyici
    #   ≥5×  CCC → "alarm yakın"   — CMC'ye yaklaşıyor (CMC/CCC ratio orta-üst sınır)
    #   ≥10× CCC → "akut"          — tipik metal için CMC üstünde (CMC/CCC ~2-10× literatür ortalaması)
    #   ≥100× CCC → "katastrofik"  — ortamı tek başına alarm tetikleyici, letal-yakın
    #
    # Puan ölçeği derivation (composite [0,100] band ile hizalı):
    #   +20 puan = alarm seviye eşik aralığı (Watch→Warning ~20pt fark), tier yükselişi başına
    #   +20 (mod) / +40 (high) / +60 (severe) — lineer artış, eşit ağırlık tier başına
    #   +90 (cata) — tek başına 90 puan Uyarı (50)+lab=140→clip=100 Acil Durum (85+) garantilemek
    # için seçildi (anomaly_base=0 sensörlü Gold King senaryosunda lab kanıt seviye atlatmalı).
    'lab_bonus_catastrophic_ratio': 100.0,  # acute_factor ≥100× kronik baseline → +90 (Gold King benzeri akut spike)
    'lab_bonus_catastrophic_score':  90,
    'lab_bonus_severe_ratio':        10.0,  # acute_factor ≥10× → +60 puan (akut)
    'lab_bonus_severe_score':        60,
    'lab_bonus_high_ratio':           5.0,  # acute_factor ≥5× → +40 puan (alarm)
    'lab_bonus_high_score':          40,
    'lab_bonus_moderate_ratio':       2.0,  # acute_factor ≥2× → +20 puan (uyarı)
    'lab_bonus_moderate_score':      20,
    'lab_bonus_window_days':          7,    # lab numune ± N gün için aktif (anomalinin etkisi geniş)

    # --- audit-RC (2026-05-26) GR-3 SEVERITY-INVERSION DÜZELTMESİ: change vs state ---
    # SORUN: lab_bonus MUTLAK CCC oranına bakıyordu. Animas KRONİK yüksek-metal bir maden
    # havzası (Cd %78, Pb %60 CCC aşımı; Cement Creek medyan ~250× CCC) — her RUTİN lab
    # numunesi mutlak ≥100× CCC olduğundan +90 "katastrofik" tetikliyordu. Sonuç: 341 Acil
    # Durum günü (340'ı lab-driven, anomaly_base ort. 10.8 düşük, WQI temiz) > 279 Alarm →
    # şiddet piramidi TERS. 2022'de 112 Acil günü (Gold King ölçeği olay YOK); kar erimesi
    # cascade ile Acil. Bu, projenin kendi K8 (Helsel & Hirsch 2002 change-vs-state) ilkesini
    # ihlal eder: kronik yüksek baseline "anomali/acil" DEĞİLDİR (değişmiyor, sürekli yüksek).
    #
    # ÇÖZÜM: lab_bonus artık mutlak oran değil, istasyonun KRONİK baseline'ı üzerindeki AKUT
    # aşıma (change) bakar:
    #   acute_factor = lab_ccc_ratio_window / chronic_baseline[site]
    #   chronic_baseline[site] = o istasyonun numune-günü max CCC oranlarının MEDYANI (robust;
    #     birkaç olay numunesi medyanı kaydırmaz — 09358000 medyan 89.7× iken max 71,600×).
    # Tier eşikleri (100/10/5/2) + puanlar (90/60/40/20) AYNI kaldı — yalnızca GİRDİ metriği
    # değişti (skor recall-tuning DEĞİL; tier yapısı NRWQC kalibrasyonundan korunur).
    #   • Mutlak toksisite tabanı: acute yüksek ama mutlak < lab_bonus_min_absolute_ccc_ratio
    #     ise (zaten CCC altı/zararsız) bonus 0 — temiz istasyonun mikro-dalgalanması alarm vermez.
    #   • Kronik baseline (acute_factor ~1) → bonus 0 → chronic_impaired (+18) zaten yakalar.
    #   • Gold King 09358000: 71,600× / 89.7× medyan = acute 799 → +90 Acil KORUNUR (gerçek akut).
    # Beklenen etki: Acil Durum günleri çoğunlukla düşer (kronik baseline çıkar), Acil < Alarm
    # piramidi düzelir; GT recall etkisi dürüstçe ölçülüp raporlanır (audit dürüst-sonuç ilkesi).
    'lab_bonus_use_acute_factor':       True,
    'lab_bonus_min_absolute_ccc_ratio': 2.0,      # mutlak toksisite tabanı (CCC×; altı → bonus 0)
    'lab_bonus_chronic_baseline_agg':  'median',  # per-istasyon kronik baseline agregasyonu (robust)

    # Kaskad alarm pencere genişliği (saat)
    'cascade_window_pre_hours':  2,    # tahmini varış öncesi tolerans
    'cascade_window_post_hours': 6,    # tahmini varış sonrası tolerans
    'cascade_min_upstream_level': 'Uyarı',   # bu seviye+ tetikler kaskadı

    # Sensor health → alarm gating
    'sensor_health_min_for_alarm': 40,   # composite_score < bu eşik → alarm weight=0
}


# Per-horizon best model fallback (Faz 13 **val_mae**'den türetildi).
# Notebook 14/02 öncelikle model_comparison.parquet'ten dinamik okumalı;
# bu sabit yedek (dosya yok ise veya hücre boşsa) içindir.
# 2026-05-23 audit (Faz H): B1 (2026-05-22) 14/02 model-seçim loop'unu
# val_mae sırasına çevirdi (Cawley & Talbot 2010, test-set hold-out) ama bu
# fallback dict'i test_mae'de kalmıştı — 9 hücrenin 5'i val_mae ile çelişiyordu.
# Şimdi val_mae sıralamasıyla hizalandı; test-set kontaminasyonu kaldırıldı.
BEST_MODEL_FALLBACK = {
    ('WQI_mean',       1): 'sarima',   # val MAE 5.73
    ('WQI_mean',       3): 'sarima',   # val MAE 11.28  (eski: lstm, test MAE 10.38)
    ('WQI_mean',       7): 'sarima',   # val MAE 7.87   (eski: lstm, test MAE 12.04)
    ('Cond_uScm_mean', 1): 'sarima',   # val MAE 12.85  (eski: xgboost, test MAE 13.20)
    ('Cond_uScm_mean', 3): 'xgboost',  # val MAE 24.68
    ('Cond_uScm_mean', 7): 'lstm',     # val MAE 37.98
    ('Flow_cfs_mean',  1): 'sarima',   # val MAE 47.76
    ('Flow_cfs_mean',  3): 'xgboost',  # val MAE 119.49 (eski: sarima, test MAE 105.82)
    ('Flow_cfs_mean',  7): 'xgboost',  # val MAE 168.45 (eski: sarima, test MAE 156.47)
}


# ===================================================================
# Section 16 — Mevsimsel Görünüm (13b_seasonal_outlook/)
# ===================================================================
# 30/60/90 gün ileri için olasılıksal kategori geçişi + nokta tahmini + sebep.
# Faz 13 nokta forecast'i 7 günle sınırlı; bu modül climate state'lere
# (kar paketi, ENSO, mevsimsellik) dayalı uzun ufuklu görünüm üretir.
#
# config.PROCESSED_SEASONAL_DIR, config.RAW_SEASONAL_DIR, config.OUT_SEASONAL_DIR
# zaten Section 1'de tanımlı.

SEASONAL_OUTLOOK = {
    # Forecast ufukları (gün)
    'horizons_days': [30, 60, 90],

    # NRCS SNOTEL siteleri — Animas başlangıcı (Silverton + San Juan Dağları)
    # Format: "<triplet>:<state>:<network>" (NRCS AWDB API kuralı)
    # 632 Molas Lake (CO), 538 Mineral Creek (CO), 713 Red Mountain Pass (CO)
    'snotel_sites': [
        ('632:CO:SNTL', 'Molas Lake'),
        ('538:CO:SNTL', 'Mineral Creek'),
        ('713:CO:SNTL', 'Red Mountain Pass'),
    ],

    # NOAA CPC long-range outlook archive (30/60/90g temp + precip)
    # 0.5° grid, monthly + seasonal issues; biz havza centroid noktasını çekeriz
    'cpc_archive_url': 'https://ftp.cpc.ncep.noaa.gov/long/',

    # NOAA PSL NIÑO 3.4 indeksi — aylık ENSO state
    'enso_url': 'https://psl.noaa.gov/data/correlation/nina34.anom.data',

    # Hedef değişkenler — Cond hariç (test setinde 1 istasyon, fizibilite altı)
    'targets': ['WQI_mean', 'Flow_cfs_mean'],

    # Climatology baseline penceresi (yıl) — son N yıl ortalaması
    'climatology_window_years': 10,

    # Skill score eşiği — bu değerin altındaki horizon "düşük güven" işaretli
    # SS = 1 - BS_model / BS_climatology (>0 = climatology'den iyi)
    'min_skill_score': 0.10,

    # XGBoost quantile regression çıktıları (nokta + CI)
    'category_quantiles': [0.05, 0.25, 0.5, 0.75, 0.95],

    # Markov state binning
    'snowpack_anomaly_bins': [-1.0, -0.3, 0.3, 1.0],  # SWE z-score: low/normal/high
    'enso_state_bins':       [-0.5, 0.5],              # Niño3.4: La Niña / nötr / El Niño
    'season_bins': {
        'Winter':  [12, 1, 2],
        'Spring':  [3, 4, 5],
        'Summer':  [6, 7, 8],
        'Fall':    [9, 10, 11],
    },

    # Dirichlet smoothing — sparse transition cells için
    'dirichlet_alpha': 1.0,

    # Cause monte carlo örnekleme (sebep dağılımı için). 13b/04 bu değeri config'ten
    # OKUR (config = tek doğruluk kaynağı). NOT (audit 2026-05-26 — GR-D1 düzeltmesi):
    # forecast q05/q50/q95 köşe noktaları kullanıldığından fiili örnekleme 3'tür; daha
    # zengin (200) örnekleme pragmatik nedenle uygulanmadı. Değer gerçeğe (3) hizalandı —
    # eski 200 ölü/yanıltıcı anahtardı (notebook 3 hardcode ediyordu, config 200 diyordu).
    'cause_mc_samples': 3,

    # Future'da hesaplanamayan cause kategorileri (WQP/NPDES gelecekte yok)
    'cause_disabled_future': ['lab_confirmed', 'compliance_concern'],

    # Validation split — train/eval bölünmesi
    'eval_year': 2024,             # hold-out yılı (2014-2023 train)
    'forecast_issue_year': 2025,   # bu yıldan itibaren gerçek "ileri" forecast

    # API ayarları
    'fetch_timeout':  30,
    'snotel_sleep':    0.5,
    'cpc_sleep':       0.3,
    'max_retries':     3,
}
