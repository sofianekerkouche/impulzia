#!/usr/bin/env python3
"""Synchronize the shared Impulzia components across the public HTML pages.

Scope: the .html files at the root and directly inside realisations/, nothing
else. functions/ (Locappart archive) and any other folder are never read.

- components/header.html, components/footer.html, components/theme-init.html,
  components/theme-color.html:
  every public page, plus the case study template.
- components/portfolio-cta.html: public pages that contain the shared
  portfolio CTA (<section class="portfolio-cta-shared" ...>).
- ?v=<content hash> on every local css/ and js/ link: the version changes only
  when the file itself changes, so browsers never mix old and new files.

After editing components/, css/ or js/, run:
  python sync-layout.py          # everything
  python sync-layout.py --cta    # portfolio CTA only
  python sync-layout.py --check  # write nothing, exit 1 if a page is out of date
"""
from hashlib import sha256
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent
ENC = "utf-8"  # explicit: the Windows default (cp1252) cannot read the pages
TEMPLATE = ROOT / "components" / "etude-de-cas-modele.html"
PAGES = sorted([*ROOT.glob("*.html"), *(ROOT / "realisations").glob("*.html")])

ARGS = sys.argv[1:]
if set(ARGS) - {"--cta", "--check"}:
    sys.exit("Options : --cta, --check")
CTA_ONLY = "--cta" in ARGS
CHECK = "--check" in ARGS


def component(name):
    """Section links become root-absolute: identical on every page, at any depth (404 included)."""
    fragment = (ROOT / "components" / name).read_text(encoding=ENC).strip()
    return re.sub(r'href="(#(?:accueil|services|tarifs|contact))"', r'href="/\1"', fragment)


HEADER = component("header.html")
FOOTER = component("footer.html")
THEME_INIT = component("theme-init.html")
THEME_COLOR = component("theme-color.html")
PORTFOLIO_CTA = component("portfolio-cta.html")


def version(path):
    # Line endings are ignored: Git may check the same file out as LF or CRLF.
    return sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:8]


VERSIONS = {f"{d}/{f.name}": version(f) for d in ("css", "js") for f in (ROOT / d).glob(f"*.{d}")}


def stamp(html):
    return re.sub(
        r'((?:href|src)="(?:\.\./|/)?)((?:css|js)/[\w.-]+\.(?:css|js))(?:\?[^"]*)?"',
        lambda m: f'{m.group(1)}{m.group(2)}?v={VERSIONS[m.group(2)]}"', html)


def set_theme_init(html, page):
    html, done = re.subn(r'<script data-theme-init>[\s\S]*?</script>', lambda _: THEME_INIT, html, count=1)
    if not done:  # new page: right after the viewport, before any stylesheet
        html, done = re.subn(r'(<meta name="viewport"[^>]*>\n)', lambda m: m.group(1) + "  " + THEME_INIT + "\n",
                             html, count=1)
    if not done:
        sys.exit(f"{page.name} : <meta name=\"viewport\"> introuvable")
    return html


def set_theme_color(html):
    """One theme-color per page, right after the theme script that it follows."""
    html = re.sub(r'[ \t]*<meta name="theme-color"[^>]*>\n', "", html)
    html = re.sub(r'[ \t]*<script data-theme-color>[\s\S]*?</script>\n', "", html)
    return html.replace(THEME_INIT, THEME_INIT + "\n  " + THEME_COLOR, 1)


changed = []
for page in PAGES + [TEMPLATE]:
    if CTA_ONLY and page == TEMPLATE:
        continue
    with open(page, encoding=ENC, newline="") as f:
        raw = f.read()
    original = html = raw.replace("\r\n", "\n")
    if not CTA_ONLY:
        html = re.sub(r'<nav id="navbar"[\s\S]*?</nav>', lambda _: HEADER, html, count=1)
        html = re.sub(r'<footer class="footer"[\s\S]*?</footer>', lambda _: FOOTER, html, count=1)
        html = stamp(set_theme_color(set_theme_init(html, page)))
    if page != TEMPLATE:  # the template keeps its empty CTA placeholder
        # The placeholder must start its line: a mention inside a comment or text never matches.
        html = re.sub(r'(?m)^([ \t]*)<section class="portfolio-cta-shared"[\s\S]*?</section>',
                      lambda m: m.group(1) + PORTFOLIO_CTA, html, count=1)
    if html != original:
        changed.append(page)
        if not CHECK:
            crlf = raw.count("\r\n") * 2 > raw.count("\n")  # keep the page's main line ending
            with open(page, "w", encoding=ENC, newline="\r\n" if crlf else "\n") as f:
                f.write(html)
        print("  à synchroniser :" if CHECK else "  mis à jour :", page.relative_to(ROOT).as_posix())

if CHECK:
    print(f"{len(changed)} page(s) à synchroniser." if changed else "Toutes les pages sont à jour.")
    sys.exit(1 if changed else 0)
print("CTA portfolio synchronisé." if CTA_ONLY else "Header, footer, thème, CTA portfolio et versions synchronisés.")
