# -*- coding: utf-8 -*-
"""audit_numbers.py — Manşet sayıların TEK KAYNAĞI (parquet'lerden otomatik üretim).

Denetim sonrası doc-drift'i önlemek için tasarlandı: README / CLAUDE.md / memory bu
dosyadan alıntılar, elle sayı yazmaz. config.py eşik değişikliği + cascade re-run
sonrası tekrar çalıştır → outputs/AUDIT_NUMBERS.txt güncellenir.

Kullanım:
    .venv/Scripts/python pipeline/audit_numbers.py
"""
import hashlib
import sys
from datetime import datetime
from pathlib import Path

import pandas as pd

# Windows konsolu cp1252 — Türkçe karakter için utf-8 (CLAUDE.md gotcha)
try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
EW = ROOT / "data" / "processed" / "14_early_warning"
OUT = ROOT / "outputs" / "AUDIT_NUMBERS.txt"
CONFIG = ROOT / "config.py"


def _config_hash() -> str:
    """config.py içeriğinin kısa sha256'sı — bu sayıları hangi config'in ürettiğinin damgası."""
    try:
        return hashlib.sha256(CONFIG.read_bytes()).hexdigest()[:12]
    except OSError:
        return "?"


def _staleness_warnings(parquets) -> list:
    """config.py bu parquet'lerden YENİ mi? — bayatlama (silent staleness) sezgisel uyarısı.

    GR-E1 (audit 2026-05-26): config eşiği değişip ilgili faz yeniden çalıştırılmazsa,
    AUDIT_NUMBERS sessizce yanlış kalır. Bu kontrol o hata modunu yakalar.
    CAVEAT: mtime-tabanlı KABA sezgisel — config.py'deki HER düzenleme (output-neutral
    olsa bile) uyarır → false-positive mümkün; git checkout mtime'ları sıfırlayabilir.
    İçerik-hash'i parquet'lere gömmek daha kesin olurdu ama 54 notebook'u değiştirmek gerekir.
    """
    warns = []
    if not CONFIG.exists():
        return warns
    cfg_m = CONFIG.stat().st_mtime
    for p in parquets:
        if p.exists() and cfg_m > p.stat().st_mtime:
            warns.append(p.name)
    return warns


def main() -> int:
    ft = pd.read_parquet(EW / "final_alarm_timeline_v2.parquet")
    av = pd.read_parquet(EW / "alarm_validation.parquet")
    at = pd.read_parquet(EW / "alarm_timeline.parquet")

    tc = ft["alarm_type"].value_counts()
    cur = int(tc.get("current", 0))
    cas = int(tc.get("cascade", 0))
    pre = int(tc.get("preemptive", 0))
    sea = int(tc.get("seasonal_preemptive", 0))
    total_v2 = int(len(ft))
    ratio = (cas / cur) if cur else float("nan")

    cur_only = int(av["success_current_only"].sum())
    with_cas = int(av["success_with_cascade"].sum())
    n_gt = int(len(av))
    ev_col = "event" if "event" in av.columns else av.columns[0]
    cur_miss = list(av.loc[~av["success_current_only"].astype(bool), ev_col])

    lvl = at["alarm_level"].value_counts()
    def L(name):
        return int(lvl.get(name, 0))
    uyari_plus = L("Uyarı") + L("Alarm") + L("Acil Durum")
    alarm_plus = L("Alarm") + L("Acil Durum")
    n_rows = int(len(at))

    out = []
    A = out.append
    A("=" * 70)
    A("AUDIT_NUMBERS — manşet sayıların TEK KAYNAĞI (otomatik üretim)")
    A("=" * 70)
    A(f"Üretim: {datetime.now():%Y-%m-%d %H:%M}  |  üretici: pipeline/audit_numbers.py")
    A("README / CLAUDE.md / memory bu dosyadan alıntılar — elle sayı YAZMA.")
    A(f"config.py içerik damgası (sha256[:12]): {_config_hash()}")
    A("")
    A("GT VALIDATION (10 ground-truth olay)")
    A(f"  current-only (BİRİNCİL manşet) : {cur_only}/{n_gt}")
    A(f"  with-cascade                   : {with_cas}/{n_gt}")
    if cur_miss:
        A(f"  current-only kaçıran           : {', '.join(map(str, cur_miss))}")
    A("")
    A("FINAL ALARM TIMELINE v2 (final_alarm_timeline_v2.parquet)")
    A(f"  toplam                         : {total_v2}")
    A(f"  current                        : {cur}")
    A(f"  cascade                        : {cas}")
    A(f"  preemptive                     : {pre}")
    A(f"  seasonal_preemptive            : {sea}")
    A(f"  cascade / current oranı        : {ratio:.2f}x")
    A("")
    A("ALARM TIMELINE — istasyon-gün dağılımı (alarm_timeline.parquet)")
    A(f"  toplam satır                   : {n_rows}")
    for name in ["Yok", "Gözlem", "Uyarı", "Alarm", "Acil Durum"]:
        A(f"  {name:<29}: {L(name)}")
    A(f"  Uyarı+ (Uyarı+Alarm+Acil)      : {uyari_plus}")
    A(f"  Alarm+ (Alarm+Acil)            : {alarm_plus}")
    A("")
    A("PRECISION / FP-RATE / Wilson CI")
    A("  → kaynak: outputs/14_early_warning/validation_audit_report.txt (§1, §3)")
    A("  (GT-gün sınıflandırması + bootstrap 14/06'da üretilir; burada tekrarlanmaz.)")
    A("")
    A("BAYATLAMA (STALENESS) KONTROLÜ — config.py vs çıktı parquet mtime")
    stale = _staleness_warnings([
        EW / "final_alarm_timeline_v2.parquet",
        EW / "alarm_validation.parquet",
        EW / "alarm_timeline.parquet",
    ])
    if stale:
        A("  ⚠ UYARI — config.py şu çıktılardan YENİ (değişiklik yansımamış OLABİLİR):")
        for nm in stale:
            A(f"      - {nm}")
        A("  → config eşiği değiştiyse ilgili fazı yeniden çalıştır: run_all.py --from N --execute")
        A("  (mtime-tabanlı sezgisel; output-neutral config düzenlemesinde false-positive olabilir.)")
    else:
        A("  ✓ config.py çıktılardan eski/eşit — manşet sayılar güncel görünüyor.")
    A("=" * 70)

    text = "\n".join(out) + "\n"
    OUT.write_text(text, encoding="utf-8")
    print(text)
    print(f"[OK] yazıldı: {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
