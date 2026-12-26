#!/usr/bin/env python3
"""Remove known generated outputs; leave authored content intact."""

import shutil
from pathlib import Path

root = Path(__file__).resolve().parents[1]
for relative in ["public", "static/assets", "resources/_gen"]:
    path = root / relative
    if path.is_symlink():
        raise SystemExit(f"Refusing to clean symlink: {relative}")
    if path.exists():
        shutil.rmtree(path)
(root / ".hugo_build.lock").unlink(missing_ok=True)
print("Removed generated site, assets, and cache.")
