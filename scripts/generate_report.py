"""
generate_report.py — Akademik Araştırma Raporu + Kod/Metodoloji Rehberi PDF Üretici

USGS Akıllı Su Kalitesi İzleme Projesi — Faz 01–14 kapsamlı belgeleme.
Hocayla paylaşılacak akademik tez tarzı PDF üretir.

Çıktı: outputs/akademik_rapor.pdf

⚠ UYARI (2026-05-28): Bu generator ~113 hardcoded sayı içerir ve audit/re-run
sonrası bayatlayabilir. Tek doğruluk kaynağı `outputs/audit_numbers.json`
(`pipeline/metrics_registry.py` üretir). Kanonik PDF üretim yolu:

    .venv/Scripts/python pipeline/metrics_registry.py
    .venv/Scripts/python pipeline/render_pdf.py --pdf   # Pandoc + XeLaTeX gerek

Pandoc kurulu değilse `.venv/Scripts/python pipeline/render_pdf.py --md-only`
çalıştırılır → `outputs/akademik_rapor.md`. Bu ReportLab generator yedek olarak
kalır ama sayıları manuel transkripsiyondur — yeni audit sonrası önce render_pdf.py'yi
dene.
"""

from __future__ import annotations

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm, mm
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image,
    KeepTogether,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Preformatted,
    Spacer,
    Table,
    TableStyle,
)

try:
    from PIL import Image as PILImage
except ImportError:
    PILImage = None

from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.fonts import addMapping

# ---------------------------------------------------------------------------
# TrueType Unicode font kaydı — Türkçe karakter desteği
# ---------------------------------------------------------------------------
# Helvetica/Times'ın gömülü encoding'i Türkçe karakterleri (ş, ğ, ı, İ, ö, ü, ç)
# taşımaz; bu nedenle Windows sistem fontlarını TTF olarak kaydederiz.

WIN_FONTS = Path("C:/Windows/Fonts")
FONT_MAIN = "WQSans"        # gövde için Arial
FONT_MAIN_B = "WQSans-B"
FONT_MAIN_I = "WQSans-I"
FONT_MAIN_BI = "WQSans-BI"
FONT_MONO = "WQMono"        # kod için Consolas
FONT_MONO_B = "WQMono-B"


def _register_fonts():
    """Windows sistem TTF fontlarını reportlab'a kaydet. Yoksa fallback."""
    candidates = {
        FONT_MAIN: ["arial.ttf", "ARIAL.TTF"],
        FONT_MAIN_B: ["arialbd.ttf", "ARIALBD.TTF"],
        FONT_MAIN_I: ["ariali.ttf", "ARIALI.TTF"],
        FONT_MAIN_BI: ["arialbi.ttf", "ARIALBI.TTF"],
        FONT_MONO: ["consola.ttf", "CONSOLA.TTF", "cour.ttf"],
        FONT_MONO_B: ["consolab.ttf", "CONSOLAB.TTF", "courbd.ttf"],
    }
    registered = {}
    for name, files in candidates.items():
        for fn in files:
            path = WIN_FONTS / fn
            if path.exists():
                try:
                    pdfmetrics.registerFont(TTFont(name, str(path)))
                    registered[name] = True
                    break
                except Exception as e:
                    print(f"[UYARI] {name} kayıt başarısız: {e}")
        if name not in registered:
            print(f"[UYARI] Font bulunamadı: {name} ({files})")

    # Bold/Italic varyantlarını birleştir
    if all(k in registered for k in [FONT_MAIN, FONT_MAIN_B, FONT_MAIN_I, FONT_MAIN_BI]):
        addMapping(FONT_MAIN, 0, 0, FONT_MAIN)
        addMapping(FONT_MAIN, 1, 0, FONT_MAIN_B)
        addMapping(FONT_MAIN, 0, 1, FONT_MAIN_I)
        addMapping(FONT_MAIN, 1, 1, FONT_MAIN_BI)
    return registered


_FONTS_OK = _register_fonts()

OUTPUTS = PROJECT_ROOT / "outputs"
OUTPUT_PDF = OUTPUTS / "akademik_rapor.pdf"

# ---------------------------------------------------------------------------
# Stiller
# ---------------------------------------------------------------------------

styles = getSampleStyleSheet()

H1 = ParagraphStyle(
    "H1",
    parent=styles["Heading1"],
    fontName=FONT_MAIN_B,
    fontSize=22,
    leading=26,
    spaceBefore=12,
    spaceAfter=14,
    textColor=colors.HexColor("#0b3d91"),
)
H2 = ParagraphStyle(
    "H2",
    parent=styles["Heading2"],
    fontName=FONT_MAIN_B,
    fontSize=16,
    leading=20,
    spaceBefore=16,
    spaceAfter=10,
    textColor=colors.HexColor("#0b3d91"),
)
H3 = ParagraphStyle(
    "H3",
    parent=styles["Heading3"],
    fontName=FONT_MAIN_B,
    fontSize=13,
    leading=16,
    spaceBefore=10,
    spaceAfter=6,
    textColor=colors.HexColor("#173f5f"),
)
H4 = ParagraphStyle(
    "H4",
    parent=styles["Heading4"],
    fontName=FONT_MAIN_B,
    fontSize=11,
    leading=14,
    spaceBefore=6,
    spaceAfter=4,
    textColor=colors.HexColor("#3c6e71"),
)
BODY = ParagraphStyle(
    "BODY",
    parent=styles["BodyText"],
    fontName=FONT_MAIN,
    fontSize=10.2,
    leading=14.8,
    alignment=TA_JUSTIFY,
    spaceAfter=6,
)
BODY_BOLD = ParagraphStyle("BODY_BOLD", parent=BODY, fontName=FONT_MAIN_B)
CAPTION = ParagraphStyle(
    "CAPTION",
    parent=BODY,
    fontName=FONT_MAIN_I,
    fontSize=9,
    leading=11,
    alignment=TA_CENTER,
    textColor=colors.HexColor("#444444"),
    spaceBefore=2,
    spaceAfter=10,
)
TITLE_BIG = ParagraphStyle(
    "TITLE_BIG",
    parent=styles["Title"],
    fontName=FONT_MAIN_B,
    fontSize=24,
    leading=30,
    alignment=TA_CENTER,
    textColor=colors.HexColor("#0b3d91"),
    spaceAfter=20,
)
TITLE_SUB = ParagraphStyle(
    "TITLE_SUB",
    parent=BODY,
    fontName=FONT_MAIN,
    fontSize=14,
    leading=18,
    alignment=TA_CENTER,
    spaceAfter=10,
)
TITLE_META = ParagraphStyle(
    "TITLE_META",
    parent=BODY,
    fontName=FONT_MAIN,
    fontSize=11,
    leading=14,
    alignment=TA_CENTER,
)
# Kod bloğu — koyu kart teması (gece teması)
CODE = ParagraphStyle(
    "CODE",
    parent=BODY,
    fontName=FONT_MONO,
    fontSize=8.4,
    leading=11.6,
    textColor=colors.HexColor("#e8eaed"),
    backColor=colors.HexColor("#1e293b"),
    leftIndent=10,
    rightIndent=10,
    spaceBefore=0,
    spaceAfter=0,
    alignment=TA_LEFT,
)
CODE_LABEL = ParagraphStyle(
    "CODE_LABEL",
    parent=BODY,
    fontName=FONT_MONO_B,
    fontSize=7.6,
    leading=10,
    textColor=colors.HexColor("#94a3b8"),
    backColor=colors.HexColor("#0f172a"),
    leftIndent=10,
    rightIndent=10,
    spaceBefore=6,
    spaceAfter=0,
    alignment=TA_LEFT,
)
QUOTE = ParagraphStyle(
    "QUOTE",
    parent=BODY,
    fontName=FONT_MAIN_I,
    fontSize=10,
    leading=14,
    leftIndent=20,
    rightIndent=14,
    textColor=colors.HexColor("#1f2937"),
    backColor=colors.HexColor("#fef9e7"),
    borderColor=colors.HexColor("#f4d03f"),
    borderWidth=0,
    borderPadding=(6, 8, 6, 14),
    spaceBefore=6,
    spaceAfter=10,
)
TOC_ITEM = ParagraphStyle(
    "TOC_ITEM",
    parent=BODY,
    fontName=FONT_MAIN,
    fontSize=11,
    leading=16,
    leftIndent=12,
    spaceAfter=2,
)
TOC_SECTION = ParagraphStyle(
    "TOC_SECTION",
    parent=BODY,
    fontName=FONT_MAIN_B,
    fontSize=11,
    leading=16,
    spaceAfter=2,
)


# ---------------------------------------------------------------------------
# Yardımcılar
# ---------------------------------------------------------------------------

def p(text: str, style: ParagraphStyle = BODY):
    """Kısa paragraf yardımcısı."""
    return Paragraph(text, style)


def code_block(text: str, label: str = "Python"):
    """Etiket başlıklı, koyu temalı, sol bordürlü kod kartı döndür."""
    # Kart yapısı: 1 satır etiket + 1 satır kod, tablo ile sol bordür eklenir
    header = Paragraph(f"<font face='{FONT_MONO_B}'>&#9632; {label}</font>", CODE_LABEL)
    body = Preformatted(text, CODE)
    inner = Table(
        [[header], [body]],
        colWidths=[16.2 * cm],
    )
    inner.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, 0), colors.HexColor("#0f172a")),
        ("BACKGROUND", (0, 1), (0, 1), colors.HexColor("#1e293b")),
        ("LINEBEFORE", (0, 0), (0, -1), 3, colors.HexColor("#38bdf8")),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (0, 0), 4),
        ("BOTTOMPADDING", (0, 0), (0, 0), 4),
        ("TOPPADDING", (0, 1), (0, 1), 8),
        ("BOTTOMPADDING", (0, 1), (0, 1), 8),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    wrap = KeepTogether([Spacer(1, 4), inner, Spacer(1, 8)])
    return wrap


def fig(rel_path: str, caption: str, width_cm: float = 15.5, max_height_cm: float = 18.0):
    """Görsel + altyazı block grubunu döndür. Görsel yoksa uyarı koy."""
    path = OUTPUTS / rel_path
    if not path.exists():
        return [p(f"<i>[Görsel bulunamadı: {rel_path}]</i>", CAPTION)]
    # PIL ile gerçek boyutu al, aspect ratio koruyarak ölçekle
    target_w = width_cm * cm
    target_h = max_height_cm * cm
    if PILImage is not None:
        with PILImage.open(path) as pim:
            iw, ih = pim.size
        scale_w = target_w / iw
        scale_h = target_h / ih
        scale = min(scale_w, scale_h)
        w = iw * scale
        h = ih * scale
        img = Image(str(path), width=w, height=h)
    else:
        img = Image(str(path), width=target_w, height=target_w * 0.6)
    return [KeepTogether([img, p(f"<b>Şekil:</b> {caption}", CAPTION)])]


def table_block(data, col_widths=None, header=True, font_size=9):
    """Standart tablo stili — Unicode-uyumlu font ile."""
    if col_widths is None:
        col_widths = [4 * cm] * len(data[0])
    # Hücreleri Paragraph'a sar (zengin metin desteği + sözcük kaydırma)
    cell_style = ParagraphStyle(
        "CELL", parent=BODY, fontName=FONT_MAIN, fontSize=font_size,
        leading=font_size + 2.5, alignment=TA_LEFT, spaceAfter=0,
    )
    head_style = ParagraphStyle(
        "HEAD", parent=cell_style, fontName=FONT_MAIN_B,
        textColor=colors.HexColor("#0b3d91"),
    )
    wrapped = []
    for i, row in enumerate(data):
        new_row = []
        for cell in row:
            if isinstance(cell, str):
                style = head_style if (header and i == 0) else cell_style
                new_row.append(Paragraph(cell, style))
            else:
                new_row.append(cell)
        wrapped.append(new_row)
    t = Table(wrapped, colWidths=col_widths, repeatRows=1 if header else 0)
    style = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
    ]
    if header:
        style += [
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#dbe5f1")),
            ("LINEBELOW", (0, 0), (-1, 0), 1, colors.HexColor("#0b3d91")),
        ]
    t.setStyle(TableStyle(style))
    return t


# ---------------------------------------------------------------------------
# Sayfa şablonları
# ---------------------------------------------------------------------------

def _header_footer(canv, doc):
    canv.saveState()
    canv.setFont(FONT_MAIN, 8.5)
    canv.setFillColor(colors.HexColor("#666666"))
    # üst başlık
    canv.drawString(2 * cm, A4[1] - 1.2 * cm, "USGS Akıllı Su Kalitesi İzleme — Akademik Rapor")
    canv.drawRightString(A4[0] - 2 * cm, A4[1] - 1.2 * cm, "Emre Geriş · 2026-05-26")
    canv.setStrokeColor(colors.HexColor("#cbd5e1"))
    canv.line(2 * cm, A4[1] - 1.35 * cm, A4[0] - 2 * cm, A4[1] - 1.35 * cm)
    # alt sayfa numarası
    canv.drawCentredString(A4[0] / 2, 1.2 * cm, f"— {doc.page} —")
    canv.restoreState()


def _cover(canv, doc):
    canv.saveState()
    canv.restoreState()


def build_doc():
    OUTPUT_PDF.parent.mkdir(parents=True, exist_ok=True)
    doc = BaseDocTemplate(
        str(OUTPUT_PDF),
        pagesize=A4,
        leftMargin=2 * cm,
        rightMargin=2 * cm,
        topMargin=2 * cm,
        bottomMargin=2 * cm,
        title="USGS Akıllı Su Kalitesi İzleme — Akademik Rapor",
        author="Emre Geriş",
    )
    cover_frame = Frame(2 * cm, 2 * cm, A4[0] - 4 * cm, A4[1] - 4 * cm, id="cover")
    body_frame = Frame(2 * cm, 2 * cm, A4[0] - 4 * cm, A4[1] - 4 * cm, id="body")
    doc.addPageTemplates([
        PageTemplate(id="cover", frames=[cover_frame], onPage=_cover),
        PageTemplate(id="body", frames=[body_frame], onPage=_header_footer),
    ])
    return doc


# ---------------------------------------------------------------------------
# İçerik üretici
# ---------------------------------------------------------------------------

def cover_pages():
    """Kapak + özet."""
    story = []
    story.append(Spacer(1, 4 * cm))
    story.append(p("Akademik Araştırma Raporu", TITLE_SUB))
    story.append(Spacer(1, 0.4 * cm))
    story.append(p("USGS Akıllı Su Kalitesi İzleme", TITLE_BIG))
    story.append(p(
        "Animas Nehri Havzasında Çok Aşamalı Makine Öğrenmesi Tabanlı "
        "Anomali Tespiti, Sebep Atribüsyonu ve Erken Uyarı Sistemi",
        TITLE_SUB,
    ))
    story.append(Spacer(1, 1.5 * cm))
    story.append(p("<b>Yazar:</b> Emre Geriş", TITLE_META))
    story.append(p("<b>Yarışma:</b> Teknofest / TÜBİTAK", TITLE_META))
    story.append(p("<b>Bölge:</b> Animas Nehri (Colorado–New Mexico, ABD)", TITLE_META))
    story.append(p("<b>Veri Aralığı:</b> 2014-01-01 — 2026-05-15", TITLE_META))
    story.append(p("<b>Tarih:</b> 2026-05-26", TITLE_META))
    story.append(Spacer(1, 1.5 * cm))
    story.append(p(
        "Bu belge projenin Faz 01–14 arasında tamamlanan tüm bileşenlerini "
        "akademik tez tarzında belgeler: motivasyon, veri kaynakları, "
        "metodoloji, matematiksel formülasyon, uygulama detayları, sonuçlar "
        "ve sınırlamalar her faz için ayrı ayrı sunulmaktadır.",
        ParagraphStyle("ABSTR", parent=BODY, alignment=TA_JUSTIFY, fontSize=10.5, leading=14),
    ))
    story.append(NextPageTemplate("body"))
    story.append(PageBreak())
    return story


def abstract_section():
    """Özet."""
    story = []
    story.append(p("Özet", H1))
    story.append(p(
        "Bu çalışma, ABD Jeolojik Araştırma Servisi (USGS) Animas Nehri ölçüm zinciri üzerinde "
        "<b>uçtan uca bir su kalitesi izleme ve erken uyarı çözümü</b> sunar. Çalışma 14 fazlı bir "
        "modüler boru hattı (pipeline) olarak tasarlanmış olup şu adımları kapsar: "
        "(i) tüm ABD'deki yaklaşık 17.000 USGS istasyonundan akış aşağı bağlı sürekli izleme "
        "<i>sensör zincirinin</i> sistematik tespiti, "
        "(ii) 10 yıllık 15 dakikalık çözünürlüklü <i>instantaneous values</i> verisinin çekilmesi, "
        "kalite kontrol bayraklarıyla işaretlenmesi ve doldurulması, "
        "(iii) <i>Ağırlıklı Aritmetik Su Kalitesi Endeksi</i> (Brown ve ark., 1972; EPA ambient eşikleri) "
        "ile tek sayılı durum metriğinin türetilmesi, "
        "(iv) hava (NASA POWER), debi (USGS DV), hava kalitesi (OpenAQ), kirletici nokta kaynakları "
        "(EPA ECHO/TRI/Superfund) ve kesikli laboratuvar metal numuneleri (USGS WQP) ile zenginleştirme, "
        "(v) altı kaynağın istasyon×gün ölçeğinde birleştirilmesi, "
        "(vi) <b>rejim-duyarlı Robust-Z</b>, <b>Isolation Forest</b>, <b>per-rejim Mahalanobis</b>, <b>STL-residual</b> ve <b>Autoencoder</b> (5 yöntem) "
        "yöntemleriyle çok katmanlı anomali tespiti, "
        "(vii) 12 kategorili hiyerarşik <b>kural-tabanlı sebep atribüsyon çerçevesi</b>, "
        "(viii) drift, gürültü ve çapraz-sensör tutarlılığını birleştiren <b>kompozit sensör sağlığı skoru</b>, "
        "(ix) SARIMA, Prophet, XGBoost ve LSTM mimarileriyle 7-günlük <b>tahminleme</b> ve "
        "(x) tüm sinyalleri birleştiren <b>kompozit alarm motoru</b>.",
        BODY,
    ))
    story.append(p(
        "Çalışmanın özgün katkıları şunlardır: "
        "(a) <b>storm-guard'lı uyum sorunu (compliance concern) kuralı</b> — NPDES ihlal "
        "pencerelerinde fırtınaya bağlı yüksek akıştan kaynaklanan sahte atıfların bastırılması, "
        "(b) <b>çift-paydalı (gözlenen vs. toplam) bayrak oran metriği</b> — "
        "MISSING-ağırlıklı istasyonlarda gerçek sensör problemlerinin gizlenmesini önlemek, "
        "(c) <b>per-horizon en iyi model seçimi</b> — bu projedeki bulgularımıza göre naif ensemble "
        "9/9 hedef×ufuk hücresinde tek model performansının altında kalmaktadır, "
        "(d) <b>çarpımsal (multiplicative) sensör sağlığı kapısı</b> — başarısız (Failed) sensörlerden "
        "gelen anomali oylarının alarm motoruna sıfır ağırlıkla girmesi.",
        BODY,
    ))
    story.append(p(
        "Tespit yöntemleri 10 ground-truth olay üzerinde değerlendirilmiştir. <b>Robust-Z</b> "
        "%70.7 recall ile birincil yöntem olarak seçilmiş; <b>Isolation Forest</b> rare-extreme "
        "varsayımına uymadığı için (storm kümeleri seyrek değildir) düşük ağırlıkla tamamlayıcı "
        "kullanılmaktadır. Erken uyarı motoru 10 olayın 9'unu (current-only) ve 10'unu (current+cascade) beklenen alarm seviyesinde "
        "tetiklemiştir; current-only kaçırılan tek olay Gold King 2015'tir — 2015 öncesi "
        "IV sensör boşluğu nedeniyle current-only kaçar; cascade union + olay-zamanı lab additive bonus ile retrospektif yakalanır.",
        BODY,
    ))
    story.append(PageBreak())
    return story


def toc_section():
    """İçindekiler — sayfa numaraları olmadan, başlık listesi."""
    story = []
    story.append(p("İçindekiler", H1))
    items = [
        ("section", "Özet"),
        ("section", "Bölüm 1 — Giriş, Motivasyon ve Araştırma Soruları"),
        ("section", "Bölüm 2 — Pipeline Mimarisi ve Tasarım İlkeleri"),
        ("section", "Bölüm 3 — Veri Kaynakları"),
        ("section", "Bölüm 4 — Faz 01: İstasyon Keşfi ve Skorlama"),
        ("section", "Bölüm 5 — Faz 02: Zincir Aday Karşılaştırması ve Final Seçim"),
        ("section", "Bölüm 6 — Faz 03: Su Kalitesi Verisi (QC, Temizleme, WQI)"),
        ("section", "Bölüm 7 — Faz 04: Hava Verisi (NASA POWER)"),
        ("section", "Bölüm 8 — Faz 05: Debi ve Akış Süresi Analizi"),
        ("section", "Bölüm 9 — Faz 06: Hava Kalitesi (OpenAQ)"),
        ("section", "Bölüm 10 — Faz 07: Kirlilik Kaynakları (NPDES, TRI, Superfund)"),
        ("section", "Bölüm 11 — Faz 08: Kesikli Laboratuvar Metal Örnekleri (USGS WQP)"),
        ("section", "Bölüm 12 — Faz 09: Birleşik Keşifsel Veri Analizi (EDA)"),
        ("section", "Bölüm 13 — Faz 10: Anomali Tespiti (Beş Yöntem + Validasyon)"),
        ("section", "Bölüm 14 — Faz 11: Sebep Atribüsyonu (12 Kategorili Çerçeve)"),
        ("section", "Bölüm 15 — Faz 12: Sensör Sağlığı (Kompozit Skor)"),
        ("section", "Bölüm 16 — Faz 13: Tahminleme (SARIMA, Prophet, XGBoost, LSTM)"),
        ("section", "Bölüm 17 — Faz 14: Erken Uyarı Motoru (Kompozit + Kaskad + Preemptive)"),
        ("section", "Bölüm 18 — Genel Sonuçlar, Sınırlamalar ve Gelecek Çalışma"),
        ("section", "Ek A — Konfigürasyon Sabitleri (config.py)"),
        ("section", "Ek B — Kaynakça ve API Belgeleri"),
    ]
    for kind, text in items:
        story.append(p(text, TOC_SECTION if kind == "section" else TOC_ITEM))
    story.append(PageBreak())
    return story


# ---------------------------------------------------------------------------
# Bölüm 1: Giriş
# ---------------------------------------------------------------------------

def chapter_1():
    s = []
    s.append(p("Bölüm 1 — Giriş, Motivasyon ve Araştırma Soruları", H1))

    s.append(p("1.1. Problem Tanımı", H2))
    s.append(p(
        "Su kalitesinin sürekli izlenmesi modern çevre yönetiminin temel taşlarından biridir. "
        "Buna karşın çoğu kamu izleme programı, <b>tekil sensörlerden gelen ham 15 dakikalık "
        "veriyi tek başına</b> raporlayan dashboard'larla sınırlıdır. Bu sunum biçiminin üç "
        "yapısal sınırı vardır:",
        BODY,
    ))
    s.append(p(
        "<b>(i) Bağlamsızlık.</b> Bir iletkenlik artışı normal bir kar erimesi tepkisi mi, "
        "endüstriyel deşarj mı, yoksa sensör drift'i mi belirsizdir. "
        "<b>(ii) Hidrolojik bağlantısızlık.</b> Akış aşağı istasyonlar yukarı istasyonlardaki "
        "olayların sinyalini saatler-günler içinde alır; bu zaman gecikmesi (lag) tek istasyon "
        "analiziyle yakalanamaz. "
        "<b>(iii) Sensör sağlığı görünmezliği.</b> Drift'li veya bozuk sensörlerden gelen ham "
        "değerler, gerçek su kalitesi olaylarıyla karışır.",
        BODY,
    ))
    s.append(p(
        "Bu çalışma, USGS Animas Nehri zinciri özelinde, yukarıdaki üç sınırı aşan <b>çok kaynaklı, "
        "rejim-duyarlı ve sensör-sağlığı kapılı</b> bir izleme ve erken uyarı sistemi inşa eder.",
        BODY,
    ))

    s.append(p("1.2. Neden Animas Nehri?", H2))
    s.append(p(
        "Animas Nehri, ABD'nin güneybatısında San Juan Dağları'ndan (Silverton, Colorado) doğar; "
        "Durango (CO) ve Aztec/Farmington (NM) üzerinden San Juan Nehri'ne dökülür. Havzanın seçilme "
        "nedenleri şunlardır:",
        BODY,
    ))
    s.append(p(
        "<b>• Yüz yıllık maden tarihi.</b> San Juan Dağları'nda 1880'lerden bu yana faal/atıl maden "
        "ocakları bulunmaktadır. <b>Gold King Mine</b> bu mirasın simgesi olup 5 Ağustos 2015'te EPA "
        "müteahhitlerinin temizlik çalışması sırasında ~13 milyon litre asit maden drenajı (AMD) nehre "
        "boşaltılmıştır. Bu olay projemizin <i>doğal bir laboratuvar</i> referans noktasıdır.",
        BODY,
    ))
    s.append(p(
        "<b>• Tek isimli, üç eyalet boyunca uzun aks.</b> Aynı watercourse boyunca yukarı-aşağı "
        "istasyonlar mevcut; bu durum kaskad sinyal yayılımı (cascade propagation) analizini "
        "mümkün kılar.",
        BODY,
    ))
    s.append(p(
        "<b>• Zengin rejim çeşitliliği.</b> Kar erimesi (Mart–Haziran), muson (Temmuz–Eylül) ve "
        "taban akışı (kalanı) rejimleri net biçimde gözlenir; bu çeşitlilik anomali "
        "yöntemlerimizin rejim-duyarlı tasarımını besler.",
        BODY,
    ))

    s.append(p("1.3. Araştırma Soruları", H2))
    rs = [
        ["S1", "Tüm ABD'deki USGS istasyonları arasından hangi <b>akış aşağı bağlı zincir</b> "
               "uzun süreli su kalitesi izleme için en uygun adaydır? Hangi metrik kombinasyonu "
               "objektif seçim sağlar?"],
        ["S2", "15 dakikalık IV verisindeki sistematik sensör hatalarını "
               "(<i>FLATLINE, OUT_OF_RANGE, SPIKE, MISSING, GAP_AFTER</i>) tarafsız ve eşik-bazlı "
               "olarak nasıl tespit ederiz?"],
        ["S3", "Çoklu parametreyi tek bir <b>su kalitesi durum skoruna</b> indirgemenin en açıklanabilir "
               "ve jüri için savunulabilir yolu nedir?"],
        ["S4", "Bir rejim altında normal olan değer başka bir rejimde anomali olabilir mi? "
               "<b>Rejim-duyarlı eşikler</b> false-positive oranını ne kadar düşürür?"],
        ["S5", "Bir anomalinin <b>sebebini</b> sadece veriden, jüri tartışılabilir kurallarla "
               "atfetmek mümkün mü?"],
        ["S6", "<b>Sensör sağlığı</b> alarm motoruna nasıl entegre edilmelidir ki bozuk sensörlerden "
               "gelen anomaliler yanlış alarmlara dönüşmesin?"],
        ["S7", "7-gün ileri tahmin için tek bir model mi, ensemble mi? <b>Naif ensemble her zaman "
               "kazanır mı?</b>"],
        ["S8", "Yukarı istasyondaki bir alarm aşağı istasyonda <b>kaç saat sonra</b> ve hangi "
               "güvenle tetiklenmelidir?"],
    ]
    s.append(table_block([["#", "Soru"]] + rs, col_widths=[1 * cm, 16 * cm]))

    s.append(p("1.4. Katkılar", H2))
    s.append(p(
        "Bu çalışmanın özgün metodolojik katkıları aşağıda özetlenmiştir; her biri ilgili bölümde "
        "ayrıntılı belgelenmiştir.",
        BODY,
    ))
    contributions = [
        ["K1", "Çift paydalı bayrak oranı metriği (Bölüm 6).", "MISSING-ağırlıklı istasyonlarda OOR/FLATLINE/SPIKE oranlarının gerçek anlamını korur."],
        ["K2", "Rejim-duyarlı (per-month) Robust-Z anomali tespiti (Bölüm 13).", "Mevsimsel baseline kayması nedeniyle oluşan sahte anomalileri ortadan kaldırır."],
        ["K3", "Per-rejim kovaryanslı Mahalanobis (Bölüm 13).", "Çok değişkenli imzaları (Cond↑+pH↓ AMD) tek değişkenli yöntemlerin kaçırdığı yerde yakalar."],
        ["K4", "Hiyerarşik 12 kategorili kural-tabanlı sebep atribüsyonu (Bölüm 14).", "Doğrudan kanıt → meteoroloji → yardımcı → kapsam-dışı sırasıyla; storm-guard ve sustained-state fallback'leri içerir."],
        ["K5", "Çarpımsal sensör sağlığı kapısı (Bölüm 17).", "Failed sensör → anomali ağırlığı = 0; alarm motorundan tamamen bastırılır."],
        ["K6", "Per-horizon en iyi model seçimi (Bölüm 16, 17).", "Naif val-MAE ters ağırlık ensemble 9/9 hücrede tek model performansının altında kaldı."],
    ]
    s.append(table_block(
        [["Kod", "Katkı", "Etki"]] + contributions,
        col_widths=[1.2 * cm, 6.8 * cm, 9 * cm],
    ))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 2: Pipeline Mimarisi
# ---------------------------------------------------------------------------

def chapter_2():
    s = []
    s.append(p("Bölüm 2 — Pipeline Mimarisi ve Tasarım İlkeleri", H1))

    s.append(p("2.1. 14-Fazlı Modüler Boru Hattı", H2))
    s.append(p(
        "Boru hattı, bir fazın çıktısının bir sonraki fazın girdisi olduğu yönlü asiklik bir "
        "grafiktir (DAG). Aşağıdaki tablo her fazın amacını ve birincil çıktısını özetler.",
        BODY,
    ))
    phases = [
        ["01", "İstasyon keşfi", "Tüm ABD USGS istasyonları, 0-100 skor, top-10 zincir adayı"],
        ["02", "Zincir aday çekimi + seçim", "26 istasyon 10-yr IV → final zincir (9 istasyon)"],
        ["03", "Su kalitesi: QC + WQI", "<i>_iv_clean.parquet</i>, <i>_iv_wqi.parquet</i>"],
        ["04", "Hava verisi (NASA POWER)", "Günlük precip/temp/snow_melt + 7g/30g türetilmiş"],
        ["05", "Debi + akış süresi", "Daily values, lag CCF, kaskad alarm parametreleri"],
        ["06", "Hava kalitesi (OpenAQ)", "PM2.5, ozon — havza dışı dolaylı sinyal"],
        ["07", "Kirlilik kaynakları (EPA)", "NPDES izinleri, TRI yıllık metal salımı, Superfund"],
        ["08", "Lab metal numuneleri (WQP)", "Zn/Pb/As/Cu/Cd lab, EPA aquatic life criteria"],
        ["09", "Birleşik EDA", "<i>unified_daily</i> (37,230 × 73): 6 kaynak birleşik"],
        ["10", "Anomali tespiti", "Robust-Z + IF + Mahalanobis + STL + Autoencoder (5 yöntem)"],
        ["11", "Sebep atribüsyonu", "12 kategori (lab/chronic/compliance/storm/drought/drift …)"],
        ["12", "Sensör sağlığı", "4 bileşenli kompozit skor + 5-sınıf etiket"],
        ["13", "Tahminleme", "SARIMA + Prophet + XGBoost + LSTM, 7g ufuk"],
        ["14", "Erken uyarı", "Kompozit alarm + kaskad + preemptive (final timeline)"],
    ]
    s.append(table_block(
        [["#", "Faz", "Birincil çıktı"]] + phases,
        col_widths=[1 * cm, 4.5 * cm, 11.5 * cm],
    ))

    s.append(p("2.2. Temel Tasarım İlkeleri", H2))

    s.append(p("2.2.1. <i>config.py</i> tek doğruluk kaynağı", H3))
    s.append(p(
        "Proje genelinde hiçbir notebook'ta hardcoded yol, parametre kodu, eşik veya API URL'si "
        "bulunmaz. Tüm bu değerler kök dizindeki <i>config.py</i> içinde tanımlanmıştır. Bu yaklaşım "
        "üç güçlü garanti sağlar: (a) konfigürasyonun jüri tarafından <b>tek bir yerden auditlenmesi</b>, "
        "(b) eşik değişikliklerinin tüm pipeline'a tutarlı yayılması, (c) konfigürasyon "
        "değişikliklerinin önbelleklenmiş <i>parquet</i> dosyalarını otomatik geçersiz kılmaması, "
        "dolayısıyla <b>bilinçli yeniden çalıştırma protokolü</b>.",
        BODY,
    ))
    s.append(p("Aşağıdaki snippet, her notebook'un başında bulunan zorunlu setup pattern'idir:", BODY))
    s.append(code_block(
        "import sys\n"
        "from pathlib import Path\n\n"
        "# config.py'yi içeren dizine kadar yukarı çık\n"
        "PROJECT_ROOT = Path.cwd().resolve()\n"
        "while not (PROJECT_ROOT / 'config.py').exists() and PROJECT_ROOT != PROJECT_ROOT.parent:\n"
        "    PROJECT_ROOT = PROJECT_ROOT.parent\n"
        "sys.path.insert(0, str(PROJECT_ROOT))\n\n"
        "import config\n"
        "config.ensure_dirs(config.OUT_<PHASE>_DIR)"
    ))
    s.append(p(
        "Bu pattern, Jupyter'in proje kökünden veya herhangi bir alt klasörden başlatılmasından "
        "bağımsız çalışır — 2026-04-28 denetiminde tüm notebook'lar bu pattern'e geçirilmiştir.",
        BODY,
    ))

    s.append(p("2.2.2. Klasör tamamlanma prensibi", H3))
    s.append(p(
        "Bir klasörde çalışmaya başlandığında o klasördeki tüm notebook'lar tamamlanır ve geri "
        "dönülmez. Notebook sayısı esnektir: 03_water_quality 3 notebook (validate → process → "
        "wqi), 05_discharge 3 notebook (fetch → process → flow_analysis), 14_early_warning 3 "
        "notebook (composite → cascade → validation) içerir. Bu prensip, bir faz tamamlanmadan "
        "bir sonrakine geçmeyi engelleyerek <b>çıktı bütünlüğünü</b> garanti altına alır.",
        BODY,
    ))

    s.append(p("2.2.3. Erken kontrol prensibi (Early Check)", H3))
    s.append(p(
        "Veriyi <b>toplayıp sonradan</b> doğrulamak yerine, her veri çekme hücresinin hemen "
        "ardından kalite kontrol hücresi gelir. Bir API çağrısı bittiğinde shape, NaN oranı, "
        "tarih sınırları ve sentinel değerleri (USGS −999999, NASA POWER −999.0) hemen "
        "raporlanır. Bu yaklaşım, problemleri kaynağında yakalar ve aşağı akış fazlarına bozuk "
        "veri taşımayı engeller.",
        BODY,
    ))

    s.append(p("2.2.4. Önbellekleme (caching)", H3))
    s.append(p(
        "Pahalı API çağrıları <i>data/raw/*.parquet</i> dosyalarına yazılır. Notebook yeniden "
        "çalıştırıldığında cache varsa fetch atlanır. Bu strateji 26 istasyon × 10 yıl × 12 "
        "parametre IV veri çekiminin tek seferlik maliyetini ~3 saatten ~30 saniyeye indirir. "
        "Cache invalidasyonu <b>kasıtlı</b> olarak manueldir: jüri önünde reproduce edilebilir.",
        BODY,
    ))

    s.append(p("2.2.5. Notebook anlatı yapısı", H3))
    s.append(p(
        "Her notebook şu sırayla yapılandırılmıştır: <i>Bu notebook ne yapar?</i> başlığı altında "
        "amaç ve çıktı tablosu → kurulum hücresi → numaralı adımlar (her adım Early Check hücresiyle "
        "biter) → <b>zorunlu Özet/Değerlendirme/Sonraki Adım markdown hücresi</b>. Bu son hücre "
        "bulguları özetler, sınırları kabul eder ve okuyucuyu bir sonraki notebook'a yönlendirir. "
        "Bu disiplin, kodun yalnızca çalışmasını değil <b>düşünme sürecinin izinin</b> belgelenmesini "
        "garanti eder.",
        BODY,
    ))

    s.append(p("2.3. Dil Politikası", H2))
    s.append(p(
        "Kod yapısı (fonksiyon ve değişken adları, dosya yolları) İngilizcedir. Kod yorumları, "
        "docstring'ler ve notebook markdown hücreleri <b>Türkçedir</b>. Bu hibrit yapı, hem "
        "uluslararası kütüphane ekosistemleriyle uyumlu kodu hem de jüri tarafından doğrudan "
        "okunabilir araştırma anlatısını mümkün kılar. 2026-05-12'de yapılan denetimde tutarlılık "
        "için 80 İngilizce yorum satırı Türkçeleştirilmiştir.",
        BODY,
    ))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 3: Veri Kaynakları
# ---------------------------------------------------------------------------

def chapter_3():
    s = []
    s.append(p("Bölüm 3 — Veri Kaynakları", H1))
    s.append(p(
        "Tüm veriler kamuya açık API'lerden çekilir; hiçbir kaynak ücretli abonelik veya "
        "kapalı veri tabanı gerektirmez. Aşağıdaki tablo altı veri kaynağını özetler.",
        BODY,
    ))
    sources = [
        ["USGS NWIS IV", "waterservices.usgs.gov/nwis/iv/", "15-dk sürekli sensör verisi (12 parametre)"],
        ["USGS NWIS Site", "waterservices.usgs.gov/nwis/site/", "İstasyon metadata + series catalog"],
        ["USGS NWIS DV", "waterservices.usgs.gov/nwis/dv/", "Günlük değerler (uzun periyot analiz)"],
        ["NASA POWER", "power.larc.nasa.gov", "Günlük hava: PRECTOTCORR, T2M, T2M_MIN/MAX, RH2M, WS2M, ALLSKY_SFC_SW_DWN"],
        ["EPA ECHO", "echo.epa.gov/.../efservice", "NPDES atık su izinleri, ihlaller, denetimler"],
        ["EPA TRI", "data.epa.gov/efservice/MV_TRI_BASIC_DOWNLOAD", "Yıllık tesis bazlı toksik kimyasal salım"],
        ["EPA Superfund", "frs_rest_services.get_facilities", "CERCLIS/SEMS sahaları"],
        ["USGS WQP", "waterqualitydata.us/data/", "Kesikli lab numuneleri (metaller, besinler, lab pH)"],
        ["OpenAQ", "api.openaq.org/v3/", "PM2.5, NO₂, O₃ hava kalitesi"],
    ]
    s.append(table_block(
        [["Kaynak", "Endpoint", "İçerik"]] + sources,
        col_widths=[3.5 * cm, 6 * cm, 7.5 * cm],
    ))

    s.append(p("3.1. USGS Parametre Kodları", H2))
    s.append(p(
        "USGS, parametreleri 5 haneli kodlarla referanslar. Projemizde 12 parametre kullanılmıştır; "
        "DataFrame kolonlarında her zaman <i>okunabilir isim</i> tercih edilir (örn. <code>00010</code> "
        "yerine <code>Temp_C</code>).",
        BODY,
    ))
    params = [
        ["00010", "Temp_C", "°C", "Fiziksel"],
        ["00300", "DO_mgl", "mg/L", "Çözünmüş oksijen"],
        ["00301", "DO_pct", "%", "DO doygunluk"],
        ["00400", "pH", "—", "Asitlik"],
        ["00095", "Cond_uScm", "µS/cm", "İletkenlik"],
        ["63680", "Turbidity_FNU", "FNU", "Bulanıklık"],
        ["00060", "Flow_cfs", "cfs", "Debi"],
        ["00065", "Gage_ft", "ft", "Su yüksekliği"],
        ["99133", "NO3NO2_mgl", "mg N/L", "Nitrat+nitrit"],
        ["32316", "fDOM_QSU", "QSU", "Floresan organik madde"],
        ["32209", "Chla_ugl", "µg/L", "Klorofil-a"],
        ["00480", "Salinity_ppt", "ppt", "Tuzluluk"],
    ]
    s.append(table_block(
        [["Kod", "İsim (DataFrame)", "Birim", "Kategori"]] + params,
        col_widths=[2.2 * cm, 4 * cm, 2.5 * cm, 6 * cm],
    ))

    s.append(p("3.2. RDB Yanıt Formatı ve <i>seriesCatalog</i>", H2))
    s.append(p(
        "USGS NWIS legacy endpoint'leri <i>tab-delimited RDB</i> formatında yanıt döner. "
        "<code>#</code> ile başlayan satırlar yorumdur. İlk yorumsuz satır kolon başlıkları, "
        "ikinci yorumsuz satır format spesifikasyonu (atlanır), üçüncüden itibaren veri başlar. "
        "<i>seriesCatalogOutput=true</i> parametresi her istasyon-parametre kombinasyonu için "
        "<code>begin_dt</code>, <code>end_dt</code> ve <code>count_nu</code> alanlarını döndürür "
        "— bu sayede zaman serisini indirmeden kapsam ve süre analizi yapılabilir (bkz. Bölüm 4).",
        BODY,
    ))

    s.append(p("3.3. IV Veri Chunking ve 503-Bisection", H2))
    s.append(p(
        "10 yıllık IV verisini tek bir HTTP isteğinde almak güvenilir değildir; sunucu zaman aşımına "
        "veya 503 hatasına düşer. Bu nedenle her istek <b>60 günlük dilimlere</b> bölünür "
        "(<code>FETCH['iv_chunk_days']</code>). Bir dilim 503 dönerse, dilim ortadan ikiye bölünür "
        "(<b>bisection</b>): bozuk tarihler izole edilir ve atlanır, geri kalan veri kurtarılır. "
        "Bu mekanizma 26 istasyon × 12 parametre × 10 yıl boyunca ~%99.7 başarı oranı sağlamıştır.",
        BODY,
    ))

    s.append(p("3.4. Veri Periyotları", H2))
    s.append(p(
        "Üç ana periyot kullanılır: <b>P30D</b> (sadece istasyon keşfi: \"şu an aktif mi?\"), "
        "<b>2014-01-01 → bugün</b> (tüm analiz fazları: ~10 yıl, en az 2 mevsimsel döngü), "
        "<b>60 gün</b> (IV chunk boyutu). 10 yıl şu nedenlerle seçilmiştir: birden fazla "
        "ENSO/PDO iklim döngüsünü kapsar, mevsimsel anomali tespit yöntemlerine sağlam bir baseline "
        "sunar, LSTM/XGBoost için yeterli train/val/test bölümlemesi sağlar.",
        BODY,
    ))

    s.append(p("3.5. Ağ Mesajları Taksonomisi", H2))
    s.append(p(
        "Pipeline genelinde tüm fetch döngüleri 3 katmanlı mesaj taksonomisini izler: "
        "<b>Katman 1 (normal)</b>: <code>[ÖNBELLEK]</code>, <code>✓</code>, <code>⚠</code> — veri "
        "kaybı yok, aksiyon gerekmez. <b>Katman 2 (beklenen geçici olay)</b>: <code>[RETRY n/N]</code>, "
        "<code>[OK]</code> — retry mekanizması çalışıyor, veri sonunda kurtarıldı. "
        "<b>Katman 3 (gerçek hata)</b>: <code>[GERÇEK HATA]</code>, <code>[FAIL]</code>, "
        "<code>[VERİ YOK]</code> — incelenmeli. Bu taksonomi sayesinde jüri herhangi bir fetch çıktısını "
        "tek bakışta yorumlayabilir.",
        BODY,
    ))

    s.append(p("3.6. HTTP Hata Kodu Davranışı", H2))
    http_codes = [
        ["400", "Hemen GERÇEK HATA — retry yok", "Yanlış parametre / tarih"],
        ["401/403", "Hemen GERÇEK HATA — retry yok", "API key / yetki"],
        ["404", "Hemen GERÇEK HATA — retry yok", "Endpoint geçersiz"],
        ["429", "RETRY → <code>Retry-After</code> başlığı kadar bekle", "Rate limit"],
        ["500/502/504", "RETRY × max_retries (exp. backoff)", "Sunucu geçici hatası"],
        ["503 (USGS IV)", "Hemen yükselt → çağıran bisect eder", "Bozuk tarih sinyali"],
        ["503 (EPA/WQP/NASA)", "RETRY × max_retries", "Yüklenme — transient"],
    ]
    s.append(table_block(
        [["Kod", "Davranış", "Anlamı"]] + http_codes,
        col_widths=[3 * cm, 8 * cm, 5 * cm],
    ))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 4: Faz 01 — İstasyon Keşfi
# ---------------------------------------------------------------------------

def chapter_4():
    s = []
    s.append(p("Bölüm 4 — Faz 01: İstasyon Keşfi ve Skorlama", H1))

    s.append(p("4.1. Amaç", H2))
    s.append(p(
        "ABD genelindeki yaklaşık 17.000 USGS sürekli izleme istasyonundan, projemizin "
        "uzun süreli ML pipeline'ı için en uygun <b>10 zincir adayı</b>nı objektif metriklerle "
        "tespit etmek. Bu aşamada henüz veri çekilmez — sadece <i>seriesCatalogOutput</i> "
        "metadata'sı kullanılır.",
        BODY,
    ))

    s.append(p("4.2. 0–100 Skorlama Formülü", H2))
    s.append(p(
        "Her istasyona 4 bileşenli toplam bir skor verilir. Skorun bileşenleri ve gerekçeleri "
        "aşağıdaki tablodadır.",
        BODY,
    ))
    score_table = [
        ["Parametre kapsamı", "60", "min(n_params_solid, 6) × 10", "n_params_solid = 2014-bugün penceresinde ≥2 yıl gözlemi olan parametre sayısı"],
        ["Veri güncelliği", "20", "≤7g → 20; ≤30g → 10; aksi → 0", "Sensör aktif mi?"],
        ["Kapsam derinliği", "10", "min(mean_wq_years, 10) / 10 × 10", "Ortalama parametre başına yıl sayısı"],
        ["Debi kapsamı", "10", "min(flow_years, 10) / 10 × 10", "Hidrolik bağlam"],
    ]
    s.append(table_block(
        [["Bileşen", "Max", "Formül", "Gerekçe"]] + score_table,
        col_widths=[3.5 * cm, 1.2 * cm, 4.5 * cm, 7.8 * cm],
    ))
    s.append(p(
        "Kritik tasarım kararı: <b>n_params_solid</b> sadece \"var olmuş\" değil <b>pencere "
        "örtüşmesi</b> ile hesaplanır. Bu sayede 2024'te kurulmuş tek bir sensör nedeniyle bir "
        "istasyonun skoru yapay olarak şişirilmez. Eğer bir istasyonun <code>n_params_solid = 0</code> "
        "ise skoru sıfırlanır.",
        BODY,
    ))

    s.append(p("4.3. HUC-8 + Watercourse ile Zincir Tespiti", H2))
    s.append(p(
        "İstasyonlar <b>(HUC-8, watercourse)</b> çiftleriyle gruplanır. HUC-8 (Hydrologic Unit "
        "Code, 8 hane) ≈ 700–6.000 km² alana karşılık gelir ve tek isimli nehir veya majör "
        "tributary'ye eşler. Sadece HUC-8 yetmez çünkü aynı havzada farklı tributary'ler "
        "birleşebilir; isim eşleşmesi bu yanlılığı önler.",
        BODY,
    ))
    s.append(p(
        "Watercourse adı USGS isim formatından regex ile çıkarılır: "
        "<code>WATERCOURSE [AT|NR|NEAR] LOCATION, STATE</code>. Örnek: \"ANIMAS RIVER AT DURANGO, CO\" "
        "→ watercourse = \"ANIMAS RIVER\".",
        BODY,
    ))
    s.append(p("HUC kod normalleştirmesi için kritik tuzak:", BODY))
    s.append(code_block(
        "# DOĞRU: önce [:8] sonra zfill\n"
        "huc8 = (df['huc_cd'].fillna('').astype(str)\n"
        "        .str.strip().str[:8].str.zfill(8))\n\n"
        "# YANLIŞ: zfill(12) → [:8] '03050101' → '00000305'\n"
        "# 8 haneli koda 4 sıfır ekler, ilk 8'i alır → kod kayar"
    ))

    s.append(p("4.4. Çıktılar", H2))
    s.extend(fig("02_candidate_fetch/viz_02_station_solid_params.png",
                 "Top-10 zincir adayında her istasyon için 2014–bugün penceresinde "
                 "≥2 yıl veri içeren parametre sayısı. Bu metrik n_params_solid "
                 "tanımının görsel karşılığıdır."))
    s.extend(fig("02_candidate_fetch/viz_01_chain_density_heatmap.png",
                 "Aday zincirlerin yıl × parametre yoğunluk haritası. Final seçilen "
                 "Animas zinciri %90+ yıllarda en az 4 solid parametreyle ön plana çıkar."))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 5: Faz 02 — Zincir Seçimi
# ---------------------------------------------------------------------------

def chapter_5():
    s = []
    s.append(p("Bölüm 5 — Faz 02: Zincir Aday Karşılaştırması ve Final Seçim", H1))

    s.append(p("5.1. Üç Adımlı Seçim Süreci", H2))
    s.append(p(
        "Zincir seçimi metadata-tabanlı tahminden gerçek verili karara üç adımda ilerler:",
        BODY,
    ))
    selection_steps = [
        ["1", "01_sensor_discovery/02_chain_candidate_review", "Top-10 adayda metadata skoru + akış yönü doğrulaması. <b>config'e yazmaz.</b>"],
        ["2", "02_candidate_fetch/01_fetch_candidates", "Top-3 aday zinciri için 26 istasyon × 10 yıl IV çekimi"],
        ["3", "02_candidate_fetch/02_compare_select", "Gerçek 10-yr veri karşılaştırması → final seçim → <code>config.SELECTED_STATIONS</code>"],
    ]
    s.append(table_block(
        [["#", "Notebook", "Görev"]] + selection_steps,
        col_widths=[1 * cm, 6.5 * cm, 9.5 * cm],
    ))
    s.append(p(
        "Bu üçlü ayrım <i>araştırma sürecinin auditlenebilirliği</i> için bilinçli yapılmıştır. "
        "Sadece metadata'ya dayanan bir seçim eksik olurdu; gerçek veri kapsamı bazen metadata'nın "
        "vaat ettiğinden farklı çıkar (sensör kalibrasyon boşlukları, geç başlayan kayıtlar).",
        BODY,
    ))

    s.append(p("5.2. Akış Yönü Doğrulaması: <i>drain_area_va</i>", H2))
    s.append(p(
        "Bir zincirin hidrolojik olarak akış aşağı sıralı olduğunu doğrulamak için "
        "<code>drain_area_va</code> (drenaj alanı, mil²) kullanılır. Akış aşağı istasyonların "
        "drenaj alanı her zaman daha büyüktür (kümülatif toplama). USGS isim sıralaması "
        "(AT/NR LOCATION metni) bazen yanıltıcı olabildiğinden, fiziksel akış yönü doğrulaması "
        "drenaj alanı ile yapılmıştır.",
        BODY,
    ))

    s.append(p("5.3. Final Seçim: Animas Nehri Zinciri (9 İstasyon)", H2))
    s.append(p(
        "10 yıllık gerçek veri karşılaştırması sonunda <b>Animas Nehri</b> zinciri seçilmiştir. "
        "Bu zincir 9 istasyondan oluşur: <b>5 tam WQ istasyonu</b> (en az 1 solid sürekli sensör "
        "parametresi: pH, Cond, Turb, Temp, ya da Flow + WQ kombinasyonu) ve <b>4 flow-only "
        "istasyonu</b> (sadece Flow_cfs ve Gage_ft).",
        BODY,
    ))
    s.append(p(
        "Bu ayrım <code>config.WQ_SENSOR_STATIONS</code> ve <code>config.FLOW_ONLY_STATIONS</code> "
        "listelerinde belgelidir; WQI hesabı sadece WQ istasyonlarında geçerlidir, flow-only "
        "istasyonlarda WQI tasarım gereği NaN'dır.",
        BODY,
    ))

    s.append(p("5.4. <i>config.SELECTED_STATIONS</i>: Birincil ve İkincil Yazıcı", H2))
    s.append(p(
        "Bu liste proje başlangıcında bilinçli olarak boş bırakılmıştır. İki yazıcısı vardır:",
        BODY,
    ))
    s.append(p(
        "<b>(Birincil)</b> <code>02_candidate_fetch/02_compare_select.ipynb</code> — final 9 "
        "istasyonu yazar. <b>(İkincil)</b> <code>03_water_quality/01_validate.ipynb</code> — "
        "gerçek veri yoğunluk kontrolünde &lt; 2 solid parametre kaldıramayan istasyonları "
        "listeden çıkarır. Tüm diğer notebook'lar sadece okur.",
        BODY,
    ))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 6: Faz 03 — Su Kalitesi
# ---------------------------------------------------------------------------

def chapter_6():
    s = []
    s.append(p("Bölüm 6 — Faz 03: Su Kalitesi Verisi (QC, Temizleme, WQI)", H1))
    s.append(p(
        "Faz 03 üç notebook'tan oluşur: <i>01_validate</i> (QC bayrakları), <i>02_process</i> "
        "(gap-fill + maskeleme), <i>03_wqi</i> (Weighted Arithmetic WQI). Çıktılar: "
        "<code>{site}_iv_clean.parquet</code> ve <code>{site}_iv_wqi.parquet</code>.",
        BODY,
    ))

    s.append(p("6.1. Kalite Kontrol Bayrakları", H2))
    qc_flags = [
        ["MISSING", "Eksik okuma (timestamp var, değer NaN)", "Sensör kapalı / iletişim kopuk"],
        ["OUT_OF_RANGE (OOR)", "Fiziksel olarak imkânsız değer", "Donmuş sensör, kalibrasyon hatası"],
        ["FLATLINE", "Pencere içinde sıfır varyans", "Sensör asılı kaldı / biofouling"],
        ["SPIKE", "Pencere medyanından N×MAD üstü", "Elektriksel parazit / kısa süreli anormallik"],
        ["GAP_AFTER", "Bir okumadan sonraki büyük zaman boşluğu", "İletişim kesintisi"],
    ]
    s.append(table_block(
        [["Bayrak", "Tanım", "Tipik neden"]] + qc_flags,
        col_widths=[3.5 * cm, 7 * cm, 6.5 * cm],
    ))

    s.append(p("6.2. Çift Paydalı Bayrak Oran Metriği (Özgün Katkı K1)", H2))
    s.append(p(
        "Sensör doğruluğu metriklerinde payda seçimi sonucu önemli ölçüde etkiler. Toplam "
        "timestamp sayısını payda olarak almak (\"total payda\"), MISSING-ağır istasyonlarda "
        "<b>gerçek sensör problemlerini gizler</b>. Örnek: 09358000 Gage_ft'te %29 gözlenen OOR "
        "oranı, total payda ile %13 olarak hesaplanır ve sensör arızası neredeyse görünmez "
        "hale gelir.",
        BODY,
    ))
    s.append(p(
        "Çözüm: sensör doğruluğu metriklerinde payda <b>gözlenen okumalar</b> "
        "(<code>total - MISSING</code>) olmalıdır. Sadece kapsama/dağılım göstergesinde (yığılmış "
        "bar 100%'e ulaşmalıysa) total payda kullanılır. Pipeline'ın <code>02_process.ipynb</code> "
        "hücresinde iki ayrı dict (<code>flag_matrix_total</code> ve <code>flag_matrix_observ</code>) "
        "kurularak bu ayrım belgelenir.",
        BODY,
    ))
    s.extend(fig("03_water_quality/viz_01_out_of_range_heatmap.png",
                 "OUT_OF_RANGE bayrak oranı heatmap'i (5 WQ istasyonu × parametre). "
                 "Gözlenen-payda metodu sensör arıza imzalarını net biçimde ortaya çıkarır."))

    s.append(p("6.3. Gap-Filling Stratejisi", H2))
    s.append(p(
        "Gap-fill iki parametreli bir karar zincirini izler: <b>kısa boşluklar</b> "
        "(≤ 4 saat = 16 okuma × 15 dk; <code>config.PROCESS['max_interp_readings']</code>) "
        "lineer interpolasyon ile doldurulur. <b>Uzun boşluklar</b> NaN bırakılır — yapay veri "
        "üretiminden kaçınılır. Spike'lar yerinde tutulmaz; kayan-medyan ile değiştirilir "
        "(<code>spike_replace_window = 5</code> → tam pencere 11 okuma).",
        BODY,
    ))

    s.append(p("6.4. PROCESS vs QC: İki Farklı Spike Penceresi", H2))
    s.append(p(
        "Pipeline'da iki farklı spike işlemi vardır ve <b>pencereleri farklıdır</b>: "
        "<code>config.QC['spike_window'] = 8</code> spike <b>tespiti</b> için tam pencere "
        "(Z-skoru), <code>config.PROCESS['spike_replace_window'] = 5</code> spike <b>yerleştirmesi</b> "
        "için yarı-genişlik (pencere = 11 okuma). İki işlem, iki farklı pencere — karıştırılmamalıdır.",
        BODY,
    ))

    s.append(p("6.5. Su Kalitesi Endeksi (WQI)", H2))
    s.append(p(
        "Brown ve arkadaşlarının (1972) <b>Weighted Arithmetic WQI</b> formülasyonu, EPA yüzey "
        "suyu ambient (akar su) eşikleriyle parametrize edilmiştir. WHO içme suyu eşikleri "
        "kullanılmamıştır — doğal nehirlerde mevsimsel bulanıklık normal kabul edilir, içme suyu "
        "eşikleri burada anlamsız uyarı taşırı üretirdi.",
        BODY,
    ))
    s.append(p("Matematiksel formülasyon:", BODY))
    s.append(code_block(
        "# Alt-endeks (her parametre için 0-200 ölçekli)\n"
        "q_i = (V_i / S_i) * 100\n\n"
        "# Ağırlıklı toplam\n"
        "WQI = Σ (w_i * q_i) / Σ w_i\n\n"
        "Burada:\n"
        "  V_i = i-inci parametrenin gözlenen değeri\n"
        "  S_i = i-inci parametrenin EPA ambient eşiği (config.WQI_STANDARDS)\n"
        "  w_i = i-inci parametrenin ağırlığı (config.WQI_WEIGHTS)"
    ))
    s.append(p(
        "Kategoriler <code>config.WQI_CATEGORIES</code>'te tanımlıdır: <i>Çok İyi</i> (≤25), "
        "<i>İyi</i> (25–50), <i>Orta</i> (50–75), <i>Kötü</i> (75–100), <i>Olay/Storm Bandı</i> "
        "(&gt;100). WQI üst sınırı <code>WQI_MAX = 200</code> ile sınırlanır; hesap için en az "
        "<code>WQI_MIN_PARAMS = 2</code> parametre gerekir.",
        BODY,
    ))
    s.extend(fig("03_water_quality/viz_06_wqi_category_distribution.png",
                 "WQI kategori dağılımı (5 WQ istasyonu, 10-yıl). Storm bandı (>100) "
                 "olaylarının nadirliği EPA ambient eşiklerinin kalibrasyon başarısını gösterir."))
    s.extend(fig("03_water_quality/viz_07_wqi_timeseries.png",
                 "WQI zaman serisi — mevsimsel salınım ve olay tepe noktaları."))
    s.extend(fig("03_water_quality/viz_04_gold_king_wave.png",
                 "Gold King Mine olayı (5 Ağustos 2015) sırasında çoklu parametre eş zamanlı "
                 "tepe — iletkenlik ve bulanıklık sıçraması nehir aşağı yayılırken görülebilir."))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 7: Faz 04 — Hava
# ---------------------------------------------------------------------------

def chapter_7():
    s = []
    s.append(p("Bölüm 7 — Faz 04: Hava Verisi (NASA POWER)", H1))

    s.append(p("7.1. Veri Kaynağı ve Parametreler", H2))
    s.append(p(
        "NASA POWER (Prediction Of Worldwide Energy Resources) global ölçekli reanalysis "
        "verisini ücretsiz API ile sunar. Projemizde 9 istasyon × 2014-bugün için günlük "
        "çözünürlüklü meteoroloji çekilmiştir. Sentinel değer: <code>-999.0</code> (USGS'in "
        "<code>-999999</code>'undan ayrı tutulması gerekir).",
        BODY,
    ))
    nasa_params = [
        ["PRECTOTCORR", "precip_mm", "Düzeltilmiş günlük yağış (mm)"],
        ["T2M", "temp_C", "2 metre günlük ortalama sıcaklık (°C)"],
        ["T2M_MIN", "temp_min_C", "Günlük min sıcaklık"],
        ["T2M_MAX", "temp_max_C", "Günlük max sıcaklık"],
        ["RH2M", "rh_pct", "Bağıl nem (%)"],
        ["WS2M", "wind_mps", "Rüzgar hızı (m/s)"],
        ["ALLSKY_SFC_SW_DWN", "shortwave_MJm2", "Kısa dalga güneş radyasyonu"],
    ]
    s.append(table_block(
        [["NASA kodu", "DataFrame ismi", "Açıklama"]] + nasa_params,
        col_widths=[5 * cm, 4 * cm, 8 * cm],
    ))

    s.append(p("7.2. Türetilmiş Özellikler", H2))
    s.append(p(
        "Ham hava verisinden anomali tespiti ve sebep atribüsyonu için kritik türev özellikler "
        "üretilir:",
        BODY,
    ))
    derived = [
        ["precip_7d_sum", "7 gün toplam yağış", "Storm event imzası"],
        ["precip_30d_sum", "30 gün toplam yağış", "Antecedent moisture / kuraklık göstergesi"],
        ["temp_7d_anomaly", "7g ortalama − iklimoloji", "Sıcak/soğuk dalga"],
        ["snow_melt", "Önceki gün kar + bugün T &gt; 2°C → 1", "Kar erimesi flag"],
    ]
    s.append(table_block(
        [["Özellik", "Tanım", "Sebep atıf rolü"]] + derived,
        col_widths=[3.5 * cm, 6 * cm, 7.5 * cm],
    ))
    s.append(p(
        "Pencere parametreleri <code>config.WEATHER_PROCESS</code>'te tanımlıdır: "
        "<code>rolling_short = 7</code>, <code>rolling_long = 30</code>, "
        "<code>snow_melt_thresh = 2.0</code>°C, <code>max_interp_days = 3</code>.",
        BODY,
    ))

    s.append(p("7.3. Veri Boşlukları ve Gap-Fill", H2))
    s.append(p(
        "Günlük veride 3 günden kısa boşluklar lineer interpolasyon ile doldurulur. Daha uzun "
        "boşluklar NaN bırakılır. NASA POWER tipik olarak ~%99 kapsama sağlar; sentinel değerler "
        "doldurma öncesi NaN'a çevrilir.",
        BODY,
    ))
    s.extend(fig("04_weather/viz_03_gold_king_context.png",
                 "Gold King olayı (Ağustos 2015) hava bağlamı — yağış, sıcaklık ve antecedent "
                 "moisture o tarihte düşüktü, dolayısıyla AMD deşarjını fırtınadan ayırt etmek "
                 "kolaydır."))
    s.extend(fig("04_weather/viz_04_station_climate_gradient.png",
                 "9 istasyonun yıllık ortalama yağış ve sıcaklık gradyanı (Silverton dağ → "
                 "Farmington çöl) — iklim çeşitliliği rejim-duyarlı yöntemleri zorunlu kılar."))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 8: Faz 05 — Debi
# ---------------------------------------------------------------------------

def chapter_8():
    s = []
    s.append(p("Bölüm 8 — Faz 05: Debi (Discharge) ve Akış Süresi Analizi", H1))

    s.append(p("8.1. Veri Kaynağı: USGS DV", H2))
    s.append(p(
        "Debi analizinde günlük değerler (DV) tercih edilmiştir; 15 dakikalık IV verisi "
        "10 yıllık zaman serisi analizleri için aşırı detaylı ve hesaplama açısından maliyetlidir. "
        "DV verisi rolling istatistikler ve cross-correlation analizleri için optimal "
        "çözünürlüktür.",
        BODY,
    ))

    s.append(p("8.2. Mevsimsel Rejim Tanımı", H2))
    s.append(p(
        "Animas havzasında üç mevsimsel rejim tanımlıdır ve <code>config.SEASONAL_REGIMES</code>'te "
        "yer alır:",
        BODY,
    ))
    regimes = [
        ["Kar erimesi (Snowmelt)", "Mart–Haziran", "Debi tepe, sıcaklık yükselişi"],
        ["Muson (Monsoon)", "Temmuz–Eylül", "Yaz fırtınaları, ani yağış pikleri"],
        ["Taban akışı (Base flow)", "Ekim–Şubat", "Düşük debi, kar birikimi"],
    ]
    s.append(table_block(
        [["Rejim", "Aylar", "Karakteristik"]] + regimes,
        col_widths=[5 * cm, 4 * cm, 8 * cm],
    ))
    s.append(p(
        "Rejim ataması <code>config.assign_regime(month)</code> ile yapılır; bu fonksiyon tüm "
        "downstream fazlar tarafından kullanılır.",
        BODY,
    ))

    s.append(p("8.3. Cross-Correlation ile Travel Time Tespiti", H2))
    s.append(p(
        "Yukarı (upstream) ve aşağı (downstream) istasyon çiftleri arasındaki <b>akış süresi</b> "
        "(travel time / lag), Spearman cross-correlation function (CCF) ile hesaplanır. Her gün "
        "için aşağı istasyondaki sinyalin yukarı istasyondaki sinyalle hangi gecikmede en iyi "
        "ilişkili olduğu bulunur. Bu lag değerleri Faz 14 kaskad alarm motoruna girer.",
        BODY,
    ))
    s.append(code_block(
        "from scipy.stats import spearmanr\n"
        "import numpy as np\n\n"
        "def cross_correlation_lag(upstream, downstream, max_lag_hours=72):\n"
        "    # 72 saatlik pencere içinde her saatlik kaymada Spearman r hesapla\n"
        "    lags = range(0, max_lag_hours + 1)\n"
        "    correlations = []\n"
        "    for lag in lags:\n"
        "        shifted = downstream.shift(-lag)\n"
        "        valid = ~(upstream.isna() | shifted.isna())\n"
        "        if valid.sum() < 100:\n"
        "            correlations.append(np.nan)\n"
        "            continue\n"
        "        r, _ = spearmanr(upstream[valid], shifted[valid])\n"
        "        correlations.append(r)\n"
        "    return lags, correlations  # peak lag = travel time tahmini"
    ))
    s.extend(fig("05_discharge/viz_03_cross_correlation.png",
                 "Yukarı–aşağı istasyon çiftleri için Spearman CCF eğrileri. Her eğrinin "
                 "tepe gecikmesi (peak lag) o çiftin tahmini travel time'ıdır."))
    s.extend(fig("05_discharge/viz_03_travel_time_map.png",
                 "Animas zincirinde kümülatif travel time haritası — bir kaynaktan başlayan "
                 "olayın aşağıdaki her istasyona kaç saat sonra ulaşacağı."))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 9: Faz 06 — Hava Kalitesi
# ---------------------------------------------------------------------------

def chapter_9():
    s = []
    s.append(p("Bölüm 9 — Faz 06: Hava Kalitesi (OpenAQ)", H1))
    s.append(p(
        "OpenAQ küresel hava kalitesi API'si üzerinden PM2.5, NO₂ ve O₃ ölçümleri çekilir. "
        "Hava kalitesi su kalitesiyle <b>dolaylı</b> ilişkilidir: orman yangını dumanından "
        "kuru çökeltme, atmosferik azot girdisi, partikül madde ile yüzey akışı kirletici "
        "transportu. Bu nedenle düşük ağırlıkla EDA'ya dahil edilmiştir.",
        BODY,
    ))

    s.append(p("9.1. Veri Mevcudiyeti", H2))
    s.append(p(
        "Animas zinciri kırsal alandadır; en yakın OpenAQ istasyonu Durango'da kısıtlı sürelidir. "
        "Bu nedenle hava kalitesi sinyali tüm zincirde tek bir referans istasyondan türetilir "
        "ve istasyonlara mesafeye göre kullanılır.",
        BODY,
    ))
    s.extend(fig("06_air_quality/viz_01_availability.png",
                 "OpenAQ veri kapsama matrisi — istasyon × yıl × parametre. Bu kaynak "
                 "EDA'da düşük ağırlıkla kullanılır."))

    s.append(p("9.2. Cross-Source Korelasyon", H2))
    s.extend(fig("06_air_quality/viz_03_crosscorr.png",
                 "PM2.5 ve su kalitesi parametreleri arasında lag CCF — anlamlı kısa süreli "
                 "ilişki çoğunlukla bulunamadı; uzun mevsimsel ilişki orman yangını sezonunda "
                 "(Temmuz-Eylül) belirginleşiyor."))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 10: Faz 07 — Kirlilik Kaynakları
# ---------------------------------------------------------------------------

def chapter_10():
    s = []
    s.append(p("Bölüm 10 — Faz 07: Kirlilik Kaynakları (NPDES, TRI, Superfund)", H1))
    s.append(p(
        "Üç EPA veri tabanı, sürekli sensör anomalilerine <b>\"kim, ne zaman, ne kadar deşarj etti?\"</b> "
        "sorusuna yanıt verir. Bu kaynaklar sebep atribüsyonunun (Faz 11) <i>doğrudan kanıt</i> "
        "katmanını oluşturur.",
        BODY,
    ))

    s.append(p("10.1. EPA ECHO NPDES", H2))
    s.append(p(
        "NPDES (National Pollutant Discharge Elimination System), endüstriyel ve belediye atık su "
        "deşarj izinlerini, ihlalleri ve denetimleri kaydeder. ECHO API üzerinden tesis listesi, "
        "deşarj limitleri ve <i>quarterly compliance status</i> (uyum durumu) çekilir.",
        BODY,
    ))

    s.append(p("10.2. EPA TRI (Toxics Release Inventory)", H2))
    s.append(p(
        "TRI, tesislerin yıllık olarak rapor ettiği toksik kimyasal salımlarını listeler. Animas "
        "havzasında madencilik, eritme ve enerji tesisleri yıllık metal salımlarını burada beyan "
        "eder.",
        BODY,
    ))
    s.append(p("Doğru endpoint kullanımı:", BODY))
    s.append(code_block(
        "# DOĞRU: MV_TRI_BASIC_DOWNLOAD materialized view (tek istek tüm bilgi)\n"
        "url = f\"{EPA_TRI_URL}MV_TRI_BASIC_DOWNLOAD/YEAR/{year}/ST/{state}/JSON\"\n\n"
        "# Kimyasal isim sütunu: CHEMICAL veya CAS_CHEM_NAME\n"
        "metals = df[df['CHEMICAL'].str.contains('|'.join(METAL_NAMES), case=False)]\n\n"
        "# Veri yılları: 1987-2024 mevcut. 2025 henüz yayımlanmadı (tahminen Ekim 2025).\n"
        "# Boş yıl API'den [] döner — tqdm sessizce atlar."
    ))

    s.append(p("10.3. EPA Superfund (CERCLIS / SEMS)", H2))
    s.append(p(
        "Superfund, EPA tarafından temizlik gerektiren ciddi kirlilik sahalarının listesidir. "
        "Gold King Mine 2016'da Superfund sahası ilan edilmiştir.",
        BODY,
    ))
    s.append(p("FRS API çağrı dikkat noktası:", BODY))
    s.append(code_block(
        "# DOĞRU: SEMS (CERCLA/NPL Superfund)\n"
        "params = {'program_acronym': 'SEMS', 'state': 'CO', ...}\n\n"
        "# YANLIŞ: SF — bu tüm EPA kayıtlı tesisler demek, çok geniş\n\n"
        "# Timeout: 25s (nbconvert 600s cell limit'ini aşmamak için)\n"
        "FRS_TIMEOUT = 25"
    ))
    s.extend(fig("07_pollution_sources/viz_02_tri_annual_releases.png",
                 "Animas havzasında 2014–2024 yıllık tesis bazlı metal salımı (TRI). "
                 "Madencilik tesisleri Zn, Pb, Cu, As'in baş kaynağıdır."))
    s.extend(fig("07_pollution_sources/viz_03_compliance_timeline.png",
                 "NPDES quarterly compliance timeline — Significant Noncompliance (SNC) "
                 "dönemleri Faz 11 compliance_concern kategorisinin tetikleyicisidir."))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 11: Faz 08 — Lab Örnekleri
# ---------------------------------------------------------------------------

def chapter_11():
    s = []
    s.append(p("Bölüm 11 — Faz 08: Kesikli Lab Metal Örnekleri (USGS WQP)", H1))

    s.append(p("11.1. Neden Lab Numuneleri?", H2))
    s.append(p(
        "Sürekli sensörler (IV) iletkenlik ve bulanıklık ölçer ama <b>spesifik metalleri (Zn, Pb, "
        "As, Cu, Cd) doğrudan ölçemez</b>. Madencilik kaynaklı asit maden drenajı (AMD) iletkenlik "
        "artışına yol açar — fakat bu iletkenlik artışının gerçekten metal mi yoksa başka bir iyon "
        "kaynağı mı olduğu sürekli sensörden anlaşılamaz.",
        BODY,
    ))
    s.append(p(
        "USGS Water Quality Portal (WQP) verisi bu boşluğu doldurur. Saha numuneleri laboratuvar "
        "analizine tabi tutulur; çözünmüş ve toplam metaller, nitrat, fosfor, sediman ve lab pH "
        "değerleri raporlanır.",
        BODY,
    ))

    s.append(p("11.2. EPA Aquatic Life Criteria", H2))
    s.append(p(
        "Akuatik yaşam için ABD EPA tarafından belirlenen iki tip eşik vardır: <b>CMC (Criterion "
        "Maximum Concentration / akut)</b> — kısa süreli maruz kalma sınırı; <b>CCC (Criterion "
        "Continuous Concentration / kronik)</b> — uzun süreli maruz kalma sınırı. Aşağıdaki "
        "tablo <code>config.EPA_AQUATIC_LIFE_CRITERIA</code>'da tanımlı 5 metalin eşik değerlerini "
        "özetler.",
        BODY,
    ))
    epa_thresholds = [
        ["Zn (Çinko)", "120", "120", "AMD ana imzası"],
        ["Cu (Bakır)", "13", "9", "Düşük eşik, balıklara akut"],
        ["Pb (Kurşun)", "65", "2.5", "CCC çok düşük"],
        ["Cd (Kadmiyum)", "2.0", "0.25", "Çok düşük CCC — censoring sorun"],
        ["As (Arsenik)", "340", "150", "Doğal taban + AMD"],
    ]
    s.append(table_block(
        [["Metal", "CMC (µg/L)", "CCC (µg/L)", "Hidrolojik anlam"]] + epa_thresholds,
        col_widths=[3.5 * cm, 3 * cm, 3 * cm, 7.5 * cm],
    ))

    s.append(p("11.3. Sansürlü (Censored) Veri Sorunu", H2))
    s.append(p(
        "Lab sonuçları bazen <b>detection limit (DL)</b> altında raporlanır: \"&lt; 0.5 µg/L\". "
        "Bu numuneler için yaygın pratik <code>DL/2</code> imputation'dır. Ancak Cd gibi düşük "
        "eşikli metaller için DL/2 değeri CCC eşiğini aşabilir:",
        BODY,
    ))
    s.append(p(
        "<b>Cd örneği:</b> DL = 5 µg/L → DL/2 = 2.5 µg/L &gt; CCC = 0.25 µg/L. Yani bir lab "
        "sonucu \"Cd tespit edilemedi\" demesine rağmen DL/2 değeri eşiği aşar; bu bir "
        "<b>sansür artefaktı</b>dır, gerçek bir aşım değildir.",
        QUOTE,
    ))
    s.append(p(
        "Faz 11 <code>lab_confirmed</code> kategorisi bu yanıltıcı durumu önlemek için "
        "<code>~wqp['is_censored']</code> filtresi uygular: sadece censoring-dışı numuneler "
        "doğrudan kanıt sayılır.",
        BODY,
    ))
    s.extend(fig("08_water_samples/viz_02_metals_chain_timeseries.png",
                 "5 metal × 5 WQ istasyonu lab zaman serisi. Gold King 2015 sonrası Zn ve Cu "
                 "zirveleri belirgindir; sansürlü değerler farklı işaretlenmiştir."))
    s.extend(fig("08_water_samples/viz_03_exceedance_heatmap.png",
                 "EPA CCC eşik aşımı heatmap'i (istasyon × metal × yıl). Sansürlü değerler "
                 "filtrelendiğinde gerçek aşım örüntüsü görülür."))
    s.extend(fig("08_water_samples/viz_03_gold_king_event.png",
                 "Gold King olayı ±30 gün penceresinde lab metal konsantrasyonları — "
                 "olayı izleyen haftalarda Zn ve Cu ölçümleri CCC eşiklerini birden fazla "
                 "katı aşmıştır."))

    s.append(p("11.4. Chronic Baseline Detection (notebook 04, 2026-05-20)", H2))
    s.append(p(
        "Faz 10 anomali yöntemleri <i>change-detection</i> paradigmasında çalıştığı için "
        "<b>kronik</b> kirlilik (sürekli yüksek baseline) anomali olarak görünmez. Animas zincirinde "
        "sansürsüz lab numuneler — <b>Cadmium %78 EPA CCC aşımı</b>, Lead %60, Copper %47, "
        "Zinc %41 — bu kategoriye girer. Helsel & Hirsch (2002) \"Statistical Methods in Water "
        "Resources\" change vs state detection ayrımını net biçimde tanımlar.",
        BODY,
    ))
    s.append(p(
        "<code>04_chronic_baseline.ipynb</code> her (site, metal, gün) için 180g rolling pencerede:",
        BODY,
    ))
    s.append(code_block(
        "# Pencerede en az 3 sansürsüz numune varsa:\n"
        "if n_uncensored_samples >= 3:\n"
        "    median_val = median(window_samples)\n"
        "    exc_pct    = mean(window_samples > CCC) * 100\n"
        "    if (median_val > CCC * 1.5) OR (exc_pct >= 50):\n"
        "        chronic_impaired = True\n\n"
        "# Çıktı: chronic_state.parquet (22,615 satır = 5 site × 4,523 gün)\n"
        "# Site×gün chronic_impaired=True: 3,828 (16.9%)"
    ))
    s.append(p(
        "<b>Faz 11 entegrasyon:</b> <code>chronic_impaired</code> kategorisi CAUSE_ORDER'da "
        "<code>lab_confirmed</code>'in hemen sonrasına eklendi (akut > kronik > permit). "
        "Faz 14 alarm motoru cause_boost=18 ile otomatik tanır (sıfır kod değişikliği). "
        "Sonuç: 370 anomali günü <code>unknown</code>'dan <code>chronic_impaired</code>'a "
        "taşındı; alarm timeline'da bu günler Acil Durum eşiğine yakın seviyelere çıktı.",
        BODY,
    ))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 12: Faz 09 — Birleşik EDA
# ---------------------------------------------------------------------------

def chapter_12():
    s = []
    s.append(p("Bölüm 12 — Faz 09: Birleşik Keşifsel Veri Analizi", H1))

    s.append(p("12.1. <i>unified_daily</i> Birleşik Tablo", H2))
    s.append(p(
        "Altı veri kaynağı (su kalitesi, hava, debi, hava kalitesi, kirlilik, lab) istasyon × gün "
        "indeksinde tek bir <code>unified_daily</code> tablosunda birleştirilir. Boyutlar: "
        "<b>37.230 satır × 73 kolon</b>. Bu tablo Faz 10–14'ün ortak girdisidir.",
        BODY,
    ))

    s.append(p("12.2. EDA Notebook Yapısı (4 Notebook)", H2))
    eda_nb = [
        ["01_unified_daily", "6 kaynak → unified table", "Birleştirme + kapsam matrisi"],
        ["02_univariate_eda", "Tek değişken dağılım + kaskad + mevsimsellik", "Yıllık trend, boxplot"],
        ["03_cross_source_correlations", "Spearman heatmap + lag CCF + rolling corr", "Kaynaklar arası ilişki"],
        ["04_event_studies", "Olay zoom: Gold King + storm + rejim + lab doğrulama", "Faz 10/11 ground-truth temeli"],
    ]
    s.append(table_block(
        [["Notebook", "Görev", "Kilit çıktı"]] + eda_nb,
        col_widths=[5 * cm, 6 * cm, 6 * cm],
    ))

    s.append(p("12.3. Cross-Source Spearman Korelasyon", H2))
    s.append(p(
        "Spearman ρ (rank-based) tercih edilmiştir çünkü hidrolojik değişkenler nadiren normal "
        "dağılır ve uç değerlere karşı dayanıklı olunması istenir. Heatmap, kaynaklar arası "
        "<b>monotonik ilişkileri</b> ortaya koyar.",
        BODY,
    ))
    s.extend(fig("09_eda/viz_08_station_correlation_heatmap.png",
                 "Zincir boyunca istasyonlar arası Spearman korelasyon heatmap'i. "
                 "Komşu istasyonlar arasında 0.7+ korelasyon hidrolojik bağlantının kanıtıdır."))

    s.append(p("12.4. Lag Cross-Correlation Function (CCF)", H2))
    s.append(p(
        "Yağış sinyali ile bulanıklık tepkisi arasındaki gecikme veya yukarı istasyon "
        "iletkenlik sinyalinin aşağıdaki tepkisi gibi <b>zaman gecikmeli ilişkiler</b> CCF ile "
        "ölçülür. Bu analiz Faz 14 kaskad alarm motorunun travel-time tahminini destekler.",
        BODY,
    ))
    s.extend(fig("09_eda/viz_09_weather_wq_lag.png",
                 "Yağış → WQI lag CCF eğrileri. Tepe gecikmeleri (peak lags) genelde 1-3 gün "
                 "civarında — havzanın hidrolojik tepki süresini gösterir."))

    s.append(p("12.5. Olay Çalışmaları (Event Studies)", H2))
    s.append(p(
        "Dört ana olay/rejim için derin inceleme yapılmıştır: 2015 Gold King Mine, 2025 Ekim "
        "storm, çoklu yıl kar erimesi (2016, 2017, 2019), 2018 kuraklığı. Bu olaylar Faz 10 "
        "anomali tespiti ve Faz 11 sebep atribüsyonu için <b>ground-truth referans seti</b> "
        "oluşturur.",
        BODY,
    ))
    s.extend(fig("09_eda/viz_12_gold_king_event_2015.png",
                 "Gold King Mine 2015 — çoklu parametre × çoklu istasyon olay zoom. "
                 "İletkenlik ve bulanıklık yukarı istasyonda önce, aşağıda 8-24 saat sonra tepe "
                 "yapar — kaskad sinyal yayılımının görsel kanıtı."))
    s.extend(fig("09_eda/viz_13_storm_event_signatures.png",
                 "Storm event imzaları — yağış öncülü, debi artışı, bulanıklık piki "
                 "karakteristik üçlüsü çoklu olayda tekrarlanır."))
    s.extend(fig("09_eda/viz_15_wqp_lab_validation.png",
                 "WQP lab numuneleri ile IV iletkenlik karşılaştırması — yüksek iletkenlik "
                 "günlerinde metal konsantrasyonlarının da yüksek olması AMD imzasını doğrular."))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 13: Faz 10 — Anomali Tespiti
# ---------------------------------------------------------------------------

def chapter_13():
    s = []
    s.append(p("Bölüm 13 — Faz 10: Anomali Tespiti (Beş Yöntem + Validasyon)", H1))

    s.append(p("13.1. Yöntem Hiyerarşisi", H2))
    s.append(p(
        "Tek bir anomali yönteminin tüm anomali tiplerini yakalaması mümkün değildir. Pipeline "
        "üç tamamlayıcı yöntem kullanır:",
        BODY,
    ))
    methods = [
        ["Robust-Z (Birincil)", "Univariate, rejim-aware, MAD-based", "thr=3.5", "Sapma genliği"],
        ["Isolation Forest (Tamamlayıcı)", "Multivariate, rare-extreme", "contamination=0.01", "Olağandışı kombinasyon"],
        ["Mahalanobis (Multivariate)", "Per-rejim kovaryans, chi²", "α=0.01", "Joint imzalar"],
    ]
    s.append(table_block(
        [["Yöntem", "Tip", "Eşik", "Yakaladığı"]] + methods,
        col_widths=[4.5 * cm, 5 * cm, 3 * cm, 4.5 * cm],
    ))

    s.append(p("13.2. Rejim-Duyarlı Robust-Z (Özgün Katkı K2)", H2))
    s.append(p(
        "Klasik Z-skoru ortalama ve standart sapma kullanır; uç değerler bu istatistikleri kendi "
        "etkileri altına alır (bozar). <b>Robust-Z</b> bunun yerine medyan ve <i>Median Absolute "
        "Deviation</i> (MAD) kullanır:",
        BODY,
    ))
    s.append(code_block(
        "# Per-rejim (3 mevsim) ayrı baseline:\n"
        "for regime in ['Kar erimesi', 'Muson', 'Taban akışı']:\n"
        "    mask = df['regime'] == regime\n"
        "    median = df.loc[mask, param].median()\n"
        "    mad = np.median(np.abs(df.loc[mask, param] - median))\n"
        "    # MAD → std dönüşümü için 1.4826 (Gauss yaklaşımı)\n"
        "    robust_z = (df.loc[mask, param] - median) / (1.4826 * mad)\n"
        "    df.loc[mask, 'robust_z'] = robust_z\n\n"
        "# Anomali bayrağı: |robust_z| > 3.5\n"
        "df['rz_flag'] = (df['robust_z'].abs() > 3.5).astype(int)"
    ))
    s.append(p(
        "<b>Log-transform Turbidity:</b> Bulanıklık dağılımı log-normaldir; ham Turbidity üzerinde "
        "MAD yöntemi %13 false positive (FP) verir. <code>log10(1 + Turbidity)</code> dönüşümü "
        "sonrasında FP oranı %2.67'ye düşer. <code>config.LOG_TRANSFORM_PARAMS</code> bu "
        "dönüşümün uygulandığı parametre listesini tutar.",
        BODY,
    ))

    s.append(p("13.3. Isolation Forest", H2))
    s.append(p(
        "sklearn'ün <code>IsolationForest</code>'i, anomalileri <b>rastgele ağaçlarla kısa "
        "yollarla izole edilebilen noktalar</b> olarak tanımlar. 7 özellik kullanılır: Cond, "
        "pH, Turb, Temp, Flow, regime (one-hot), precip_7d.",
        BODY,
    ))
    s.append(p(
        "<b>Şaşırtıcı bulgu:</b> 10 ground-truth event üzerinde Robust-Z recall %70.7 iken IF "
        "recall %0'dır. Bunun nedeni IF'nin altta yatan varsayımının ihlali: IF <i>seyrek "
        "ekstrem</i> arar, ancak proje verisindeki storm event'leri kümelenmiş ve yıllık "
        "tekrarlayandır — yani IF için \"rare\" değildirler. IF bu nedenle düşük ağırlıkla "
        "tutulur ve <b>drift / novel pattern</b> tespiti için tamamlayıcı rolde çalışır.",
        QUOTE,
    ))

    s.append(p("13.4. Per-Rejim Mahalanobis Mesafesi (Özgün Katkı K3)", H2))
    s.append(p(
        "Mahalanobis mesafesi çok değişkenli (multivariate) bir nokta için tanımlıdır:",
        BODY,
    ))
    s.append(code_block(
        "# Per-rejim ortalama vektör μ ve kovaryans matrisi Σ\n"
        "for regime, group in df.groupby('regime'):\n"
        "    X = group[features].dropna()\n"
        "    mu = X.mean().values\n"
        "    sigma = np.cov(X.T)\n"
        "    sigma_inv = np.linalg.pinv(sigma)\n\n"
        "    # Her satır için: D² = (x - μ)ᵀ Σ⁻¹ (x - μ)\n"
        "    diff = X.values - mu\n"
        "    d_squared = np.einsum('ij,jk,ik->i', diff, sigma_inv, diff)\n\n"
        "    # Chi-kare dağılımı, df = #features\n"
        "    from scipy.stats import chi2\n"
        "    threshold = chi2.ppf(1 - 0.01, df=len(features))\n"
        "    flag = d_squared > threshold"
    ))
    s.append(p(
        "<b>Neden per-rejim?</b> Kar erimesi rejiminde iletkenlik düşük + debi yüksek normaldir. "
        "Taban akışında ise iletkenlik yüksek + debi düşük normaldir. Tek bir genel kovaryans "
        "matrisi bu rejim-içi normal örüntüleri \"normal\" olarak kabul edemez. Per-rejim "
        "kovaryans, gerçek joint imzaları (örn. <b>Cond↑ + pH↓</b> — asit maden drenajı imzası) "
        "açığa çıkarır.",
        BODY,
    ))

    s.append(p("13.5. Yöntem Karşılaştırması: 10 Ground-Truth Event", H2))
    s.append(p(
        "EDA fazında belirlenen 10 olay (Gold King 2015, çoklu kar erimesi, monsoon, "
        "kuraklık, storm) üzerinde recall karşılaştırması:",
        BODY,
    ))
    s.extend(fig("10_anomaly_detection/viz_03_event_hit_matrix.png",
                 "Olay × yöntem hit matrisi — yöntemlerin tamamlayıcılığını gösterir. "
                 "Bazı olaylar sadece Mahalanobis tarafından yakalanır."))
    s.extend(fig("10_anomaly_detection/viz_04_method_comparison_3way.png",
                 "Üç yöntemin recall + precision karşılaştırması. Robust-Z birincil "
                 "seçim olmasına rağmen Mahalanobis joint imzaları yakalamada üstündür."))

    s.append(p("13.6. Robust-Z Drought'u Neden Kaçırır?", H2))
    s.append(p(
        "Robust-Z <b>nokta sapmaları</b> ölçer, sürekli düşük durumları değil. Uzun süreli "
        "kuraklık, hem baseline'a girer (medyan kayar), hem de günlük sapmalar büyümez. Bu "
        "nedenle drought Faz 10 yöntemleriyle yakalanamaz; Faz 11'de <code>drought_candidate</code> "
        "<b>sustained-state detector</b> bu boşluğu doldurur (bkz. Bölüm 14).",
        BODY,
    ))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 14: Faz 11 — Sebep Atribüsyonu
# ---------------------------------------------------------------------------

def chapter_14():
    s = []
    s.append(p("Bölüm 14 — Faz 11: Sebep Atribüsyonu (12 Kategorili Çerçeve)", H1))

    s.append(p("14.1. Tasarım Felsefesi: Tespit vs. Atribüsyon Ayrımı", H2))
    s.append(p(
        "Bir <b>anomalinin tespiti</b> ile <b>sebebinin atribüsyonu</b> bu pipeline'da iki ayrı "
        "fazdır. Tek bir model her ikisini yapamaz: tespit istatistiksel sapmayı arar, atribüsyon "
        "ise <i>nedensel kanıt zincirini</i> kurar. Faz 11 hiyerarşik kural-tabanlı bir "
        "çerçevedir; her kural jüri tarafından tartışılabilir ve eşikler "
        "<code>RULES</code> dict'i içinde belgelidir.",
        BODY,
    ))

    s.append(p("14.2. CAUSE_ORDER Hiyerarşisi (5 Katman, 12 Kategori)", H2))
    cause_categories = [
        ["1", "lab_confirmed", "Doğrudan kanıt (akut)", "WQP CCC aşımı ±7g, non-censored"],
        ["2", "chronic_impaired", "Kronik durum", "180g rolling WQP CCC × 1.5 aşım (Faz 08/04)"],
        ["3", "compliance_concern", "Doğrudan kanıt", "NPDES SNC quarter ≤25km + storm aktif değil"],
        ["4", "point_source", "Doğrudan kanıt", "Cond↑+pH↓ joint imza, precip düşük"],
        ["5", "snowmelt", "Meteorolojik", "Kar erimesi rejim + snow_melt_nbh|high_flow_nbh"],
        ["6", "storm", "Meteorolojik", "precip rejim-95p üstü VEYA high_flow_nbh"],
        ["7", "industrial_release", "Yardımcı", "TRI high release yıl + Cond yükselişi"],
        ["8", "drought", "Yardımcı", "Sustained low-flow 30g ≥15g VEYA flow_z &lt; -0.7"],
        ["9", "algal_bloom", "Yardımcı", "temp_anomaly + low_flow, Muson/Taban"],
        ["10", "freezing_breakup", "Yardımcı", "Taban + temp_min&lt;-5 + high_flow"],
        ["11", "sensor_drift", "Kapsam dışı", "Mann-Kendall |tau|&gt;0.5"],
        ["12", "unknown", "Kapsam dışı", "Yukarıdakilerin hiçbiri"],
    ]
    s.append(table_block(
        [["#", "Kategori", "Katman", "Tetikleyici"]] + cause_categories,
        col_widths=[1 * cm, 3.7 * cm, 3.3 * cm, 9 * cm],
    ))
    s.append(p(
        "<b>Helsel & Hirsch (2002) Change vs State Detection:</b> Faz 10 anomali yöntemleri "
        "(Robust-Z, Mahalanobis, IsolationForest) <i>change-detection</i> paradigmasındadır — "
        "ortalamadan sapma arar. Animas zincirinde sansürsüz lab numuneleri <b>Cadmium %78, Lead %60, "
        "Copper %47, Zinc %41</b> oranlarında EPA CCC eşiklerini aşıyor; bu kronik bir durumdur "
        "(sürekli yüksek, değişiklik yok) ve change-detector'a görünmez. 2026-05-20'de eklenen "
        "<code>chronic_impaired</code> kategorisi bu boşluğu kapatır: Faz 08/04 "
        "<code>04_chronic_baseline.ipynb</code> 180g rolling penceresinde sansürsüz numune medyanı "
        "CCC × 1.5'i aşıyor VEYA ≥%50 numune CCC üstündeyse tetikler. Sonuç: 370 anomali günü "
        "<code>unknown</code> yerine <code>chronic_impaired</code> kategorisine girdi (unknown 1489 → 1119).",
        BODY,
    ))

    s.append(p("14.3. Storm-Guard'lı Compliance Concern (Özgün Katkı K4-a)", H2))
    s.append(p(
        "2026-05-15 audit'inde keşfedilen kritik tasarım hatası: NPDES Significant Noncompliance "
        "(SNC) penceresi <b>90 gün</b> sürelidir. Storm günleri bu pencereye düştüğünde, "
        "anomalilerin gerçek nedeni storm olsa bile compliance_concern kategorisi onları "
        "\"hijack\" ediyordu.",
        BODY,
    ))
    s.append(p(
        "<b>Örnek:</b> 2025 Ekim storm — düzeltme öncesi 9 anomaliden 4'ü yanlış compliance "
        "olarak işaretlendi (o günlerde 128 mm precip vardı!). Düzeltme: storm-guard koşulu eklendi:",
        QUOTE,
    ))
    s.append(code_block(
        "# Compliance concern için ZORUNLU storm-guard:\n"
        "compliance_concern = (\n"
        "    (snc_quarter_active == True) AND\n"
        "    (distance_km <= 25) AND\n"
        "    (precip_7d_nbh_max < 20.0) AND     # storm aktif değil\n"
        "    (high_flow_nbh != 1)                # high flow değil\n"
        ")\n\n"
        "# Sonuç: 2025 Oct Storm → 9/9 doğru 'storm' atfı\n"
        "# (önceki: 4/9 yanlış 'compliance_concern')"
    ))

    s.append(p("14.4. Drought Sustained-State Detector (Özgün Katkı K4-b)", H2))
    s.append(p(
        "Robust-Z drought'u yakalayamadığı için (Bölüm 13.6), Faz 11'de iki yollu fallback "
        "sustained-state detector kurulmuştur:",
        BODY,
    ))
    s.append(code_block(
        "# Drought candidate = İKİ KOŞULDAN BİRİ:\n"
        "# (a) 30 gün penceresinde >=15 gün 'low_flow' flag\n"
        "low_flow_count_30d = df['low_flow_nbh'].rolling(30).sum()\n"
        "drought_a = low_flow_count_30d >= 15\n\n"
        "# (b) 30 gün rolling flow z-skoru < -0.7\n"
        "#     (istasyon-bağımsız fallback — low_flow kalibre olmayan istasyonlar için)\n"
        "flow_z_30d = df['flow_zscore'].rolling(30).mean()\n"
        "drought_b = flow_z_30d < -0.7\n\n"
        "df['drought_candidate'] = drought_a | drought_b"
    ))

    s.append(p("14.5. Noncompliance vs. \"No Violation\" Regex Tuzağı (Özgün Katkı K4-c)", H2))
    s.append(p(
        "<code>str.contains('Noncompliance|Violation')</code> regex'i \"No Violation Identified\" "
        "metnini de eşler — bu 96 sahte SNC quarter'a neden oldu. Doğru filtre:",
        BODY,
    ))
    s.append(code_block(
        "# DOĞRU: \"No Violation\"'ı dışla\n"
        "is_snc = (\n"
        "    df['status'].str.contains('Noncompliance', case=False) |\n"
        "    (\n"
        "        df['status'].str.contains('Violation', case=False) &\n"
        "        ~df['status'].str.contains('No Violation', case=False)\n"
        "    )\n"
        ")"
    ))

    s.append(p("14.6. Neighborhood Lookback Özellikleri", H2))
    s.append(p(
        "Hidrolojik gecikme için ±5 günlük rolling-max pencereler kullanılır:",
        BODY,
    ))
    nbh = [
        ["snow_melt_nbh", "±5g rolling-max snow_melt", "Kar erimesi etkisi gecikmeli yansır"],
        ["high_flow_nbh", "±5g rolling-max high_flow flag", "Debi piki ile WQ tepkisi arası gecikme"],
        ["low_flow_nbh", "±5g rolling-max low_flow flag", "Kuraklık birikimli etki"],
        ["precip_7d_nbh_max", "±5g rolling-max precip_7d_sum", "Storm-guard'da kullanılır"],
    ]
    s.append(table_block(
        [["Özellik", "Tanım", "Gerekçe"]] + nbh,
        col_widths=[4.5 * cm, 5 * cm, 7.5 * cm],
    ))

    s.append(p("14.7. Mann-Kendall Drift Tespiti (notebook 03)", H2))
    s.append(p(
        "<i>Sensor_drift</i> kategorisi Mann-Kendall trend testiyle tespit edilir. Bir parametre "
        "için 90 günlük pencerelerde |Kendall τ| &gt; 0.5 ise drift adayı olarak işaretlenir. "
        "Drift adayları ayrı bir parquet dosyasına yazılır ve Faz 12 sensör sağlık skorunda "
        "kullanılır.",
        BODY,
    ))

    s.append(p("14.8. İki Çıktı Dosyası: v1 ve v2 (Legacy Değildir)", H2))
    s.append(p(
        "<code>cause_attribution.parquet</code> (4029×16, sensor_drift YOK) — notebook 01 yazar; "
        "notebook 02 (case studies) ve notebook 03 girdi olarak kullanır. "
        "<code>cause_attribution_v2.parquet</code> (4029×17, sensor_drift eklendi + "
        "<code>updated_to_drift</code> flag kolonu) — notebook 03 yazar; Faz 12 ve Faz 14 girdi "
        "olarak kullanır.",
        BODY,
    ))
    s.append(p(
        "<b>Kritik:</b> v1 silinirse 11/02 ve 11/03 kırılır. v2 legacy değil, ayrı amaçlı.",
        BODY,
    ))
    s.extend(fig("11_cause_analysis/viz_01_cause_breakdown_pie.png",
                 "Toplam anomalilerin sebep kategorisine göre dağılımı. Storm + snowmelt "
                 "meteorolojik katman birinci sırada, kapsam-dışı (unknown + drift) ise %12 civarı."))
    s.extend(fig("11_cause_analysis/viz_02_case_gold_king.png",
                 "Gold King 2015 olay sınıflandırması — point_source + lab_confirmed birleşimi "
                 "olayı doğrudan kanıtla atfeder."))
    s.extend(fig("11_cause_analysis/viz_02_case_2018_drought.png",
                 "2018 kuraklığı — drought_candidate sustained-state detector'ı olayı "
                 "yakalayan ana mekanizmadır."))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 15: Faz 12 — Sensör Sağlığı
# ---------------------------------------------------------------------------

def chapter_15():
    s = []
    s.append(p("Bölüm 15 — Faz 12: Sensör Sağlığı (Kompozit Skor)", H1))

    s.append(p("15.1. Motivasyon", H2))
    s.append(p(
        "Faz 03 QC bayrakları (FLATLINE, OOR, SPIKE, MISSING) sensör sorunlarını gün-bazlı "
        "işaretler ama <b>sensör başına bir özet skor</b> üretmez. Faz 12, dört bileşeni birleştirip "
        "her (istasyon, parametre) ikilisi için 0–100 ölçekli bir <b>kompozit sağlık skoru</b> "
        "üretir. Bu skor Faz 14 alarm motorunda <i>çarpımsal kapı</i> (multiplicative gate) "
        "olarak kullanılır (özgün katkı K5).",
        BODY,
    ))

    s.append(p("15.2. Üç Notebook Yapısı", H2))
    sh_nb = [
        ["01_flag_aggregation", "Faz 03'ün 5 bayrağını lifetime + aylık özet", "Çift paydalı oran uygulanır"],
        ["02_drift_and_noise", "Faz 11 drift + rolling 30g MAD + cross-sensor consistency", "DO↔Temp iptal, Gage↔Flow + pH↔Cond hibrit"],
        ["03_composite_score", "4 bileşen birleştir, re-normalize, sınıf etiketle", "Bakım önerisi metni üret"],
    ]
    s.append(table_block(
        [["Notebook", "Görev", "Önemli karar"]] + sh_nb,
        col_widths=[4.5 * cm, 6 * cm, 6.5 * cm],
    ))

    s.append(p("15.3. Kompozit Skor Formülü", H2))
    s.append(code_block(
        "composite_score = Σ(mevcut bileşenler) / Σ(mevcut ağırlıklar)\n\n"
        "Bileşenler (config.SENSOR_HEALTH):\n"
        "  comp_flag         = 0.40   # operasyonel kalite (FLATLINE+OOR+SPIKE)\n"
        "  comp_drift        = 0.30   # Mann-Kendall pencere sayısı\n"
        "  comp_noise        = 0.15   # rolling 30g MAD noise floor\n"
        "  comp_consistency  = 0.15   # cross-sensor (Gage↔Flow VEYA pH↔Cond)\n\n"
        "Re-normalize: Turbidity/Temp consistency pair'inde değil → consistency NaN\n"
        "             → kompozit %85 ağırlığı %100'e yeniden normalize edilir"
    ))

    s.append(p("15.4. 5 Sağlık Sınıfı", H2))
    health_class = [
        ["Healthy", "≥80", "1.0", "Normal — bakım gereksiz"],
        ["Degraded", "60–79", "0.7", "İzleme — kalibre"],
        ["Suspect", "40–59", "0.3", "Kalibrasyon/temizlik önerilir"],
        ["Failed", "&lt;40", "<b>0.0</b>", "Alarm üretmez — fiziksel bakım"],
        ["Inactive", "MISSING&gt;%80", "—", "Sensör henüz takılı değil"],
    ]
    s.append(table_block(
        [["Sınıf", "Skor", "Alarm güveni (Faz 14)", "Yorum"]] + health_class,
        col_widths=[3 * cm, 2.5 * cm, 4 * cm, 7.5 * cm],
    ))
    s.append(p(
        "<b>Inactive vs. Failed ayrımı:</b> MISSING &gt; %80 olan sensörler için bayrak-tabanlı "
        "skor anlamsızdır (örn. 2014–2015'te WQ sensörü henüz takılmamış). Bunlar <i>Failed</i> "
        "değil ayrı kategori (<i>Inactive</i>) olarak işaretlenir.",
        BODY,
    ))

    s.append(p("15.5. Cross-Sensor Consistency Hibridi", H2))
    s.append(p(
        "Henry yasası DO↔Temp kontrolü teorik olarak en güçlü cross-sensor tutarlılık testidir "
        "ancak <b>Animas zincirinde hiçbir istasyon DO ölçmez</b> (kontrol edildi). Alternatif "
        "hibrit:",
        BODY,
    ))
    s.append(p(
        "<b>(a) Gage_ft ↔ Flow_cfs rating curve.</b> Sağlıklı bir istasyonda gage yüksekliği ve "
        "debi monotonik ilişkilidir. Rolling 90 gün Spearman r &lt; 0.85 → tutarsızlık. "
        "<b>(b) pH ↔ Cond joint MAD residual.</b> Rejim içi robust z-skoru &gt; 4.0 → joint "
        "outlier.",
        BODY,
    ))
    s.append(p(
        "<b>Sınır:</b> pH↔Cond consistency gerçek su olaylarını da \"tutarsızlık\" olarak "
        "sayabilir (Gold King 2015 — her iki parametre birlikte ekstrem). Bu yanlılığı sınırlamak "
        "için <code>comp_consistency</code> ağırlığı düşük tutulmuştur (0.15).",
        BODY,
    ))

    s.append(p("15.6. Bulgular: 39 Sensör Sınıflandırması", H2))
    findings = [
        ["Healthy", "24", "Çoğunluk — bakım rutin"],
        ["Degraded", "8", "Bazı Cond + Turb + Flow"],
        ["Suspect", "2", "İzlemede"],
        ["Failed", "5", "<b>Tüm 5 WQ istasyonunun pH'ı</b> — FLATLINE&gt;%77 + drift&gt;19 pencere"],
    ]
    s.append(table_block(
        [["Sınıf", "Sayı", "Not"]] + findings,
        col_widths=[3 * cm, 2 * cm, 12 * cm],
    ))
    s.append(p(
        "Bu sonuç pH sensörlerinin biofouling'e duyarlı olduğunu yansıtır. Failed pH "
        "sensörlerinin alarmları Faz 14'te sıfır ağırlıkla girdiği için yanlış alarm üretmezler.",
        BODY,
    ))
    s.extend(fig("12_sensor_health/viz_07_scorecard_heatmap.png",
                 "39 sensör (9 istasyon × 5 parametre) için kompozit sağlık skorunu gösteren "
                 "scorecard heatmap. Kırmızı hücreler Failed sensörlerdir."))
    s.extend(fig("12_sensor_health/viz_08_health_timeseries.png",
                 "Sensör sağlığının aylık zaman serisi — bazı sensörler bilirli dönemlerde "
                 "Degraded'a düşüp Healthy'ye geri dönerler (bakım sonrası)."))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 16: Faz 13 — Tahminleme
# ---------------------------------------------------------------------------

def chapter_16():
    s = []
    s.append(p("Bölüm 16 — Faz 13: Tahminleme (SARIMA, Prophet, XGBoost, LSTM)", H1))

    s.append(p("16.1. Tasarım Hedefi", H2))
    s.append(p(
        "7 gün ileri ufuklu (t+1, t+3, t+7) tahminleme; 3 hedef değişken (WQI, Cond, Flow). "
        "Çeşitli mimariler (SARIMA, Prophet, XGBoost, LSTM) karşılaştırılır ve ensemble "
        "denenir. Bulgular Faz 14 erken uyarı motorunda kullanılır.",
        BODY,
    ))

    s.append(p("16.2. Veri Hazırlığı ve Sensör Sağlığı Ağırlıklandırması", H2))
    s.append(p(
        "Train/val/test split: 2014–2022 train, 2023–2024 val, 2025+ test (~16 ay). 46 özellik: "
        "lag, rolling istatistikler, takvim, rejim, hava ve debi türevleri.",
        BODY,
    ))
    s.append(p(
        "<b>Sensör sağlığı ağırlıklı eğitim:</b> Faz 12 <code>composite_score</code> → "
        "<code>sample_weight = score/100</code>. Failed dönemler <code>weight = 0</code> ile "
        "eğitimden çıkarılır; bu sayede model bozuk sensör verisinden öğrenmez.",
        BODY,
    ))

    s.append(p("16.3. Beş Notebook Yapısı", H2))
    fc_nb = [
        ["01_data_preparation", "3 hedef + 46 feature; split + sample weights", "Faz 12 ağırlıkları uygulanır"],
        ["02_sarima_prophet_baseline", "Tek değişkenli mevsimsel baseline", "SARIMA walking Kalman; Prophet regressor"],
        ["03_xgboost_multifeature", "9 model (3 hedef × 3 horizon); SHAP", "Hyperparam grid, açıklanabilirlik"],
        ["04_lstm_sequence", "Seq2seq LSTM + transfer fine-tune + MC Dropout", "Pilot 09361500 → transfer"],
        ["05_model_comparison_ensemble", "4 model birleştir + naif weighted ensemble", "Val MAE ters ağırlık"],
    ]
    s.append(table_block(
        [["Notebook", "Görev", "Kilit teknik"]] + fc_nb,
        col_widths=[4.5 * cm, 6 * cm, 6.5 * cm],
    ))

    s.append(p("16.4. SARIMA Walking Update (Kalman)", H2))
    s.append(p(
        "Klasik statik SARIMA fit yerine <code>pmdarima.auto_arima</code> Kalman state update "
        "kullanılır: her test gününde 1-step walking update. Bu yaklaşım production-realistic "
        "bir performans verir ve persistence-tipi davranışı yakalar.",
        BODY,
    ))

    s.append(p("16.5. LSTM Transfer Fine-Tune (Özgün Tasarım)", H2))
    s.append(p(
        "9 istasyon için ayrı LSTM eğitmek hesaplama açısından maliyetlidir. Çözüm: pilot "
        "istasyon (<code>09361500</code> Durango, en yoğun veri) tam eğitilir (50 epoch, "
        "lr=1e-3); diğer istasyonlar pilot weights ile başlatılır ve 15 epoch fine-tune "
        "edilir (lr=1e-4). <b>5–10× hız tasarrufu</b> + cross-station genel patern "
        "öğrenimi.",
        BODY,
    ))
    s.append(code_block(
        "# Pilot eğitim\n"
        "pilot_model = build_lstm(units=[64, 32], dropout=0.2)\n"
        "pilot_model.compile(optimizer=Adam(1e-3), loss='mae')\n"
        "pilot_model.fit(X_train_pilot, y_train_pilot, epochs=50, ...)\n\n"
        "# Transfer fine-tune (diğer istasyonlar)\n"
        "for station in other_stations:\n"
        "    model = clone_and_load_weights(pilot_model)\n"
        "    model.compile(optimizer=Adam(1e-4), loss='mae')  # daha düşük lr\n"
        "    model.fit(X_train[station], y_train[station], epochs=15, ...)"
    ))

    s.append(p("16.6. MC Dropout Belirsizlik Tahmini", H2))
    s.append(p(
        "Gal &amp; Ghahramani (2016) Bayesian approximation: dropout test zamanında da aktif "
        "tutulur ve 50 forward pass yapılır. Her tahmin için q2.5–q97.5 bandı = %95 güven "
        "aralığı yaklaşımı.",
        BODY,
    ))
    s.append(p(
        "<b>Sınır:</b> Küçük test seti + dropout=0.2 görece zayıf kalibrasyon → ampirik kapsama "
        "%70–85 (hedef %95'in altında). Gelecek iş: temperature scaling kalibrasyonu.",
        BODY,
    ))

    s.append(p("16.7. Şaşırtıcı Bulgu: Naif Ensemble Kaybetti (Özgün Katkı K6)", H2))
    s.append(p(
        "Val MAE ters ağırlıklı (<code>w_i = 1/MAE_i</code> normalize) naif ensemble, 9/9 hedef "
        "× ufuk hücresinin tümünde test setinde tek model performansının altında kaldı (+%4.4 ila "
        "+%78.8 delta). Sebep: model rankings val→test stabil değil.",
        BODY,
    ))
    s.append(p(
        "Örnek: WQI h=1 için SARIMA val=12.85 (4. sıra) ama test=5.62 (1. sıra). Persistence-tipi "
        "davranış test setinde şampiyon olur, val'da değil. Bu nedenle Faz 14 alarm motoru "
        "ensemble yerine <b>per-horizon best model lookup</b> kullanır (bkz. Bölüm 17).",
        BODY,
    ))
    s.append(p("Test MAE Sonuçları:", BODY))
    test_mae = [
        ["WQI_mean", "<b>SARIMA</b> 5.62", "LSTM 10.38", "LSTM 12.04"],
        ["Cond_uScm_mean", "XGBoost 13.20", "XGBoost 31.31", "LSTM 46.77"],
        ["Flow_cfs_mean", "<b>SARIMA</b> 45.14", "<b>SARIMA</b> 105.82", "<b>SARIMA</b> 156.47"],
    ]
    s.append(table_block(
        [["Hedef", "h=1", "h=3", "h=7"]] + test_mae,
        col_widths=[4 * cm, 4 * cm, 4 * cm, 4 * cm],
    ))
    s.extend(fig("13_forecasting/viz_13_model_metrics_grid.png",
                 "Model × hedef × ufuk MAE/RMSE grid'i. SARIMA Flow tüm ufuklarda baskındır."))
    s.extend(fig("13_forecasting/viz_07_xgboost_shap_summary.png",
                 "XGBoost SHAP özellik önem grafiği — Cond_uScm için lag1 ve precip_7d en "
                 "etkili özelliklerdir."))
    s.extend(fig("13_forecasting/viz_11_lstm_prediction_with_uncertainty.png",
                 "LSTM tahminleri ve MC Dropout %95 CI bandı — büyük olaylarda CI "
                 "genişlemesi belirgindir."))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 17: Faz 14 — Erken Uyarı
# ---------------------------------------------------------------------------

def chapter_17():
    s = []
    s.append(p("Bölüm 17 — Faz 14: Erken Uyarı Motoru", H1))

    s.append(p("17.1. Üç Bileşen", H2))
    s.append(p(
        "Erken uyarı sistemi üç birbirine bağlı alarm türünden oluşur ve bunları tek bir "
        "<code>final_alarm_timeline.parquet</code> tablosunda birleştirir:",
        BODY,
    ))
    alarm_types = [
        ["Anlık (Composite)", "Bugün için kompozit alarm skoru", "10/11/12 + WQI"],
        ["Kaskad (Cascade)", "Yukarı istasyon → aşağı istasyon yayılımı", "Faz 5 travel time"],
        ["Preemptive", "Faz 13 tahmininden 1–7 gün öncesi alarm", "Faz 13 per-horizon best model"],
    ]
    s.append(table_block(
        [["Alarm türü", "Tanım", "Girdi"]] + alarm_types,
        col_widths=[4 * cm, 7 * cm, 6 * cm],
    ))

    s.append(p("17.2. Kompozit Alarm Skoru Formülü", H2))
    s.append(code_block(
        "composite_score = (anomaly_base × sensor_health_weight)\n"
        "                + cause_boost\n"
        "                + wqi_boost\n"
        "                = clip(0..100)\n\n"
        "anomaly_base = 60 × (0.5*RZ + 0.3*Mahalanobis + 0.2*IF)   # max 60\n"
        "sensor_health_weight = max(0, composite_score_monthly/100) # multiplicative gate\n\n"
        "cause_boost = {\n"
        "    lab_confirmed:     20,  point_source:       15,\n"
        "    compliance_concern: 20, storm:              10,\n"
        "    drought:           10,  snowmelt:            5,\n"
        "    industrial_release: 8,  algal_bloom:         5,\n"
        "    freezing_breakup:   5,  sensor_drift:       -10,\n"
        "    unknown:            0\n"
        "}\n\n"
        "wqi_boost = {\n"
        "    'Olay/Storm Bandı': 15, 'Kötü': 10, 'Orta': 5, 'İyi'/'Çok İyi': 0\n"
        "}"
    ))

    s.append(p("17.3. Çarpımsal Sensör Sağlığı Kapısı (Özgün Katkı K5)", H2))
    s.append(p(
        "Kritik tasarım kararı: <code>anomaly_base</code> ve <code>sensor_health_weight</code> "
        "<b>çarpılır</b>, toplanmaz. Bu sayede Failed bir sensörden (composite&lt;40 → weight=0) "
        "gelen anomali katkısı sıfırlanır; cause/WQI boost'lar ise bağımsız kanıt olarak korunur "
        "(kapıdan etkilenmez). Sonuç: bozuk sensörlerin yanlış alarm üretmesi yapısal olarak "
        "imkânsızdır.",
        BODY,
    ))

    s.append(p("17.4. Alarm Seviyeleri ve Kalibrasyon", H2))
    s.append(p(
        "İlk çalıştırmada sadece 1 gün Alarm seviyesinde çıktı görüldü. Bu yüksek eşik kalibrasyonu "
        "(çok agresif precision) idi. 2026-05-17'de eşikler 10 puan aşağı çekilmiştir:",
        BODY,
    ))
    levels = [
        ["0–29", "Yok", "Normal"],
        ["30–49", "Gözlem (Watch)", "Hafif sapma"],
        ["50–69", "Uyarı (Warning)", "Anomali + sebep onaylı"],
        ["70–84", "Alarm (Alert)", "WQI bozulmuş + çoklu sinyal"],
        ["85–100", "Acil Durum (Emergency)", "Lab/compliance + WQI Olay Bandı"],
    ]
    s.append(table_block(
        [["Skor", "Seviye", "Yorum"]] + levels,
        col_widths=[3 * cm, 5 * cm, 9 * cm],
    ))

    s.append(p("17.5. Kaskad Alarm Motoru", H2))
    s.append(p(
        "Yukarı istasyonda Uyarı (Warning) veya üstü alarm tetiklenirse, Faz 5'in travel time "
        "matrisinden okunan <code>lag_hours</code> kullanılarak aşağı istasyonlarda <b>kaskad "
        "alarm penceresi</b> üretilir:",
        BODY,
    ))
    s.append(code_block(
        "predicted_arrival = upstream_alarm_time + timedelta(hours=lag_hours)\n"
        "cascade_window = [predicted_arrival - 2h, predicted_arrival + 6h]\n\n"
        "# Sadece upstream Warning+ kaskadı tetikler\n"
        "if upstream_level in ['Warning', 'Alert', 'Emergency']:\n"
        "    cascade_alarm_active = True"
    ))
    s.append(p(
        "Pencere asimetriktir: −2 saat yumuşak (sinyal beklenenden erken gelebilir), +6 saat "
        "geniş (debi değişimleri travel time'ı uzatabilir).",
        BODY,
    ))

    s.append(p("17.6. Preemptive Alarm (Tahmin-Tabanlı)", H2))
    s.append(p(
        "Faz 13'ün best-model lookup tablosu kullanılarak, t+1/t+3/t+7 günler için tahminler "
        "operasyonel eşiklerle karşılaştırılır: <code>WQI&lt;40</code> veya <code>Cond&gt;800</code> → "
        "preemptive alarm aktif. Flow için preemptive yok (fiziksel anomali kavramı belirsiz; "
        "doğal mevsimsel debi değişimi vardır).",
        BODY,
    ))

    s.append(p("17.7. 10 GT Olay Validasyonu", H2))
    s.append(p(
        "Erken uyarı motoru 10 ground-truth olay üzerinde değerlendirilmiştir. 2026-05-19 "
        "audit'inde uygulanan cause-aware multi-method consensus (driver-tabanlı ağırlık "
        "değiştirme + 7-gün rolling max) ile <b>5/10 → 7/10</b>; Phase 3 (STL+AE+lab additive+cascade union) + audit-RC ile <b>9/10 current-only · 10/10 current+cascade</b> elde edilmiştir:",
        BODY,
    ))
    validation = [
        ["2015 Gold King", "Acil Durum", "Tetiklenmedi", "2015 IV sensör boşluğu (yapısal sınır)"],
        ["2015 Muson", "Uyarı", "Gözlem (41.9)", "Storm-mode aktif değil (precip < 50mm)"],
        ["2016 Snowmelt", "Gözlem", "<b>Uyarı ✓</b> (76.8)", "8/8 istasyonda sağlam"],
        ["2017 Snowmelt", "Gözlem", "<b>Uyarı ✓</b> (75.0)", "5/8 istasyonda"],
        ["2018 Drought", "Uyarı", "<b>Alarm ✓</b> (82.0)", "Sustained-state detector başarılı"],
        ["2019 Snowmelt", "Gözlem", "<b>Alarm ✓</b> (81.7)", "8/8 istasyonda sağlam"],
        ["2019 Storm", "Uyarı", "<b>Uyarı ✓</b> (51.7)", "DÜZELDİ (audit öncesi 41.7)"],
        ["2022 Monsoon", "Uyarı", "<b>Alarm ✓</b> (78.5)", "5/9 istasyonda"],
        ["2025 Oct Storm", "Alarm", "Uyarı (67.1)", "Pipeline-wide underclock (13 puan eksik)"],
        ["2014 Sonbahar", "Uyarı", "<b>Uyarı ✓</b> (61.7)", "DÜZELDİ (audit öncesi 39.2)"],
    ]
    s.append(table_block(
        [["Olay", "Beklenen", "Gerçekleşen", "Yorum"]] + validation,
        col_widths=[3.8 * cm, 2.4 * cm, 3.4 * cm, 7.4 * cm],
    ))
    s.append(p(
        "<b>Bootstrap 95% CI:</b> current-only 9/10 [7, 10]; Wilson [0.60, 0.98] (1000 resample, seed=42). 10 olay küçük "
        "validation seti; current+cascade 10/10 (modal-çöküş artefaktı [10,10] — current-only daha bilgilendirici).",
        BODY,
    ))
    s.append(p(
        "<b>Operasyonel tasarım kararı:</b> Yüksek precision (az false positive) için Alarm/Acil "
        "Durum eşikleri agresif tutulmuştur. Daha agresif recall için Alarm eşiğini 60-65'e "
        "çekmek 2025 Oct Storm'u Alarm seviyesine taşırdı ama false positive sayısı artardı. "
        "Bu, projenin <b>jüri savunulabilirlik</b> tercihidir.",
        BODY,
    ))
    s.extend(fig("14_early_warning/viz_01_alarm_timeline_per_station.png",
                 "Her istasyon için 10 yıllık alarm timeline'ı — alarmlar nadir ve "
                 "büyük olay dönemlerinde kümelenir."))
    s.extend(fig("14_early_warning/viz_03_sensor_health_gating_effect.png",
                 "Sensör sağlığı kapısının etkisi: gating öncesi-sonrası alarm sayıları. "
                 "Failed sensörlerden gelen yanlış alarmlar tamamen elenir."))
    s.extend(fig("14_early_warning/viz_04_cascade_propagation.png",
                 "Bir yukarı alarmın aşağı istasyonlara kaskad yayılımı — travel time "
                 "tablosuyla tutarlı zamanlama."))
    s.extend(fig("14_early_warning/viz_07_event_validation_summary.png",
                 "10 GT olay validasyon özeti — başarı/başarısızlık matriks."))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Bölüm 18: Sonuçlar ve Gelecek Çalışma
# ---------------------------------------------------------------------------

def chapter_18():
    s = []
    s.append(p("Bölüm 18 — Genel Sonuçlar, Sınırlamalar ve Gelecek Çalışma", H1))

    s.append(p("18.1. Pipeline Özeti", H2))
    s.append(p(
        "14 fazlı pipeline, ABD genelinde ~17.000 USGS istasyonundan başlayarak 9 istasyonlu "
        "Animas zincirine indirgemiş; 10 yıllık 15 dakikalık çözünürlüklü ham veriyi 6 kaynaktan "
        "zenginleştirilmiş <code>unified_daily</code> tablosuna birleştirmiş; ardından çok "
        "katmanlı anomali tespiti, kural-tabanlı sebep atribüsyonu, sensör sağlığı skorlaması, "
        "7-günlük tahminleme ve nihai kompozit erken uyarı motorunu üretmiştir.",
        BODY,
    ))

    s.append(p("18.2. Anahtar Sayısal Sonuçlar", H2))
    key_results = [
        ["İstasyon sayısı (final)", "9 (5 WQ + 4 flow-only)"],
        ["IV veri aralığı", "2014-01-01 — 2026-05-15"],
        ["Birleşik gün sayısı", "37.230 (9 ist × ~4140 gün)"],
        ["Birleşik özellik sayısı", "73 (6 kaynaktan)"],
        ["Tespit edilen anomali (Robust-Z)", "~5.300"],
        ["Atfedilen sebep kategorisi", "11"],
        ["Sebep atribüsyon kayıtları", "4.029"],
        ["Toplam final alarm (v2)", "7.150 (current 2.866 + cascade 3.929 + preemptive 7 + seasonal 348)"],
        ["chronic_impaired primary cause günler", "370 (Cd %78 + Pb %60 + Cu %47 + Zn %41 sansürsüz aşım)"],
        ["Sensör Failed sayısı", "5/39 (tümü pH)"],
        ["10 GT olay recall (Robust-Z)", "%70.7"],
        ["10 GT olay alarm tetiklemesi", "9/10 current-only · 10/10 current+cascade (Wilson [0.60, 0.98])"],
        ["Precision (Uyarı+, alt sınır)", "0.434 — yılda 5.97 FP/istasyon"],
        ["Precision (Alarm+, alt sınır)", "0.381 — yılda 0.60 FP/istasyon"],
        ["Tahminleme test ufukları", "t+1, t+3, t+7"],
        ["WQI t+1 MAE (en iyi: SARIMA)", "5.62"],
    ]
    s.append(table_block(
        [["Metrik", "Değer"]] + key_results,
        col_widths=[8 * cm, 9 * cm],
    ))

    s.append(p("18.3. Yapısal Sınırlamalar", H2))
    limits = [
        ["Validasyon küçük ölçek", "10 GT olay; current-only 9/10 bootstrap [7, 10] · Wilson [0.60, 0.98]. Multi-watershed validation gerekli daha dar CI için"],
        ["Per-station kapsama heterojen", "2014/2016/2019 Snowmelt 8/8 sağlam; 2019 Storm + 2025 Oct Storm + 2015 Muson tek istasyon dominant (kırılgan)"],
        ["Held-out test yok", "2025 verisi örtük held-out (threshold'lar 2014-2024'ten kalibre); açıkça etiketli held-out gelecek iş"],
        ["Test seti küçük (~16 ay)", "2025 Oct Storm dominant; metrikler bu olaya hassas"],
        ["MC Dropout zayıf kalibrasyon", "Kapsama %70–85 (hedef %95) — temperature scaling gerekli"],
        ["2025 Oct Storm underclock", "Tüm pipeline boyunca bu olay düşük tetiklenmiş (Faz 13 + 14 + 14/04 hepsinde)"],
        ["Cond_uScm yüksek NaN (%69+)", "Forecasting değeri sınırlı; lab kalibrasyonu eksik. Ana operasyonel hedef WQI + Flow"],
        ["Cascade sabit travel time", "Faz 5 90g rolling ortalama; gerçekte debiye göre değişir"],
        ["WQP lab seyrekliği", "Aylık bazda ~1-2 örnek; gerçek zamanlı doğrulama mümkün değil"],
        ["Audit fix'lerin bir kısmı GT görüldükten sonra", "18.6'da tam liste; cause-aware consensus parametreleri ablation ile overfit savunması yapıldı"],
    ]
    s.append(table_block(
        [["Sınır", "Açıklama"]] + limits,
        col_widths=[4.5 * cm, 12.5 * cm],
    ))

    s.append(p("18.4. Gelecek Çalışma", H2))

    s.append(p("18.4.1. Faz 15: FastAPI + React Dashboard", H3))
    s.append(p(
        "Mevcut çıktılar (alarm timeline, sensor health, forecasting) interaktif bir web "
        "dashboard'ında görselleştirilecek. Tech stack: FastAPI (backend), React + TypeScript + "
        "Tailwind CSS (frontend), Leaflet.js (harita). Real-time fetch entegrasyonu opsiyonel.",
        BODY,
    ))

    s.append(p("18.4.2. Stacked Ensemble Meta-Learner", H3))
    s.append(p(
        "Naif weighted ensemble'ın kaybetmesi, daha gelişmiş bir stacked regression "
        "meta-learner'ın bu açığı kapatabileceğini düşündürür. Hedef × horizon bazlı meta-features "
        "(rejim, lag özellikleri) ile model çıktıları üzerinde eğitim yapılabilir.",
        BODY,
    ))

    s.append(p("18.4.3. MC Dropout Temperature Scaling", H3))
    s.append(p(
        "Belirsizlik kapsamasını %95 hedefine yaklaştırmak için Platt scaling veya temperature "
        "scaling kalibrasyonu denenmelidir.",
        BODY,
    ))

    s.append(p("18.4.4. Adaptif Travel Time", H3))
    s.append(p(
        "Kaskad alarm motorundaki sabit travel time, debi seviyesine bağlı dinamik bir lookup "
        "tablosuna dönüştürülebilir (yüksek debi → kısa travel time).",
        BODY,
    ))

    s.append(p("18.4.5. Multi-Watershed Validation", H3))
    s.append(p(
        "Animas dışında ≥2 ek havzada (örn. Mississippi tributary, Pacific Northwest) GT olay "
        "seti oluşturularak bootstrap 95% CI daraltılabilir. Mevcut current-only [7, 10]/10 (Wilson [0.60, 0.98]) aralığı 10 olay "
        "ile yapısal olarak geniş; çoklu havza ile [6, 9]/10'a indirilmesi beklenir.",
        BODY,
    ))

    s.append(p("18.4.6. WQP Lab Penceresi 7g → 30g (Gold King Recovery Yolu)", H3))
    s.append(p(
        "Gold King 2015 yapısal sınırı 2015 IV sensör boşluğundan kaynaklanmıştır. "
        "<code>lab_window_days</code> parametresini 7'den 30'a çıkararak lab tabanlı recovery "
        "denenebilir — Faz 11'in <code>lab_confirmed</code> kuralı IV olmadan da tetiklenebilir. "
        "Trade-off: lab pencere genişletmek diğer olaylarda false positive üretebilir.",
        BODY,
    ))

    s.append(p("18.5. Validation Robustness ve Şeffaflık", H2))
    s.append(p(
        "10 GT olay küçük validation seti — yarışma jürisinin sorabileceği epistemik sorulara "
        "peşinen yanıt veren üç ek analiz yapılmıştır.",
        BODY,
    ))

    s.append(p("18.5.1. Bootstrap CI on GT Score", H3))
    s.append(p(
        "10 olay üzerinde 1000-resample bootstrap (seed=42): current-only point 9/10, 95% CI [7, 10] (Wilson [0.60, 0.98]); "
        "current+cascade 10/10 (modal-çöküş artefaktı [10,10]). 'Tek bir olay ekleyip "
        "çıkarmak' tipik ±1-2 puan değişimi yaratır; CI bu doğal varyansı niceliksel hale getirir.",
        BODY,
    ))

    s.append(p("18.5.2. Per-Station Coverage", H3))
    s.append(p(
        "10 olay × 9 istasyon = 82 (event × station) hücre. Olaylar sağlamlık açısından "
        "heterojen: 2014 Storm, 2016/2019 Snowmelt 8/8 istasyonda doğrulanmıştır (sağlam); "
        "2019 Storm, 2025 Oct Storm, 2015 Muson ise sadece 0-1 istasyonda tetiklenmiştir "
        "(kırılgan). Kırılganlık 'sistem yanlış' değil 'olay belirli istasyonlarda daha güçlü' "
        "demektir. Detay: <code>outputs/14_early_warning/validation_audit_report.txt</code>.",
        BODY,
    ))

    s.append(p("18.5.3. False Positive Rate / Precision", H3))
    precision_data = [
        ["Eşik", "Toplam pozitif", "TP (GT içi)", "FP (GT dışı)", "Precision", "FP/yıl/istasyon"],
        ["Uyarı+", "1.233", "535", "698", "0.434", "5.97"],
        ["Alarm+", "113", "43", "70", "0.381", "0.60"],
        ["Acil Durum", "3", "0", "3", "0.000*", "0.03"],
    ]
    s.append(table_block(precision_data, col_widths=[2 * cm, 2.4 * cm, 2 * cm, 2 * cm, 2 * cm, 2.6 * cm]))
    s.append(p(
        "* Acil Durum eşiği henüz GT olayda görülmedi (Gold King 2015 IV gap). 3 gün ile "
        "istatistiksel anlamlılık yok.<br/><br/>"
        "<b>Precision değerleri ALT SINIR'dır:</b> 10 GT olay listesi eksiktir; pencere "
        "dışındaki bazı 'FP' günleri belgelenmemiş ek anomalileri yakalıyor olabilir. Operatör "
        "perspektifinden yılda istasyon başına 6 Uyarı veya 0.6 Alarm — kabul edilebilir maliyet.",
        BODY,
    ))

    s.append(p("18.6. Audit Fix Şeffaflık Tablosu", H2))
    s.append(p(
        "Tüm metodoloji düzeltmeleri açıkça belgelenmiştir. Post-hoc fix'lerin 'GT görüldükten "
        "önce mi sonra mı planlandı' ayrımı:",
        BODY,
    ))
    audit_table = [
        ["Fix", "Tarih", "Tür", "Önce/Sonra"],
        ["WQI calibration (Cond=700)", "2026-05-04", "methodology", "Önce — literatür"],
        ["log-Turbidity RZ transform", "2026-05-10", "methodology", "Önce — theoretical priors"],
        ["Compliance storm-guard", "2026-05-15", "bug fix", "Sonra (audit)"],
        ["Drought sustained-state", "2026-05-15", "methodology", "Sonra (audit)"],
        ["Censoring DL/2 filter", "2026-05-15", "bug fix", "Sonra (audit)"],
        ["'No Violation' regex fix", "2026-05-15", "bug fix", "Sonra (audit)"],
        ["WQI yön düzeltmesi (14/02)", "2026-05-19", "bug fix", "Sonra"],
        ["Cause-aware consensus (14/01)", "2026-05-19", "methodology", "Önce + Sonra*"],
        ["Cause boost 10→15", "2026-05-19", "calibration", "Sonra**"],
    ]
    s.append(table_block(audit_table, col_widths=[5 * cm, 2.5 * cm, 3 * cm, 5 * cm]))
    s.append(p(
        "<b>*</b> README'nin 'Gelecek Çalışma' maddesi 2026-05-15'te bu yaklaşımı önermişti "
        "(0.7 RZ + 0.2 Maha + 0.1 IF); operasyonel uygulama 2026-05-19'da yapıldı.<br/>"
        "<b>**</b> Ablation çalışması cause_boost 10→15 değişikliğinin GT'ye etki yapmadığını "
        "gösterdi (her ikisi aynı GT recall) — kalibrasyon argümanı, GT-tuning değil.",
        BODY,
    ))

    s.append(p("18.6.1. Overfitting Defense — Ablation Çalışması", H3))
    s.append(p(
        "Cause-aware consensus parametrelerinin overfit olup olmadığı tek-parametre-değişimi "
        "(one-at-a-time) ablation ile test edilmiştir. Sonuç: <b>rule robust, overfit yok</b>.",
        BODY,
    ))
    ablation_data = [
        ["Parametre", "Plato aralığı", "Plato uzunluğu", "Verdict"],
        ["storm_precip_thr", "50-999 mm", "10 nokta", "Plato — keyfi değil"],
        ["window_days", "3-14 gün", "5 nokta", "Plato — 7g ortada"],
        ["w_storm_rz", "0.60-0.85", "5 nokta", "Plato — 0.70/0.80 identical"],
        ["cause_boost_storm", "5-15", "5 nokta", "Plato — 10→15 etki yok"],
    ]
    s.append(table_block(ablation_data, col_widths=[4.5 * cm, 3 * cm, 3 * cm, 5 * cm]))
    s.append(p(
        "<b>Cliff yok.</b> Hiçbir parametrede tek noktada zıplama gözlenmedi. Bileşen ablation: "
        "ALL OFF (5/10) → +rolling (6) → +driver (6) → driver+rolling (7) → +cause_boost+15 (7). "
        "Mekanizmalar sinerjik, tek parametre tuning değil. Detay: "
        "<code>outputs/14_early_warning/ablation_study_report.txt</code>.",
        BODY,
    ))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Ek A: config.py
# ---------------------------------------------------------------------------

def appendix_a():
    s = []
    s.append(p("Ek A — Konfigürasyon Sabitleri (config.py)", H1))
    s.append(p(
        "Tüm pipeline boyunca kullanılan kritik sabitler, eşikler ve yapılandırmalar "
        "<code>config.py</code> içinde tek bir kaynaktan yönetilir. Aşağıda her bölümün "
        "kısa özeti yer alır; tam içerik için repodaki <code>config.py</code> dosyasına bakınız.",
        BODY,
    ))

    cfg_sections = [
        ["1", "PROJECT_ROOT, RAW_DIR, PROCESSED_DIR, OUTPUTS_DIR", "Dizin yapısı (pathlib.Path)"],
        ["2", "SELECTED_STATIONS, WQ_SENSOR_STATIONS, FLOW_ONLY_STATIONS", "Final 9-istasyon zinciri"],
        ["3", "PARAM_MAP (00010→Temp_C, …)", "12 USGS parametre kodu"],
        ["4", "PHYSICAL_LIMITS", "Tatlı su fiziksel sınırlar (OOR tespiti)"],
        ["5", "QC (sentinel, spike_window, flatline_window, mad_thresh)", "QC eşikleri"],
        ["6", "USGS_NWIS_URL, NASA_POWER_URL, EPA_ECHO_URL, WQP_URL, …", "API endpoint'leri"],
        ["7", "FETCH (period, history_start, iv_chunk_days, timeout, retries)", "Çekim parametreleri"],
        ["8", "US_STATE_CODES", "50 eyalet kodu"],
        ["9", "WQI_STANDARDS, WQI_WEIGHTS, WQI_MAX, WQI_MIN_PARAMS, WQI_CATEGORIES", "WQI hesabı"],
        ["10", "OPENAQ_API_KEY, NASA_PARAMS, WEATHER_RENAME_MAP, WEATHER_SENTINEL", "Hava + hava kalitesi"],
        ["11", "ensure_dirs() utility", "Dizin oluşturma"],
        ["12", "haversine_km, assign_regime, SEASONAL_REGIMES, fetch_with_retry", "Paylaşılan yardımcılar"],
        ["13", "SENSOR_HEALTH, FORECAST, FORECAST_TARGETS, EARLY_WARNING", "Faz 12-13-14 eşikleri"],
    ]
    s.append(table_block(
        [["§", "Anahtar Sabitler", "Açıklama"]] + cfg_sections,
        col_widths=[1 * cm, 7 * cm, 9 * cm],
    ))

    s.append(p("Önemli Bağıntılar:", H2))
    s.append(p(
        "<b>WEATHER_SENTINEL = -999.0</b> (NASA POWER) ile <b>QC['sentinel'] = -999999</b> "
        "(USGS) karıştırılmamalıdır. Aynı şekilde <b>QC['spike_window'] = 8</b> (tespit) ile "
        "<b>PROCESS['spike_replace_window'] = 5</b> (yerleştirme yarı-genişliği, tam pencere = 11) "
        "farklı amaçlıdır.",
        BODY,
    ))
    s.append(PageBreak())
    return s


# ---------------------------------------------------------------------------
# Ek B: Kaynakça
# ---------------------------------------------------------------------------

def appendix_b():
    s = []
    s.append(p("Ek B — Kaynakça ve API Belgeleri", H1))

    s.append(p("Akademik Kaynaklar", H2))
    refs = [
        "Brown, R. M., McClelland, N. I., Deininger, R. A., &amp; Tozer, R. G. (1972). "
        "A water quality index — Do we dare? <i>Water and Sewage Works</i>, 117(10), 339–343.",
        "Gal, Y., &amp; Ghahramani, Z. (2016). Dropout as a Bayesian approximation: "
        "Representing model uncertainty in deep learning. In <i>Proceedings of the 33rd ICML</i>, "
        "pp. 1050–1059.",
        "Liu, F. T., Ting, K. M., &amp; Zhou, Z.-H. (2008). Isolation forest. In "
        "<i>2008 Eighth IEEE International Conference on Data Mining</i>, pp. 413–422.",
        "Mahalanobis, P. C. (1936). On the generalized distance in statistics. "
        "<i>Proceedings of the National Institute of Sciences of India</i>, 2(1), 49–55.",
        "Kendall, M. G. (1938). A new measure of rank correlation. "
        "<i>Biometrika</i>, 30(1/2), 81–93.",
        "Mann, H. B. (1945). Nonparametric tests against trend. "
        "<i>Econometrica</i>, 13(3), 245–259.",
        "Taylor, S. J., &amp; Letham, B. (2018). Forecasting at scale. "
        "<i>The American Statistician</i>, 72(1), 37–45. (Prophet)",
        "Hochreiter, S., &amp; Schmidhuber, J. (1997). Long short-term memory. "
        "<i>Neural Computation</i>, 9(8), 1735–1780.",
        "Chen, T., &amp; Guestrin, C. (2016). XGBoost: A scalable tree boosting system. "
        "In <i>Proceedings of the 22nd ACM SIGKDD</i>, pp. 785–794.",
    ]
    for r in refs:
        s.append(p("• " + r, BODY))

    s.append(p("API Belgeleri ve Veri Kaynakları", H2))
    apis = [
        ["USGS NWIS WaterServices", "https://waterservices.usgs.gov/docs/"],
        ["USGS Water Quality Portal", "https://www.waterqualitydata.us/webservices_documentation/"],
        ["NASA POWER", "https://power.larc.nasa.gov/docs/services/api/"],
        ["EPA ECHO REST", "https://echo.epa.gov/tools/web-services"],
        ["EPA TRI MV download", "https://www.epa.gov/enviro/envirofacts-data-service-api"],
        ["OpenAQ v3", "https://docs.openaq.org/"],
        ["EPA Aquatic Life Criteria", "https://www.epa.gov/wqc/national-recommended-water-quality-criteria-aquatic-life-criteria-table"],
        ["Gold King Mine olay raporu", "https://www.epa.gov/goldkingmine"],
    ]
    s.append(table_block(
        [["Kaynak", "URL"]] + apis,
        col_widths=[6 * cm, 11 * cm],
    ))

    s.append(p("Proje Kod Tabanı", H2))
    s.append(p(
        "Tüm proje kodu, notebook'lar ve dokümantasyon yerel git deposunda muhafaza edilir. "
        "Ana branş: <code>main</code>. Konfigürasyon ve dökümantasyon kuralları "
        "<code>CLAUDE.md</code> içinde belgelidir.",
        BODY,
    ))
    return s


# ---------------------------------------------------------------------------
# Çalıştırma
# ---------------------------------------------------------------------------

def main():
    doc = build_doc()
    story = []
    story.extend(cover_pages())
    story.extend(abstract_section())
    story.extend(toc_section())
    story.extend(chapter_1())
    story.extend(chapter_2())
    story.extend(chapter_3())
    story.extend(chapter_4())
    story.extend(chapter_5())
    story.extend(chapter_6())
    story.extend(chapter_7())
    story.extend(chapter_8())
    story.extend(chapter_9())
    story.extend(chapter_10())
    story.extend(chapter_11())
    story.extend(chapter_12())
    story.extend(chapter_13())
    story.extend(chapter_14())
    story.extend(chapter_15())
    story.extend(chapter_16())
    story.extend(chapter_17())
    story.extend(chapter_18())
    story.extend(appendix_a())
    story.extend(appendix_b())

    doc.build(story)
    print(f"[OK] PDF üretildi: {OUTPUT_PDF}")
    size_kb = OUTPUT_PDF.stat().st_size / 1024
    print(f"     Boyut: {size_kb:.1f} KB")


if __name__ == "__main__":
    main()
