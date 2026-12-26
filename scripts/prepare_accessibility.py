#!/usr/bin/env python3
"""Prepare a temporary browser audit UI; never include it in the deployed site."""

import json
import os
import shutil
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parents[1]
site = root / "public"
output = site / "__qa"
if output.exists():
    shutil.rmtree(output)
output.mkdir()
prefix = urlsplit(os.environ.get("HUGO_BASEURL", "/")).path.rstrip("/")
pages = []
for page in sorted(site.rglob("*.html")):
    if "__qa" in page.parts:
        continue
    path = page.relative_to(site).as_posix()
    path = path.removesuffix("index.html")
    pages.append(prefix + "/" + path)
manifest = {"pages": pages, "widths": [320, 360, 390, 768, 1024, 1440, 1920], "prefix": prefix}
(output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
shutil.copyfile(root / "node_modules/axe-core/axe.min.js", output / "axe.min.js")
for name in ["checks.js", "harness.js"]:
    shutil.copyfile(root / "tests/accessibility" / name, output / name)
(output / "index.html").write_text(f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Portfolio accessibility audit</title><link rel="stylesheet" href="{prefix}/assets/style.css"><script src="checks.js" defer></script><script src="harness.js" defer></script></head><body><main class="wrap standalone-section"><h1>Portfolio accessibility audit</h1><p>Development-only checks of the generated site. This page is removed before packaging or deployment.</p><p><button class="button" id="run-quick">Run quick audit</button> <button class="button secondary" id="run-full">Run full audit</button></p><p id="audit-status" role="status" aria-live="polite">Ready</p><pre class="qa-report" id="audit-summary"></pre><div class="qa-stage" id="audit-stage"></div><script id="audit-report" type="application/json">{{}}</script></main></body></html>''')
print(f"Prepared temporary audit UI for {len(pages)} pages at {prefix}/__qa/index.html")
