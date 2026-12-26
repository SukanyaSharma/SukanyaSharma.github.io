#!/usr/bin/env python3
"""Validate static search/indexing metadata; require a public URL for a release."""

from __future__ import annotations

import argparse
import ipaddress
import json
import os
import xml.etree.ElementTree as ET
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser

SITEMAP_NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"


class SEOPage(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.titles = []
        self.meta = defaultdict(list)
        self.canonicals = []
        self.schemas = []
        self._title = False
        self._schema = False
        self._buffer = []
        self.feed(html)

    def handle_starttag(self, tag, attributes):
        values = dict(attributes)
        if tag == "title":
            self._title = True
            self._buffer = []
        if tag == "meta":
            name = values.get("name", values.get("property", "")).lower()
            self.meta[name].append(values.get("content", "").strip())
        if tag == "link" and "canonical" in values.get("rel", "").split():
            self.canonicals.append(values.get("href", ""))
        if tag == "script" and values.get("type") == "application/ld+json":
            self._schema = True
            self._buffer = []

    def handle_data(self, text):
        if self._title or self._schema:
            self._buffer.append(text)

    def handle_endtag(self, tag):
        if tag == "title" and self._title:
            self.titles.append("".join(self._buffer).strip())
            self._title = False
        if tag == "script" and self._schema:
            self.schemas.append("".join(self._buffer))
            self._schema = False

    def value(self, name):
        values = self.meta.get(name, [])
        return values[0] if len(values) == 1 else ""

    @property
    def noindex(self):
        return any(
            "noindex" in value.lower() or value.lower() == "none"
            for value in self.meta.get("robots", [])
        )


def valid_public_base(base):
    parsed = urlsplit(base)
    host = parsed.hostname or ""
    if parsed.scheme != "https" or not host or parsed.username or parsed.password:
        return False
    if parsed.query or parsed.fragment or not base.endswith("/"):
        return False
    if host == "localhost" or host.endswith(
        (".localhost", ".local", ".test", ".invalid", ".example")
    ):
        return False
    try:
        if not ipaddress.ip_address(host).is_global:
            return False
    except ValueError:
        pass
    return True


def audit_site(site, base, production=False):
    site = Path(site)
    errors, warnings = [], []
    parsed = urlsplit(base)
    absolute = parsed.scheme in {"https", "http"} and bool(parsed.netloc)
    if production and not valid_public_base(base):
        errors.append(
            "Release requires HUGO_BASEURL to be an absolute public HTTPS URL ending in /, without credentials, a query, or a fragment."
        )
    if not absolute:
        warnings.append(
            "Preview base URL: absolute canonicals and structured data require the final HUGO_BASEURL. Run just release with the live URL before deployment."
        )
    elif parsed.path not in {"", "/"}:
        warnings.append(
            "Project subpath: robots.txt must be checked at the origin root after deployment; the project robots.txt does not control origin crawling."
        )
    files = sorted(path for path in site.rglob("*.html") if "__qa" not in path.parts)
    if not files:
        return {
            "errors": errors + ["No generated HTML; run just build first."],
            "warnings": warnings,
            "pages": 0,
            "sitemap_urls": 0,
        }
    expected = set()
    titles, descriptions = {}, {}
    robot = RobotFileParser()
    robot_path = site / "robots.txt"
    robot_text = robot_path.read_text(encoding="utf-8") if robot_path.exists() else ""
    if not robot_text:
        errors.append("Missing robots.txt.")
    robot.parse(robot_text.splitlines())
    for path in files:
        relative = path.relative_to(site).as_posix()
        route = relative.removesuffix("index.html")
        canonical = urljoin(base.rstrip("/") + "/", route)
        page = SEOPage(path.read_text(encoding="utf-8"))
        if len(page.titles) != 1 or not page.titles[0]:
            errors.append(f"{relative}: missing or duplicate page title.")
        else:
            if page.titles[0] in titles:
                errors.append(f"{relative}: duplicate title also used by {titles[page.titles[0]]}.")
            titles[page.titles[0]] = relative
        description = page.value("description")
        if not description:
            errors.append(f"{relative}: missing or duplicate description.")
        elif not page.noindex:
            if description in descriptions:
                errors.append(
                    f"{relative}: duplicate description also used by {descriptions[description]}."
                )
            descriptions[description] = relative
        if not page.value("robots"):
            errors.append(f"{relative}: missing or duplicate robots directive.")
        if relative == "index.html" and page.noindex:
            errors.append("Homepage must not be noindex in a publication build.")
        if not page.noindex:
            expected.add(canonical)
            for crawler in ["Googlebot", "bingbot"]:
                if robot_text and not robot.can_fetch(crawler, canonical):
                    errors.append(f"{relative}: robots.txt blocks {crawler}.")
        if absolute:
            if page.canonicals != [canonical]:
                errors.append(f"{relative}: canonical URL must be exactly {canonical}.")
            if page.value("og:url") != canonical:
                errors.append(f"{relative}: og:url does not match its canonical URL.")
            if (
                page.value("og:description") != description
                or page.value("twitter:description") != description
            ):
                errors.append(
                    f"{relative}: share descriptions do not match the Markdown-derived description."
                )
            if len(page.schemas) != 1:
                errors.append(f"{relative}: expected one JSON-LD graph.")
            else:
                try:
                    graph = json.loads(page.schemas[0])
                    if graph.get("@context") != "https://schema.org":
                        raise ValueError("wrong schema context")
                    nodes = graph.get("@graph", [])
                    people = [node for node in nodes if node.get("@type") == "Person"]
                    websites = [node for node in nodes if node.get("@type") == "WebSite"]
                    pages = [
                        node
                        for node in nodes
                        if node.get("@type") in {"WebPage", "ProfilePage", "CollectionPage"}
                    ]
                    if (
                        len(people) != 1
                        or not people[0].get("name")
                        or len(websites) != 1
                        or len(pages) != 1
                    ):
                        raise ValueError("incomplete person/website/page graph")
                    if (
                        pages[0].get("url") != canonical
                        or pages[0].get("description") != description
                    ):
                        raise ValueError("page schema URL/description mismatch")
                    if relative == "index.html" and pages[0].get("@type") != "ProfilePage":
                        raise ValueError("homepage should describe the personal profile")
                except (ValueError, TypeError, AttributeError) as error:
                    errors.append(f"{relative}: invalid JSON-LD: {error}")
        elif page.canonicals:
            errors.append(
                f"{relative}: relative-base preview must not emit a guessed canonical URL."
            )
    try:
        tree = ET.parse(site / "sitemap.xml")
        locations = [
            node.text or "" for node in tree.getroot().findall(f"{SITEMAP_NS}url/{SITEMAP_NS}loc")
        ]
        if len(set(locations)) != len(locations):
            errors.append("Sitemap contains duplicate URLs.")
        if set(locations) != expected:
            errors.append(
                f"Sitemap does not exactly match indexable HTML pages: missing={sorted(expected - set(locations))}, extra={sorted(set(locations) - expected)}"
            )
        if absolute and any(not url.startswith(base) for url in locations):
            errors.append("Sitemap contains URLs outside the configured base URL.")
    except (OSError, ET.ParseError) as error:
        locations = []
        errors.append(f"Missing or invalid sitemap.xml: {error}")
    if absolute and f"Sitemap: {urljoin(base, 'sitemap.xml')}" not in robot_text:
        errors.append("robots.txt must advertise the absolute sitemap URL.")
    return {
        "errors": errors,
        "warnings": warnings,
        "pages": len(files),
        "sitemap_urls": len(locations),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", nargs="?", type=Path, default=Path("public"))
    parser.add_argument("--production", action="store_true")
    args = parser.parse_args()
    result = audit_site(args.site, os.environ.get("HUGO_BASEURL", "/"), args.production)
    for warning in result["warnings"]:
        print(f"NOTE: {warning}")
    if result["errors"]:
        raise SystemExit("\n".join(result["errors"]))
    print(
        f"PASS: search metadata, crawler access, and sitemap coverage for {result['pages']} pages / {result['sitemap_urls']} sitemap URLs"
        + (" (production URL validation)." if args.production else ".")
    )


if __name__ == "__main__":
    main()
