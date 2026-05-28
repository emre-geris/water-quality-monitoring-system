# -*- coding: utf-8 -*-
"""render_pdf.py — Akademik raporu Jinja2 markdown şablonundan üretir, opsiyonel PDF.

Tek doğruluk: `outputs/audit_numbers.json` (pipeline/metrics_registry.py).
Şablon: `pipeline/templates/akademik_rapor.md.j2`.

Çıktılar:
    outputs/akademik_rapor.md   — her zaman üretilir (Pandoc gerekmez)
    outputs/akademik_rapor.pdf  — Pandoc + XeLaTeX yüklüyse üretilir

Kullanım:
    .venv/Scripts/python pipeline/render_pdf.py --md-only   # sadece MD
    .venv/Scripts/python pipeline/render_pdf.py --pdf       # MD + PDF (Pandoc gerek)

Pandoc kurulumu (Windows):
    winget install JohnMacFarlane.Pandoc
    + MiKTeX (Türkçe XeLaTeX için)

Pandoc yoksa: `scripts/generate_report.py` (ReportLab) tarafından üretilen
PDF de `audit_numbers.json`'dan beslenir (audit-AUTO-2026-05-28 refactor —
bkz. scripts/generate_report.py).
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE_DIR = Path(__file__).resolve().parent / "templates"
JSON_PATH = ROOT / "outputs" / "audit_numbers.json"
MD_OUT = ROOT / "outputs" / "akademik_rapor.md"
PDF_OUT = ROOT / "outputs" / "akademik_rapor.pdf"


def _load_data() -> dict:
    if not JSON_PATH.exists():
        raise SystemExit(
            f"[HATA] {JSON_PATH} yok. Önce:\n  .venv/Scripts/python pipeline/metrics_registry.py"
        )
    return json.loads(JSON_PATH.read_text(encoding="utf-8"))


def render_md(data: dict) -> str:
    env = Environment(
        loader=FileSystemLoader(str(TEMPLATE_DIR)),
        undefined=StrictUndefined,
        trim_blocks=True,
        lstrip_blocks=True,
    )
    tpl = env.get_template("akademik_rapor.md.j2")
    return tpl.render(data=data)


def render_pdf_pandoc(md_path: Path, pdf_path: Path) -> int:
    pandoc = shutil.which("pandoc")
    if not pandoc:
        print("[UYARI] pandoc bulunamadı — PDF üretimi atlandı.")
        print("  Kurulum: winget install JohnMacFarlane.Pandoc")
        print("  Veya ReportLab fallback'i çalıştır: .venv/Scripts/python scripts/generate_report.py")
        return 2
    cmd = [
        pandoc,
        str(md_path),
        "-o", str(pdf_path),
        "--pdf-engine=xelatex",
        "--from=markdown",
        "--variable=lang:tr",
    ]
    print(f"[pandoc] {' '.join(cmd)}")
    rc = subprocess.call(cmd)
    if rc != 0:
        print(f"[HATA] pandoc rc={rc} — XeLaTeX kurulu mu? (MiKTeX gerekli)")
        return rc
    print(f"[OK] PDF üretildi: {pdf_path}")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--md-only", action="store_true", help="sadece .md üret (Pandoc gerekmez)")
    g.add_argument("--pdf", action="store_true", help=".md + .pdf üret (Pandoc + XeLaTeX gerek)")
    args = ap.parse_args()

    data = _load_data()
    md = render_md(data)
    MD_OUT.write_text(md, encoding="utf-8")
    print(f"[OK] yazıldı: {MD_OUT}  ({len(md)} chars)")

    if args.pdf:
        return render_pdf_pandoc(MD_OUT, PDF_OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
