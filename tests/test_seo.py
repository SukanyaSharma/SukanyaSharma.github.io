"""Catch search regressions without contacting a search engine or live site."""

import html
import json
import tempfile
import unittest
from pathlib import Path

from scripts.check_seo import audit_site, valid_public_base


class SearchMetadataTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.base = "https://sukanyasharma.github.io/portfolio/"
        self.write_site()

    def write_site(self):
        description = "A planner's projects & research."
        graph = {
            "@context": "https://schema.org",
            "@graph": [
                {"@type": "Person", "name": "Sukanya Sharma"},
                {"@type": "WebSite", "url": self.base},
                {"@type": "ProfilePage", "url": self.base, "description": description},
            ],
        }
        escaped = html.escape(description, quote=True)
        (self.root / "index.html").write_text(
            '<title>Portfolio</title><meta name="robots" content="index, follow">'
            f'<meta name="description" content="{escaped}">'
            f'<meta property="og:description" content="{escaped}">'
            f'<meta name="twitter:description" content="{escaped}">'
            f'<meta property="og:url" content="{self.base}">'
            f'<link rel="canonical" href="{self.base}">'
            f'<script type="application/ld+json">{json.dumps(graph)}</script>'
        )
        (self.root / "robots.txt").write_text(
            f"User-agent: *\nDisallow:\nSitemap: {self.base}sitemap.xml\n"
        )
        (self.root / "sitemap.xml").write_text(
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            f"<url><loc>{self.base}</loc></url></urlset>"
        )

    def replace(self, filename, before, after):
        path = self.root / filename
        original = path.read_text()
        self.assertIn(before, original)
        path.write_text(original.replace(before, after))

    def errors(self):
        return "\n".join(audit_site(self.root, self.base, production=True)["errors"])

    def test_valid_root_and_repository_path_releases(self):
        for base in [self.base, "https://sukanyasharma.github.io/"]:
            with self.subTest(base=base):
                self.base = base
                self.write_site()
                self.assertEqual(self.errors(), "")

    def test_both_crawlers_must_be_allowed(self):
        self.replace("robots.txt", "Disallow:", "Disallow: /")
        self.assertIn("blocks Googlebot", self.errors())
        self.assertIn("blocks bingbot", self.errors())

    def test_accidental_homepage_noindex_fails(self):
        self.replace("index.html", 'content="index, follow"', 'content="noindex, follow"')
        self.assertIn("Homepage must not be noindex", self.errors())

    def test_sitemap_cannot_include_unpublished_or_omit_live_pages(self):
        self.replace("sitemap.xml", f"<loc>{self.base}</loc>", f"<loc>{self.base}draft/</loc>")
        self.assertIn("Sitemap does not exactly match", self.errors())

    def test_canonical_cannot_escape_repository_path(self):
        self.replace(
            "index.html",
            f'rel="canonical" href="{self.base}"',
            'rel="canonical" href="https://sukanyasharma.github.io/"',
        )
        self.assertIn("canonical URL must be exactly", self.errors())

    def test_malformed_structured_data_fails(self):
        self.replace("index.html", '"@graph": [', '"@graph": invalid [')
        self.assertIn("invalid JSON-LD", self.errors())

    def test_repeated_template_description_is_detected(self):
        page = self.root / "projects/index.html"
        page.parent.mkdir()
        page.write_text((self.root / "index.html").read_text())
        self.assertIn("duplicate description", self.errors())

    def test_missing_crawler_and_sitemap_files_fail(self):
        (self.root / "robots.txt").unlink()
        (self.root / "sitemap.xml").unlink()
        self.assertIn("Missing robots.txt", self.errors())
        self.assertIn("Missing or invalid sitemap.xml", self.errors())

    def test_release_rejects_local_relative_and_insecure_urls(self):
        for base in [
            "/",
            "http://sukanyasharma.github.io/",
            "https://localhost/",
            "https://127.0.0.1/",
            "https://192.168.1.1/",
            "https://preview.invalid/",
            "https://user:password@host.test/",
            "https://sukanyasharma.github.io/?query=1",
            "https://sukanyasharma.github.io/#section",
            "https://sukanyasharma.github.io/portfolio",
        ]:
            with self.subTest(base=base):
                self.assertFalse(valid_public_base(base))
                self.assertIn(
                    "Release requires HUGO_BASEURL",
                    "\n".join(audit_site(self.root, base, production=True)["errors"]),
                )


if __name__ == "__main__":
    unittest.main()
