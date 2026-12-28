#!/usr/bin/env python3
"""End-to-end checks of real authoring workflows in a temporary checkout."""

import hashlib
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from check_seo import SEOPage

SOURCE = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix="portfolio-build-") as temporary:
    root = Path(temporary) / "portfolio"
    shutil.copytree(
        SOURCE,
        root,
        ignore=shutil.ignore_patterns(
            "public",
            ".tools",
            ".git",
            ".openai",
            ".venv",
            ".ruff_cache",
            "node_modules",
            "reports",
            "dist",
            "__pycache__",
        ),
    )
    shutil.rmtree(root / "static/assets", ignore_errors=True)

    def run(*args, env=None):
        result = subprocess.run(
            args, cwd=root, env=env, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT
        )
        if result.returncode:
            raise AssertionError(result.stdout)
        return result.stdout

    # Clean checkout must produce all assets without a checked-in generated image.
    run("just", "check")
    assets = root / "static/assets"
    first = {
        p.relative_to(assets).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
        for p in assets.rglob("*")
        if p.is_file()
    }
    run("just", "assets")
    assert first == {
        p.relative_to(assets).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
        for p in assets.rglob("*")
        if p.is_file()
    }, "Asset output is not deterministic"
    # A new file must be a draft until explicitly published.
    run("just", "new-project", "maintenance-example")
    file = root / "content/projects/maintenance-example.md"
    text = file.read_text()
    assert "draft: true" in text
    run("just", "check")
    assert not (root / "public/projects/maintenance-example/index.html").exists(), (
        "Draft was published"
    )
    # Authoring Markdown and a new category should require no template edits.
    text = re.sub(
        r"^description:.*$", "description: 'A maintenance smoke check.'", text, flags=re.M
    )
    text = re.sub(r"^category:.*$", "category: 'New research category'", text, flags=re.M)
    for key in ["period", "organization", "place", "role"]:
        text = re.sub(rf"^{key}:.*$", f"{key}: 'Example'", text, flags=re.M)
    text = text.replace("draft: true", "draft: false")
    text += "\nA **bold finding** in Markdown.\n\n| Field | Value |\n| --- | --- |\n| Source | Markdown |\n"
    file.write_text(text)
    css = root / "styles/global.css"
    css.write_text(
        re.sub(r"(--accent:\s*)#[0-9a-fA-F]{6}", r"\g<1>#ddeeff", css.read_text(), count=1)
    )
    environment = dict(os.environ, HUGO_BASEURL="https://sukanyasharma.github.io/portfolio/")
    environment["HUGO_GOOGLE_SITE_VERIFICATION"] = "test-google-verification"
    environment["HUGO_BING_SITE_VERIFICATION"] = "test-bing-verification"
    run("just", "release", env=environment)
    page = (root / "public/projects/maintenance-example/index.html").read_text()
    index = (root / "public/index.html").read_text()
    assert "<strong>bold finding</strong>" in page and "<table>" in page, (
        "Markdown was not rendered"
    )
    assert "New research category" in index, "Archive did not discover the category"
    assert "/portfolio/assets/style.css" in page, "Stylesheet escaped repository subpath"
    assert "/portfolio/assets/brand.svg" in page, "Brand mark escaped repository subpath"
    assert "/portfolio/projects/maintenance-example/" in index, (
        "Project link escaped repository subpath"
    )
    assert "#ddeeff" in (root / "public/assets/style.css").read_text()
    assert "#ddeeff" in (root / "public/assets/favicon.svg").read_text(), (
        "Favicon did not pick up global CSS color"
    )
    metadata = SEOPage(index)
    assert metadata.value("google-site-verification") == "test-google-verification"
    assert metadata.value("msvalidate.01") == "test-bing-verification"
    sitemap = (root / "public/sitemap.xml").read_text()
    assert "maintenance-example/" in sitemap
    assert "/sections/" not in sitemap, "Headless homepage sections leaked into the sitemap"
    # Explicit noindex pages must remain absent from the sitemap.
    file.write_text(text.replace("draft: false", "draft: false\nnoindex: true"))
    run("just", "release", env=environment)
    assert "maintenance-example/" not in (root / "public/sitemap.xml").read_text()
    # Removing a Markdown file must remove its output on the next build.
    file.unlink()
    run("just", "check", env=environment)
    assert not (root / "public/projects/maintenance-example/index.html").exists(), (
        "Removed project left stale HTML"
    )
    # Personal-site hosting must produce the same validated metadata at the root.
    environment["HUGO_BASEURL"] = "https://sukanyasharma.github.io/"
    run("just", "release", env=environment)
print(
    "PASS: clean asset generation, deterministic rebuilds, drafts, Markdown rendering, automatic categories, global CSS/favicon edits, root/subpath releases, search verification tags, sitemap exclusions, and stale-page cleanup."
)
