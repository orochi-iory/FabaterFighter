#!/usr/bin/env python3
"""Genera la guía HTML desde la biblia Markdown. Requiere markdown2."""
from pathlib import Path
import html
import re
import markdown2

ROOT = Path(__file__).resolve().parent.parent
text = (ROOT / 'Biblia_de_la_saga_plan_general.md').read_text(encoding='utf-8')
# Cada apartado numerado es una tarjeta navegable. El Markdown sigue siendo la fuente única.
text = re.sub(r'(?m)^## 1\. ', '# 1. ', text, count=1)
parts = re.split(r'(?m)(?=^# \d+\. )', text)
sections = []
for part in parts[1:]:
    title = re.match(r'# (\d+)\. (.+)', part)
    if not title:
        continue
    num, name = title.groups()
    # El título principal de la página ya es h1; conservar la jerarquía interna.
    content = re.sub(r'(?m)^(#{1,5})(?= )', lambda m: '#' + m.group(1), part.strip())
    rendered = markdown2.markdown(content, extras=['tables', 'fenced-code-blocks', 'cuddled-lists'])
    sections.append((num, name, rendered))

nav = '\n'.join(f'<a href="#seccion-{num}"><span>{int(num):02}</span>{html.escape(name)}</a>' for num,name,_ in sections)
articles = '\n'.join(f'<section id="seccion-{num}" class="guide-section" data-section><div class="section-kicker">CUADERNO DE SAGA <span>✦</span> {int(num):02}</div>{content}</section>' for num,_,content in sections)
page = '''<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#1e3030"><title>La biblia de la saga · La ciudad debajo del agua</title><link rel="stylesheet" href="style.css?v=3"><link rel="stylesheet" href="guia.css?v=1"></head>
<body class="guide-body">
<aside class="guide-sidebar" id="guideSidebar" aria-label="Índice de la guía">
  <div class="guide-brand"><span>✳</span><div>EL RINCÓN DE LECTURA<small>CUADERNO DE LA SAGA</small></div><button id="guideClose" class="guide-close" aria-label="Cerrar índice">×</button></div>
  <a class="back-reader" href="index.html">← <span>Volver al lector</span></a>
  <div class="side-title"><span>EN ESTE DOCUMENTO</span><span>✦</span></div>
  <nav class="guide-nav" aria-label="Secciones de la biblia">__NAV__</nav>
  <p class="side-note">Un mapa para construir la historia, no un camino cerrado.</p>
</aside>
<div class="guide-overlay" id="guideOverlay"></div>
<main class="guide-main">
  <header class="guide-top"><button id="guideMenu" class="guide-menu" aria-label="Abrir índice">☰</button><span>LA CIUDAD DEBAJO DEL AGUA <b>/</b> CUADERNO DE SAGA</span><a href="index.html">← Volver al lector</a></header>
  <div class="guide-content">
    <div class="guide-hero"><div class="hero-copy"><p class="guide-eyebrow">DOCUMENTO DE TRABAJO <span>✦</span> VERSIÓN 0.1</p><h1>El mapa de<br><em>nuestra historia.</em></h1><p>Un lugar para dar forma a la ciudad, sus habitantes y todo lo que está por venir.</p><div class="hero-meta"><span>✧ &nbsp; GUÍA DE ESTILO</span><span>✧ &nbsp; PERSONAJES Y FACCIONES</span><span>✧ &nbsp; PLAN GENERAL</span></div></div><div class="hero-art" aria-hidden="true"></div></div>
    <div class="spoiler"><span class="spoiler-symbol">✳</span><div><strong>Aviso: aquí están todos los secretos.</strong><p>Esta guía incluye el final propuesto de la saga y sus giros. Es un documento de trabajo abierto a cambios, separado de la novela.</p></div><span class="spoiler-tag">CONTENIDO CON GIROS</span></div>
    <div class="guide-intro"><div><p class="guide-eyebrow">UN UNIVERSO EN CONSTRUCCIÓN</p><h2>La biblia de la saga<span>.</span></h2><p>Explora las secciones o busca una palabra para encontrar los apartados donde aparece.</p></div><label class="guide-search"><span aria-hidden="true">⌕</span><span class="sr-only">Buscar en la guía</span><input type="search" id="guideSearch" placeholder="Buscar en la guía…" autocomplete="off"></label></div>
    <div class="guide-stats"><span><b>14</b> apartados</span><span><b>3</b> libros propuestos</span><span><b>1</b> historia por construir</span></div>
    <p id="searchStatus" class="search-status" aria-live="polite"></p>
    <div class="guide-sections">__ARTICLES__</div>
    <div class="guide-end">✦ <span>El rumbo puede cambiar. La historia la construimos juntos.</span> ✦</div>
  </div>
</main><script src="guia.js?v=1"></script></body></html>'''.replace('__NAV__', nav).replace('__ARTICLES__', articles)
(ROOT / 'guia.html').write_text(page, encoding='utf-8')
print(f'Generada guia.html con {len(sections)} secciones.')
