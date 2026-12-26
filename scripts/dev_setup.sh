#!/bin/sh
# Install development checks; these are not required to build or serve the site.
set -eu
cd "$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
python3 -m venv .venv
.venv/bin/python -m pip install --requirement requirements-dev.txt
npm ci
