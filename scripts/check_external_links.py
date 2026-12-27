#!/usr/bin/env python3
"""Check HTTP(S) destinations linked from the generated site and write a report."""

from __future__ import annotations

import argparse
import json
import socket
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict, dataclass
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urldefrag, urlsplit
from urllib.request import Request, urlopen

RETRYABLE_STATUS = {408, 425, 429, 500, 502, 503, 504}


@dataclass
class Result:
    url: str
    state: str
    detail: str
    status: int | None = None
    final_url: str | None = None


class ExternalLinks(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.urls: set[str] = set()

    def handle_starttag(self, tag, attributes):
        # Canonical/sitemap metadata points to generated pages, not
        # remote resources that must already exist before a deployment.
        values = dict(attributes)
        if tag == "link" and set(values.get("rel", "").split()) & {
            "canonical",
            "sitemap",
        }:
            return
        for key, value in attributes:
            if key not in {"href", "src"} or not value:
                continue
            url, _ = urldefrag(value)
            if urlsplit(url).scheme.lower() in {"http", "https"}:
                self.urls.add(url)


def collect_targets(site: Path) -> dict[str, list[str]]:
    targets: dict[str, list[str]] = {}
    pages = sorted(site.rglob("*.html"))
    if not pages:
        raise ValueError(f"No generated HTML in {site}; run just build first.")
    for page in pages:
        parser = ExternalLinks()
        parser.feed(page.read_text(encoding="utf-8"))
        for url in sorted(parser.urls):
            targets.setdefault(url, []).append(str(page.relative_to(site)))
    return targets


def load_config(path: Path) -> dict:
    config = json.loads(path.read_text(encoding="utf-8"))
    for key in ["timeout_seconds", "workers"]:
        if not isinstance(config.get(key), int) or config[key] < 1:
            raise ValueError(f"{key} must be a positive integer.")
    if not isinstance(config.get("retries"), int) or config["retries"] < 0:
        raise ValueError("retries must be a nonnegative integer.")
    exclusions = {}
    for entry in config.get("exclude", []):
        url = entry.get("url", "")
        reason = entry.get("reason", "").strip()
        if urlsplit(url).scheme not in {"http", "https"} or not reason:
            raise ValueError("Every exclusion needs an exact HTTP(S) URL and a reason.")
        if url in exclusions:
            raise ValueError(f"Duplicate link exclusion: {url}")
        exclusions[url] = reason
    config["exclusions"] = exclusions
    return config


def check_url(url: str, timeout: int = 15, retries: int = 2) -> Result:
    """Use GET so servers that reject HEAD do not produce false failures."""
    for attempt in range(retries + 1):
        try:
            request = Request(url, headers={"User-Agent": "PortfolioLinkCheck/1.0"})
            with urlopen(request, timeout=timeout) as response:
                status = response.status
                final = response.geturl()
                if 200 <= status < 300:
                    return Result(url, "passed", "HTTP destination reachable", status, final)
                return Result(url, "failed", f"Unexpected HTTP status {status}", status, final)
        except HTTPError as error:
            result = Result(
                url, "failed", f"HTTP {error.code}: {error.reason}", error.code, error.geturl()
            )
            retryable = error.code in RETRYABLE_STATUS
            error.close()
        except (URLError, TimeoutError, socket.timeout, OSError) as error:
            result = Result(url, "failed", f"Network/TLS error: {error}")
            retryable = True
        if not retryable or attempt == retries:
            if result.status == 429:
                result.state = "warning"
                result.detail += "; rate limit persists after retries; verify manually"
            elif result.status is None or result.status in RETRYABLE_STATUS:
                result.state = "warning"
                result.detail += "; temporary failure persists after retries; verify manually"
            return result
        time.sleep(min(2**attempt, 4))
    raise AssertionError("Unreachable retry state")


def check_targets(targets: dict[str, list[str]], config: dict) -> list[Result]:
    exclusions = config["exclusions"]
    results = [
        Result(url, "skipped", exclusions[url]) for url in sorted(targets) if url in exclusions
    ]
    pending = [url for url in sorted(targets) if url not in exclusions]

    def run(url):
        return check_url(url, config["timeout_seconds"], config["retries"])

    with ThreadPoolExecutor(max_workers=config["workers"]) as pool:
        results.extend(pool.map(run, pending))
    return sorted(results, key=lambda result: result.url)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", nargs="?", type=Path, default=Path("public"))
    parser.add_argument("--config", type=Path, default=Path(".linkcheck.json"))
    parser.add_argument("--output", type=Path, default=Path("reports/link-check.json"))
    args = parser.parse_args()
    try:
        config = load_config(args.config)
        targets = collect_targets(args.site)
        results = check_targets(targets, config)
    except (OSError, ValueError) as error:
        parser.exit(1, f"Link checker setup failed: {error}\n")
    report = {
        "summary": {
            state: sum(r.state == state for r in results)
            for state in ["passed", "failed", "skipped", "warning"]
        },
        "results": [{**asdict(result), "source_pages": targets[result.url]} for result in results],
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    for result in results:
        print(f"[{result.state.upper()}] {result.url} — {result.detail}")
    print(f"External links: {report['summary']}; report: {args.output}")
    return int(any(result.state == "failed" for result in results))


if __name__ == "__main__":
    raise SystemExit(main())
