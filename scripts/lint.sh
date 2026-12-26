#!/bin/sh
set -eu
cd "$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
if [ ! -x .venv/bin/ruff ] || [ ! -x node_modules/.bin/prettier ]; then
    printf '%s\n' 'Install development checks first: just dev-setup' >&2
    exit 1
fi
.venv/bin/ruff check scripts tests
.venv/bin/ruff format --check scripts tests
node_modules/.bin/prettier --check .
node_modules/.bin/eslint scripts/archive.js tests/accessibility/checks.js tests/accessibility/harness.js
node --check scripts/archive.js
sh -n scripts/install_tools.sh scripts/dev_setup.sh scripts/lint.sh scripts/accessibility.sh
