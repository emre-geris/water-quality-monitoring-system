# -*- coding: utf-8 -*-
"""render_notebooks.py — Notebook markdown hücrelerindeki AUTO marker'ları JSON'dan render eder.

`pipeline/render_docs.py`'nin notebook eşdeğeri. .ipynb hücrelerinde
`<!-- AUTO:<block-name>:start --> ... <!-- AUTO:<block-name>:end -->` marker'larını arar,
`outputs/audit_numbers.json` + `pipeline/templates/auto_blocks.j2`'den
render edilen içerikle değiştirir.

Notebook'a marker yerleştirmek için ilgili Özet markdown hücresine elle ekle, sonra:

    .venv/Scripts/python pipeline/render_notebooks.py --check    # CI guard
    .venv/Scripts/python pipeline/render_notebooks.py --write    # tüm marker'ları render et
    .venv/Scripts/python pipeline/render_notebooks.py --list     # marker envanteri

Tüm `**/*.ipynb` (`.ipynb_checkpoints` hariç) taranır.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import nbformat
from jinja2 import Environment, FileSystemLoader, StrictUndefined

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
JSON_PATH = ROOT / "outputs" / "audit_numbers.json"
TEMPLATE_DIR = Path(__file__).resolve().parent / "templates"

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
            f"[HATA] {JSON_PATH} yok. Önce: .venv/Scripts/python pipeline/metrics_registry.py"
        )
    return json.loads(JSON_PATH.read_text(encoding="utf-8"))


def _render_block(block_name: str, data: dict) -> str:
    macro_name = block_name.replace("-", "_")
    env = _env()
    tpl = env.from_string("{% import 'auto_blocks.j2' as B %}{{ B." + macro_name + "(data) }}")
    return tpl.render(data=data).strip()


def _process_cell(src: str, data: dict) -> tuple[str, list[str]]:
    """Tek bir markdown hücre kaynağını render et."""
    rendered: list[str] = []

    def repl(m: re.Match) -> str:
        open_tag, name, _old, close_tag = m.groups()
        try:
            new = _render_block(name, data)
        except Exception as e:
            raise SystemExit(f"[HATA] '{name}' bloğu render edilemedi: {e}")
        rendered.append(name)
        return f"{open_tag}\n{new}\n{close_tag}"

    return MARKER_RE.sub(repl, src), rendered


def _list_notebooks() -> list[Path]:
    return [
        p for p in ROOT.rglob("*.ipynb")
        if ".ipynb_checkpoints" not in p.parts and ".venv" not in p.parts
    ]


def _process_notebook(path: Path, data: dict, write: bool) -> tuple[bool, list[str]]:
    """(değişti_mi, blok_adları)"""
    try:
        nb = nbformat.read(str(path), as_version=4)
    except Exception as e:
        print(f"[UYARI] {path}: okunamadı — {e}")
        return False, []

    changed = False
    all_blocks: list[str] = []
    for cell in nb.cells:
        if cell.cell_type != "markdown":
            continue
        src = cell.source if isinstance(cell.source, str) else "".join(cell.source)
        if "<!-- AUTO:" not in src:
            continue
        new_src, blocks = _process_cell(src, data)
        all_blocks.extend(blocks)
        if new_src != src:
            cell.source = new_src
            changed = True

    if changed and write:
        nbformat.write(nb, str(path))
    return changed, all_blocks


def _list_markers() -> None:
    n_files = 0
    n_markers = 0
    for p in _list_notebooks():
        try:
            nb = nbformat.read(str(p), as_version=4)
        except Exception:
            continue
        blocks: list[str] = []
        for cell in nb.cells:
            if cell.cell_type != "markdown":
                continue
            src = cell.source if isinstance(cell.source, str) else "".join(cell.source)
            blocks.extend(m.group(2) for m in MARKER_RE.finditer(src))
        if blocks:
            rel = p.relative_to(ROOT)
            n_files += 1
            n_markers += len(blocks)
            print(f"  {rel}: {len(blocks)} blok → {', '.join(blocks)}")
    print(f"\nToplam: {n_markers} marker · {n_files} notebook")


def main() -> int:
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--check", action="store_true", help="diff varsa exit 1 (CI guard)")
    g.add_argument("--write", action="store_true", help="notebook'ları güncelle")
    g.add_argument("--list", action="store_true", help="marker envanteri")
    args = ap.parse_args()

    if args.list:
        print("[Notebook AUTO marker envanteri]")
        _list_markers()
        return 0

    data = _load_data()
    any_changed = False
    n_blocks_total = 0
    n_files = 0

    for p in _list_notebooks():
        changed, blocks = _process_notebook(p, data, write=args.write)
        if blocks:
            rel = p.relative_to(ROOT)
            tag = "DEĞİŞTİ" if changed else "TAZE"
            print(f"  [{tag}] {rel}: {len(blocks)} blok ({', '.join(blocks)})")
            n_blocks_total += len(blocks)
            n_files += 1
        if changed:
            any_changed = True

    print(f"\nToplam: {n_blocks_total} blok · {n_files} notebook")
    if args.check and any_changed:
        print("[CHECK FAILED] Notebook AUTO blokları JSON ile tutarsız.")
        print("  Düzeltmek için: .venv/Scripts/python pipeline/render_notebooks.py --write")
        return 1
    if args.write and any_changed:
        print("[OK] notebook'lar güncellendi.")
    elif args.write:
        print("[OK] hiçbir notebook değişmedi (marker yok ya da hepsi taze).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
