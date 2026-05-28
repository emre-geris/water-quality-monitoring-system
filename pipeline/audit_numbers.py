# -*- coding: utf-8 -*-
"""audit_numbers.py — outputs/AUDIT_NUMBERS.txt (insan-okur) üretici.

2026-05-28: Refactor — artık parquet'leri kendisi okumaz; tek doğruluk
kaynağı `outputs/audit_numbers.json`'dur (pipeline/metrics_registry.py üretir).
Bu dosya yalnız JSON'u insan-okur .txt formatına render eder. Geriye uyumluluk
korunur (.txt formatı aynı).

Kullanım:
    .venv/Scripts/python pipeline/metrics_registry.py   # önce JSON'u üret
    .venv/Scripts/python pipeline/audit_numbers.py      # JSON'dan .txt üret
"""
import json
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
JSON_IN = ROOT / "outputs" / "audit_numbers.json"
TXT_OUT = ROOT / "outputs" / "AUDIT_NUMBERS.txt"


def _ensure_json() -> dict:
    """audit_numbers.json yoksa metrics_registry.py'yi çalıştır."""
    if not JSON_IN.exists():
        from pipeline import metrics_registry
        metrics_registry.main()
    return json.loads(JSON_IN.read_text(encoding="utf-8"))


def render(data: dict) -> str:
    """JSON dict'i AUDIT_NUMBERS.txt formatına render et."""
    out: list[str] = []
    A = out.append

    meta = data.get("meta", {})
    ew = data.get("early_warning", {})
    gt = ew.get("gt_validation", {})
    ac = ew.get("alarm_counts", {})
    ld = ew.get("level_distribution", {})

    A("=" * 70)
    A("AUDIT_NUMBERS — manşet sayıların TEK KAYNAĞI (otomatik üretim)")
    A("=" * 70)
    A(f"Üretim: {meta.get('generated_at', '?')}  |  üretici: pipeline/audit_numbers.py")
    A("Kaynak: outputs/audit_numbers.json (pipeline/metrics_registry.py üretir)")
    A("README / CLAUDE.md / memory bu dosyadan alıntılar — elle sayı YAZMA.")
    A(f"config.py içerik damgası (sha256[:12]): {meta.get('config_sha256_12', '?')}")
    A("")

    if gt:
        A("GT VALIDATION (10 ground-truth olay)")
        A(f"  current-only (BİRİNCİL manşet) : {gt.get('current_only_text', '?')}")
        A(f"  with-cascade                   : {gt.get('with_cascade_text', '?')}")
        missed = gt.get("current_only_missed", [])
        if missed:
            A(f"  current-only kaçıran           : {', '.join(missed)}")
        A("")

    if ac:
        A("FINAL ALARM TIMELINE v2 (final_alarm_timeline_v2.parquet)")
        A(f"  toplam                         : {ac.get('total_v2', '?')}")
        A(f"  current                        : {ac.get('current', '?')}")
        A(f"  cascade                        : {ac.get('cascade', '?')}")
        A(f"  preemptive                     : {ac.get('preemptive', '?')}")
        A(f"  seasonal_preemptive            : {ac.get('seasonal_preemptive', '?')}")
        cr = ac.get("cascade_ratio")
        A(f"  cascade / current oranı        : {cr:.2f}x" if cr is not None else "  cascade / current oranı        : ?")
        A("")

    if ld:
        A("ALARM TIMELINE — istasyon-gün dağılımı (alarm_timeline.parquet)")
        A(f"  toplam satır                   : {ld.get('n_rows', '?')}")
        for name in ["Yok", "Gözlem", "Uyarı", "Alarm", "Acil Durum"]:
            A(f"  {name:<29}: {ld.get('levels', {}).get(name, 0)}")
        A(f"  Uyarı+ (Uyarı+Alarm+Acil)      : {ld.get('uyari_plus', '?')}")
        A(f"  Alarm+ (Alarm+Acil)            : {ld.get('alarm_plus', '?')}")
        A("")

    pfp = data.get("precision_fp", {}).get("per_tier", {})
    if pfp:
        A("PRECISION / FP-RATE (validation_audit_report.txt Bölüm 3)")
        for tier in ["Uyarı", "Alarm", "Acil Durum"]:
            t = pfp.get(tier)
            if t:
                A(f"  {tier:<20} precision={t['precision']:.3f}  FP/yıl/istasyon={t['fp_per_station_year']:.2f}  total={t['total']}")
        A("")

    am = data.get("anomaly_methods", {}).get("per_method", {})
    if am:
        A("ANOMALY METHODS (method_comparison.parquet)")
        for name, m in am.items():
            A(f"  {name:<20} recall={m['recall_text']}  ({m['recall_pct']}%)")
        A("")

    cd = data.get("cause_distribution", {}).get("uyari_plus", {})
    if cd:
        A("CAUSE DISTRIBUTION (Uyarı+ günleri)")
        for cause, n in sorted(cd.items(), key=lambda x: -x[1]):
            A(f"  {cause:<25}: {n}")
        A("")

    st = data.get("structural", {})
    if st:
        A("STRUCTURAL (config + dosya sistemi)")
        for k, v in st.items():
            A(f"  {k:<28}: {v}")
        A("")

    A("BAYATLAMA (STALENESS) KONTROLÜ — config.py vs çıktı parquet mtime")
    if meta.get("staleness_warning"):
        A("  ⚠ UYARI — config.py şu çıktılardan YENİ (değişiklik yansımamış OLABİLİR):")
        for nm in meta["staleness_warning"]:
            A(f"      - {nm}")
        A("  → config eşiği değiştiyse ilgili fazı yeniden çalıştır: run_all.py --from N --execute")
        A("  (mtime-tabanlı sezgisel; output-neutral config düzenlemesinde false-positive olabilir.)")
    else:
        A("  ✓ config.py çıktılardan eski/eşit — manşet sayılar güncel görünüyor.")
    A("=" * 70)

    return "\n".join(out) + "\n"


def main() -> int:
    data = _ensure_json()
    text = render(data)
    TXT_OUT.write_text(text, encoding="utf-8")
    print(text)
    print(f"[OK] yazıldı: {TXT_OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
