"""config = tek doğruluk kaynağı — ölü anahtar nöbetçisi (audit GR-D1 sonrası).

Sorun (2026-05-26 audit): `SEASONAL_OUTLOOK['cause_mc_samples']` config'te 200 idi ama
13b/04 `MC_SAMPLES=3` hardcode ediyordu → config'in iddia ettiği değer hiç tüketilmiyordu
(ölü/yanıltıcı anahtar). Bu test gelecekte aynı sınıf drifti yakalar: `EARLY_WARNING` ve
`SEASONAL_OUTLOOK` sözlüklerindeki her ÜST-DÜZEY anahtarın, üretim kodunda (notebook'lar +
src/ + pipeline/) en az bir literal `'<key>'` referansı olmalı.

Tasarım notları:
- Yalnız üretim kodunu tarar; `tests/` ve `config.py` HARİÇ (testin kendi referansı veya
  tanım yeri "tüketim" sayılmaz — aksi halde dead key testi kendi kendini geçerdi).
- Notebook'lar JSON'dur; anahtar literali hücre kaynağı içinde düz metin olarak geçer →
  dosya metnini ham okumak yeterli (kernel çalıştırmaya gerek yok).
- Kasıtlı kullanılmayan anahtarlar `KNOWN_UNUSED` allowlist'ine GEREKÇEYLE eklenir; böylece
  "bilerek bırakıldı" ile "unutuldu" ayrışır ve allowlist'in kendisi denetlenebilir kalır.
"""
import re

import pytest


# Bilerek/bilinçli olarak üretim kodunda LİTERAL tüketilmeyen anahtarlar (gerekçeyle).
# 2026-05-26 audit (GR-D1) bunları "orphan" olarak tespit etti: değer config'te DURUYOR ama
# ilgili notebook karşılığını HARDCODE ediyor (config'ten okumuyor) → "tek doğruluk kaynağı"
# borcu. Allowlist'e alınması "bilerek bırakıldı + denetlendi" demektir; gelecekte wire edilip
# buradan çıkarılmaları tercih edilir (cause_mc_samples 2026-05-26'da wire edildi, çıkarıldı).
KNOWN_UNUSED = {
    # NOT: 'stl_residual_threshold' (eski stale 5.0 RZ anahtarı) 2026-05-26'da config'ten
    # KALDIRILDI (10/05 zaten 98p empirik eşik kullanıyor) — artık allowlist'e gerek yok.
    # 13b/02 climatology penceresini tarih filtresine gömüyor (year>=2014 & <=2023 = 10 yıl).
    'climatology_window_years': '13b/02 10-yıl penceresini tarih filtresinde hardcode ediyor (orphan)',
    # 13b/03 quantile listesini hücre içinde hardcode ediyor.
    'category_quantiles': '13b/03 quantile listesini notebook içinde hardcode ediyor (orphan)',
    # 13b/02-03 issue yılı 2025'i tarih filtrelerinde hardcode ediyor.
    'forecast_issue_year': '13b 2025 issue yılını notebook tarih filtrelerinde hardcode ediyor (orphan)',
}


def _iter_production_text(project_root):
    """Üretim kaynaklarının (notebook + src + pipeline + scripts) metnini üret."""
    skip_parts = {'.venv', '.ipynb_checkpoints', 'node_modules', '.git'}
    globs = [
        ('*.ipynb', project_root),          # faz notebook'ları (kök altındaki alt klasörler)
        ('*.py', project_root / 'src'),
        ('*.py', project_root / 'pipeline'),
        ('*.py', project_root / 'scripts'),
    ]
    for pattern, base in globs:
        if not base.exists():
            continue
        for path in base.rglob(pattern):
            if any(part in skip_parts for part in path.parts):
                continue
            try:
                yield path, path.read_text(encoding='utf-8', errors='ignore')
            except OSError:
                continue


@pytest.fixture(scope="module")
def production_text(config):
    """Tüm üretim kaynak dosyalarının birleşik metni (tek sefer okunur)."""
    return "\n".join(text for _, text in _iter_production_text(config.PROJECT_ROOT))


@pytest.mark.parametrize("dict_name", ["EARLY_WARNING", "SEASONAL_OUTLOOK"])
def test_no_dead_config_keys(dict_name, config, production_text):
    """Her üst-düzey anahtar üretim kodunda literal olarak referanslanmalı (veya allowlist'te)."""
    cfg_dict = getattr(config, dict_name)
    unused = []
    for key in cfg_dict:
        if key in KNOWN_UNUSED:
            continue
        # 'key' veya "key" literal referansı (notebook hücresi / .py içinde)
        if not re.search(rf"""['"]{re.escape(key)}['"]""", production_text):
            unused.append(key)
    assert not unused, (
        f"{dict_name} ölü anahtar(lar)ı — üretim kodunda hiç tüketilmiyor: {unused}. "
        f"Düzeltme: ya bir notebook/src bu anahtarı okusun, ya config'ten kaldır, "
        f"ya da gerekçeyle KNOWN_UNUSED'e ekle."
    )


def test_cause_mc_samples_value_matches_reality(config):
    """GR-D1 regresyon kilidi: cause_mc_samples q05/q50/q95 köşeleri = 3 (eski yanıltıcı 200 değil)."""
    assert config.SEASONAL_OUTLOOK['cause_mc_samples'] == 3
