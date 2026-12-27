"""Exercise the checker against local HTTP endpoints; tests need no internet."""

import json
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch
from urllib.error import URLError

from scripts.check_external_links import check_targets, check_url, collect_targets, load_config


class Handler(BaseHTTPRequestHandler):
    attempts = 0

    def do_GET(self):
        if self.path == "/redirect":
            self.send_response(302)
            self.send_header("Location", "/ok")
        elif self.path == "/missing":
            self.send_response(404)
        elif self.path == "/forbidden":
            self.send_response(403)
        elif self.path == "/limited":
            type(self).attempts += 1
            self.send_response(429)
        elif self.path == "/unavailable":
            type(self).attempts += 1
            self.send_response(503)
        elif self.path == "/temporary":
            type(self).attempts += 1
            self.send_response(503 if type(self).attempts == 1 else 200)
        else:
            self.send_response(200)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, *_args):
        pass


class ExternalLinkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f"http://127.0.0.1:{cls.server.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def test_redirect_is_followed(self):
        result = check_url(self.base + "/redirect")
        self.assertEqual(result.state, "passed")
        self.assertEqual(result.final_url, self.base + "/ok")

    def test_missing_and_forbidden_are_failures(self):
        for suffix, status in [("/missing", 404), ("/forbidden", 403)]:
            result = check_url(self.base + suffix)
            self.assertEqual(result.state, "failed")
            self.assertEqual(result.status, status)

    def test_transient_server_error_is_retried(self):
        Handler.attempts = 0
        with patch("scripts.check_external_links.time.sleep"):
            result = check_url(self.base + "/temporary", retries=1)
        self.assertEqual(result.state, "passed")
        self.assertEqual(Handler.attempts, 2)

    def test_persistent_rate_limit_is_warning_after_retries(self):
        Handler.attempts = 0
        with patch("scripts.check_external_links.time.sleep"):
            result = check_url(self.base + "/limited", retries=2)
        self.assertEqual(result.state, "warning")
        self.assertEqual(result.status, 429)
        self.assertEqual(Handler.attempts, 3)

    def test_persistent_server_error_warns_after_retries(self):
        Handler.attempts = 0
        with patch("scripts.check_external_links.time.sleep"):
            result = check_url(self.base + "/unavailable", retries=2)
        self.assertEqual(result.state, "warning")
        self.assertEqual(result.status, 503)
        self.assertEqual(Handler.attempts, 3)

    def test_network_failures_warn_after_retries(self):
        with patch(
            "scripts.check_external_links.urlopen", side_effect=URLError("unreachable")
        ) as request:
            with patch("scripts.check_external_links.time.sleep"):
                result = check_url("https://example.invalid/", retries=1)
        self.assertEqual(result.state, "warning")
        self.assertIn("verify manually", result.detail)
        self.assertEqual(request.call_count, 2)

    def test_collects_unique_destinations_with_sources(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / "a.html").write_text(
                '<a href="https://example.org/#one">A</a><img src="https://example.org/photo.svg"><a href="/local/">Local</a>'
            )
            (root / "b.html").write_text('<a href="https://example.org/#two">B</a>')
            targets = collect_targets(root)
        self.assertEqual(targets["https://example.org/"], ["a.html", "b.html"])
        self.assertIn("https://example.org/photo.svg", targets)
        self.assertEqual(len(targets), 2)

    def test_exact_exclusion_is_reported_and_does_not_cover_other_links(self):
        config = {
            "workers": 1,
            "timeout_seconds": 2,
            "retries": 0,
            "exclusions": {self.base + "/forbidden": "Manual check required"},
        }
        results = check_targets(
            {self.base + "/forbidden": ["index.html"], self.base + "/missing": ["index.html"]},
            config,
        )
        self.assertEqual(
            {r.url: r.state for r in results},
            {self.base + "/forbidden": "skipped", self.base + "/missing": "failed"},
        )

    def test_generated_metadata_does_not_require_an_already_live_site(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / "index.html").write_text(
                '<link rel="canonical" href="https://new-site.invalid/">'
                '<link rel="sitemap" href="https://new-site.invalid/sitemap.xml">'
                '<link rel="alternate" href="https://example.org/feed.xml">'
                '<a href="https://example.org/report">Report</a>'
            )
            self.assertEqual(
                set(collect_targets(root)),
                {"https://example.org/feed.xml", "https://example.org/report"},
            )

    def test_exclusion_without_reason_is_rejected(self):
        with tempfile.TemporaryDirectory() as temporary:
            config = Path(temporary) / "config.json"
            config.write_text(
                json.dumps(
                    {
                        "workers": 1,
                        "timeout_seconds": 2,
                        "retries": 0,
                        "exclude": [{"url": "https://example.org/"}],
                    }
                )
            )
            with self.assertRaises(ValueError):
                load_config(config)


if __name__ == "__main__":
    unittest.main()
