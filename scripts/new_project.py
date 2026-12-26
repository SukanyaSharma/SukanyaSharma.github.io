#!/usr/bin/env python3
"""Create a Markdown draft through Hugo's project archetype."""

import re
import subprocess
import sys
from pathlib import Path

slug = sys.argv[1] if len(sys.argv) == 2 else ""
if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
    raise SystemExit("Use a lowercase slug such as housing-study.")
root = Path(__file__).resolve().parents[1]
if (root / "content/projects" / f"{slug}.md").exists():
    raise SystemExit(f"Project already exists: {slug}")
subprocess.run(["hugo", "new", "content", f"projects/{slug}.md"], cwd=root, check=True)
