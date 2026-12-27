#!/usr/bin/env python3
"""Validate deployable HTML, local resources, and the single-CSS contract."""

import hashlib
import os
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
SITE = (ROOT / (sys.argv[1] if len(sys.argv) > 1 else "public")).resolve()
base = urlsplit(os.environ.get("HUGO_BASEURL", "/"))
prefix = base.path.rstrip("/")
stylesheet_version = hashlib.sha256((ROOT / "styles/global.css").read_bytes()).hexdigest()
stylesheet_url = prefix + "/assets/style.css?v=" + stylesheet_version


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.ids, self.refs, self.css, self.errors = set(), [], [], []
        self.h1 = 0
        self.feed(text)

    def handle_starttag(self, tag, attributes):
        a = dict(attributes)
        if "id" in a:
            if a["id"] in self.ids:
                self.errors.append("duplicate ID: " + a["id"])
            self.ids.add(a["id"])
        if tag == "img" and "alt" not in a:
            self.errors.append("image is missing its alt attribute")
        if tag == "h1":
            self.h1 += 1
        if tag == "style" or "style" in a:
            self.errors.append("inline styling; move it to styles/global.css")
        if tag == "link" and a.get("rel") == "stylesheet":
            self.css.append(a.get("href"))
        for key in ["href", "src"]:
            if key in a:
                self.refs.append(a[key])


pages = {p: Page(p.read_text()) for p in SITE.rglob("*.html")}
if not pages:
    raise SystemExit("No HTML found. Run just build first.")
errors = []
for path, page in pages.items():
    errors.extend(f"{path.relative_to(SITE)}: {v}" for v in page.errors)
    if page.h1 != 1:
        errors.append(f"{path.relative_to(SITE)}: expected one H1; found {page.h1}")
    if page.css != [stylesheet_url]:
        errors.append(f"{path.name}: expected the single global stylesheet")
    for ref in page.refs:
        u = urlsplit(ref)
        if u.scheme or u.netloc:
            if not (base.netloc and u.netloc == base.netloc):
                continue
        if not u.path:
            target = path
        elif u.path.startswith("/"):
            if prefix and not (u.path == prefix or u.path.startswith(prefix + "/")):
                errors.append(f"{path.name}: URL escapes deployment subpath: {ref}")
                continue
            relative = u.path[len(prefix) :].lstrip("/")
            target = (SITE / unquote(relative)).resolve()
        else:
            target = (path.parent / unquote(u.path)).resolve()
        if target.is_dir():
            target /= "index.html"
        if not target.is_relative_to(SITE):
            errors.append(f"{path.name}: URL escapes site: {ref}")
        elif not target.is_file():
            errors.append(f"{path.name}: missing target: {ref}")
        elif u.fragment and target in pages and unquote(u.fragment) not in pages[target].ids:
            errors.append(f"{path.name}: missing anchor: {ref}")
if (SITE / "assets/style.css").read_bytes() != (ROOT / "styles/global.css").read_bytes():
    errors.append("Generated CSS does not match styles/global.css; run just assets.")
if errors:
    raise SystemExit("\n".join(errors))
print(
    f"PASS: {len(pages)} HTML pages, local links/anchors/assets, one global stylesheet, no inline styles."
)
