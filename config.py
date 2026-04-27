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
"""

import os
from pathlib import Path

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
EXTERNAL_DIR      = PROJECT_ROOT / "data" / "external"
SENSOR_HEALTH_DIR = PROJECT_ROOT / "data" / "sensor_health"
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
RAW_EDA_DIR             = RAW_DIR / "09_eda"
RAW_ANOMALY_DIR         = RAW_DIR / "10_anomaly_detection"
RAW_CAUSE_DIR           = RAW_DIR / "11_cause_analysis"
RAW_SENSOR_HEALTH_DIR   = RAW_DIR / "12_sensor_health"
RAW_FORECASTING_DIR     = RAW_DIR / "13_forecasting"
RAW_WARNING_DIR         = RAW_DIR / "14_early_warning"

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

# ---------------------------------------------------------------------------
# 2. Selected station chain
# ---------------------------------------------------------------------------
# Intentionally empty at project start.
# Chain selection is a two-step process:
#   01_sensor_discovery/02_chain_candidate_review.ipynb → reviews top-10 candidates, verifies flow direction (does NOT write here)
#   02_candidate_fetch/02_compare_select.ipynb          → real 10-yr IV comparison → final selection → WRITES this list
# All other notebooks only read it.

# ANIMAS RIVER, HUC8: 14080104
# Seçim tarihi: 2026-04-26
# Seçim gerekçe: 02_candidate_fetch/02_compare_select.ipynb
SELECTED_STATIONS = ['09358000', '09359020', '09359500', '09361500', '09362520', '09363500', '09364010', '09364200', '09364500']

# Yedek zincirler (ihtiyaç halinde 02_chain_selection.ipynb'den tekrar seçilebilir):
#   Colorado River (14010001) — score=432, 7 WQ istasyonu, mean_score=82.9
#   Des Plaines River (07120006) — score=453, 3 WQ istasyonu, mean_score=64.3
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
    "missing_pct_max":   20.0,      # % → station rejected if > this
    "flatline_window":    8,         # consecutive identical readings → flatline
    "flatline_tol":       0.001,     # tolerance for "identical" comparison
    "spike_window":       8,         # rolling window size for Z-score spike detection
    "spike_z":            4.0,       # rolling Z > this → spike flag
    "gap_threshold_min":  60,        # minutes → gaps longer than this are flagged
    "sentinel":          -999999.0,  # USGS fill value; treated as missing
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
EPA_SUPERFUND_URL   = "https://ofmpub.epa.gov/frs_public2/"       # FRS Superfund: frs_rest_services.get_facilities?program_acronym=SEMS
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
        "std":   1500.0,     # EPA freshwater salinity criterion (aquatic life)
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
    "09358000": (37.8113, -107.6601),   # Animas R at Silverton CO
    "09359020": (37.6755, -107.7012),   # Animas R nr Howardsville CO
    "09359500": (37.5463, -107.6979),   # Animas R at Tall Timber Resort abv Tacoma CO
    "09361500": (37.2680, -107.8800),   # Animas R at Durango CO
    "09362520": (37.2049, -107.9096),   # Animas R bl Durango CO
    "09363500": (36.7454, -107.9726),   # Animas R at Aztec NM
    "09364010": (36.7775, -108.0698),   # Animas R at Cedar Hill NM
    "09364200": (36.7582, -108.1069),   # Animas R nr Flora Vista NM
    "09364500": (36.7455, -108.2073),   # Animas R nr Farmington NM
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
    # Nutrients (agricultural / septic signal)
    "Nitrate",
    "Nitrite",
    "Phosphorus",
    # Lab cross-validation against IV sensors
    "pH",
    # Sediment load (storm / mine spill proxy) — WQP vocabulary requires the
    # "(SSC)" suffix; "Suspended sediment concentration" alone returns HTTP 400.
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
    "Zinc":    {"CMC": 120.0, "CCC": 120.0},
    "Copper":  {"CMC": 13.0,  "CCC": 9.0},
    "Lead":    {"CMC": 65.0,  "CCC": 2.5},
    "Cadmium": {"CMC": 2.0,   "CCC": 0.25},
    "Arsenic": {"CMC": 340.0, "CCC": 150.0},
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
    """Create shared base directories used by all phases."""
    base_dirs = [
        RAW_DIR,
        PROCESSED_DIR,
        EXTERNAL_DIR,
        SENSOR_HEALTH_DIR,
        OUTPUTS_DIR,
    ]
    for d in base_dirs:
        d.mkdir(parents=True, exist_ok=True)


def ensure_dirs(*phase_dirs) -> None:
    """Create base dirs + any phase-specific output dirs passed as arguments.

    Each notebook calls this with its own phase output directory so that only
    directories actually used by a running notebook are created on disk.

    Example
    -------
    config.ensure_dirs(config.OUT_WATER_QUALITY_DIR)
    """
    ensure_base_dirs()
    for d in phase_dirs:
        d.mkdir(parents=True, exist_ok=True)
