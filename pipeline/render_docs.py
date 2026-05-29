# -*- coding: utf-8 -*-
"""render_docs.py — Metin dosyalarındaki AUTO marker bloklarını JSON'dan render eder.

Tek doğruluk kuralı: outputs/audit_numbers.json (pipeline/metrics_registry.py üretir).
Bu script CLAUDE.md / README.md / memory/*.md / DATA_DICTIONARY.md / yarisma_savunma_rehberi.md
içindeki şu marker'ları arar:

    <!-- AUTO:<block-name>:start -->
    ... (otomatik üretilecek içerik) ...
    <!-- AUTO:<block-name>:end -->

ve block-name'e karşılık gelen Jinja2 macro'sundan içeriği üretir
(pipeline/templates/auto_blocks.j2).

Desteklenen blok adları (auto_blocks.j2 macro'larıyla 1:1):
    audit-numbers, gt-validation, level-distribution, cause-distribution,
    model-mae, precision-fp, anomaly-methods, structural,
    structural-inline, alarms-inline

Kullanım:
    .venv/Scripts/python pipeline/render_docs.py --check   # CI guard (exit 1 if diff)
    .venv/Scripts/python pipeline/render_docs.py --write   # dosyaları güncelle
    .venv/Scripts/python pipeline/render_docs.py --list    # bulunan marker'ları listele
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
JSON_PATH = ROOT / "outputs" / "audit_numbers.json"
TEMPLATE_DIR = Path(__file__).resolve().parent / "templates"

# Repo içi (CLAUDE.md ve outputs/yarisma_savunma_rehberi.md `.gitignore`'da olabilir
# ama dosyalar mevcutsa render edilir — _process gracefully eksik dosyaları atlar).
DOC_PATHS_BASE = [
    ROOT / "CLAUDE.md",
    ROOT / "README.md",
    ROOT / "15_dashboard" / "DATA_DICTIONARY.md",
    ROOT / "outputs" / "yarisma_savunma_rehberi.md",
]

# User-specific memory (Claude Code auto-memory) — opsiyonel `--memory-dir <path>`
# parametresi ile aktive edilir. Tipik yer:
#   C:/Users/<user>/.claude/projects/<project-key>/memory/
MEMORY_FILE_NAMES = [
    "MEMORY.md",
    "project_wq_status.md",
    "project_wq_tech.md",
    "feedback_notebook_conventions.md",
    "feedback_audit_workflow.md",
    "feedback_cascade_reruns.md",
    "audit_general_review_2026_05_26.md",
]

MARKER_RE = re.compile(
    r"(<!--\s*AUTO:([a-z0-9\-]+):start\s*-->)(.*?)(<!--\s*AUTO:\2:end\s*-->)",
    re.DOTALL,
)


def _env() -> Environment:
    return Environment(
        loader=FileSystemLoader(str(TEMPLATE_DIR)),
        undefined=StrictUndefined,
        trim_blocks=True,
        lstrip_blocks=True,
        keep_trailing_newline=False,
    )


def _load_data() -> dict:
    if not JSON_PATH.exists():
        raise SystemExit(
            f"[HATA] {JSON_PATH} yok. Önce çalıştır:\n"
            "  .venv/Scripts/python pipeline/metrics_registry.py"
        )
    return json.loads(JSON_PATH.read_text(encoding="utf-8"))


def _render_macro(block_name: str, data: dict) -> str:
    """auto_blocks.j2 içinden ilgili macro'yu çağır.

    block-name kebab-case → macro snake_case (audit-numbers → audit_numbers).
    """
    macro_name = block_name.replace("-", "_")
    env = _env()
    template = env.from_string(
        "{% import 'auto_blocks.j2' as B %}{{ B." + macro_name + "(data) }}"
    )
    return template.render(data=data).strip()


def _replace_blocks(text: str, data: dict) -> tuple[str, list[str]]:
    """text içindeki tüm AUTO blokları render et. (yeni_text, render_edilen_blok_adları)."""
    rendered: list[str] = []

    def repl(m: re.Match) -> str:
        open_tag, block_name, _old_inner, close_tag = m.groups()
        try:
            new_inner = _render_macro(block_name, data)
        except Exception as e:
            raise SystemExit(f"[HATA] '{block_name}' bloğu render edilemedi: {e}")
        rendered.append(block_name)
        return f"{open_tag}\n{new_inner}\n{close_tag}"

    new_text = MARKER_RE.sub(repl, text)
    return new_text, rendered


def _process(path: Path, data: dict, write: bool) -> tuple[bool, int, list[str]]:
    """(changed, n_blocks_in_file, block_names)"""
    if not path.exists():
        return False, 0, []
    text = path.read_text(encoding="utf-8")
    new_text, names = _replace_blocks(text, data)
    changed = new_text != text
    if changed and write:
        path.write_text(new_text, encoding="utf-8")
    return changed, len(names), names


def _resolve_doc_paths(memory_dir: str | None) -> list[Path]:
    """Repo doc'ları + opsiyonel user memory klasörü dosyaları."""
    paths = list(DOC_PATHS_BASE)
    if memory_dir:
        m = Path(memory_dir).expanduser().resolve()
        if m.is_dir():
            paths.extend(m / name for name in MEMORY_FILE_NAMES)
        else:
            print(f"[UYARI] --memory-dir geçersiz veya yok: {memory_dir}", file=sys.stderr)
    return paths


def _safe_rel(p: Path) -> str:
    """Path'i ROOT'a göre relative yap; başka kökten ise mutlak hâliyle yaz."""
    try:
        return str(p.relative_to(ROOT))
    except ValueError:
        return str(p)


def _list_markers(paths: list[Path]) -> None:
    for p in paths:
        if not p.exists():
            continue
        text = p.read_text(encoding="utf-8")
        names = [m.group(2) for m in MARKER_RE.finditer(text)]
        rel = _safe_rel(p)
        if names:
            print(f"  {rel}: {len(names)} blok → {', '.join(names)}")
        else:
            print(f"  {rel}: (marker yok)")


def main() -> int:
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--check", action="store_true", help="diff varsa exit 1 (CI guard)")
    g.add_argument("--write", action="store_true", help="dosyaları güncelle")
    g.add_argument("--list", action="store_true", help="bulunan marker'ları listele")
    ap.add_argument("--memory-dir", default=None,
                    help="opsiyonel user memory klasörü "
                         "(örn. C:/Users/X/.claude/projects/<key>/memory/)")
    args = ap.parse_args()

    paths = _resolve_doc_paths(args.memory_dir)

    if args.list:
        print("[AUTO marker envanteri]")
        _list_markers(paths)
        return 0

    data = _load_data()
    any_changed = False
    total_blocks = 0
    files_with_blocks = 0

    for p in paths:
        changed, n_blocks, names = _process(p, data, write=args.write)
        if n_blocks:
            files_with_blocks += 1
            total_blocks += n_blocks
            rel = _safe_rel(p)
            tag = "DEĞİŞTİ" if changed else "TAZE"
            print(f"  [{tag}] {rel}: {n_blocks} blok ({', '.join(names)})")
        if changed:
            any_changed = True

    print()
    print(f"Toplam: {total_blocks} blok · {files_with_blocks} dosya")
    if args.check and any_changed:
        print("[CHECK FAILED] AUTO blokları JSON ile tutarsız. Düzeltmek için:")
        print("  .venv/Scripts/python pipeline/render_docs.py --write" +
              (f' --memory-dir "{args.memory_dir}"' if args.memory_dir else ""))
        return 1
    if args.write and any_changed:
        print("[OK] dosyalar güncellendi.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
