#!/usr/bin/env python3
"""Serve generated audit pages with the configured GitHub Pages URL prefix."""

import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parents[1]
prefix = urlsplit(os.environ.get("HUGO_BASEURL", "/")).path.rstrip("/")


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if prefix and (self.path == prefix or self.path.startswith(prefix + "/")):
            self.path = self.path[len(prefix) :] or "/"
        return super().do_GET()

    def log_message(self, *_args):
        pass


server = ThreadingHTTPServer(("127.0.0.1", 4175), partial(Handler, directory=str(root / "public")))
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
