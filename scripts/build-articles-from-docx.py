#!/usr/bin/env python3
"""Build the six public article pages from the source DOCX files."""

from __future__ import annotations

import html
import math
import re
import unicodedata
from dataclasses import dataclass
from pathlib import Path

from docx import Document


ROOT = Path(__file__).resolve().parents[1]
ARTICLES_DIR = ROOT / "articulos"


@dataclass(frozen=True)
class Article:
    output: str
    source_key: str
    kicker: str
    cover_class: str
    cover_number: str


ARTICLES = (
    Article("eficiencia-fiscal.html", "web blog", "Eficiencia fiscal", "blog-cover-1", "01"),
    Article("transferencia-riqueza.html", "estrategias para transferir", "Transferencia de riqueza", "blog-cover-2", "02"),
    Article("401k-retiro.html", "el error de depender", "Retiro estratégico", "blog-cover-3", "03"),
    Article("ingresos-retiro.html", "crear ingresos libres", "Flujo de retiro", "blog-cover-4", "04"),
    Article("riesgo-patrimonial.html", "riesgos financieros", "Riesgo patrimonial", "blog-cover-5", "05"),
    Article("guia-dueno-inteligente.html", "guia del dueno", "Guía estratégica", "blog-cover-1", "06"),
)


def normalized(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value)
    return "".join(char for char in decomposed if not unicodedata.combining(char)).lower()


def source_for(key: str) -> Path:
    matches = [path for path in ARTICLES_DIR.glob("*.docx") if key in normalized(path.stem)]
    if len(matches) != 1:
        raise RuntimeError(f"Expected one DOCX matching {key!r}, found: {matches}")
    return matches[0]


def paragraph_has_numbering(paragraph) -> bool:
    properties = paragraph._p.pPr
    return bool(properties is not None and properties.numPr is not None)


def paragraph_size(paragraph) -> float:
    sizes = [run.font.size.pt for run in paragraph.runs if run.text.strip() and run.font.size]
    return max(sizes, default=0)


def paragraph_is_bold(paragraph) -> bool:
    runs = [run for run in paragraph.runs if run.text.strip()]
    return bool(runs) and all(run.bold is True for run in runs)


def inline_html(paragraph) -> str:
    chunks: list[str] = []
    for run in paragraph.runs:
        text = html.escape(run.text)
        if not text:
            continue
        if run.underline:
            text = f"<u>{text}</u>"
        if run.italic:
            text = f"<em>{text}</em>"
        if run.bold:
            text = f"<strong>{text}</strong>"
        chunks.append(text)
    return "".join(chunks) or html.escape(paragraph.text)


def body_html(document: Document) -> str:
    output: list[str] = []
    list_items: list[str] = []
    first_paragraph = True

    def flush_list() -> None:
        if not list_items:
            return
        output.append("        <ul>")
        output.extend(f"          <li>{item}</li>" for item in list_items)
        output.append("        </ul>")
        list_items.clear()

    for paragraph in document.paragraphs[2:]:
        if not paragraph.text.strip():
            flush_list()
            continue

        content = inline_html(paragraph)
        if paragraph_has_numbering(paragraph):
            list_items.append(content)
            continue

        flush_list()
        size = paragraph_size(paragraph)
        is_bold = paragraph_is_bold(paragraph)
        plain = paragraph.text.strip()

        if is_bold and size >= 22:
            output.append(f"        <h2>{content}</h2>")
        elif is_bold and size >= 16 and re.match(r"^\d+[.)]\s", plain):
            output.append(f"        <h3>{content}</h3>")
        elif is_bold and size >= 16:
            output.append(f"        <h2>{content}</h2>")
        elif is_bold and size >= 12:
            output.append(f"        <h3>{content}</h3>")
        else:
            css_class = ' class="article-lead"' if first_paragraph else ""
            output.append(f"        <p{css_class}>{content}</p>")
            first_paragraph = False

    flush_list()
    return "\n".join(output)


def render_page(article: Article, document: Document) -> str:
    title = document.paragraphs[0].text.strip()
    subtitle = document.paragraphs[1].text.strip()
    word_count = sum(len(paragraph.text.split()) for paragraph in document.paragraphs)
    reading_minutes = max(1, math.ceil(word_count / 200))
    content = body_html(document)

    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(title)} — Smart JRC</title>
<meta name="description" content="{html.escape(subtitle, quote=True)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../css/index.css?v=article-content-20260719">
</head>
<body>
<nav class="nav">
  <div class="wrap nav-in">
    <a href="../index.html" class="brand"><img class="brand-logo" src="../logo/JRC-logo.webp" alt="Smart JRC Financial Group"></a>
    <div class="nav-links">
      <a href="../index.html#servicios" class="nav-link">Servicios</a>
      <a href="../index.html#productos" class="nav-link">Productos</a>
      <a href="../index.html#nosotros" class="nav-link">Nosotros</a>
      <a href="../index.html#blog" class="nav-link">Recursos</a>
      <a href="../diagnostico.html" class="nav-cta">Diagnóstico Gratuito</a>
    </div>
  </div>
</nav>
<main class="article-page">
  <section class="article-hero">
    <div class="wrap-sm">
      <a class="article-back" href="../index.html#blog">← Volver a recursos</a>
      <div class="article-kicker">{html.escape(article.kicker)}</div>
      <h1>{html.escape(title)}</h1>
      <p>{html.escape(subtitle)}</p>
      <div class="article-meta"><span>{reading_minutes} min de lectura</span><span>Smart JRC Financial Group</span></div>
    </div>
  </section>
  <section class="article-body-section">
    <div class="wrap-sm">
      <div class="article-cover {article.cover_class}" aria-hidden="true"><span>{article.cover_number}</span></div>
      <article class="article-content">
{content}
        <div class="article-note"><strong>Nota:</strong> Este contenido es informativo y no constituye asesoría financiera, fiscal o legal. Las estrategias deben evaluarse según cada situación particular y la legislación vigente.</div>
        <div class="article-actions">
          <a class="btn btn-primary" href="../diagnostico.html#nichos">Iniciar diagnóstico <span class="arrow">→</span></a>
          <a class="btn btn-ghost" href="../index.html#blog">Ver más recursos</a>
        </div>
      </article>
    </div>
  </section>
</main>
</body>
</html>
"""


def main() -> None:
    for article in ARTICLES:
        source = source_for(article.source_key)
        document = Document(source)
        if len(document.paragraphs) < 3:
            raise RuntimeError(f"DOCX does not contain enough content: {source}")
        destination = ARTICLES_DIR / article.output
        destination.write_text(render_page(article, document), encoding="utf-8")
        print(f"{source.name} -> {destination.name}")


if __name__ == "__main__":
    main()
