#!/bin/sh
# Prepare temporary audit assets, run browser tests, and always remove the audit UI.
set -eu
cd "$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
trap 'python3 -c '\''import shutil; shutil.rmtree("public/__qa", ignore_errors=True)'\''' EXIT HUP INT TERM
python3 scripts/prepare_accessibility.py
node_modules/.bin/playwright test --config playwright.config.cjs
