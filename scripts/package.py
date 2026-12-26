#!/usr/bin/env python3
"""Package source only; generated assets and HTML are rebuilt with just build."""

import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
excluded = {
    ".git",
    ".openai",
    ".tools",
    ".venv",
    ".ruff_cache",
    "node_modules",
    "reports",
    "public",
    "dist",
    "__pycache__",
    "_gen",
}
archive = root / "dist/sukanya-portfolio-source.zip"
archive.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as output:
    for file in sorted(root.rglob("*")):
        rel = file.relative_to(root)
        if not file.is_file() or any(part in excluded for part in rel.parts):
            continue
        if (
            str(rel).startswith("static/assets/")
            or file.name in {".hugo_build.lock", ".DS_Store"}
            or file.suffix == ".pyc"
        ):
            continue
        output.write(file, Path("sukanya-portfolio") / rel)
with zipfile.ZipFile(archive) as output:
    assert output.testzip() is None
print(archive)
