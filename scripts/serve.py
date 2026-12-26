#!/usr/bin/env python3
"""Run Hugo; regenerate assets when CSS, JS, or graphic source changes."""

import subprocess
import sys
import time
from pathlib import Path

root = Path(__file__).resolve().parents[1]
watched = [
    root / "styles/global.css",
    root / "scripts/archive.js",
    root / "scripts/generate_assets.py",
]


def signature():
    return tuple(p.stat().st_mtime_ns for p in watched)


last = signature()
process = subprocess.Popen(
    ["hugo", "server", "--bind", "127.0.0.1", "--disableFastRender"], cwd=root
)
try:
    while process.poll() is None:
        time.sleep(0.5)
        current = signature()
        if current != last:
            subprocess.run([sys.executable, "scripts/generate_assets.py"], cwd=root, check=True)
            last = current
except KeyboardInterrupt:
    pass
finally:
    if process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()
