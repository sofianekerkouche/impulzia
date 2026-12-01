#!/usr/bin/env python3
"""Synchronize the canonical Impulzia shared components across every HTML page.

- components/header.html and components/footer.html: every page.
- components/portfolio-cta.html: every page that contains the shared
  portfolio CTA (<section class="portfolio-cta-shared" ...>).

Edit the files in components/, then run:
  python sync-layout.py         # header, footer and portfolio CTA
  python sync-layout.py --cta   # portfolio CTA only (header/footer untouched)
"""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent
ENC = "utf-8"  # explicit: the Windows default (cp1252) cannot read the pages
HEADER = (ROOT / "components" / "header.html").read_text(encoding=ENC)
FOOTER = (ROOT / "components" / "footer.html").read_text(encoding=ENC)
PORTFOLIO_CTA = (ROOT / "components" / "portfolio-cta.html").read_text(encoding=ENC)


def for_page(fragment, page):
    depth = len(page.relative_to(ROOT).parts) - 1
    prefix = "../" * depth
    fragment = fragment.replace('href="#accueil"', f'href="{prefix}index.html#accueil"')
    fragment = fragment.replace('href="#services"', f'href="{prefix}index.html#services"')
    fragment = fragment.replace('href="realisations/index.html"', f'href="{prefix}realisations/index.html"')
    fragment = fragment.replace('href="#tarifs"', f'href="{prefix}index.html#tarifs"')
    fragment = fragment.replace('href="#contact"', f'href="{prefix}index.html#contact"')
    return fragment


CTA_ONLY = "--cta" in sys.argv[1:]

for page in sorted(ROOT.rglob("*.html")):
    if "components" in page.relative_to(ROOT).parts:
        continue
    with open(page, encoding=ENC, newline="") as f:  # keep original line endings
        html = f.read()
    nav = for_page(HEADER, page)
    footer = for_page(FOOTER, page)
    cta = for_page(PORTFOLIO_CTA, page).strip()
    original = html
    if not CTA_ONLY:
        html = re.sub(r'<nav id="navbar"[\s\S]*?</nav>', lambda _: nav, html, count=1)
        html = re.sub(r'<footer class="footer"[\s\S]*?</footer>', lambda _: footer, html, count=1)
    # The placeholder must start its line: a mention inside a comment or text never matches.
    html = re.sub(r'(?m)^([ \t]*)<section class="portfolio-cta-shared"[\s\S]*?</section>',
                  lambda m: m.group(1) + cta, html, count=1)
    if html != original:
        with open(page, "w", encoding=ENC, newline="") as f:
            f.write(html)
        print("  mis à jour :", page.relative_to(ROOT).as_posix())
print("CTA portfolio synchronisé." if CTA_ONLY else "Header, footer et CTA portfolio synchronisés.")
