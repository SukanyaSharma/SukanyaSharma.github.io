#!/usr/bin/env python3
"""Generate all deployable assets from source. No network or third-party packages."""

import re
import shutil
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SHAPES = {
    "housing": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 550" aria-hidden="true" focusable="false" class="illustration"><rect width="600" height="550" class="art-fill-bg" /><path d="M-60 420 Q100 290 280 385T690 290" fill="none" stroke-width="70" class="art-stroke-grid" /><g stroke-width="1" fill="none" class="art-stroke-grid"><path d="M0 170H600M0 250H600M0 330H600M0 410H600M100 100V550M200 100V550M300 100V550M400 100V550M500 100V550" /></g><g stroke-width="2" stroke-linejoin="round" class="art-stroke-dark"><path d="M105 278L263 190 467 306 309 396Z" class="art-fill-light" /><path d="M105 278V331L309 449V396Z" class="art-fill-mid" /><path d="M309 396L467 306V359L309 449Z" class="art-fill-light" /><path d="M145 230L303 140 507 257 349 347Z" class="art-fill-paper" /><path d="M145 230V282L349 400V347Z" class="art-fill-mid" /><path d="M349 347L507 257V310L349 400Z" class="art-fill-light" /><path d="M185 182L343 92 547 209 389 299Z" class="art-fill-paper" /><path d="M185 182V233L389 351V299Z" class="art-fill-mid" /><path d="M389 299L547 209V260L389 351Z" class="art-fill-light" /><path d="M220 203V227M263 228V252M306 253V277M349 278V302" stroke-width="13" class="art-stroke-paper" /></g><g class="art-fill-dark"><ellipse cx="125" cy="419" rx="13" ry="21" /><ellipse cx="473" cy="400" rx="11" ry="18" /><ellipse cx="90" cy="392" rx="9" ry="16" /></g><g stroke-width="2" class="art-stroke-mid"><path d="M125 430V448M473 413V432M90 402V418" /></g></svg>',
    "guide": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 550" aria-hidden="true" focusable="false" class="illustration"><rect width="600" height="550" class="art-fill-bg" /><g fill="none" class="art-stroke-light"><path d="M40 80H560V480H40Z M80 80V480M160 80V480M240 80V480M320 80V480M400 80V480M480 80V480M40 160H560M40 240H560M40 320H560M40 400H560" /></g><g transform="rotate(-8 300 280)"><path d="M152 98H437V456H152Z" class="art-fill-light" /><path d="M140 85H425V444H140Z" stroke-width="2" class="art-fill-bg art-stroke-dark" /><path d="M140 85H425V165H140Z" class="art-fill-dark" /><path d="M169 120H306M169 138H264" stroke-width="5" class="art-stroke-paper" /><path d="M173 265L245 211 317 265V365H173Z" stroke-width="2" class="art-fill-light art-stroke-dark" /><path d="M281 242L338 199 395 242V365H281Z" stroke-width="2" class="art-fill-mid art-stroke-dark" /><path d="M208 365V305H247V365" class="art-fill-bg" /><path d="M303 260H322V285H303Z M350 260H369V285H350Z" class="art-fill-paper" /><path d="M173 395H392M173 413H331" stroke-width="4" class="art-stroke-light" /></g></svg>',
    "industry": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 550" aria-hidden="true" focusable="false" class="illustration"><rect width="600" height="550" class="art-fill-bg" /><path d="M0 432L600 85M0 500L600 153M0 568L600 221" stroke-width="18" class="art-stroke-grid" /><g stroke-width="2" stroke-linejoin="round" class="art-stroke-dark"><path d="M97 304L291 193 498 313 305 425Z" class="art-fill-light" /><path d="M97 246L291 135 498 255 305 367Z" class="art-fill-paper" /><path d="M97 246V304L305 425V367Z" class="art-fill-mid" /><path d="M305 367L498 255V313L305 425Z" class="art-fill-mid" /><path d="M180 209L275 154 324 182 229 237Z M253 251L348 196 397 224 302 279Z M327 293L422 238 471 266 376 321Z" class="art-fill-light" /><path d="M138 281V306M184 308V333M230 335V360M276 361V386" stroke-width="17" class="art-stroke-paper" /><path d="M350 361L383 342V380L350 400Z" class="art-fill-dark" /></g><g class="art-fill-dark"><ellipse cx="83" cy="366" rx="13" ry="20" /><ellipse cx="463" cy="387" rx="13" ry="20" /></g></svg>',
    "zoning": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 550" aria-hidden="true" focusable="false" class="illustration"><rect width="600" height="550" class="art-fill-bg" /><g transform="translate(25 15) rotate(-16 280 280)" stroke-width="2" class="art-stroke-mid"><path d="M40 80H520V460H40Z" class="art-fill-bg" /><path d="M70 110H200V210H70Z M230 110H350V210H230Z M380 110H490V210H380Z M70 240H200V330H70Z M230 240H350V330H230Z M380 240H490V330H380Z M70 360H200V430H70Z M230 360H350V430H230Z M380 360H490V430H380Z" class="art-fill-light" /><path d="M215 80V460M365 80V460M40 225H520M40 345H520" stroke-width="14" class="art-stroke-mid" /><path d="M86 134H174V186H86Z M246 264H327V309H246Z M396 134H475V186H396Z M86 377H174V414H86Z" stroke="none" class="art-fill-mid" /><path d="M246 134H327V186H246Z M396 264H475V309H396Z" stroke="none" class="art-fill-dark" /></g></svg>',
    "research": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 550" aria-hidden="true" focusable="false" class="illustration"><rect width="600" height="550" class="art-fill-bg" /><g transform="rotate(7 300 270)"><path d="M140 90H440V460H140Z" class="art-fill-grid" /><path d="M125 75H425V445H125Z" stroke-width="2" class="art-fill-bg art-stroke-dark" /><path d="M160 125H352M160 150H292" stroke-width="7" class="art-stroke-dark" /><path d="M160 196H388M160 216H388M160 236H336M160 354H388M160 374H388M160 394H300" stroke-width="4" class="art-stroke-grid" /><circle cx="275" cy="294" r="35" stroke-width="2" class="art-fill-paper art-stroke-mid" /><path d="M245 294H305M275 264V324" stroke-width="2" class="art-stroke-mid" /></g></svg>',
}


def main():
    output = ROOT / "static/assets"
    output.mkdir(parents=True, exist_ok=True)
    css = (ROOT / "styles/global.css").read_text()
    (output / "style.css").write_text(css)
    (output / "filter.js").write_text((ROOT / "scripts/archive.js").read_text())
    # Fonts are self-hosted; production pages need no font-service requests.
    shutil.copytree(ROOT / "assets/fonts", output / "fonts", dirs_exist_ok=True)
    media_source = ROOT / "assets/projects"
    if media_source.exists():
        shutil.copytree(media_source, output / "projects", dirs_exist_ok=True)
    # Publish editorial artwork independently of project work samples.
    illustration_source = ROOT / "assets/illustrations"
    if illustration_source.exists():
        shutil.copytree(illustration_source, output / "illustrations", dirs_exist_ok=True)
    # Keep verified institutional marks in source and publish local copies.
    logo_output = output / "universities"
    if logo_output.exists():
        shutil.rmtree(logo_output)
    logo_source = ROOT / "assets/universities"
    for source in sorted(logo_source.glob("*.svg")):
        logo_output.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, logo_output / source.name)

    def color(name):
        match = re.search(r"--" + re.escape(name) + r":\s*(#[0-9a-fA-F]{3,8})\s*[;}]", css)
        if not match:
            raise SystemExit(f"Missing hexadecimal --{name} in styles/global.css")
        return match.group(1)

    ET.register_namespace("", "http://www.w3.org/2000/svg")
    for name, svg in SHAPES.items():
        document = ET.fromstring(svg)
        for node in document.iter():
            for class_name in node.get("class", "").split():
                match = re.fullmatch(r"art-(fill|stroke)-([a-z]+)", class_name)
                if match:
                    node.set(match.group(1), color("art-" + match.group(2)))
        (output / f"{name}.svg").write_text(ET.tostring(document, encoding="unicode") + "\n")
    # The abstract waterway mark is shared by the nameplate and favicon.
    mark = (
        f'<path fill="{color("olive")}" d="M9 79C7 63 7 41 9 26C11 11 25 7 43 5C59 3 76 5 86 8C86 18 69 26 56 33C44 39 42 46 51 52C57 57 61 59 61 63C59 69 46 72 34 75C20 79 14 83 10 88Z"/>'
        f'<path fill="{color("rust")}" d="M92 11C98 15 98 22 98 32V78C98 91 92 97 79 98C55 100 32 99 21 95C31 84 45 79 59 73C72 68 82 61 75 53C69 47 62 43 63 39C64 33 76 29 84 23C89 19 92 15 92 11Z"/>'
    )
    svg_open = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
    (output / "brand.svg").write_text(f"{svg_open}{mark}</svg>\n")
    (output / "favicon.svg").write_text(
        f'{svg_open}<rect width="100" height="100" rx="10" fill="{color("accent")}"/>{mark}</svg>\n'
    )

    # Raster social card: use the same vector paths as the header mark.
    # PNG encoding uses only the standard library for reproducible builds.
    import struct
    import zlib

    width, height = 1200, 630
    scale = 3.6
    offset_x, offset_y = 420, 135
    background = bytes.fromhex(color("paper").lstrip("#"))
    pixels = bytearray(background * width * height)
    for path in ET.fromstring(f"{svg_open}{mark}</svg>"):
        tokens = re.findall(r"[MCVHZ]|-?\d+(?:\.\d+)?", path.attrib["d"])
        points = []
        current = (0.0, 0.0)
        command = ""
        i = 0
        while i < len(tokens):
            if tokens[i].isalpha():
                command = tokens[i]
                i += 1
            if command == "Z":
                break
            if command == "C":
                a, b, c, d, e, f = map(float, tokens[i : i + 6])
                x, y = current
                for step in range(1, 41):
                    t = step / 40
                    u = 1 - t
                    points.append(
                        (
                            u**3 * x + 3 * u * u * t * a + 3 * u * t * t * c + t**3 * e,
                            u**3 * y + 3 * u * u * t * b + 3 * u * t * t * d + t**3 * f,
                        )
                    )
                current = (e, f)
                i += 6
            elif command == "M":
                current = tuple(map(float, tokens[i : i + 2]))
                points.append(current)
                i += 2
            elif command == "V":
                current = (current[0], float(tokens[i]))
                points.append(current)
                i += 1
            elif command == "H":
                current = (float(tokens[i]), current[1])
                points.append(current)
                i += 1
            else:
                raise ValueError(f"Unsupported logo path command: {command}")
        points = [(offset_x + x * scale, offset_y + y * scale) for x, y in points]
        edges = list(zip(points, points[1:] + points[:1]))
        fill = bytes.fromhex(path.attrib["fill"].lstrip("#"))
        for y in range(height):
            scan = y + 0.5
            crossings = sorted(
                x1 + (scan - y1) * (x2 - x1) / (y2 - y1)
                for (x1, y1), (x2, y2) in edges
                if min(y1, y2) <= scan < max(y1, y2)
            )
            for left, right in zip(crossings[::2], crossings[1::2]):
                start, end = max(0, round(left)), min(width, round(right))
                pixels[(y * width + start) * 3 : (y * width + end) * 3] = fill * (end - start)

    def chunk(kind, data):
        return (
            struct.pack(">I", len(data))
            + kind
            + data
            + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
        )

    rows = b"".join(b"\x00" + pixels[y * width * 3 : (y + 1) * width * 3] for y in range(height))
    (output / "social-logo.png").write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(rows, 9))
        + chunk(b"IEND", b"")
    )

    print(f"Generated CSS, JavaScript, five SVG illustrations, brand mark, and favicon in {output}")


if __name__ == "__main__":
    main()
